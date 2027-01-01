/** Special behaviour for network resources: address checks, rule checks and the traffic test. */
import { PortalError, eq, type Engine, type Handler, type Result } from '../engine';
import { contains, cidr, ipText, overlaps, validAddress, validPorts } from '../net';
import type { ResourceState } from '../store';
import { addressOf, flowFrom, judge, peersOf } from '../topology';

const no = (text: string, field: string, code?: string): Result => ({ ok: false, title: 'Not allowed', text, code, data: { field } });
const BAD_RANGE = 'Use an address range such as 10.0.0.0/16. The address must be the first one in the range.';

export const subnets = (vnet: ResourceState) => vnet.children.filter((c) => c.def === 'subnet');
export const vnetCheck: Handler = ({ engine, res, params }) => {
  const c = cidr(String(params.addressPrefix)), sub = String(params.subnetPrefix ?? '');
  if (!c || c.bits > 29 || c.bits < 2) return no(BAD_RANGE, 'addressPrefix');
  if (sub && !contains(String(params.addressPrefix), sub)) return no(`'${sub}' isn't inside ${params.addressPrefix}.`, 'subnetPrefix');
  const range = String(params.addressPrefix);
  if (range === res.props.addressPrefix) return;
  const out = subnets(res).find((s) => !contains(range, String(s.props.prefix)));
  if (out) return no(`Subnet '${out.name}' (${out.props.prefix}) isn't inside ${range}.`, 'addressPrefix');
  if (peersOf(engine, res).length) return no('This simulator changes the address space only while the network has no peerings. Azure allows it, and then you sync each peering.', 'addressPrefix');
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
  const hit = subnets(res).find((x) => x.name !== name && overlaps(String(x.props.prefix), range));
  if (hit) return no(`Subnet '${name}' overlaps with subnet '${hit.name}' (${hit.props.prefix}).`, 'prefix');
  const old = cidr(String(engine.child(res, [name!])?.props.prefix ?? '')), used = old && engine.list('network-interface').filter((n) => n.props.subnet === name && (engine.find('virtual-network', String(n.props.vnet), n.group) ?? engine.find('virtual-network', String(n.props.vnet))) === res).map((n) => n.meta.host);
  if (old && used!.length && (c.base !== old.base || used!.some((h) => h >= c.size - 1))) return no(`An address in subnet '${name}' is in use and isn't in ${range}.`, 'prefix');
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

/* ---------- peering ---------- */
const nearNet = (e: Engine, name: unknown, group: string) => e.find('virtual-network', String(name), group) ?? e.find('virtual-network', String(name));
export const peerGuard: Handler = ({ engine, res, params, path }) => {
  if (engine.replay || engine.child(res, path!)) return;
  const far = nearNet(engine, params.remoteVnet, res.group), here = String(res.props.addressPrefix), peers = peersOf(engine, res);
  if (!far) return no(`Virtual network '${params.remoteVnet}' doesn't exist.`, 'remoteVnet', 'InvalidResourceReference');
  if (far === res) return no("A virtual network can't be peered with itself.", 'remoteVnet');
  if (peers.some((p) => p.net === far)) return no(`${res.name} already has a peering to ${far.name}.`, 'remoteVnet');
  if (overlaps(here, String(far.props.addressPrefix))) return no('Cannot create or update peering because address space of virtual networks overlap.', 'remoteVnet', 'VnetAddressSpacesOverlap');
  const clash = peers.find((p) => overlaps(String(p.net.props.addressPrefix), String(far.props.addressPrefix)));
  if (clash) return no(`Virtual network address space ${far.props.addressPrefix} overlaps with the address space of the already peered virtual network ${clash.net.name}.`, 'remoteVnet', 'VnetAddressSpacesOverlap');
  const back = peersOf(engine, far).find((p) => p.net === res);
  if (back?.link.props.status === 'Disconnected') return no(`${far.name} still has a disconnected peering, '${back.link.name}'. Delete it first, then create both links again.`, 'remoteVnet');
};
/** Two links make a connection. The portal makes and deletes both at once. Cloud Shell works on one. */
export const peerAfter: Handler = ({ engine, res, path, params, op, via }) => {
  const far = nearNet(engine, params.remoteVnet, res.group), back = far && peersOf(engine, far).find((p) => p.net === res)?.link;
  if (op === 'delete') { if (back && via === 'cli') back.props.status = 'Disconnected'; else if (back) engine.removeChild(far, [back.name], via!); return; }
  const link = engine.child(res, path!)!, other = String(params.remoteName ?? '');
  delete link.props.remoteName;
  if (back) link.props.status = back.props.status = 'Connected';
  else if (other) engine.addChild(far!, 'peering', [], other, { remoteVnet: res.name, allowVnetAccess: params.allowVnetAccess }, via!);
};
/** Can a machine in this network reach one in the other network? */
export const checkPeer: Handler = ({ engine, res, params }) => {
  const far = nearNet(engine, params.remote, res.group);
  if (!far) throw new PortalError('Choose the other virtual network.', undefined, 'remote');
  const p = peersOf(engine, res).find((x) => x.net === far), back = p?.back ?? peersOf(engine, far).find((x) => x.net === res)?.link, state = (l?: { props: Record<string, unknown> }) => (l ? `${l.props.status}, traffic ${l.props.allowVnetAccess ? 'allowed' : 'blocked'}` : 'No link');
  const open = far === res || !!p?.open, shared = peersOf(engine, res).find((x) => x.net !== far && peersOf(engine, x.net).some((y) => y.net === far));
  const why = open ? 'Both links are connected, and both let traffic through. Security groups still apply.' : !p && !back ? `There's no peering between these two.${shared ? ` Both are peered with ${shared.net.name}, but peering isn't passed on.` : ''}` : !p || !back ? `Only one link exists. ${!p ? res.name : far.name} needs its own.` : p.link.props.status !== 'Connected' ? 'One of the two links was deleted. Delete the other one too, then create both again.' : 'The link is there, but one side blocks traffic to the remote network.';
  return { ok: open, title: open ? 'Reachable' : 'Not reachable', text: why, rows: [{ From: res.name, To: far.name, Link: state(p?.link) }, { From: far.name, To: res.name, Link: state(back) }], data: { reach: open, linked: !!p } };
};

/* ---------- public addresses on a network interface ---------- */
function attach(e: Engine, nic: ResourceState, name: string, group: string) {
  const ip = e.find('public-ip', name, group) ?? e.find('public-ip', name);
  if (!ip) throw new PortalError(`Public IP address '${name}' doesn't exist.`, 'InvalidResourceReference', 'publicIp');
  if (ip.location !== nic.location) throw new PortalError(`'${ip.name}' is in another region. Use the same region for both.`, undefined, 'publicIp');
  const user = e.usersOf(ip).find((u) => u.res !== nic);
  if (user) throw new PortalError(`'${ip.name}' is already used by ${user.label}.`, undefined, 'publicIp');
  nic.props.publicIp = ip.name;
  return { ok: true, title: 'Address attached', text: `${nic.name} now answers on 203.0.113.${ip.meta.host}.` };
}
export const nicSetIp: Handler = ({ engine, res, params }) => {
  const want = String(params.publicIp ?? ''), had = String(res.props.publicIp ?? '');
  if (want) return attach(engine, res, want, res.group);
  res.props.publicIp = '';
  return { ok: true, title: 'Address removed', text: had ? `${res.name} has no public address now. '${had}' still exists, and is still billed until you delete it.` : `${res.name} had no public address.` };
};
export const ipAssociate: Handler = ({ engine, res, params }) => {
  const nic = engine.find('network-interface', String(params.nic), res.group) ?? engine.find('network-interface', String(params.nic));
  if (!nic) throw new PortalError('Choose a network interface.', undefined, 'nic');
  engine.assertWrite(nic);
  if (nic.props.publicIp && !eq(String(nic.props.publicIp), res.name)) throw new PortalError(`${nic.name} already has the address '${nic.props.publicIp}'. Dissociate that one first.`, undefined, 'nic');
  return attach(engine, nic, res.name, res.group);
};
export const ipDissociate: Handler = ({ engine, res }) => {
  const user = engine.usersOf(res)[0];
  if (!user) throw new PortalError(`'${res.name}' isn't attached to anything.`);
  if (user.res.def !== 'network-interface') throw new PortalError(`'${res.name}' is used by ${user.label}. Change it there.`);
  engine.assertWrite(user.res); user.res.props.publicIp = '';
  return { ok: true, title: 'Address detached', text: `${user.res.name} has no public address now. '${res.name}' still exists, and is still billed until you delete it.` };
};
