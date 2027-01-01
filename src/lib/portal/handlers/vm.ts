/** Special behaviour for virtual machines: the pieces a new VM needs, power, resize and the connection test. */
import { NEW, PortalError, allFields, type Engine, type Handler, type Result } from '../engine';
import type { Props, ResourceState } from '../store';
import { inCidr, isPrivate } from '../net';
import { addressOf, flowFrom, judge, nicOf, nsgsFor, publicAddress, publicIpOf, vnetOf } from '../topology';
import { nicCheck, subnets } from './network';

export const check = nicCheck;
/** Someone on the internet. */
const VISITOR = '203.0.113.200';
/** A free, valid name for a companion resource. */
function nameFor(e: Engine, def: string, want: string, group: string, spare: string) {
  const good = new RegExp(e.def(def).nameRule), base = good.test(want) ? want : spare;
  let n = base; for (let i = 2; e.find(def, n, group); i++) n = `${base}-${i}`;
  return n;
}
/** Builds the network, NSG, public IP, network interface and disk, or uses the ones you chose. */
export const provision: Handler = ({ engine: e, res, params: p, via }) => {
  const cli = via === 'cli', { name, group, location } = res, fields = allFields(e.def(res.def));
  const pick = (id: string) => e.target(fields.find((f) => f.id === id)!, fields, p, group);
  const make = (def: string, n: string, props: Props) => e.create({ def, name: n, group, location, props }, via!);
  const asked = (id: string) => (p[id] === NEW || p[id] === undefined ? '' : String(p[id]));

  let vnet = pick('vnet'), subnet = String(p.subnet ?? '');
  // az picks a network that is already there before it makes a new one.
  if (!vnet && cli && !asked('vnet')) vnet = e.list('virtual-network').find((v) => v.location === location && v.group === group && subnets(v).some((s) => !subnet || s.name === subnet));
  if (vnet) { subnet ||= subnets(vnet)[0]?.name ?? ''; if (!subnet) throw new PortalError(`Virtual network '${vnet.name}' has no subnet yet. Add one first.`, undefined, 'vnet'); }
  else {
    subnet ||= cli ? `${name}Subnet` : 'default';
    vnet = make('virtual-network', asked('vnet') || nameFor(e, 'virtual-network', cli ? `${name}VNET` : `${group}-vnet`, group, 'vnet-new'), { addressPrefix: '10.0.0.0/16', subnetName: subnet, subnetPrefix: '10.0.0.0/24' });
  }
  let nsg = pick('nsg');
  if (!nsg && p.nsg !== '') {
    nsg = make('network-security-group', asked('nsg') || nameFor(e, 'network-security-group', cli ? `${name}NSG` : `${name}-nsg`, group, 'nsg-new'), {});
    const rdp = p.nsgRule === 'RDP' || (p.nsgRule !== 'SSH' && isWindows(res));
    if (p.nsgRule !== 'NONE') e.addChild(nsg, 'rule', [], rdp ? (cli ? 'rdp' : 'RDP') : cli ? 'default-allow-ssh' : 'SSH', { priority: cli ? 1000 : 300, direction: 'Inbound', access: 'Allow', protocol: 'Tcp', source: '*', sourcePort: '*', destination: '*', port: rdp ? '3389' : '22' }, via!);
  }
  let ip = pick('publicIp');
  if (!ip && p.publicIp !== '') ip = make('public-ip', asked('publicIp') || nameFor(e, 'public-ip', cli ? `${name}PublicIP` : `${name}-ip`, group, 'ip-new'), {});
  const nic = make('network-interface', nameFor(e, 'network-interface', cli ? `${name}VMNic` : `${name}-nic`, group, 'nic-new'), { vnet: vnet.name, subnet, nsg: nsg?.name ?? '', publicIp: ip?.name ?? '' });
  const disk = make('disk', nameFor(e, 'disk', `${name}_OsDisk_1`.replaceAll('.', '-'), group, 'osdisk-new'), { sku: p.osDiskType, sizeGb: isWindows(res) ? 127 : 30 });
  res.props.nic = nic.name; res.props.osDisk = disk.name;
};
/** Deletes what the VM was told to take with it. Everything else stays, and stays on the bill. */
export const remove: Handler = ({ engine: e, res, via }) => {
  const left: string[] = [], nic = nicOf(e, res), disk = e.find('disk', String(res.props.osDisk), res.group), ip = nic && publicIpOf(e, nic);
  for (const [r, opt] of [[disk, res.props.osDiskDelete], [nic, res.props.nicDelete]] as const) if (r) { if (opt === 'Delete') e.remove(r, via!); else left.push(r.name); }
  if (ip) left.push(ip.name);
  if (left.length) return { ok: true, title: 'Left behind', text: `Still there: ${left.join(', ')}. Delete them too if you don't need them.` };
};
export const facts: Handler = ({ engine: e, res }) => {
  const nic = nicOf(e, res);
  return { ok: true, title: '', text: '', rows: nic ? [{ label: 'Public IP address', value: publicAddress(publicIpOf(e, nic)) }, { label: 'Private IP address', value: addressOf(e, nic) }, { label: 'Virtual network', value: `${nic.props.vnet} / ${nic.props.subnet}` }] : [{ label: 'Network', value: 'No network interface' }] };
};

