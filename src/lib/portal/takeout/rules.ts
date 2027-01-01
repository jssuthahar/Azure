/**
 * What a service needs beyond its JSON when it leaves the simulator for real Azure: safety limits, warnings and
 * the few values the simulator keeps in another form. A resource names its rule in "takeout": { "rule": "…" }.
 */
import type { Engine, Result } from '../engine';
import type { ChildState, ResourceState } from '../store';
import { Raw, put, q, show, type Tree, type Value } from '../bicep';
import { cidr, contains, isPrivate } from '../net';
import { nicOf, publicAddress, publicIpOf } from '../topology';

export type WarningKind = 'cost' | 'public' | 'ports' | 'names' | 'changed';
export interface Ctx {
  e: Engine; r: ResourceState;
  warn: (kind: WarningKind, text: string) => void;
  /** Something of this resource that the export leaves out. */
  leave: (what: string, why: string) => void;
  /** The design needs the learner's own SSH key, or has a rule that waits for their address. */
  need: { key: boolean; address: boolean; /** VM user names, each one a parameter. */ users: string[] };
  /** A line for the README: what to try, and what the simulator answers. */
  test: (run: string, expect: string) => void;
  exported: (r: ResourceState) => boolean;
}
export interface Rule {
  /** Why this one can't be exported. */
  skip?: (e: Engine, r: ResourceState) => string | undefined;
  review?: (c: Ctx) => void;
  edit?: (c: Ctx, t: Tree) => void;
  editItem?: (r: ResourceState, item: ChildState, t: Tree) => void;
  /** Fields without a Bicep path that this rule takes care of. */
  handles?: string[];
}

const words = (v: unknown) => String(v ?? '').split(/[\s,]+/).filter(Boolean);
/** Everyone, or close to it: a public range of 65,536 addresses or more. */
export const wide = (source: unknown) => words(source).some((x) => {
  if (/^(\*|internet|any)$/i.test(x)) return true;
  const c = cidr(x); return !!c && c.bits <= 16 && !['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'].some((p) => contains(p, x));
});
const covers = (ports: unknown, port: number) => words(ports).some((x) => { if (x === '*') return true; const [a, b = a] = x.split('-').map(Number); return port >= a && port <= b; });
/** The Bicep parameter that holds a VM's user name. */
export const userParam = (i: number) => `adminUsername${i ? i + 1 : ''}`;
/** Ports that give control of a machine: SSH and RDP. */
const ADMIN = [22, 3389];
const open = (c: ResourceState['children'][number]) => c.props.direction === 'Inbound' && c.props.access === 'Allow' && c.props.protocol !== 'Icmp' && wide(c.props.source);
const limited = (c: ResourceState['children'][number]) => open(c) && ADMIN.some((p) => covers(c.props.port, p));

/** One address or a small public range. Returns what's wrong with it, or ''. */
export function addressProblem(v: string): string {
  const s = v.trim(); if (!s) return '';
  const c = cidr(s.includes('/') ? s : `${s}/32`), ip = s.split('/')[0];
  if (!c) return 'Enter an IPv4 address, such as 203.0.113.25, or a range such as 203.0.113.0/24.';
  if (c.bits < 24) return 'That range is too big. Use one address, or /24 or smaller.';
  if (isPrivate(ip) || /^(0|127|169\.254|22[4-9]|23\d|24\d|25[0-5])(\.|$)/.test(ip)) return 'That address only works inside a private network. Use your public address.';
  return '';
}

