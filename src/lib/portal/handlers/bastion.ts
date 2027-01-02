/** Special behaviour for Azure Bastion: its own subnet, and which VMs it can reach. */
import { eq, type Handler, type Result } from '../engine';
import { cidr, ipText } from '../net';
import { addressOf, judge, nicOf, nsgsFor, peersOf, publicIpOf, vnetOf } from '../topology';
import { nicCheck } from './network';

const SUBNET = 'AzureBastionSubnet';
const no = (text: string, field: string): Result => ({ ok: false, title: 'Not allowed', text, data: { field } });
const netOf: (c: Parameters<Handler>[0]) => ReturnType<typeof c.engine.find> = ({ engine: e, res, params }) => e.find('virtual-network', String(params.vnet), res.group) ?? e.find('virtual-network', String(params.vnet));

export const check: Handler = (c) => {
  const net = netOf(c); if (!net) return;
  const sub = net.children.find((x) => x.def === 'subnet' && x.name === SUBNET), bits = cidr(String(sub?.props.prefix ?? ''))?.bits ?? 99;
  if (!sub) return no(`${net.name} has no subnet named ${SUBNET}. Add one first, /26 or larger, with exactly this name.`, 'vnet');
  if (bits > 26) return no(`${SUBNET} is /${bits}. Bastion needs /26 or larger, and a smaller number after the slash means a larger subnet.`, 'vnet');
  const other = c.engine.list('bastion-host').find((b) => b !== c.res && !eq(b.name, c.res.name) && netOf({ ...c, res: b, params: b.props }) === net);
  if (other) return no(`${net.name} already has a Bastion, ${other.name}.`, 'vnet');
  return nicCheck(c);
};
export const facts: Handler = ({ res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Connects to', value: `VMs in ${res.props.vnet} and in networks peered with it` }] });

export const connect: Handler = ({ engine: e, res, params }) => {
  const vm = e.find('virtual-machine', String(params.vm ?? ''), res.group) ?? e.find('virtual-machine', String(params.vm ?? '')), fail = (text: string, why: string): Result => ({ ok: false, title: 'Could not connect', text, data: { connected: false, publicIp: false, why } });
  if (!vm) return fail(`There is no VM named '${params.vm ?? ''}'.`, 'Choose a VM that exists.');
  const nic = nicOf(e, vm), mine = netOf({ engine: e, res, params: res.props }), net = nic && vnetOf(e, nic);
  if (!nic || !net || !mine) return fail(`${vm.name} has no network.`, 'A VM needs a network interface.');
  if (net !== mine && !peersOf(e, mine).some((p) => p.net === net && p.open)) return fail(`${vm.name} is in another network, ${net.name}.`, `Bastion reaches ${mine.name} and the networks peered with it.`);
  if (vm.state !== 'running') return fail(`${vm.name} isn't running.`, 'Start the VM first.');
  const port = /win/i.test(String(vm.props.image)) ? 3389 : 22, from = cidr(String(mine.children.find((s) => s.name === SUBNET)?.props.prefix ?? '')), ip = addressOf(e, nic);
  for (const g of nsgsFor(e, nic)) {
    const v = judge(e, g.nsg, { direction: 'Inbound', protocol: 'Tcp', port, remote: from ? ipText(from.base + 4) : '10.0.0.4', local: ip });
    if (v.access !== 'Allow') return fail(`${g.nsg.name} blocks port ${port}.`, `The rule ${v.rule} stops traffic from ${SUBNET}.`);
  }
  const open = !!publicIpOf(e, nic);
  return { ok: true, title: 'Connected', text: `A session to ${vm.name} opened at ${ip}, port ${port}.`, data: { connected: true, publicIp: open, why: open ? 'It works, but the VM still has a public IP address that it no longer needs.' : 'The VM has no public IP address. Only Bastion can be reached from the internet.' } };
};
/** For labs: does a network have a subnet Bastion accepts, and is the misnamed one gone? */
export const subnets: Handler = ({ res }) => { const s = res.children.filter((c) => c.def === 'subnet'), good = s.find((c) => c.name === SUBNET); return { ok: !!good && (cidr(String(good.props.prefix))?.bits ?? 99) <= 26, title: '', text: '', data: { old: s.some((c) => c.name !== SUBNET && /bastion/i.test(c.name)) } }; };
