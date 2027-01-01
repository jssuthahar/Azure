/** Follows the links between VMs, network interfaces, subnets and NSGs. Shared by the network and VM handlers. */
import { PortalError, type Engine } from './engine';
import { cidr, evaluate, ipNum, ipText, type Flow, type Rule } from './net';
import type { Props, ResourceState } from './store';

const near = (e: Engine, def: string, name: unknown, group: string) => (name ? e.find(def, String(name), group) ?? e.find(def, String(name)) : undefined);
export const nicOf = (e: Engine, vm: ResourceState) => near(e, 'network-interface', vm.props.nic, vm.group);
export const vnetOf = (e: Engine, nic: ResourceState) => near(e, 'virtual-network', nic.props.vnet, nic.group);
export const subnetOf = (e: Engine, nic: ResourceState) => { const v = vnetOf(e, nic); return v && e.child(v, [String(nic.props.subnet)]); };
export const publicIpOf = (e: Engine, nic: ResourceState) => near(e, 'public-ip', nic.props.publicIp, nic.group);
export const publicAddress = (p?: ResourceState) => (p ? `203.0.113.${p.meta.host}` : 'None');
/** The private address of a network interface. */
export const addressOf = (e: Engine, nic: ResourceState) => { const c = cidr(String(subnetOf(e, nic)?.props.prefix ?? '')); return c ? ipText(c.base + (nic.meta.host ?? 4)) : 'None'; };

/** Traffic meets the subnet's NSG first on the way in. */
export const nsgsFor = (e: Engine, nic: ResourceState) => {
  const v = vnetOf(e, nic), s = subnetOf(e, nic), out: { at: string; nsg: ResourceState }[] = [], a = v && near(e, 'network-security-group', s?.props.nsg, v.group), b = near(e, 'network-security-group', nic.props.nsg, nic.group);
  if (a) out.push({ at: `Subnet ${s!.name}`, nsg: a });
  if (b) out.push({ at: `Network interface ${nic.name}`, nsg: b });
  return out;
};
/** The networks a network is peered with. `open`: both links are connected and both let traffic through. */
export const peersOf = (e: Engine, net: ResourceState) => net.children.filter((c) => c.def === 'peering').flatMap((link) => {
  const far = near(e, 'virtual-network', link.props.remoteVnet, net.group), back = far?.children.find((c) => c.def === 'peering' && near(e, 'virtual-network', c.props.remoteVnet, far.group) === net);
  return far ? [{ net: far, link, back, open: !!back && link.props.status === 'Connected' && link.props.allowVnetAccess === true && back.props.allowVnetAccess === true }] : [];
});
/** The VirtualNetwork tag covers peered networks too. */
export function judge(e: Engine, nsg: ResourceState, f: Flow) {
  const d = e.childDef(e.def(nsg.def), 'rule'), rule = (name: string, p: Props) => ({ ...p, name, priority: Number(p.priority) } as unknown as Rule);
  const users = e.usersOf(nsg).map((u) => u.res), nets = users.flatMap((u) => (u.def === 'virtual-network' ? [u] : vnetOf(e, u) ?? []));
  return evaluate([...nsg.children.map((c) => rule(c.name, c.props)), ...d.builtIn.map((c) => rule(c.name, c.props))], f, nets.flatMap((n) => [n, ...peersOf(e, n).filter((p) => p.open).map((p) => p.net)]).map((n) => String(n.props.addressPrefix)));
}
/** Reads the test form. */
export function flowFrom(p: Props, local = ''): Flow {
  const remote = String(p.source ?? '').trim(), port = Number(p.port);
  if (ipNum(remote) === null) throw new PortalError('Enter one IP address, such as 203.0.113.200.', undefined, 'source');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new PortalError('Enter a port from 1 to 65535.', undefined, 'port');
  return { direction: p.direction === 'Outbound' ? 'Outbound' : 'Inbound', protocol: String(p.protocol ?? 'Tcp'), port, remote, local };
}