export const RULES: Record<string, Rule> = {
  storage: {
    // Azure refuses an open container on an account that blocks anonymous access.
    editItem: (r, _, t) => { if (r.props.allowBlobAnonymous !== true) put(t, 'properties.publicAccess', 'None'); },
    review: ({ r, warn, leave, test }) => {
      warn('names', `${r.name} must be unique in all of Azure, so the export adds 13 letters and numbers to it.`);
      warn('cost', `${r.name}: you pay for stored data and for operations.${/GRS|GZRS/.test(String(r.props.redundancy)) ? ' It keeps a second copy in another region, which costs more.' : ''}`);
      const pub = r.children.filter((c) => c.def === 'container' && c.props.access !== 'off').map((c) => c.name);
      if (r.props.allowBlobAnonymous === true) warn('public', pub.length ? `Anyone on the internet can read blobs in ${pub.join(', ')} (${r.name}). Put nothing private there.` : `${r.name} allows anonymous access. No container uses it yet, so think about turning it off.`);
      else if (pub.length) leave(`Anonymous access on ${pub.join(', ')} (${r.name})`, 'The account blocks anonymous access, and Azure then refuses it on a container. They are exported as private.');
      if (r.props.secureTransfer === false) warn('public', `${r.name} accepts plain HTTP, which others can read on the way. Turn on secure transfer.`);
      if (r.children.some((c) => c.def === 'container')) test('az storage container-rm list --storage-account <storage account name> --query "[].name" -o tsv', `The containers of ${r.name}: ${r.children.filter((c) => c.def === 'container').map((c) => c.name).join(', ')}`);
    },
  },
  network: { review: ({ r, test }) => { if (r.children.some((c) => c.def === 'subnet')) test(`az network vnet subnet list -g <resource group> --vnet-name ${r.name} --query "[].name" -o tsv`, `The subnets of ${r.name}: ${r.children.filter((c) => c.def === 'subnet').map((c) => c.name).join(', ')}`); } },
  nsg: {
    review: ({ e, r, warn, need }) => {
      if (!e.usersOf(r).length) warn('ports', `${r.name} isn't attached to a subnet or network interface, so it protects nothing.`);
      for (const c of r.children.filter(open)) {
        const list = words(c.props.port), every = list.includes('*'), many = list.length > 1 || list[0].includes('-'), ports = every ? 'every port' : `port${many ? 's' : ''} ${list.join(', ')}`;
        if (limited(c)) {
          need.address = true;
          const more = !/^(22|3389)$/.test(list.join());
          warn('ports', `${r.name}, rule ${c.name}: it opens ${ports} to everyone. The export closes it, and opens it only to an address you allow.${more ? ' If everyone needs one of these ports, such as 80, give that port a rule of its own.' : ''}`);
        } else warn('ports', `${r.name}, rule ${c.name}: ${ports} ${many ? 'are' : 'is'} open to everyone.${list.every((x) => x === '80' || x === '443') ? ' That is normal for a public website.' : ''}`);
      }
    },
    edit: ({ r }, t) => {
      const rules = (t.properties as Tree | undefined)?.securityRules as Tree[] | undefined, list = r.children.filter((c) => c.def === 'rule');
      if (!rules || !list.some(limited)) return;
      const some = (on: boolean) => rules.filter((_, i) => limited(list[i]) === on), mine = some(true);
      for (const x of mine) { const p = x.properties as Tree; delete p.sourceAddressPrefixes; p.sourceAddressPrefix = new Raw('adminAddress'); }
      // Nobody gets in until the learner names an address: without one, the rule isn't created.
      put(t, 'properties.securityRules', new Raw((pad) => `concat(${show(some(false), pad)}, empty(adminAddress) ? [] : ${show(mine, pad)})`));
    },
  },
  vm: {
    handles: ['webServer'],
    skip: (_, r) => (/^Win/.test(String(r.props.image)) ? 'A Windows VM needs a password, and this export uses SSH keys only.' : undefined),
    review: ({ e, r, warn, need, test, exported }) => {
      need.key = true; if (!need.users.includes(String(r.props.adminUsername))) need.users.push(String(r.props.adminUsername));
      const nic = nicOf(e, r), ip = nic && publicIpOf(e, nic), pip = ip && exported(ip) ? ip : undefined, web = String(r.props.webServer ?? '');
      warn('cost', `${r.name} (${r.props.size}) costs money for every hour it runs, and its disk costs money until you delete it.`);
      if (r.state !== 'running') warn('changed', `${r.name} is stopped here. Azure starts a new VM, so it runs and costs money.`);
      if (r.meta.webOff && web) warn('changed', `${web} is stopped on ${r.name} here. In Azure it starts with the VM.`);
      if (!pip) warn('changed', `${r.name} has no public IP address here. In Azure you can't reach it from your computer, and it has no way out to the internet by default${web ? `, so ${web} won't install` : ''}.`);
      if (!pip || r.state !== 'running' || r.meta.webOff) return;
      const seen = e.handler('vm.browse')({ engine: e, res: r, params: { url: `http://${publicAddress(pip)}` } }) as Result;
      test(`curl -m 10 http://<address of ${pip.name}>`, seen.ok ? `The start page of ${web}: "${seen.data!.page}". A new VM can need a few minutes to install it.` : seen.title === 'Connection refused' ? 'Connection refused. The network lets you in, but no web server runs on the VM.' : 'Connection timed out. No rule lets port 80 in.');
      test(`ssh ${r.props.adminUsername}@<address of ${pip.name}>`, 'You are signed in, if you allowed your address and a rule opens port 22. Without that it times out.');
    },
    edit: ({ r, need }, t) => {
      const user = userParam(need.users.indexOf(String(r.props.adminUsername))), web = String(r.props.webServer ?? '');
      put(t, 'properties.osProfile.linuxConfiguration.ssh.publicKeys[]', { path: new Raw(`'/home/\${${user}}/.ssh/authorized_keys'`), keyData: new Raw('sshPublicKey') } as Value);
      put(t, 'properties.osProfile.adminUsername', new Raw(user));
      if (web) put(t, 'properties.osProfile.customData', new Raw(`base64(${q(`#cloud-config\npackage_update: true\npackages:\n  - ${web}\n`)})`));
    },
  },
  publicIp: { review: ({ e, r, warn, exported }) => warn('cost', `${r.name} costs money while it exists${e.usersOf(r).some((u) => exported(u.res)) ? '' : ', and nothing in this export uses it'}.`) },
  disk: { review: ({ r, warn }) => { warn('cost', `${r.name} costs money until you delete it.`); warn('changed', `${r.name} is exported as a new, empty disk.`); } },
};
