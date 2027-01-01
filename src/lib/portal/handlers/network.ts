/** Special behaviour for network resources: address checks, rule checks and the traffic test. */
import { PortalError, eq, type Handler, type Result } from '../engine';
import { contains, cidr, ipText, overlaps, validAddress, validPorts } from '../net';
import { addressOf, flowFrom, judge } from '../topology';

const no = (text: string, field: string, code?: string): Result => ({ ok: false, title: 'Not allowed', text, code, data: { field } });
const BAD_RANGE = 'Use an address range such as 10.0.0.0/16. The address must be the first one in the range.';

export const vnetCheck: Handler = ({ params }) => {
  const c = cidr(String(params.addressPrefix)), sub = String(params.subnetPrefix ?? '');
  if (!c || c.bits > 29 || c.bits < 2) return no(BAD_RANGE, 'addressPrefix');
  if (sub && !contains(String(params.addressPrefix), sub)) return no(`'${sub}' isn't inside ${params.addressPrefix}.`, 'subnetPrefix');
};
/** The first subnet can be made together with the network. Without a range it gets the first /24. */
export const vnetCreate: Handler = ({ engine, res, params, via }) => {
  if (!params.subnetName) return;
  const c = cidr(String(params.addressPrefix))!;
  engine.addChild(res, 'subnet', [], String(params.subnetName), { prefix: String(params.subnetPrefix || `${ipText(c.base)}/${Math.max(24, c.bits)}`) }, via!);
};
export const subnetGuard: Handler = ({ engine, res, params, path }) => {
  const range = String(params.prefix), c = cidr(range), name = path!.at(-1);
  if (!c || c.bits > 29) return no('Use an address range such as 10.0.1.0/24. The smallest subnet is /29.', 'prefix');
  if (!contains(String(res.props.addressPrefix), range)) return no(`Subnet '${name}' isn't inside the virtual network's range, ${res.props.addressPrefix}.`, 'prefix');
  const nsg = params.nsg && (engine.find('network-security-group', String(params.nsg), res.group) ?? engine.find('network-security-group', String(params.nsg)));
  if (nsg && nsg.location !== res.location) return no(`Network security group '${nsg.name}' is in another region. Use the same region for both.`, 'nsg');
  const hit = res.children.find((x) => x.name !== name && overlaps(String(x.props.prefix), range));
  if (hit) return no(`Subnet '${name}' overlaps with subnet '${hit.name}' (${hit.props.prefix}).`, 'prefix');
};
/** Rules in one direction can't share a priority. */
export const ruleGuard: Handler = ({ res, params, path }) => {
  const name = path!.at(-1);
  for (const [k, label] of [['source', 'Source'], ['destination', 'Destination']]) if (!validAddress(String(params[k]))) return no(`${label}: use *, an address, a range such as 10.0.1.0/24, or the tag Internet, VirtualNetwork or AzureLoadBalancer.`, k);
  for (const [k, label] of [['sourcePort', 'Source port'], ['port', 'Destination port']]) if (!validPorts(String(params[k]))) return no(`${label}: use *, a port such as 443, or a range such as 8000-8080.`, k);
  const hit = res.children.find((x) => x.name !== name && x.props.direction === params.direction && Number(x.props.priority) === Number(params.priority));
  if (hit) return no(`Security rule ${name} conflicts with rule ${hit.name}. Rules cannot have the same Priority and Direction.`, 'priority');
};
/** What an NSG decides for one connection, and the rule that decided it. */
export const checkTraffic: Handler = ({ engine, res, params }) => {
  const users = engine.usersOf(res), used = users.map((u) => u.label), first = users[0]?.res;
  // Stand for a machine behind this group, so a rule that names its subnet as destination matches.
  const sub = first?.def === 'virtual-network' ? cidr(String(first.children.find((c) => eq(String(c.props.nsg ?? ''), res.name))?.props.prefix)) : null;
  const f = flowFrom(params, sub ? ipText(sub.base + 4) : first ? addressOf(engine, first) : ''), v = judge(engine, res, f);
  return {
    ok: v.access === 'Allow', title: v.access === 'Allow' ? 'Allowed' : 'Denied', text: `${f.protocol.toUpperCase()} port ${f.port}, ${f.direction.toLowerCase()}. Decided by ${v.rule}.`, rows: v.steps,
    data: { access: v.access, rule: v.rule, why: `${v.rule} is the first rule that matches.${used.length ? ` This group protects ${used.join(', ')}.` : " This group isn't attached to a subnet or a network interface yet, so it protects nothing."}` },
  };
};

const sameRegion: Handler = ({ engine, res, params }) => {
  const fields = engine.def(res.def).tabs.flatMap((t) => t.fields);
  for (const f of fields) if (f.type === 'reference' && !f.child) {
    const t = engine.target(f, fields, params, res.group);
    if (t && t.location !== res.location) return no(`${f.label} '${t.name}' is in another region. Use the same region for both.`, f.id);
    const user = t && f.ref === 'public-ip' && engine.usersOf(t).find((u) => u.res !== res);
    if (user) return no(`'${t.name}' is already used by ${user.label}.`, f.id);
  }
};
export const nicCheck = sameRegion;
/** Azure keeps the first four addresses and the last one in every subnet, so the first VM gets .4. */
export const nicCreate: Handler = ({ engine, res }) => {
  const vnet = engine.find('virtual-network', String(res.props.vnet), res.group) ?? engine.find('virtual-network', String(res.props.vnet)), sub = vnet && engine.child(vnet, [String(res.props.subnet)]);
  if (!vnet || !sub) throw new PortalError(`Subnet '${res.props.subnet}' was not found.`, 'InvalidResourceReference', 'subnet');
  const taken = new Set(engine.list('network-interface').filter((n) => n !== res && n.props.subnet === sub.name && n.props.vnet === vnet.name).map((n) => n.meta.host));
  let host = 4; while (taken.has(host)) host++;
  if (host >= cidr(String(sub.props.prefix))!.size - 1) throw new PortalError(`Subnet '${sub.name}' has no free addresses.`, 'SubnetIsFull', 'subnet');
  res.meta.host = host;
};
export const nicFacts: Handler = ({ engine, res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Private IP address', value: addressOf(engine, res) }] });
/** A deleted network interface also leaves the load balancer pools it was in. */
export const nicRemove: Handler = ({ engine, res }) => {
  for (const lb of engine.list('load-balancer')) for (const pool of lb.children) pool.children = pool.children.filter((m) => m.def !== 'member' || !eq(m.name, res.name) || !!(engine.find('network-interface', m.name, lb.group) ?? engine.find('network-interface', m.name)));
};
/** Addresses from 203.0.113.0/24, a range reserved for examples. Nobody on the internet owns them. */
export const ipCreate: Handler = ({ engine, res }) => {
  const taken = new Set(engine.list('public-ip').filter((x) => x !== res).map((x) => x.meta.host));
  let host = 10; while (taken.has(host)) host++;
  if (host > 254) throw new PortalError('This simulator has no more public addresses to give.');
  res.meta.host = host;
};
export const ipFacts: Handler = ({ res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'IP address', value: `203.0.113.${res.meta.host}` }] });
