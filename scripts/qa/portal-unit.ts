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
import { blades } from '../../src/lib/portal/ui/views';
import { resourceSchema } from '../../src/lib/portal/schema';
import { pack, readPacked, rebuild } from '../../src/lib/portal/share';
import * as storage from '../../src/lib/portal/handlers/storage';
import * as network from '../../src/lib/portal/handlers/network';
import * as vault from '../../src/lib/portal/handlers/vault';
import * as app from '../../src/lib/portal/handlers/app';
import * as lb from '../../src/lib/portal/handlers/lb';
import * as vm from '../../src/lib/portal/handlers/vm';
import { ERROR_PAGES, SERVICE_PAGES } from '../../src/data/portal-pages';
import { cidr, contains, evaluate, inCidr, overlaps, validAddress, validPorts, type Rule } from '../../src/lib/portal/net';

const { resources, labs } = readPortalData();
const handlers = new Map<string, Handler>(Object.entries({ storage, network, vm, vault, app, lb }).flatMap(([p, m]) => Object.entries(m).map(([k, h]) => [`${p}.${k}`, h as Handler] as const)));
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
  for (const r of resources) for (const h of [...[...r.actions, ...r.tests].map((x) => x.handler), ...Object.values(r.hooks), ...r.children.flatMap((c) => [c, ...c.children]).flatMap((c) => [c.guard, c.access].filter((x) => x !== undefined))]) assert.ok(handlers.has(h), h);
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
  ok(sh, 'az group create -n rgy -l eastus'); ok(sh, 'az network vnet create -n vnet-x -g rgy --subnet-name web --subnet-prefixes 10.0.1.0/24'); ok(sh, 'az appservice plan create -n plan-x -g rgy --sku S1');
  const needed = (fields: typeof d.tabs[0]['fields']) => fields.filter((f) => f.cli && (f.cliRequired || (f.required && f.default === undefined))).map((f) => ` ${f.cli} ${f.source ? 'staging' : f.child ? 'web' : f.ref === 'app-service-plan' ? 'plan-x' : f.ref ? 'vnet-x' : f.options?.at(-1)!.value ?? f.validation?.max}`).join('');
  ok(sh, `az ${d.cliGroup} create -n ${d.nameExample} ${at}${needed(d.tabs.flatMap((t) => t.fields))}`);
  const g = scope ? '' : ' -g rgx';
  if (d.actions.some((a) => a.fields.some((f) => f.source === 'items:slot' && f.required))) ok(sh, `az webapp deployment slot create -n ${d.nameExample} -g rgx --slot staging`);
  ok(sh, `az ${d.cliGroup} show -n ${d.nameExample}${g} -o json`); ok(sh, `az ${d.cliGroup} update -n ${d.nameExample}${g} --tags a=b`);
  for (const a of d.actions) if (a.cli) { const r = e.need(d.id, d.nameExample!); if (!e.canRun(r, a)) r.state = d.states!.changes.find((c) => c.action === a.id)!.from[0]; ok(sh, `az ${d.cliGroup} ${a.cli} -n ${d.nameExample}${g}${needed(a.fields)}`); }
  const q = sh.run(`az ${d.cliGroup} delete -n ${d.nameExample}${g}`);
  assert.equal(!!q.confirm, d.cliConfirm, 'asks first'); if (q.confirm) { assert.ok(e.find(d.id, d.nameExample!)); q.confirm.then(); } else assert.equal(q.error, undefined);
  assert.equal(e.find(d.id, d.nameExample!), undefined);
});
test('CLI never fakes success', () => {
  const { e, sh } = withAccount(), before = JSON.stringify(e.state.resources);
  for (const l of ['az functionapp create -n x -g rg1', 'az vm create -n x -g rg1 --image Win2022', 'az vm create -n x -g rg1 --image Ubuntu2404 --admin-password x', 'az vm create -n x -g rg1', 'az storage account create -n stnew001 -g rg1 --enable-sftp true', 'az storage account create -n stnew001', 'az storage account update -n stone01 -g rg1 --sku Nope', 'az storage account failover -n stone01', 'az group list | grep x', 'rm -rf /'])
    assert.ok(sh.run(l).error, l);
  assert.equal(JSON.stringify(e.state.resources), before);
  assert.match(sh.run('az functionapp create -n x').error!, /supported in this simulator/);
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
  for (const r of resources) for (const h of r.help) if (h.section) assert.ok(blades(r).some((b) => b.id === h.section), `${r.id} ${h.code}`);
});
test('resource menus follow the real portal: common pages, groups, Settings, Automation, then our own tools', () => {
  const menu = (id: string) => blades(resources.find((r) => r.id === id)!).map((b) => (b.group ? `${b.group} > ${b.label}` : b.label)).join(' | '), top = 'Overview | Activity log | Access control (IAM) | Tags | ';
  for (const r of resources) { assert.ok(menu(r.id).startsWith(top), r.id); const ids = blades(r).map((b) => b.id); assert.equal(new Set(ids).size, ids.length, `${r.id}: repeated page`); }
  assert.equal(menu('storage-account'), `${top}Data storage > Containers | Data management > Redundancy | Security + networking > Networking | Settings > Configuration | Settings > Locks | Automation > Export template | Practice tools > Open a blob URL`);
  assert.match(menu('network-security-group'), /Settings > Inbound security rules \| Settings > Outbound security rules \| Settings > Locks/);
  assert.match(menu('web-app'), /Deployment > Deployment slots \| Settings > Environment variables/);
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

/* ---------- Key Vault, App Service, Load Balancer ---------- */
const YOU = 'you@practice.example', KVID = '/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/rg1/providers/Microsoft.KeyVault/vaults/kv-t-01', has = (x: string, re: RegExp) => assert.match(x, re);
const err = (sh: Shell, line: string) => { const r = sh.run(line); assert.ok(r.error, `should fail: ${line}`); return r.error!; };
const setup = (...lines: string[]) => { const x = fresh(); ok(x.sh, 'az group create -n rg1 -l eastus'); lines.forEach((l) => ok(x.sh, l)); return x; };
const VAULT = 'az keyvault create -n kv-t-01 -g rg1', GIVE = (who: string, role: string) => `az role assignment create --assignee ${who} --role "${role}" --scope ${KVID}`, SECRET = 'az keyvault secret set --vault-name kv-t-01 -n pw --value Practice-Only-Blue-42';
test('Key Vault: Owner manages the vault but cannot open it, and each role does its own job', () => {
  const { e, sh } = setup(VAULT); has(err(sh, SECRET), /ForbiddenByRbac/); has(err(sh, 'az keyvault secret list --vault-name kv-t-01'), /ForbiddenByRbac/);
  ok(sh, GIVE(YOU, 'Key Vault Reader')); ok(sh, 'az keyvault secret list --vault-name kv-t-01'); has(err(sh, SECRET), /Forbidden/);
  ok(sh, GIVE(YOU, 'Key Vault Secrets Officer')); ok(sh, SECRET); has(ok(sh, 'az keyvault secret show --vault-name kv-t-01 -n pw'), /Blue-42/);
  assert.doesNotMatch(ok(sh, 'az keyvault secret list --vault-name kv-t-01'), /Blue-42/, 'a list shows no values'); assert.doesNotMatch(ok(sh, 'az keyvault secret list --vault-name kv-t-01 -o table'), /Blue/); assert.doesNotMatch(bicepFor(e, e.needGroup('rg1')), /Blue-42/);
  ok(sh, SECRET.replace('Blue-42', 'Green-77')); has(ok(sh, 'az keyvault secret show --vault-name kv-t-01 -n pw'), /Green-77/); has(err(sh, SECRET.replace('Practice-Only-Blue-42', 'MyRealPassword1')), /not offered here/);
  ok(sh, 'az keyvault secret set-attributes --vault-name kv-t-01 -n pw --enabled false'); const v = e.need('key-vault', 'kv-t-01'), can = (who: string) => e.runTest({ handler: 'vault.readSecret' }, v, { who, secret: 'pw' });
  assert.equal(can(YOU).title, 'Disabled'); assert.equal(can('asha@practice.example').code, 'ForbiddenByRbac'); ok(sh, `az role assignment delete --assignee ${YOU} --role "Key Vault Secrets Officer" --scope ${KVID}`); has(err(sh, 'az keyvault secret delete --vault-name kv-t-01 -n pw'), /Forbidden/);
});
test('Key Vault: a role on the group reaches the vault; purge protection and retention only go one way', () => {
  const { e, sh } = setup(VAULT, `az role assignment create --assignee ${YOU} --role "Key Vault Administrator" --scope /subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/rg1`, SECRET), v = e.need('key-vault', 'kv-t-01');
  assert.doesNotMatch(bicepFor(e, v), /enablePurgeProtection/, 'Azure refuses false here'); ok(sh, 'az keyvault update -n kv-t-01 -g rg1 --enable-purge-protection true'); has(bicepFor(e, v), /enablePurgeProtection: true/); has(err(sh, 'az keyvault update -n kv-t-01 -g rg1 --enable-purge-protection false'), /can't be turned off/);
  assert.throws(() => e.update(v, { retentionDays: 10 }, 'portal')); has(err(sh, 'az keyvault create -n kv-t-02 -g rg1 --retention-days 5'), /7 to 90/); for (const n of ['1kv', 'kv--a', 'kv-', 'ab']) assert.ok(e.nameProblem('key-vault', n), n);
  has(ok(sh, 'az keyvault delete -n kv-t-01 -g rg1'), /90 days/);
});
test('role commands: wrong role, person or scope is refused', () => {
  const { e, sh } = setup(VAULT, GIVE(YOU, 'reader')); has(ok(sh, `az role assignment list --scope ${KVID} -o table`), /Reader/); has(err(sh, GIVE(YOU, 'Reader')), /RoleAssignmentExists/); has(err(sh, GIVE(YOU, 'Boss')), /isn't offered/); has(err(sh, GIVE('bob@example.com', 'Reader')), /Cannot find/); has(err(sh, GIVE(YOU, 'Reader').replace('kv-t-01', 'nope')), /was not found/);
  ok(sh, 'az storage account create -n stone02 -g rg1'); assert.ok(!e.rolesFor(e.need(SA, 'stone02')).includes('Key Vault Reader')); assert.ok(e.rolesFor(e.needGroup('rg1')).includes('Key Vault Reader'));
});
const WEB = ['az appservice plan create -n p1 -g rg1 --sku B1 --is-linux', 'az webapp create -n app-t-01 -g rg1 --plan p1 --runtime "NODE:24-lts"'], curl = (sh: Shell, host = 'app-t-01') => { const r = sh.run(`curl https://${host}.azurewebsites.net`); return r.out ?? r.error!; };
test('App Service: you pay for the plan, also when the app is stopped, and the plan goes with its last app', () => {
  const { e, sh } = setup(...WEB), cost = e.total(); assert.ok(cost > 0); has(curl(sh), /Waiting for your content/); ok(sh, 'az webapp deploy -n app-t-01 -g rg1 --src-path hello-v1.zip'); has(curl(sh), /version 1/);
  ok(sh, 'az webapp stop -n app-t-01 -g rg1'); has(curl(sh), /403/); assert.equal(e.total(), cost); const q = sh.run('az appservice plan delete -n p1 -g rg1 --yes'); has(q.error!, /app-t-01/); ok(sh, 'az webapp start -n app-t-01 -g rg1');
  ok(sh, 'az webapp create -n app-t-02 -g rg1 --plan p1'); ok(sh, 'az webapp delete -n app-t-02 -g rg1'); assert.ok(e.find('app-service-plan', 'p1')); has(ok(sh, 'az webapp delete -n app-t-01 -g rg1'), /p1 had no other app/); assert.equal(e.total(), 0);
  has(err(sh, 'az webapp create -n app-t-03 -g rg1 --plan p1'), /doesn't exist/); has(err(sh, 'az appservice plan create -n p2 -g rg1 --sku F1 --number-of-workers 2'), /up to 1 instance/); has(err(sh, 'az appservice plan create -n p2 -g rg1 --is-linux false'), /Linux plans only/);
  const made = e.create({ def: 'web-app', name: 'app-t-04', group: 'rg1', location: 'eastus', props: { newPlanSku: 'S1' } }, 'portal'); assert.equal(e.need('app-service-plan', String(made.props.plan)).props.sku, 'S1'); assert.ok(!('newPlanSku' in made.props));
});
test('App Service: a locked plan stays behind', () => { const { e, sh } = setup(...WEB, 'az lock create -n keep -t CanNotDelete -g rg1 --resource p1'); has(ok(sh, 'az webapp delete -n app-t-01 -g rg1'), /still billed/); assert.ok(e.find('app-service-plan', 'p1')); });
test('App Service: slots need Standard, and a swap can be undone', () => {
  const { e, sh } = setup(...WEB, 'az webapp deploy -n app-t-01 -g rg1 --src-path hello-v1.zip'), slot = 'az webapp deployment slot create -n app-t-01 -g rg1 --slot staging', swap = 'az webapp deployment slot swap -n app-t-01 -g rg1 --slot staging';
  has(err(sh, slot), /no deployment slots/); has(err(sh, swap), /doesn't exist/); ok(sh, 'az appservice plan update -n p1 -g rg1 --sku S1'); ok(sh, slot); has(err(sh, slot.replace('staging', 'production')), /app itself/); has(err(sh, 'az appservice plan update -n p1 -g rg1 --sku B1'), /Delete the slots first/);
  ok(sh, 'az webapp deploy -n app-t-01 -g rg1 --src-path hello-v2.zip --slot staging'); has(curl(sh), /version 1/); has(curl(sh, 'app-t-01-staging'), /version 2/); ok(sh, swap); has(curl(sh), /version 2/); has(curl(sh, 'app-t-01-staging'), /version 1/); ok(sh, swap); has(curl(sh), /version 1/);
  for (const n of ['a2', 'a3', 'a4', 'a5']) ok(sh, slot.replace('staging', n)); has(err(sh, slot.replace('staging', 'a6')), /5 slots/); assert.equal(e.need('web-app', 'app-t-01').children.length, 5); has(err(sh, 'curl https://example.com'), /isn't supported/);
});
test('App Service: settings in NAME=VALUE form, and a Key Vault reference fails for the right reason each time', () => {
  const { e, sh } = setup(...WEB, 'az webapp deploy -n app-t-01 -g rg1 --src-path shop.zip'), set = (v: string) => ok(sh, `az webapp config appsettings set -n app-t-01 -g rg1 --settings ${v}`), ref = 'DB_PASSWORD="@Microsoft.KeyVault(VaultName=kv-t-01;SecretName=pw)"';
  has(curl(sh), /500/); has(err(sh, 'az webapp config appsettings set -n app-t-01 -g rg1 --settings A=1 "B C=2"'), /letters, numbers/); assert.equal(e.need('web-app', 'app-t-01').children.length, 0, 'nothing half done'); set('DB_PASSWORD=x NOTE="two words"'); has(curl(sh), /open/); has(ok(sh, 'az webapp config appsettings list -n app-t-01 -g rg1'), /two words/);
  const why = () => String(e.runTest({ handler: 'app.openSite' }, e.need('web-app', 'app-t-01'), { url: 'https://app-t-01.azurewebsites.net' }).data!.why);
  set(ref); has(why(), /no key vault named/); ok(sh, VAULT); has(why(), /no identity/); ok(sh, 'az webapp identity assign -n app-t-01 -g rg1'); has(why(), /no role here/);
  const id = JSON.parse(ok(sh, 'az webapp identity show -n app-t-01 -g rg1'))[0].principalId; ok(sh, GIVE(id, 'Key Vault Secrets User')); has(why(), /name is not/); ok(sh, GIVE(YOU, 'Key Vault Secrets Officer')); ok(sh, SECRET); has(why(), /came from Key Vault/);
  ok(sh, 'az webapp config appsettings delete -n app-t-01 -g rg1 --setting-names DB_PASSWORD'); has(curl(sh), /500/);
});
const VMS = ['az network vnet create -n v1 -g rg1 --subnet-name web --subnet-prefixes 10.0.0.0/24', 'az network nsg create -n n1 -g rg1', 'az network nsg rule create -g rg1 --nsg-name n1 -n http --priority 100 --destination-port-ranges 80', 'az network vnet subnet update -g rg1 --vnet-name v1 -n web --network-security-group n1',
  ...['a', 'b'].map((n) => `az vm create -n ${n} -g rg1 --image Ubuntu2404 --size Standard_B2ls_v2 --vnet-name v1 --subnet web --public-ip-address "" --nsg ""`), 'az network lb create -n lb1 -g rg1 --backend-pool-name pool', ...['a', 'b'].map((n) => `az network nic ip-config address-pool add -g rg1 --lb-name lb1 --address-pool pool --nic-name ${n}VMNic --ip-config-name ipconfig1`)];
const RULE = 'az network lb rule create -g rg1 --lb-name lb1 -n r1 --protocol Tcp --frontend-port 80 --backend-port 80 --backend-pool-name pool', PROBE = 'az network lb probe create -g rg1 --lb-name lb1 -n pr --protocol Http --port 80 --path /';
const visit = (e: Engine, port = 80) => e.runTest({ handler: 'lb.send' }, e.need('load-balancer', 'lb1'), { source: '203.0.113.200', port });
test('Load Balancer: a stopped server loses visitors without a probe and none with one', () => {
  const { e, sh } = setup(...VMS); has(visit(e).data!.why as string, /No rule listens/); ok(sh, RULE); assert.ok(visit(e).ok); ok(sh, 'az vm stop -n b -g rg1'); assert.equal(visit(e).data!.failed, 5); ok(sh, PROBE); ok(sh, 'az network lb rule update -g rg1 --lb-name lb1 -n r1 --probe-name pr'); assert.equal(visit(e).data!.failed, 0); assert.equal(visit(e).data!.servers, 1);
  ok(sh, 'az network lb probe update -g rg1 --lb-name lb1 -n pr --path /health'); has(visit(e).data!.why as string, /fails the probe/); ok(sh, 'az network lb probe update -g rg1 --lb-name lb1 -n pr --path /'); ok(sh, 'az network nsg rule delete -g rg1 --nsg-name n1 -n http'); assert.equal(visit(e).ok, false); assert.equal(e.runTest({ handler: 'lb.health' }, e.need('load-balancer', 'lb1'), {}).data!.healthy, 1, 'probes get in by a default rule');
  ok(sh, 'az network vnet subnet update -g rg1 --vnet-name v1 -n web --network-security-group ""'); has(JSON.stringify(visit(e).rows), /closed until one does/);
});
test('Load Balancer: parts in use are protected, and mistakes are refused', () => {
  const { e, sh } = setup(...VMS, PROBE, `${RULE} --probe-name pr`), at = '-g rg1 --lb-name lb1'; has(err(sh, `az network lb probe delete ${at} -n pr`), /still used by: r1/); has(err(sh, `az network lb address-pool delete ${at} -n pool`), /still used by: r1/);
  has(err(sh, RULE.replace('-n r1', '-n r2')), /already uses TCP port 80/); has(err(sh, `${RULE.replace('-n r1', '-n r3').replace('port 80', 'port 81')} --probe-name nope`), /doesn't exist/); has(err(sh, 'az network lb create -n lb2 -g rg1 --sku Basic'), /not offered here/); has(err(sh, 'az network lb create -n lb2 -g rg1 --public-ip-address PublicIPlb1'), /already used by/); assert.ok(err(sh, 'az network public-ip delete -n PublicIPlb1 -g rg1'));
  ok(sh, 'az network vnet create -n v2 -g rg1 --subnet-name web --subnet-prefixes 10.0.0.0/24'); ok(sh, 'az vm create -n c -g rg1 --image Ubuntu2404 --size Standard_B2ls_v2 --vnet-name v2 --subnet web --public-ip-address ""'); has(err(sh, 'az network nic ip-config address-pool add -g rg1 --lb-name lb1 --address-pool pool --nic-name cVMNic --ip-config-name x'), /share one virtual network/);
  e.need(VM, 'b').props.nicDelete = 'Delete'; ok(sh, 'az vm delete -n b -g rg1 --yes'); assert.equal(e.need('load-balancer', 'lb1').children[0].children.length, 1, 'the pool forgets a deleted server');
  has(bicepFor(e, e.needGroup('rg1')), /id: resourceId\('Microsoft\.Network\/loadBalancers\/probes', 'lb1', 'pr'\)/); assert.equal(JSON.parse(ok(sh, 'az network lb show -n lb1 -g rg1')).loadBalancingRules[0].frontendIPConfiguration.id.split('/').pop(), 'LoadBalancerFrontEnd');
});
test('a shared setup brings back vaults, apps and load balancers, whatever order they were built in', async () => {
  const { e, sh } = setup(...VMS, RULE, PROBE, 'az network lb rule update -g rg1 --lb-name lb1 -n r1 --probe-name pr', VAULT, GIVE(YOU, 'Key Vault Secrets Officer'), SECRET, ...WEB, 'az webapp identity assign -n app-t-01 -g rg1', 'az appservice plan update -n p1 -g rg1 --sku S1', 'az webapp deployment slot create -n app-t-01 -g rg1 --slot staging', 'az webapp deploy -n app-t-01 -g rg1 --src-path hello-v2.zip --slot staging');
  ok(sh, GIVE(e.principalId('app-t-01 (app identity)'), 'Key Vault Secrets User'));
  const back = new Engine(e.defs, e.handlers, rebuild(await readPacked(await pack(e.state, 'x')), e.defs, e.handlers).state), v = back.need('key-vault', 'kv-t-01'); assert.ok(visit(back).ok); assert.ok(back.runTest({ handler: 'vault.readSecret' }, v, { who: 'app-t-01 (app identity)', secret: 'pw' }).ok); has(curl(new Shell(back), 'app-t-01-staging'), /version 2/); assert.equal(back.state.resources.length, e.state.resources.length);
});
test('planned labs are listed once and never repeat a finished lab', () => {
  const { soon } = readPortalData(); assert.ok(soon.length);
  for (const s of soon) assert.ok(s.labs.length, `${s.name} has no planned lab, so remove it`);
  const titles = [...labs.map((l) => l.title), ...soon.flatMap((s) => s.labs.map((l) => l.title))]; assert.equal(new Set(titles).size, titles.length);
});
for (const p of ERROR_PAGES) test(`page ${p.code}: its commands cause the error, and its fix clears it`, () => {
  const { sh } = fresh(), last = p.cause[p.cause.length - 1];
  for (const c of p.cause.slice(0, -1)) ok(sh, c);
  assert.match(sh.run(last).error ?? 'no error', new RegExp(`\\b${p.code}\\b`));
  for (const c of p.cure) ok(sh, c);
  if (p.cure.length) ok(sh, last);
});
test('service and error pages: commands run, labs and codes exist, answers fit in 40 to 60 words', () => {
  const codes = new Set(ERROR_PAGES.map((e) => e.code)), ids = new Set(labs.map((l) => l.id)), n = (s: string) => s.split(/\s+/).length;
  for (const p of SERVICE_PAGES) { const { sh } = fresh(); for (const c of p.cli) ok(sh, c); assert.ok(resources.some((r) => r.id === p.resource)); for (const c of p.errors) assert.ok(codes.has(c), c); }
  for (const p of ERROR_PAGES) for (const l of p.labs) assert.ok(ids.has(l), l);
  for (const p of [...SERVICE_PAGES, ...ERROR_PAGES]) { assert.ok(n(p.answer) >= 40 && n(p.answer) <= 60, `${p.path}: ${n(p.answer)} words`); assert.ok(p.title.length <= 65 && p.description.length >= 70 && p.description.length <= 165, `${p.path}: title ${p.title.length}, description ${p.description.length}`); }
});