/* ---------- power ---------- */
const done = (title: string, text: string): Result => ({ ok: true, title, text });
export const start: Handler = ({ res }) => done('Running', `${res.name} is running. Compute is billed from now.`);
export const restart: Handler = ({ res }) => done('Restarted', `${res.name} restarted. Nothing about the bill changed.`);
export const stop: Handler = ({ res }) => done('Stopped, still billed', `${res.name} is off, but Azure keeps its hardware reserved, so compute is still billed. Deallocate it to stop that charge.`);
export const deallocate: Handler = ({ res }) => done('Stopped (deallocated)', `${res.name} gave its hardware back. Compute isn't billed now. The disk and the public IP address still are.`);
export const resize: Handler = ({ res, params }) => {
  if (params.size === res.props.size) throw new PortalError(`${res.name} already has that size.`);
  res.props.size = params.size;
  return done('Resized', `${res.name} is now ${params.size}.${res.state === 'running' ? ' It restarted to change size.' : ''}`);
};

/* ---------- connection test ---------- */
/** One packet's trip to the VM: power, a way in, the subnet's NSG, then the network interface's NSG. */
export const connect: Handler = ({ engine: e, res, params }) => {
  const nic = nicOf(e, res), f = flowFrom(params, nic ? addressOf(e, nic) : ''), rows: Record<string, string>[] = [];
  const end = (ok: boolean, why: string, rule = ''): Result => ({ ok, title: ok ? 'Connected' : 'Blocked', text: `${f.remote} to ${res.name}, ${f.protocol.toUpperCase()} port ${f.port}.`, rows, data: { access: ok ? 'Allow' : 'Deny', rule, why } });
  const step = (Step: string, Result: string) => rows.push({ Step, Result });
  const on = res.state === 'running'; step('Power', on ? 'Running' : 'Not running');
  if (!on) return end(false, 'The VM is off. Start it first.');
  if (!nic) return end(false, 'The VM has no network interface.');
  const inside = inCidr(f.remote, String(vnetOf(e, nic)?.props.addressPrefix ?? '')), ip = publicIpOf(e, nic);
  if (!inside && isPrivate(f.remote)) { step('Way in', 'None'); return end(false, `${f.remote} is a private address in another network, and nothing connects the two.`); }
  if (!inside && !ip) { step('Way in', 'No public IP address'); return end(false, "The VM has no public IP address, so the internet can't reach it."); }
  step('Way in', inside ? `Inside the virtual network, to ${f.local}` : `Public IP address ${publicAddress(ip)}`);
  let rule = '';
  for (const { at, nsg } of nsgsFor(e, nic)) {
    const v = judge(e, nsg, f); rule = v.rule; step(`${at}: ${nsg.name}`, `${v.access}, by ${v.rule}`);
    if (v.access === 'Deny') return end(false, `${v.rule} in ${nsg.name} denies it. Open ${nsg.name}, then Check traffic, to see every rule in order.`, v.rule);
  }
  if (!rule && !inside) { step('Network security group', 'None'); return end(false, 'A Standard public IP address is closed until a network security group allows the traffic.'); }
  return end(true, `The network lets it in${rule ? ` because of ${rule}` : ''}. An app still has to listen on port ${f.port} inside the VM.`, rule);
};

