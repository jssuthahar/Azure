/** Special behaviour for load balancers: pool members, health probes and where the traffic goes. */
import { NEW, type Engine, type Handler, type Result } from '../engine';
import type { ChildState, ResourceState } from '../store';
import { addressOf, flowFrom, judge, nsgsFor, publicAddress } from '../topology';
import { nicCheck } from './network';

const no = (text: string, field: string): Result => ({ ok: false, title: 'Not allowed', text, data: { field } });
const near = (e: Engine, def: string, name: unknown, group: string) => e.find(def, String(name), group) ?? e.find(def, String(name));
/** Every practice VM runs one small website: HTTP on port 80, at the path /. */
const SITE_PORT = 80, PROBE_FROM = '168.63.129.16';

export const check = nicCheck;
export const create: Handler = ({ engine: e, res, params: p, via }) => {
  const cli = via === 'cli', found = p.publicIp !== NEW && near(e, 'public-ip', p.publicIp, res.group);
  if (!found) {
    // The real command makes an address with the name you give, or picks a name itself.
    let n = p.publicIp === NEW ? (cli ? `PublicIP${res.name}` : `${res.name}-ip`) : String(p.publicIp); const base = n; for (let i = 2; e.find('public-ip', n, res.group); i++) n = `${base}-${i}`;
    e.create({ def: 'public-ip', name: n, group: res.group, location: res.location }, via!); res.props.publicIp = n;
  }
  e.addChild(res, 'pool', [], String(p.poolName || `${res.name}bepool`), {}, via!);
};
export const facts: Handler = ({ engine: e, res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Frontend address', value: publicAddress(near(e, 'public-ip', res.props.publicIp, res.group)) }] });
export const memberGuard: Handler = ({ engine: e, res, path }) => {
  const name = path!.at(-1)!, nic = near(e, 'network-interface', name, res.group);
  if (!nic) return no(`Network interface '${name}' doesn't exist. Create the VM first.`, 'name');
  if (nic.location !== res.location) return no(`'${name}' is in another region. Use the same region as the load balancer.`, 'name');
  const mate = res.children.flatMap((c) => c.children).map((m) => near(e, 'network-interface', m.name, res.group)).find((n) => n && n.props.vnet !== nic.props.vnet);
  if (mate) return no(`'${name}' is in the network ${nic.props.vnet}, and the pool uses ${mate.props.vnet}. All servers must share one virtual network.`, 'name');
};
export const probeGuard: Handler = ({ params }) => { if (params.protocol !== 'Tcp' && !String(params.path ?? '').startsWith('/')) return no('An HTTP or HTTPS probe needs a path that starts with /.', 'path'); };
export const ruleGuard: Handler = ({ res, params, path }) => {
  // There is one frontend here, so a rule that doesn't name it means that one.
  params.frontend ||= res.props.frontendName;
  const hit = res.children.find((x) => x.def === 'rule' && x.name !== path!.at(-1) && x.props.protocol === params.protocol && Number(x.props.frontendPort) === Number(params.frontendPort));
  if (hit) return no(`Rule '${hit.name}' already uses ${String(params.protocol).toUpperCase()} port ${params.frontendPort} on this frontend.`, 'frontendPort');
};

/* ---------- health and traffic ---------- */
interface Server { name: string; nic?: ResourceState; vm?: ResourceState }
const servers = (e: Engine, lb: ResourceState, pool: unknown): Server[] => (lb.children.find((c) => c.def === 'pool' && c.name === pool)?.children ?? []).map((m) => {
  const nic = near(e, 'network-interface', m.name, lb.group), vm = nic && e.list('virtual-machine').find((v) => near(e, 'network-interface', v.props.nic, v.group) === nic); return { name: vm?.name ?? m.name, nic, vm };
});
/** '' when the server answers on this port, or the reason it doesn't. */
function trouble(e: Engine, s: Server, from: string, port: number): string {
  if (!s.nic || !s.vm) return 'No VM is attached to this network interface.';
  if (s.vm.state !== 'running') return 'The VM is not running.';
  const groups = nsgsFor(e, s.nic), f = flowFrom({ source: from, port, protocol: 'Tcp' }, addressOf(e, s.nic));
  if (!groups.length && from !== PROBE_FROM) return 'No network security group allows the traffic, and a Standard load balancer is closed until one does.';
  for (const { nsg } of groups) { const v = judge(e, nsg, f); if (v.access === 'Deny') return `${v.rule} in ${nsg.name} blocks port ${port}.`; }
  return port === SITE_PORT ? '' : `Nothing listens on port ${port}. The website is on port ${SITE_PORT}.`;
}
function probed(e: Engine, s: Server, probe?: ChildState): string {
  if (!probe) return '';
  const p = probe.props, t = trouble(e, s, PROBE_FROM, Number(p.port));
  return t || (p.protocol === 'Https' ? 'The website has no certificate, so an HTTPS probe fails.' : p.protocol === 'Http' && p.path !== '/' ? `${p.path} answers 404. An HTTP probe needs a 200.` : '');
}
const rules = (lb: ResourceState) => lb.children.filter((c) => c.def === 'rule'), probeOf = (lb: ResourceState, r: ChildState) => lb.children.find((c) => c.def === 'probe' && c.name === r.props.probe);

export const health: Handler = ({ engine: e, res }) => {
  const list = rules(res).flatMap((r) => servers(e, res, r.props.pool).map((s) => ({ r, s, probe: probeOf(res, r), bad: probed(e, s, probeOf(res, r)) })));
  const up = list.filter((x) => !x.bad).length, blind = list.some((x) => !x.probe);
  return { ok: list.length > 0 && up === list.length && !blind, title: list.length ? `${up} of ${list.length} healthy` : 'Nothing to check', text: list.length ? 'What the health probes see now.' : 'Add a rule, and servers to its backend pool.',
    rows: list.map((x) => ({ Server: x.s.name, Rule: x.r.name, Probe: x.probe?.name ?? 'None', Status: !x.probe ? 'Not checked' : x.bad ? 'Down' : 'Up', Reason: x.bad || (x.probe ? 'It answered.' : 'This rule has no probe.') })),
    data: { healthy: up, total: list.length, why: blind ? 'A rule without a probe sends visitors to every server, even one that is off.' : up === list.length && up ? 'Every server answers its probe.' : 'A server that fails its probe gets no new visitors.' } };
};
/** For labs: is there a probe like this, whatever its name? */
export const hasProbe: Handler = ({ res, params }) => ({ ok: res.children.some((c) => c.def === 'probe' && Object.entries(params).every(([k, v]) => String(c.props[k]) === v)), title: '', text: '' });
/** Ten new visitors, shared over the servers that pass their probe. */
export const send: Handler = ({ engine: e, res, params }) => {
  const f = flowFrom({ ...params, protocol: 'Tcp' }), rule = rules(res).find((r) => r.props.protocol === 'Tcp' && Number(r.props.frontendPort) === f.port);
  const end = (ok: boolean, title: string, why: string, rows?: Record<string, string>[], failed = 10, used = 0): Result => ({ ok, title, text: `10 visitors, TCP port ${f.port}.`, rows, data: { failed, servers: used, why } });
  if (!rule) return end(false, 'No answer', `No rule listens on port ${f.port}.`);
  const all = servers(e, res, rule.props.pool), probe = probeOf(res, rule), up = all.filter((s) => !probed(e, s, probe));
  if (!all.length) return end(false, 'No answer', `The backend pool ${rule.props.pool} is empty.`);
  if (!up.length) return end(false, 'No answer', `Every server fails the probe ${probe?.name}, so none gets new visitors. Run Check server health to see why.`, all.map((s) => ({ Server: s.name, Visitors: '0', Result: probed(e, s, probe) })));
  let failed = 0, used = 0;
  const rows = all.map((s) => {
    const i = up.indexOf(s); if (i < 0) return { Server: s.name, Visitors: '0', Result: 'Skipped: the probe says it is down.' };
    const n = Math.floor(10 / up.length) + (i < 10 % up.length ? 1 : 0), bad = trouble(e, s, f.remote, Number(rule.props.backendPort)); if (bad) failed += n; else used++;
    return { Server: s.name, Visitors: String(n), Result: bad || 'Answered' };
  });
  return end(!failed, failed ? `${failed} of 10 got no answer` : 'Everyone got an answer', failed ? (probe ? 'The probe passes, but visitors are blocked on the way to the server.' : 'This rule has no health probe, so visitors still go to a server that is down.') : `${used} server${used > 1 ? 's' : ''} shared the visitors. Azure spreads them by address and port, so a real split is less even.`, rows, failed, used);
};
