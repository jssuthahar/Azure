/**
 * Practice portal unit tests: schema, name rules, locks, cost, portal/CLI parity and every lab.
 * No build and no browser:  npm run check:portal
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Engine, PortalError, type Handler } from '../../src/lib/portal/engine';
import { Shell } from '../../src/lib/portal/cli';
import { emptyState, parseState } from '../../src/lib/portal/store';
import { taskStates } from '../../src/lib/portal/checks';
import { bicepFor } from '../../src/lib/portal/bicep';
import { readPortalData } from '../../src/lib/portal/registry.server';
import { resourceSchema } from '../../src/lib/portal/schema';
import { pack, readPacked, rebuild } from '../../src/lib/portal/share';
import * as storage from '../../src/lib/portal/handlers/storage';
import * as network from '../../src/lib/portal/handlers/network';
import * as vm from '../../src/lib/portal/handlers/vm';
import { cidr, contains, evaluate, inCidr, overlaps, validAddress, validPorts, type Rule } from '../../src/lib/portal/net';

const { resources, labs } = readPortalData();
const handlers = new Map<string, Handler>(Object.entries({ storage, network, vm }).flatMap(([p, m]) => Object.entries(m).map(([k, h]) => [`${p}.${k}`, h as Handler] as const)));
const fresh = () => { const e = new Engine(new Map(resources.map((d) => [d.id, d])), handlers, emptyState()); return { e, sh: new Shell(e) }; };
const code = (fn: () => unknown) => { try { fn(); } catch (x) { return (x as PortalError).code; } return 'no error'; };
const ok = (sh: Shell, line: string) => { const r = sh.run(line); assert.equal(r.error, undefined, `${line}\n${r.error}`); return r.out ?? ''; };
const SA = 'storage-account', RG = 'resource-group';
const withAccount = (props = {}) => { const x = fresh(); x.e.create({ def: RG, name: 'rg1', location: 'eastus' }, 'portal'); const r = x.e.create({ def: SA, name: 'stone01', group: 'rg1', location: 'eastus', props }, 'portal'); return { ...x, r, g: x.e.needGroup('rg1') }; };

test('schema rejects mistakes', () => {
  const good = JSON.parse(JSON.stringify(resources.find((r) => r.id === SA)));
  assert.ok(resourceSchema.safeParse(good).success);
  for (const bad of [{ ...good, nameRule: '[' }, { ...good, nameScope: 'planet' }, { ...good, colour: 'blue' }, { ...good, sourceUrl: ['https://example.com/'] }]) assert.equal(resourceSchema.safeParse(bad).success, false);
});
test('every handler named in JSON exists', () => {
  for (const r of resources) for (const h of [...[...r.actions, ...r.tests].map((x) => x.handler), ...Object.values(r.hooks), ...r.children.flatMap((c) => c.guard ?? [])]) assert.ok(handlers.has(h), h);
});
test('name rules', () => {
  const { e } = withAccount();
  for (const n of ['ab', 'My-Storage', 'a'.repeat(25), 'st_one']) assert.equal(e.nameProblem(SA, n)?.code, 'AccountNameInvalid', n);
  assert.equal(e.nameProblem(SA, 'stgood01'), null);
  assert.equal(e.nameProblem(SA, 'contoso')?.code, 'StorageAccountAlreadyTaken');
  assert.equal(e.nameProblem(SA, 'stone01', 'other')?.code, 'StorageAccountAlreadyTaken', 'global: taken from any group');
  assert.equal(e.nameProblem(RG, 'rg.')?.code, 'InvalidResourceGroupName');
  assert.equal(e.nameProblem(RG, 'RG1')?.code, 'Conflict', 'names ignore case');
});
test('a resource needs a resource group that exists', () => {
  assert.equal(code(() => fresh().e.create({ def: SA, name: 'stgood01', group: 'nope', location: 'eastus' }, 'portal')), 'ResourceGroupNotFound');
});
test('delete lock blocks delete only', () => {
  const { e, r } = withAccount();
  e.addLock(r, { name: 'keep', level: 'CanNotDelete' }, 'portal');
  e.update(r, { accessTier: 'Cool' }, 'portal');
  assert.equal(code(() => e.remove(r, 'portal')), 'ScopeLocked');
  e.removeLock(r, 'keep', 'portal'); e.remove(r, 'portal');
  assert.equal(e.list(SA).length, 0);
});
test('ReadOnly lock on the group is inherited: no change, create, delete or key listing', () => {
  const { e, r, g } = withAccount();
  e.addLock(g, { name: 'freeze', level: 'ReadOnly' }, 'portal');
  assert.equal(e.locksOn(r)[0].inherited, true);
  const keys = e.def(SA).actions.find((a) => a.id === 'list-keys')!;
  for (const fn of [() => e.update(r, { accessTier: 'Cool' }, 'portal'), () => e.remove(r, 'portal'), () => e.setTags(r, { a: 'b' }, 'portal'), () => e.runAction(r, keys, {}, 'portal'),
    () => e.addChild(r, 'container', [], 'images', {}, 'portal'), () => e.create({ def: SA, name: 'sttwo02', group: 'rg1', location: 'eastus' }, 'portal')]) assert.equal(code(fn), 'ScopeLocked');
  assert.equal(r.props.accessTier, 'Hot');
});
test('locks do not protect blob data', () => {
  const { e, r } = withAccount();
  e.addChild(r, 'container', [], 'images', {}, 'portal');
  e.addLock(r, { name: 'freeze', level: 'ReadOnly' }, 'portal');
  e.addChild(r, 'blob', ['images'], 'a.png', {}, 'portal'); e.removeChild(r, ['images', 'a.png'], 'portal');
});
test('one locked resource stops its group being deleted; otherwise everything goes', () => {
  const { e, r, g } = withAccount();
  e.addLock(r, { name: 'keep', level: 'CanNotDelete' }, 'portal');
  assert.equal(code(() => e.remove(g, 'portal')), 'ScopeLocked');
  assert.equal(e.state.resources.length, 2);
  e.removeLock(r, 'keep', 'portal'); e.remove(g, 'portal');
  assert.equal(e.state.resources.length, 0);
});
test('role assignments are inherited and a lock stops their removal', () => {
  const { e, r, g } = withAccount();
  e.addRole(g, 'asha@practice.example', 'Reader', 'portal');
  assert.ok(e.rolesOn(r).some((x) => x.role === 'Reader' && x.inherited));
  e.addLock(g, { name: 'keep', level: 'CanNotDelete' }, 'portal');
  assert.equal(code(() => e.removeRole(g, 'asha@practice.example', 'Reader', 'portal')), 'ScopeLocked');
});
test('redundancy: LRS to GRS works, LRS to ZRS needs a conversion', () => {
  const { e, r } = withAccount({ redundancy: 'Standard_LRS' });
  e.update(r, { redundancy: 'Standard_GRS' }, 'portal');
  assert.throws(() => e.update(r, { redundancy: 'Standard_ZRS' }, 'portal'), /conversion/);
  assert.equal(r.props.redundancy, 'Standard_GRS');
});
test('blob URL: each switch gives its own answer', () => {
  const { e, r } = withAccount();
  const t = e.def(SA).tests[0], open = () => e.runTest(t, r, { url: 'https://stone01.blob.core.windows.net/images/logo.png' });
  assert.equal(open().code, 'PublicAccessNotPermitted');
  assert.equal(code(() => e.addChild(r, 'container', [], 'images', { access: 'blob' }, 'portal')), 'PublicAccessNotPermitted');
  e.update(r, { allowBlobAnonymous: true }, 'portal'); e.addChild(r, 'container', [], 'images', {}, 'portal');
  assert.equal(open().code, 'ResourceNotFound', 'private container');
  e.updateChild(r, ['images'], { access: 'blob' }, 'portal'); assert.equal(open().code, 'BlobNotFound');
  e.addChild(r, 'blob', ['images'], 'logo.png', {}, 'portal'); assert.equal(open().ok, true);
  e.update(r, { publicNetwork: 'Disabled' }, 'portal'); assert.equal(open().code, 'AuthorizationFailure');
});
test('cost follows the options', () => {
  const { e, r } = withAccount({ redundancy: 'Standard_LRS' }), lrs = e.total();
  assert.ok(lrs > 0); e.update(r, { redundancy: 'Standard_GRS' }, 'portal'); assert.equal(e.total(), lrs * 2);
});
test('portal and Cloud Shell share one state', () => {
  const { e, sh, r } = withAccount();
  assert.match(ok(sh, 'az storage account list -o table'), /stone01/);
  ok(sh, 'az storage account create -n stcli0001 -g rg1 --sku standard_lrs --tags env=dev');
  assert.equal(e.need(SA, 'stcli0001').props.redundancy, 'Standard_LRS');
  e.remove(r, 'portal');
  assert.doesNotMatch(ok(sh, 'az resource list'), /stone01/);
  assert.match(sh.run('az storage account show -n stone01 -g rg1').error!, /ResourceNotFound/);
});
for (const d of resources) test(`${d.id}: create, use and delete by CLI`, () => {
  const { e, sh } = fresh(), scope = d.nameScope === 'subscription', at = scope ? '-l eastus' : '-g rgx';
  if (!scope) ok(sh, 'az group create -n rgx -l eastus');
  ok(sh, 'az group create -n rgy -l eastus'); ok(sh, 'az network vnet create -n vnet-x -g rgy --subnet-name web --subnet-prefixes 10.0.1.0/24');
  const needed = (fields: typeof d.tabs[0]['fields']) => fields.filter((f) => f.cli && (f.cliRequired || (f.required && f.default === undefined))).map((f) => ` ${f.cli} ${f.child ? 'web' : f.ref ? 'vnet-x' : f.options?.at(-1)!.value ?? f.validation?.max}`).join('');
  ok(sh, `az ${d.cliGroup} create -n ${d.nameExample} ${at}${needed(d.tabs.flatMap((t) => t.fields))}`);
  const g = scope ? '' : ' -g rgx';
  ok(sh, `az ${d.cliGroup} show -n ${d.nameExample}${g} -o json`); ok(sh, `az ${d.cliGroup} update -n ${d.nameExample}${g} --tags a=b`);
  for (const a of d.actions) if (a.cli) { const r = e.need(d.id, d.nameExample!); if (!e.canRun(r, a)) r.state = d.states!.changes.find((c) => c.action === a.id)!.from[0]; ok(sh, `az ${d.cliGroup} ${a.cli} -n ${d.nameExample}${g}${needed(a.fields)}`); }
  const q = sh.run(`az ${d.cliGroup} delete -n ${d.nameExample}${g}`);
  assert.equal(!!q.confirm, d.cliConfirm, 'asks first'); if (q.confirm) { assert.ok(e.find(d.id, d.nameExample!)); q.confirm.then(); } else assert.equal(q.error, undefined);
  assert.equal(e.find(d.id, d.nameExample!), undefined);
});
test('CLI never fakes success', () => {
  const { e, sh } = withAccount(), before = JSON.stringify(e.state.resources);
  for (const l of ['az webapp create -n x -g rg1', 'az vm create -n x -g rg1 --image Win2022', 'az vm create -n x -g rg1 --image Ubuntu2404 --admin-password x', 'az vm create -n x -g rg1', 'az storage account create -n stnew001 -g rg1 --enable-sftp true', 'az storage account create -n stnew001', 'az storage account update -n stone01 -g rg1 --sku Nope', 'az storage account failover -n stone01', 'az group list | grep x', 'rm -rf /'])
    assert.ok(sh.run(l).error, l);
  assert.equal(JSON.stringify(e.state.resources), before);
  assert.match(sh.run('az webapp create -n x').error!, /supported in this simulator/);
});
test('every command has help and Tab completes', () => {
  const { sh } = withAccount();
  assert.match(ok(sh, 'az --help'), /storage/); assert.match(ok(sh, 'az storage account create --help'), /--sku/);
  assert.deepEqual(sh.complete('az sto'), ['storage']); assert.ok(sh.complete('az storage account ').includes('keys')); assert.deepEqual(sh.complete('az storage account show -g r'), ['rg1']);
});
test('saved state: missing, corrupt and old data', () => {
  const ids = resources.map((r) => r.id), { e } = withAccount();
  assert.equal(parseState(null, ids).recovered, false);
  assert.equal(parseState(JSON.stringify(e.state), ids).state.resources.length, 2);
  for (const bad of ['{oops', '[]', '{"version":0}', JSON.stringify({ ...e.state, resources: [{ def: 'x' }] })]) { const r = parseState(bad, ids); assert.equal(r.recovered, true); assert.equal(r.state.resources.length, 0); }
});
test('Bicep export uses the real type and property names', () => {
  const { e, r, g } = withAccount();
  assert.match(bicepFor(e, r), /'Microsoft\.Storage\/storageAccounts@\d{4}-\d\d-\d\d' = \{[\s\S]*allowBlobPublicAccess: false/);
  assert.equal(bicepFor(e, g), bicepFor(e, r));
});
for (const lab of labs) test(`lab ${lab.id}: fails at the start, passes after the solution`, () => {
  const { e, sh } = fresh();
  for (const c of lab.startState) ok(sh, c);
  assert.ok(taskStates(e, lab).some((x) => !x), 'already solved at the start');
  assert.ok(taskStates(e, lab).every((x) => !x), 'a task passes at the start');
  lab.tasks.forEach((t, i) => { if (t.cli) { assert.equal(taskStates(e, lab)[i], false, `task ${i + 1} passes before it is done`); ok(sh, t.cli); } assert.ok(taskStates(e, lab)[i], `task ${i + 1}`); });
  assert.ok(taskStates(e, lab).every(Boolean));
});

test('every help entry points to a real section', () => {
  for (const r of resources) for (const h of r.help) if (h.section) assert.ok(['locks', 'settings', 'overview', ...r.children.map((c) => c.id)].includes(h.section), `${r.id} ${h.code}`);
});
test('a shared setup comes back the same, and bad links are refused', async () => {
  const { e, r, g } = withAccount({ allowBlobAnonymous: true });
  e.addChild(r, 'container', [], 'images', { access: 'blob' }, 'portal'); e.addChild(r, 'blob', ['images'], 'logo.png', {}, 'portal');
  e.setTags(r, { env: 'dev' }, 'portal'); e.addLock(g, { name: 'freeze', level: 'ReadOnly' }, 'portal');
  const open = async (link: string) => rebuild(await readPacked(link), e.defs, e.handlers), link = await pack(e.state, 'Week 3');
  const back = await open(link), plain = (s: typeof e.state) => JSON.stringify(s.resources, (k, v) => (k === 'created' ? 0 : v));
  assert.equal(back.title, 'Week 3'); assert.equal(plain(back.state), plain(e.state)); assert.match(link, /^[\w-]+$/);
  for (const bad of ['', 'nope', link.slice(0, -9), 'A'.repeat(20000)]) await assert.rejects(open(bad), PortalError);
  for (const x of [{ d: 'nope', n: 'a', l: 'eastus' }, { d: RG, n: '<img src=x>', l: 'eastus' }, { d: SA, n: 'stgood01', g: 'missing', l: 'eastus' }, { d: RG, n: 5, l: 'eastus' }])
    assert.throws(() => rebuild({ v: 1, t: '', r: [x] } as never, e.defs, e.handlers), PortalError);
});

/* ---------- network rules ---------- */
const R = (name: string, priority: number, access: string, source = '*', port = '*', protocol = '*', destination = '*', direction = 'Inbound'): Rule => ({ name, priority, direction, access, protocol, source, sourcePort: '*', destination, port });
const NSG = 'network-security-group', VM = 'virtual-machine', VNET = 'virtual-network', NET = '203.0.113.200';
const base = resources.find((r) => r.id === NSG)!.children[0].builtIn.map((b) => ({ name: b.name, ...b.props }) as unknown as Rule);
const inbound = (rules: Rule[], remote: string, port: number, protocol = 'Tcp', direction: 'Inbound' | 'Outbound' = 'Inbound') => { const v = evaluate([...rules, ...base], { direction, protocol, port, remote, local: '10.0.1.4' }, ['10.0.0.0/16']); return `${v.access} ${v.rule}`; };
test('NSG rules: first match wins, default rules included', () => {
  const allow = R('web', 300, 'Allow', '*', '443', 'Tcp'), cases: [string, string][] = [
    [inbound([], NET, 443), 'Deny DenyAllInBound'], [inbound([], '10.0.2.9', 443), 'Allow AllowVnetInBound'], [inbound([], '168.63.129.16', 80), 'Allow AllowAzureLoadBalancerInBound'],
    [inbound([], NET, 443, 'Tcp', 'Outbound'), 'Allow AllowInternetOutBound'], [inbound([], '10.0.2.9', 22, 'Tcp', 'Outbound'), 'Allow AllowVnetOutBound'], [inbound([], '192.168.5.5', 22, 'Tcp', 'Outbound'), 'Deny DenyAllOutBound'],
    [inbound([allow], NET, 443), 'Allow web'], [inbound([allow], NET, 80), 'Deny DenyAllInBound'], [inbound([allow], NET, 443, 'Udp'), 'Deny DenyAllInBound'],
    [inbound([allow, R('block', 150, 'Deny', 'Internet')], NET, 443), 'Deny block'], [inbound([allow, R('block', 400, 'Deny', 'Internet')], NET, 443), 'Allow web'],
    [inbound([R('office', 200, 'Allow', '198.51.100.0/24', '22')], '198.51.100.20', 22), 'Allow office'], [inbound([R('office', 200, 'Allow', '198.51.100.0/24', '22')], NET, 22), 'Deny DenyAllInBound'],
    [inbound([R('range', 200, 'Allow', '*', '80,8000-8080')], NET, 8040), 'Allow range'], [inbound([R('other', 200, 'Allow', '*', '*', '*', '10.0.9.0/24')], NET, 443), 'Deny DenyAllInBound'],
    [inbound([R('out', 100, 'Deny', '*', '*', '*', '*', 'Outbound')], '10.0.2.9', 443), 'Allow AllowVnetInBound'],
  ];
  cases.forEach(([got, want], i) => assert.equal(got, want, `case ${i + 1}`));
});
test('addresses, ranges and ports', () => {
  assert.equal(cidr('10.0.1.5/24'), null); assert.equal(cidr('10.0.0.0'), null); assert.equal(cidr('10.0.0.0/33'), null); assert.equal(cidr('10.0.0.0/16')!.size, 65536);
  assert.ok(inCidr('10.0.1.9', '10.0.1.0/24')); assert.ok(!inCidr('10.0.2.9', '10.0.1.0/24')); assert.ok(contains('10.0.0.0/16', '10.0.9.0/24')); assert.ok(!contains('10.0.0.0/16', '10.1.0.0/24'));
  assert.ok(overlaps('10.0.0.0/23', '10.0.1.0/24')); assert.ok(!overlaps('10.0.0.0/24', '10.0.1.0/24'));
  assert.ok(validAddress('10.0.0.0/8, 1.2.3.4')); assert.ok(!validAddress('everyone')); assert.ok(validPorts('80 443')); for (const p of ['', '70000', '90-80', 'http']) assert.ok(!validPorts(p), p);
});
const withVm = (extra = '') => { const x = fresh(); ok(x.sh, 'az group create -n rg1 -l eastus'); ok(x.sh, `az vm create -n vm1 -g rg1 --image Ubuntu2404 --size Standard_B2ls_v2 --generate-ssh-keys${extra}`); return { ...x, v: x.e.need(VM, 'vm1') }; };
const reach = (e: Engine, v: ReturnType<Engine['need']>, port: number, source = NET) => e.runTest(e.def(VM).tests[0], v, { source, port, protocol: 'Tcp' });
test('NSG guard: priority clash, bad values, default names', () => {
  const { e } = withVm(), g = e.need(NSG, 'vm1NSG'), add = (n: string, p = {}) => () => e.addChild(g, 'rule', [], n, { priority: 200, port: '80', ...p }, 'portal');
  add('a')(); assert.throws(add('b'), /same Priority and Direction/); add('c', { direction: 'Outbound' })();
  assert.throws(add('d', { priority: 99 }), /100 to 4096/); assert.throws(add('e', { priority: 201, source: 'office' }), /Source/); assert.throws(add('f', { priority: 201, port: '99999' }), /port/); assert.throws(add('DenyAllInBound', { priority: 201 }), /default/);
  e.updateChild(g, ['a'], { priority: 250 }, 'portal'); assert.throws(() => e.updateChild(g, ['a'], { priority: 1000 }, 'portal'), /conflicts/);
});
test('subnets stay inside the network, never overlap, and are protected while in use', () => {
  const { e } = withVm(), n = e.need(VNET, 'vm1VNET'), add = (name: string, prefix: string) => () => e.addChild(n, 'subnet', [], name, { prefix }, 'portal');
  assert.throws(add('x', '10.1.0.0/24'), /isn't inside/); assert.throws(add('x', '10.0.0.0/25'), /overlaps/); assert.throws(add('x', '10.0.5.1/24'), /range/); add('x', '10.0.5.0/24')(); e.removeChild(n, ['x'], 'portal');
  assert.equal(code(() => e.removeChild(n, ['vm1Subnet'], 'portal')), 'InUseSubnetCannotBeDeleted');
});
/* ---------- virtual machines ---------- */
test('VM billing: stopped still bills compute, deallocated does not, the disk and address always do', () => {
  const { e, sh, v } = withVm(), full = e.total(), compute = e.cost(v), rest = full - compute;
  assert.ok(compute > 0 && rest > 0);
  ok(sh, 'az vm stop -n vm1 -g rg1'); assert.equal(v.state, 'stopped'); assert.equal(e.total(), full);
  ok(sh, 'az vm deallocate -n vm1 -g rg1'); assert.equal(e.cost(v), 0); assert.ok(Math.abs(e.total() - rest) < 0.001);
  assert.ok(sh.run('az vm stop -n vm1 -g rg1').error); assert.ok(sh.run('az vm restart -n vm1 -g rg1').error);
  ok(sh, 'az vm start -n vm1 -g rg1'); ok(sh, 'az vm resize -n vm1 -g rg1 --size Standard_B2s_v2'); assert.equal(e.cost(v), compute * 2);
  assert.match(ok(sh, 'az vm list -o table'), /VM running/);
});
test('a new VM brings its pieces, by portal and by CLI', () => {
  const { e } = withVm(); assert.deepEqual(e.inGroup('rg1').map((r) => r.name).sort(), ['vm1', 'vm1NSG', 'vm1PublicIP', 'vm1VMNic', 'vm1VNET', 'vm1_OsDisk_1']);
  const p = fresh(); p.e.create({ def: RG, name: 'rg1', location: 'eastus' }, 'portal'); const v = p.e.create({ def: VM, name: 'vm1', group: 'rg1', location: 'eastus' }, 'portal');
  assert.deepEqual(p.e.inGroup('rg1').map((r) => r.name).sort(), ['rg1-vnet', 'vm1', 'vm1-ip', 'vm1-nic', 'vm1-nsg', 'vm1_OsDisk_1']); assert.equal(v.props.vnet, undefined, 'create-only answers are forgotten');
  const two = p.sh.run('az vm create -n vm2 -g rg1 --image Ubuntu2404'); assert.equal(two.error, undefined); assert.equal(p.e.list(VNET).length, 1, 'az reuses the network'); assert.equal(p.e.factsOf(p.e.need(VM, 'vm2'))[1].value, '10.0.0.5');
});
test('a VM that cannot be made leaves nothing behind', () => {
  const { e, sh } = withVm(), before = JSON.stringify(e.state.resources);
  for (const l of ['az vm create -n vm2 -g rg1 --image Ubuntu2404 --vnet-name vm1VNET --subnet nope', 'az vm create -n vm2 -g rg1 --image Ubuntu2404 --public-ip-address vm1PublicIP', 'az vm create -n vm2 -g rg1 --image Ubuntu2404 -l westeurope --vnet-name vm1VNET']) assert.ok(sh.run(l).error, l);
  assert.equal(JSON.stringify(e.state.resources), before);
});
test('deleting a VM honours its delete options, and pieces in use are protected', () => {
  const { e, sh } = withVm();
  for (const [d, n, c] of [['network-interface', 'vm1VMNic', 'NicInUse'], ['public-ip', 'vm1PublicIP', 'PublicIPAddressCannotBeDeleted'], [NSG, 'vm1NSG', 'InUseNetworkSecurityGroupCannotBeDeleted'], ['disk', 'vm1_OsDisk_1', undefined]] as const) assert.equal(code(() => e.remove(e.need(d, n), 'portal')), c);
  assert.match(ok(sh, 'az vm delete -n vm1 -g rg1 --yes'), /Still there: .*vm1_OsDisk_1/); assert.equal(e.list().length, 5); assert.ok(e.total() > 0, 'leftovers are billed');
  const p = withVm(' --os-disk-delete-option Delete --nic-delete-option Delete'); p.e.remove(p.v, 'portal'); assert.deepEqual(p.e.list().map((r) => r.def).sort(), [NSG, 'public-ip', VNET]);
  p.e.remove(p.e.needGroup('rg1'), 'portal'); assert.equal(p.e.state.resources.length, 0);
});
test('ReadOnly lock on the group stops power actions', () => {
  const { e, sh, v } = withVm(); e.addLock(e.needGroup('rg1'), { name: 'freeze', level: 'ReadOnly' }, 'portal');
  for (const a of ['stop', 'restart', 'deallocate']) assert.match(sh.run(`az vm ${a} -n vm1 -g rg1`).error!, /ScopeLocked/); assert.equal(v.state, 'running');
});
test('connection test: power, address, subnet NSG, then network interface NSG', () => {
  const { e, sh, v } = withVm();
  assert.ok(reach(e, v, 22).ok); assert.equal(reach(e, v, 80).data!.rule, 'DenyAllInBound'); assert.ok(reach(e, v, 80, '10.0.0.77').ok, 'inside the network'); assert.ok(!reach(e, v, 22, '192.168.1.1').ok);
  ok(sh, 'az network nsg create -n sub -g rg1'); ok(sh, 'az network vnet subnet update -g rg1 --vnet-name vm1VNET -n vm1Subnet --network-security-group sub'); assert.match(String(reach(e, v, 22).data!.why), /in sub denies/);
  ok(sh, 'az network nsg rule create -g rg1 --nsg-name sub -n ssh --priority 100 --destination-port-range 22'); assert.ok(reach(e, v, 22).ok);
  ok(sh, 'az network vnet subnet update -g rg1 --vnet-name vm1VNET -n vm1Subnet --network-security-group ""'); ok(sh, 'az network nic update -g rg1 -n vm1VMNic --network-security-group ""'); assert.match(String(reach(e, v, 22).data!.why), /Standard public IP/);
  ok(sh, 'az vm stop -n vm1 -g rg1'); assert.match(String(reach(e, v, 22).data!.why), /off/);
  const p = withVm(' --public-ip-address ""'); assert.match(String(reach(p.e, p.v, 22).data!.why), /no public IP/);
});
test('CLI: rules list, default rules, IDs and network JSON', () => {
  const { e, sh } = withVm(), list = 'az network nsg rule list -g rg1 --nsg-name vm1NSG -o table';
  assert.doesNotMatch(ok(sh, list), /DenyAll/); assert.match(ok(sh, `${list} --include-default`), /DenyAllInBound/); assert.match(sh.run('az network nsg rule create -g rg1 --nsg-name vm1NSG -n x').error!, /--priority/);
  const nic = JSON.parse(ok(sh, 'az network nic show -g rg1 -n vm1vmnic')); assert.match(nic.ipConfigurations[0].subnet.id, /virtualNetworks\/vm1VNET\/subnets\/vm1Subnet$/); assert.equal(nic.privateIPAddress, '10.0.0.4');
  ok(sh, `az network vnet subnet update -g rg1 --vnet-name vm1VNET -n vm1Subnet --network-security-group ${e.armId(e.need(NSG, 'vm1NSG'))}`); assert.equal(e.need(VNET, 'vm1VNET').children[0].props.nsg, 'vm1NSG');
});
test('Bicep for a group: links between resources, one OS disk, arrays', () => {
  const { e, sh } = withVm(); ok(sh, 'az network nsg rule create -g rg1 --nsg-name vm1NSG -n web --priority 200 --destination-port-ranges 80 443'); const b = bicepFor(e, e.needGroup('rg1'));
  for (const x of [/id: networkInterface\.id/, /id: '\$\{virtualNetwork\.id\}\/subnets\/vm1Subnet'/, /id: networkSecurityGroup\.id/, /addressPrefixes: \[\n\s+'10\.0\.0\.0\/16'/, /destinationPortRanges: \[\n\s+'80'\n\s+'443'/, /computerName: 'vm1'/, /offer: 'ubuntu-24_04-lts'/]) assert.match(b, x);
  assert.doesNotMatch(b, /Microsoft\.Compute\/disks/); assert.match(bicepFor(e, e.need(VM, 'vm1')), /resourceId\('Microsoft\.Network\/networkInterfaces', 'vm1VMNic'\)/);
});
test('a shared VM setup comes back with its addresses, state and links', async () => {
  const { e, sh, v } = withVm(); ok(sh, 'az vm deallocate -n vm1 -g rg1'); ok(sh, 'az network vnet subnet update -g rg1 --vnet-name vm1VNET -n vm1Subnet --network-security-group vm1NSG');
  const back = rebuild(await readPacked(await pack(e.state, 'x')), e.defs, e.handlers), plain = (s: typeof e.state) => JSON.stringify(s.resources.map((r) => ({ ...r, created: 0 })).sort((a, b) => a.name.localeCompare(b.name)), (k, x) => (k === 'created' ? 0 : x));
  assert.equal(plain(back.state), plain(e.state)); assert.equal(v.state, 'deallocated');
  const e2 = new Engine(e.defs, e.handlers, back.state); assert.deepEqual(e2.factsOf(e2.need(VM, 'vm1')), e.factsOf(v));
});

test('planned labs are listed once and never repeat a finished lab', () => {
  const { soon } = readPortalData(); assert.ok(soon.length);
  for (const s of soon) assert.ok(s.labs.length, `${s.name} has no planned lab, so remove it`);
  const titles = [...labs.map((l) => l.title), ...soon.flatMap((s) => s.labs.map((l) => l.title))]; assert.equal(new Set(titles).size, titles.length);
});