/* ---------- inside the VM: one web server ---------- */
const isWindows = (r: ResourceState) => /^Win/.test(String(r.props.image));
const LINUX: [RegExp, (r: ResourceState, m: RegExpExecArray) => string][] = [
  [/^apt(?:-get)? (?:-y )?update(?: -y)?$/, () => 'Package list updated.'],
  [/^apt(?:-get)? (-y )?install (-y )?(nginx|apache2)( -y)?$/, (r, m) => { if (!m[1] && !m[2] && !m[4]) throw new PortalError(`Add -y to '${m[0]}'. Nobody can answer its yes or no question here, so the install stops.`, undefined, 'script'); const other = r.props.webServer; if (other && other !== m[3]) throw new PortalError(`${other} already uses port 80 on ${r.name}.`, undefined, 'script'); r.props.webServer = m[3]; r.meta.webOff = 0; return `${m[3]} is installed and listens on port 80.`; }],
  [/^systemctl (enable|start|restart|stop) (nginx|apache2)$/, (r, m) => { if (r.props.webServer !== m[2]) throw new PortalError(`Unit ${m[2]}.service not found.`, undefined, 'script'); if (m[1] !== 'enable') r.meta.webOff = m[1] === 'stop' ? 1 : 0; return m[1] === 'stop' ? `${m[2]} stopped.` : m[1] === 'enable' ? `${m[2]} starts with the VM.` : `${m[2]} is running.`; }],
];
const WINDOWS: typeof LINUX = [[/^Install-WindowsFeature (?:-name )?Web-Server(?: -IncludeManagementTools)?$/i, (r) => { r.props.webServer = 'IIS'; r.meta.webOff = 0; return 'IIS is installed and listens on port 80.'; }]];
const inPool = (e: Engine, r: ResourceState) => e.list('load-balancer').some((lb) => lb.children.some((c) => c.children.some((m) => m.name === r.name)));
/** Knows how to install a web server. Any other script is refused, never pretended. */
export const runCommand: Handler = ({ engine: e, res, params }) => {
  const win = isWindows(res), want = win ? 'RunPowerShellScript' : 'RunShellScript';
  if (res.state !== 'running') throw new PortalError(`${res.name} isn't running. Run command needs a running VM, so start it first.`);
  if (params.commandId !== want) throw new PortalError(`${res.name} runs ${win ? 'Windows' : 'Linux'}. Use ${want}.`, undefined, 'commandId');
  const copy = { ...res, props: { ...res.props }, meta: { ...res.meta } }, lines = String(params.script).split(/&&|;|\n/).map((x) => x.trim().replace(/^sudo /, '').replace(/\s+/g, ' ')).filter(Boolean);
  const nic = nicOf(e, res), out = lines.map((x) => {
    for (const [re, go] of win ? WINDOWS : LINUX) { const m = re.exec(x); if (!m) continue; if (!win && x.startsWith('apt') && !(nic && publicIpOf(e, nic)) && !inPool(e, res)) throw new PortalError(`${res.name} has no way out to the internet, so it can't download packages. Give it a public IP address first.`); return go(copy, m); }
    throw new PortalError(`The script '${x}' isn't supported in this simulator. ${win ? 'It knows: Install-WindowsFeature -name Web-Server -IncludeManagementTools' : 'It knows apt-get update, apt-get install -y nginx or apache2, and systemctl start, stop or restart.'}`, undefined, 'script');
  });
  res.props.webServer = copy.props.webServer ?? ''; res.meta.webOff = copy.meta.webOff ?? 0;
  return done('Script finished', out.join(' '));
};
/** az vm open-port: one rule named open-port-<port>, in the network interface's NSG, or the subnet's, or a new one. */
export const openPort: Handler = ({ engine: e, res, params: p, via }) => {
  const nic = nicOf(e, res); if (!nic) throw new PortalError(`${res.name} has no network interface.`);
  const all = nsgsFor(e, nic); let nsg = all.find((x) => x.at.startsWith('Network interface'))?.nsg ?? all[0]?.nsg;
  if (!nsg) { nsg = e.create({ def: 'network-security-group', name: nameFor(e, 'network-security-group', `${res.name}NSG`, res.group, 'nsg-new'), group: res.group, location: res.location, props: {} }, via!); e.update(nic, { nsg: nsg.name }, via!); }
  const port = String(p.port).trim(), name = `open-port-${port === '*' ? 'all' : port.replaceAll(',', '_')}`, rule: Props = { priority: Number(p.priority), direction: 'Inbound', access: 'Allow', protocol: '*', source: '*', sourcePort: '*', destination: '*', port };
  if (e.child(nsg, [name])) e.updateChild(nsg, [name], rule, via!); else e.addChild(nsg, 'rule', [], name, rule, via!);
  return { ok: true, title: 'Port opened', text: `${nsg.name} now has the rule ${name}.`, rows: [{ Name: name, NetworkSecurityGroup: nsg.name, Priority: String(p.priority), Port: port, Access: 'Allow' }] };
};
const PAGES: Record<string, string> = { nginx: 'Welcome to nginx!', apache2: 'Apache2 Ubuntu Default Page: It works!', IIS: 'IIS Windows Server' };
/** curl http://<public IP>: the same path as Test connection, then whatever listens on the port. */
export const browse: Handler = ({ engine: e, params }) => {
  const url = String(params.url ?? '').trim(), m = /^(?:(https?):\/\/)?(\d{1,3}(?:\.\d{1,3}){3})(?::(\d{1,5}))?(?:\/\S*)?$/i.exec(url);
  if (!m) throw new PortalError('Enter http:// and a public IP address, such as http://203.0.113.10.', undefined, 'url');
  const ip = m[2], port = Number(m[3] ?? (/^https$/i.test(m[1] ?? '') ? 443 : 80));
  const fail = (code: 7 | 28, why: string): Result => ({ ok: false, title: code === 7 ? 'Connection refused' : 'Connection timed out', text: `curl: (${code}) Failed to connect to ${ip} port ${port}: ${code === 7 ? 'Connection refused' : 'Connection timed out'}`, data: { raw: true, why } });
  /** `html` is what curl prints. The portal draws the page instead. */
  const page = (name: string, text: string, html: string, why: string): Result => ({ ok: true, title: '200 OK', text, data: { raw: html, status: 200, page: name, why } });
  const pip = e.list('public-ip').find((p) => publicAddress(p) === ip);
  if (!pip) return fail(28, 'No resource here has that address.');
  const lb = e.list('load-balancer').find((x) => x.props.publicIp === pip.name);
  if (lb) { const out = e.handler('lb.send')({ engine: e, res: lb, params: { port, source: VISITOR } }) as Result; const from = out.rows?.find((r) => Number(r.Visitors) > 0)?.Server; return out.ok ? page(`Hello from ${from}`, 'The load balancer picked this server.', `<h1>Hello from ${from}</h1>`, String(out.data?.why ?? '')) : fail(28, String(out.data?.why ?? out.text)); }
  const vm = e.list('virtual-machine').find((v) => { const n = nicOf(e, v); return n && publicIpOf(e, n) === pip; });
  if (!vm) return fail(28, `${pip.name} isn't attached to a VM.`);
  const net = connect({ engine: e, res: vm, params: { source: VISITOR, port, protocol: 'Tcp' } }) as Result;
  if (!net.ok) return fail(28, String(net.data?.why ?? ''));
  const web = String(vm.props.webServer ?? '');
  if (port !== 80 || !web || vm.meta.webOff) return fail(7, web && port === 80 ? `${web} is installed but stopped.` : port === 80 ? `The network lets you in, but no web server listens on ${vm.name}. Install one with Run command.` : `Nothing listens on port ${port}.${web ? ` ${web} listens on port 80.` : ''}`);
  return page(PAGES[web], `The start page of ${web}.`, `<title>${PAGES[web]}</title>\n<h1>${PAGES[web]}</h1>`, `${web} on ${vm.name} answered.`);
};
