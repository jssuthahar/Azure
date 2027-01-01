/** Special behaviour for virtual machines: the pieces a new VM needs, power, resize and the connection test. */
import { NEW, PortalError, allFields, type Engine, type Handler, type Result } from '../engine';
import type { Props } from '../store';
import { inCidr, isPrivate } from '../net';
import { addressOf, flowFrom, judge, nicOf, nsgsFor, publicAddress, publicIpOf, vnetOf } from '../topology';
import { nicCheck, subnets } from './network';

export const check = nicCheck;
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
    if (p.nsgRule !== 'NONE') e.addChild(nsg, 'rule', [], cli ? 'default-allow-ssh' : 'SSH', { priority: cli ? 1000 : 300, direction: 'Inbound', access: 'Allow', protocol: 'Tcp', source: '*', sourcePort: '*', destination: '*', port: '22' }, via!);
  }
  let ip = pick('publicIp');
  if (!ip && p.publicIp !== '') ip = make('public-ip', asked('publicIp') || nameFor(e, 'public-ip', cli ? `${name}PublicIP` : `${name}-ip`, group, 'ip-new'), {});
  const nic = make('network-interface', nameFor(e, 'network-interface', cli ? `${name}VMNic` : `${name}-nic`, group, 'nic-new'), { vnet: vnet.name, subnet, nsg: nsg?.name ?? '', publicIp: ip?.name ?? '' });
  const disk = make('disk', nameFor(e, 'disk', `${name}_OsDisk_1`.replaceAll('.', '-'), group, 'osdisk-new'), { sku: p.osDiskType, sizeGb: 30 });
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
