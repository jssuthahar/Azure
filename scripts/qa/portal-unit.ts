/**
 * Practice portal unit tests: schema, name rules, locks, cost, portal/CLI parity and every lab.
 * No build and no browser:  npm run check:portal
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Engine, PortalError } from '../../src/lib/portal/engine';
import { Shell } from '../../src/lib/portal/cli';
import { parseState } from '../../src/lib/portal/store';
import { taskStates } from '../../src/lib/portal/checks';
import { missing, nameToCopy, snapshot } from '../../src/lib/portal/near';
import { bicepFor } from '../../src/lib/portal/bicep';
import { readPortalData } from '../../src/lib/portal/registry.server';
import { blades } from '../../src/lib/portal/ui/views';
import { resourceSchema } from '../../src/lib/portal/schema';
import { pack, readPacked, rebuild } from '../../src/lib/portal/share';
import { fresh, handlers, labs, ok, resources, solve } from './portal-kit';
import * as functions from '../../src/lib/portal/handlers/functions';
import { ERROR_PAGES, SERVICE_PAGES } from '../../src/data/portal-pages';
import { LAB_PAGES } from '../../src/data/portal-lab-pages';
import { ORG_PAGES } from '../../src/data/portal-orgs';
import { PACKS, packLabs } from '../../src/data/portal-packs';
import { decodeAssignment, encodeAssignment, isLate, makeResult, newestOnly, newId, readResult, toCsv, type Assignment } from '../../src/lib/portal/assign';
import { labsForExam } from '../../src/lib/sim/labs';
import { cidr, contains, evaluate, inCidr, overlaps, validAddress, validPorts, type Rule } from '../../src/lib/portal/net';
import { applyFile, makeFile, readFile } from '../../src/lib/progress-file';

const code = (fn: () => unknown) => { try { fn(); } catch (x) { return (x as PortalError).code; } return 'no error'; };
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
/** What a required reference can point to, made before the resource itself. */
const SETUP: Record<string, [name: string, cmd: string]> = { 'public-ip': ['ip-x', 'network public-ip create -n ip-x -g rgy'], 'virtual-network': ['vnet-x', 'network vnet create -n vnet-x -g rgy --subnet-name web --subnet-prefixes 10.0.1.0/24'], 'app-service-plan': ['plan-x', 'appservice plan create -n plan-x -g rgy --sku S1'], 'storage-account': ['stx00001', 'storage account create -n stx00001 -g rgx'], 'virtual-machine': ['vm-x', 'vm create -n vm-x -g rgy --image Ubuntu2404'], 'container-env': ['env-x', 'containerapp env create -n env-x -g rgy'] };
/** Free text that has to mean something. The VM made below is the last image in the list: Windows. */
const SAMPLE: Record<string, string> = { port: '80', script: '"Install-WindowsFeature -name Web-Server -IncludeManagementTools"' };
for (const d of resources) test(`${d.id}: create, use and delete by CLI`, () => {
  const { e, sh } = fresh(), scope = d.nameScope === 'subscription', loose = scope || !!d.directory, g = loose ? '' : ' -g rgx', has = (v: string) => !d.cliVerbs || d.cliVerbs.includes(v as 'create');
  if (!scope) ok(sh, 'az group create -n rgx -l eastus'); ok(sh, 'az group create -n rgy -l eastus');
  const refs = new Set(d.tabs.flatMap((t) => t.fields).filter((f) => f.cliRequired || f.required).map((f) => f.ref!)); for (const [id, [, cmd]] of Object.entries(SETUP)) if (refs.has(id)) ok(sh, `az ${cmd}`);
  if (d.id === 'bastion-host') ok(sh, 'az network vnet subnet create -g rgy --vnet-name vnet-x -n AzureBastionSubnet --address-prefixes 10.0.2.0/26');
  const needed = (fields: typeof d.tabs[0]['fields']) => fields.filter((f) => f.cli && (f.cliRequired || (f.required && f.default === undefined))).map((f) => ` ${f.cli} ${f.type === 'toggle' ? '' : f.source === 'people' ? 'asha@practice.example' : f.source ? e.choices(f, e.find(d.id, d.nameExample!))[0] : f.child ? 'web' : f.ref ? SETUP[f.ref][0] : f.options?.at(-1)!.value ?? f.validation?.max ?? SAMPLE[f.id] ?? 'sample'}`).join('');
  const place = scope ? ' -l eastus' : d.locationFlag?.startsWith('--') ? ` ${d.locationFlag} eastus` : '', use = d.cliNames?.use ?? '-n';
  ok(sh, `az ${d.cliGroup} create ${d.cliNames?.create ?? '-n'} ${d.nameExample}${g}${place}${needed(d.tabs.flatMap((t) => t.fields))}${d.cliParts.filter((x) => x.required).map((x) => ` ${x.flag} ${x.example}`).join('')}`);
  if (d.actions.some((a) => a.fields.some((f) => f.source === 'items:slot' && f.required))) ok(sh, `az webapp deployment slot create -n ${d.nameExample} -g rgx --slot staging`);
  ok(sh, `az ${d.cliGroup} show ${use} ${d.nameExample}${g} -o json`);
  if (d.updateTags && !d.directory && !d.extension) { if (has('update')) ok(sh, `az ${d.cliGroup} update ${use} ${d.nameExample}${g} --tags a=b`); } else if (has('update')) assert.ok(sh.run(`az ${d.cliGroup} update ${use} ${d.nameExample}${g} --tags a=b`).error, 'the real command has no --tags');
  for (const a of d.actions) if (a.cli) { const r = e.need(d.id, d.nameExample!); if (!e.canRun(r, a)) r.state = d.states!.changes.find((c) => c.action === a.id)!.from[0]; ok(sh, `az ${d.cliGroup} ${a.cli} ${a.resourceFlag ?? '-n'} ${d.nameExample}${g}${needed(a.fields) || (a.cli.endsWith('update') ? ` ${a.fields.find((f) => f.validation?.min)?.cli} 80` : '')}`); }
  const q = sh.run(`az ${d.cliGroup} delete ${use} ${d.nameExample}${g}`);
  assert.equal(!!q.confirm, d.cliConfirm, 'asks first'); if (q.confirm) { assert.ok(e.find(d.id, d.nameExample!)); q.confirm.then(); } else assert.equal(q.error, undefined);
  assert.equal(e.find(d.id, d.nameExample!), undefined);
});
/** Help must never show an example that fails for a reason other than a missing neighbour. */
test('every example in the help is a command that exists, with flags it knows', () => {
  for (const d of resources) { const { sh } = fresh(), cmds = (sh as unknown as { cmds: Map<string, { example: string }> }).cmds; for (const c of cmds.values()) assert.doesNotMatch(sh.run(c.example).error ?? '', /supported in this simulator|arguments are required/, `${d.id}: ${c.example}`); break; }
});
test('CLI never fakes success', () => {
  const { e, sh } = withAccount(), before = JSON.stringify(e.state.resources);
  for (const l of ['az aks create -n x -g rg1', 'az vm create -n x -g rg1 --image Win2022', 'az vm create -n x -g rg1 --image Ubuntu2404 --admin-password x', 'az vm create -n x -g rg1', 'az storage account create -n stnew001 -g rg1 --enable-sftp true', 'az storage account create -n stnew001', 'az storage account update -n stone01 -g rg1 --sku Nope', 'az storage account failover -n stone01', 'az group list | grep x', 'rm -rf /'])
    assert.ok(sh.run(l).error, l);
  assert.equal(JSON.stringify(e.state.resources), before);
  assert.match(sh.run('az aks create -n x').error!, /supported in this simulator/);
});
test('progress file: saves, merges, and refuses anything odd', () => {
  const box = (o: Record<string, unknown> = {}) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); return { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() } as Storage; };
  const P = 'msdb-azure-progress-v1', L = 'msdb-portal-lab-v1-portal-rg-project', C = 'msdb-portal-class-v1', CL = `${L}-a-abcd1234`, env = (at: number, n: string) => ({ version: 1, resources: [{ name: n }], activity: [{ at }], notes: [], history: [] });
  const A = box({ [P]: { done: { a: '2027-01-01' }, xp: 50, mocks: [] }, [L]: env(5, 'old'), [CL]: env(5, 'x'), [C]: { abcd1234: { code: 'zz', runs: { r1: { started: 1, done: true, score: 100 } } } }, 'msdb-pro-secret': { a: 1 } });
  const file = makeFile('all', A)!; assert.deepEqual(Object.keys(file.data).sort(), [P, C, CL, L].sort(), 'only known keys leave the browser');
  assert.deepEqual(Object.keys(makeFile('class', A)!.data).sort(), [C, CL].sort()); assert.equal(makeFile('all', box()), null);
  const B = box({ [P]: { done: { b: '2027-01-02' }, xp: 80, mocks: [] }, [L]: env(9, 'new'), [C]: { abcd1234: { code: 'zz', runs: { r1: { started: 1, done: false, score: 40 }, r2: { started: 1, done: true, score: 90 } } } } });
  assert.ok(applyFile(readFile(JSON.stringify(file))!, B)); const at = (k: string) => JSON.parse(B.getItem(k)!);
  assert.deepEqual(at(P).done, { a: '2027-01-01', b: '2027-01-02' }); assert.equal(at(P).xp, 80); assert.equal(at(L).resources[0].name, 'new', 'the newer work wins'); assert.equal(at(C).abcd1234.runs.r1.score, 100); assert.equal(at(C).abcd1234.runs.r2.score, 90);
  const bad = (data: unknown) => assert.equal(readFile(JSON.stringify({ ...file, data })), null, JSON.stringify(data));
  bad({ 'msdb-pro-secret': { a: 1 } }); bad({ [P]: { mocks: [{ at: '2027', mode: '<img src=x onerror=alert(1)>' }] } }); bad({ [P]: { done: [] } }); bad({ 'msdb-azure-notes-v1': { marks: { a: { url: 'javascript:alert(1)' } } } }); bad({ 'msdb-azure-notes-v1': { marks: { a: { url: '//evil.example' } } } }); bad({ [L]: { version: 1 } }); bad([]);
  for (const t of ['', '{}', 'null', '[1]', '{"kind":"msdevbuild-azure-progress","v":1}']) assert.equal(readFile(t), null);
  const full = box({ [P]: { done: {}, xp: 1 } }), was = full.getItem(P); let n = 0; const set = full.setItem; full.setItem = (k, v) => { if (++n === 2) throw new Error('quota'); set(k, v); };
  assert.equal(applyFile(file, full), false); assert.equal(full.getItem(P), was, 'all or nothing');
});
test('each command reads its own short options', () => {
  const { sh } = fresh(); ok(sh, 'az group create -n rg-s -l centralindia'); ok(sh, 'az cosmosdb create -n cosmos-s-0042 -g rg-s'); ok(sh, 'az storage account create -n sts0042 -g rg-s');
  ok(sh, 'az cosmosdb sql database create -a cosmos-s-0042 -g rg-s -n shop'); ok(sh, 'az cosmosdb sql container create -a cosmos-s-0042 -g rg-s -d shop -n orders -p /city');
  assert.match(sh.run('az cosmosdb sql container create -a cosmos-s-0042 -g rg-s -n x -p /city').error!, /--database-name\/-d/);
  ok(sh, 'az vm list -d'); assert.match(ok(sh, 'az vm list --help'), /--show-details\/-d/);
  for (const [l, flag] of [['az group list -d', '-d'], ['az vm list -p x', '-p'], ['az vm list -s', '-s'], ['az storage container list -a sts0042', '-a'], ['az group list -z', '-z']]) assert.match(sh.run(l).error!, new RegExp(`^${flag} isn't supported`), l);
  assert.doesNotMatch(ok(sh, 'az storage container list --help'), /--account-name\/-a/); assert.match(ok(sh, 'az vm run-command invoke --help'), /Simplified/);
  // No command may have two flags behind one short option: the second could never be typed.
  const all = sh as unknown as { cmds: Map<string, object>; known(c: object): string[]; shorts(c: object): Record<string, string> };
  for (const [name, c] of all.cmds) { const seen = new Set<string>(); for (const line of sh.help(name)!.matchAll(/^ {4}--[a-z-]+\/(-\w)\b/gm)) { assert.ok(!seen.has(line[1]), `${name}: ${line[1]} twice`); seen.add(line[1]); } }
});
test('curl: status on request, unknown options refused', () => {
  const { sh } = fresh(), U = 'http://203.0.113.10'; for (const c of ['az group create -n rg-web -l centralindia', 'az vm create -g rg-web -n vm-web --image Ubuntu2404 --size Standard_B2ls_v2', 'az vm open-port -g rg-web -n vm-web --port 80']) ok(sh, c);
  assert.match(sh.run(`curl -I ${U}`).error!, /^curl: \(7\)/, 'no status when nothing answers'); assert.match(sh.run(`curl ${U}`).note!, /Run command/);
  ok(sh, 'az vm run-command invoke -g rg-web -n vm-web --command-id RunShellScript --scripts "sudo apt-get install -y nginx"');
  const plain = sh.run(`curl ${U}`); assert.match(plain.out!, /^<title>Welcome to nginx!/); assert.match(plain.note!, /200 OK/);
  assert.equal(sh.run(`curl -I ${U}`).out, 'HTTP/1.1 200 OK'); assert.match(sh.run(`curl -si ${U}`).out!, /^HTTP\/1\.1 200 OK\n\n<title>/); assert.ok(sh.run(`curl -m 5 ${U}`).out); assert.ok(sh.run(`curl --max-time 5 ${U}`).out);
  for (const o of ['-X POST', '-k', '-H x', '-m', '--data a=b', '-o file']) assert.match(sh.run(`curl ${o} ${U}`).error!, /Nothing was sent/, o);
  ok(sh, 'az storage account create -n stcurl42 -g rg-web --allow-blob-public-access true'); assert.equal(sh.run('curl -I https://stcurl42.blob.core.windows.net/a/b.png').out, 'HTTP/1.1 404 Not Found');
  assert.match(sh.run('curl https://example.com').error!, /isn't supported/); assert.match(sh.run('wget x').error!, /not found/);
});
test('labs follow the learning order', () => assert.deepEqual(labs.filter((l) => l.mode === 'guided').slice(0, 3).map((l) => l.id), ['portal-rg-project', 'portal-storage-publish-image', 'portal-vm-first-web-server']));
test('a web server: closed, refused, then a real page', () => {
  const { sh } = fresh(), URL = 'curl http://203.0.113.10', RUN = 'az vm run-command invoke -g rg-web -n vm-web --command-id RunShellScript --scripts', NGINX = `${RUN} "sudo apt-get update && sudo apt-get install -y nginx"`;
  ok(sh, 'az group create -n rg-web -l centralindia');
  assert.match(sh.run(URL).error!, /\(28\).*timed out/);
  const made = sh.run('az vm create -g rg-web -n vm-web --image Ubuntu2404 --admin-username azureuser --generate-ssh-keys'); assert.equal(made.error, undefined); assert.match(made.note!, /Standard_D2s_v5/);
  assert.match(sh.run(URL).error!, /\(28\)/, 'port 80 is closed');
  assert.match(sh.run(`${RUN} "rm -rf /tmp/x"`).error!, /isn't supported/);
  assert.match(sh.run(`${RUN} "sudo apt-get install nginx"`).error!, /-y/);
  assert.match(sh.run('az vm run-command invoke -g rg-web -n vm-web --command-id RunPowerShellScript --scripts "x"').error!, /RunShellScript/);
  assert.match(ok(sh, 'az vm open-port -g rg-web -n vm-web --port 80'), /open-port-80/);
  assert.match(sh.run(URL).error!, /\(7\).*refused/, 'open, but nothing listens');
  ok(sh, NGINX); assert.match(ok(sh, URL), /Welcome to nginx!/); assert.match(ok(sh, 'curl -s 203.0.113.10'), /nginx/);
  assert.match(sh.run('curl http://203.0.113.10:8080').error!, /\(28\)/);
  ok(sh, 'az vm open-port -g rg-web -n vm-web --port 80 --priority 901'); assert.equal((ok(sh, 'az network nsg rule list -g rg-web --nsg-name vm-webNSG --query "[].name" -o tsv').match(/open-port-80/g) ?? []).length, 1, 'same name is overwritten');
  ok(sh, 'az vm deallocate -g rg-web -n vm-web'); assert.match(sh.run(URL).error!, /\(28\)/); assert.ok(sh.run(NGINX).error, 'a stopped VM runs nothing');
});
test('Windows: RDP opens by itself, IIS answers, and no password is taken', () => {
  const { sh } = fresh(); ok(sh, 'az group create -n rg-win -l centralindia'); ok(sh, 'az vm create -g rg-win -n vm-win --image Win2022AzureEditionCore --size Standard_B2ls_v2 --admin-username azureuser --zone 2');
  assert.match(ok(sh, 'az network nsg rule list -g rg-win --nsg-name vm-winNSG -o json'), /3389/);
  ok(sh, 'az vm run-command invoke -g rg-win -n vm-win --command-id RunPowerShellScript --scripts "Install-WindowsFeature -name Web-Server -IncludeManagementTools"'); ok(sh, 'az vm open-port -g rg-win -n vm-win --port 80'); assert.match(ok(sh, 'curl http://203.0.113.10'), /IIS/);
});
test('--query, tsv and -d', () => {
  const { sh } = fresh(); ok(sh, 'az group create -n rg-web -l centralindia'); ok(sh, 'az vm create -g rg-web -n vm-a --image Ubuntu2404 --size Standard_B2ls_v2'); ok(sh, 'az vm create -g rg-web -n vm-b --image Ubuntu2404 --size Standard_B2ls_v2');
  assert.match(ok(sh, 'az vm list -d -o table'), /PublicIps/); assert.match(ok(sh, 'az vm list -d -o table'), /203\.0\.113\.10/);
  assert.equal(ok(sh, 'az vm show -d -g rg-web -n vm-a --query publicIps -o tsv').trim(), '203.0.113.10');
  assert.equal(ok(sh, 'az vm list --query "[].name" -o tsv').trim(), 'vm-a\nvm-b');
  assert.deepEqual(JSON.parse(ok(sh, `az vm list --query "[?name=='vm-b'].{Name:name, Where:location}"`)), [{ Name: 'vm-b', Where: 'centralindia' }]);
  assert.equal(ok(sh, 'az vm list --query "length(@)"').trim(), '2'); assert.match(ok(sh, 'az vm list --query "[].name" -o table'), /Result/);
  assert.equal(JSON.parse(ok(sh, 'az vm list --query "[0].name"')), 'vm-a'); assert.equal(JSON.parse(ok(sh, 'az vm list --query "[] | [1].name"')), 'vm-b');
  assert.match(sh.run('az vm list --query "[?name="').error!, /--query/); assert.match(sh.run('az vm list --query "max_by(@, &name)"').error!, /max_by/);
  assert.match(sh.run('az storage account list -d').error!, /-d/); assert.doesNotMatch(sh.run('az storage account list -d').error!, /--database-name/);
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
  let started = false;
  const { e } = solve(lab, (x, i, done) => {
    if (!started) { started = true; assert.ok(taskStates(x.e, lab).every((t) => !t), 'a task passes at the start'); }
    assert.equal(taskStates(x.e, lab)[i], done, done ? `task ${i + 1}` : `task ${i + 1} passes before it is done`);
  });
  assert.ok(started);
  assert.ok(taskStates(e, lab).every(Boolean));
});

test('every help entry points to a real section', () => {
  for (const r of resources) for (const h of r.help) if (h.section) assert.ok(blades(r).some((b) => b.id === h.section), `${r.id} ${h.code}`);
});
test('resource menus follow the real portal: common pages, groups, Settings, Automation, then our own tools', () => {
  const menu = (id: string) => blades(resources.find((r) => r.id === id)!).map((b) => (b.group ? `${b.group} > ${b.label}` : b.label)).join(' | '), top = 'Overview | Activity log | Access control (IAM) | Tags | ';
  for (const r of resources) { assert.ok(menu(r.id).startsWith(r.directory || r.extension ? 'Overview | Activity log | ' : top), r.id); const ids = blades(r).map((b) => b.id); assert.equal(new Set(ids).size, ids.length, `${r.id}: repeated page`); }
  assert.equal(menu('storage-account'), `${top}Data storage > Containers | Data management > Redundancy | Security + networking > Networking | Settings > Configuration | Settings > Locks | Automation > Export template | Practice tools > Open a blob URL`);
  assert.match(menu('network-security-group'), /Settings > Inbound security rules \| Settings > Outbound security rules \| Settings > Locks/);
  assert.equal(menu('policy-assignment'), 'Overview | Activity log | Settings > Configuration | Settings > Parameters | Automation > Export template | Practice tools > Compliance');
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
test('Peering: two links connect, one does not, and the portal and the CLI delete them differently', () => {
  const { e, sh } = setup('az network vnet create -n va -g rg1 --address-prefixes 10.1.0.0/16', 'az network vnet create -n vb -g rg1 --address-prefixes 10.2.0.0/16', 'az network vnet create -n vc -g rg1 --address-prefixes 10.1.5.0/24');
  const go = (f: string, t: string, more = ' --allow-vnet-access') => `az network vnet peering create -g rg1 --vnet-name ${f} -n ${f}-${t} --remote-vnet ${t}${more}`, net = (n: string) => e.need(VNET, n), stat = (n: string) => net(n).children.filter((x) => x.def === 'peering').map((x) => x.props.status).join();
  const reach = (f: string, t: string) => e.runTest({ handler: 'network.checkPeer' }, net(f), { remote: t }).ok;
  has(err(sh, go('va', 'vc')), /VnetAddressSpacesOverlap/); has(err(sh, go('va', 'va')), /itself/);
  ok(sh, go('va', 'vb')); assert.equal(stat('va'), 'Initiated'); assert.equal(reach('va', 'vb'), false);
  ok(sh, go('vb', 'va', '')); assert.equal(stat('va') + stat('vb'), 'ConnectedConnected'); assert.equal(reach('va', 'vb'), false, 'one side blocks traffic');
  ok(sh, 'az network vnet peering update -g rg1 --vnet-name vb -n vb-va --allow-vnet-access true'); assert.ok(reach('va', 'vb') && reach('vb', 'va'));
  has(err(sh, 'az network vnet delete -n va -g rg1'), /in use by vb\/vb-va/); has(err(sh, 'az network vnet update -n va -g rg1 --address-prefixes 10.9.0.0/16'), /no peerings/);
  ok(sh, 'az network vnet peering delete -g rg1 --vnet-name va -n va-vb'); assert.equal(stat('vb'), 'Disconnected'); has(err(sh, go('va', 'vb')), /disconnected peering/);
  ok(sh, 'az network vnet peering delete -g rg1 --vnet-name vb -n vb-va');
  e.addChild(net('va'), 'peering', [], 'out', { remoteVnet: 'vb', remoteName: 'back' }, 'portal'); assert.equal(stat('va') + stat('vb'), 'ConnectedConnected', 'the portal makes both links');
  e.removeChild(net('va'), ['out'], 'portal'); assert.equal(stat('va') + stat('vb'), '', 'and deletes both');
  e.addChild(net('vb'), 'subnet', [], 'back', { prefix: '10.2.0.0/24' }, 'portal');
  assert.equal(code(() => e.addChild(net('va'), 'peering', [], 'out', { remoteVnet: 'vb', remoteName: 'back' }, 'portal')), 'Conflict'); assert.equal(stat('va'), '', 'nothing half made');
});
test('Peering: security groups see the other network, and a shared setup keeps its links', async () => {
  const { e, sh } = setup('az network nsg create -n g -g rg1', 'az network vnet create -n va -g rg1 --address-prefixes 10.1.0.0/16 --subnet-name s --subnet-prefixes 10.1.0.0/24', 'az network vnet create -n vb -g rg1 --address-prefixes 10.2.0.0/16', 'az network vnet subnet update -g rg1 --vnet-name va -n s --network-security-group g');
  const from = () => e.runTest({ handler: 'network.checkTraffic' }, e.need(NSG, 'g'), { direction: 'Inbound', source: '10.2.0.9', port: '22', protocol: 'Tcp' }).ok;
  assert.equal(from(), false); for (const [x, y] of [['va', 'vb'], ['vb', 'va']]) ok(sh, `az network vnet peering create -g rg1 --vnet-name ${x} -n ${x}${y} --remote-vnet ${y} --allow-vnet-access`); assert.equal(from(), true);
  const back = rebuild(await readPacked(await pack(e.state, 'x')), e.defs, e.handlers).state; assert.equal(back.resources.flatMap((r) => r.children).filter((c) => c.props.status === 'Connected').length, 2);
  ok(sh, 'az group create -n rg2 -l eastus'); ok(sh, 'az network vnet create -n far -g rg2 --address-prefixes 10.3.0.0/16'); ok(sh, 'az network vnet peering create -g rg1 --vnet-name va -n afar --remote-vnet far'); has(err(sh, 'az group delete -n rg2 --yes'), /in use by va\/afar/);
});
test('Public IP: use one that exists, move it, and never delete it while it is attached', () => {
  const { e, sh } = setup('az network public-ip create -n ip1 -g rg1', 'az vm create -n v1 -g rg1 --image Ubuntu2404 --public-ip-address ip1', 'az vm create -n v2 -g rg1 --image Ubuntu2404 --public-ip-address ""', 'az network public-ip create -n ip2 -g rg1 -l westeurope');
  const set = (v: string, ip: string) => `az network nic ip-config update -g rg1 --nic-name ${v}VMNic -n ipconfig1 --public-ip-address ${ip}`, IP = 'public-ip', act = (n: string, id: string, p = {}) => e.runAction(e.need(IP, n), e.def(IP).actions.find((a) => a.id === id)!, p, 'portal');
  has(err(sh, 'az network public-ip delete -n ip1 -g rg1'), /PublicIPAddressCannotBeDeleted/); has(err(sh, set('v2', 'ip1')), /already used by v1VMNic/); has(err(sh, set('v2', 'ip2')), /another region/); has(err(sh, set('v2', 'ip1').replace('ipconfig1', 'other')), /not offered/); has(err(sh, set('v2', 'nope')), /InvalidResourceReference/);
  act('ip1', 'dissociate'); assert.equal(code(() => act('ip1', 'dissociate')), undefined); act('ip1', 'associate', { nic: 'v2VMNic' }); assert.equal(e.need('network-interface', 'v2VMNic').props.publicIp, 'ip1');
  ok(sh, set('v2', 'null')); ok(sh, 'az network public-ip delete -n ip1 -g rg1');
});
test('Subnets: resizing keeps the addresses in use', () => {
  const { sh } = setup('az network vnet create -n va -g rg1 --address-prefixes 10.1.0.0/16 --subnet-name s --subnet-prefixes 10.1.0.0/23', 'az vm create -n v1 -g rg1 --image Ubuntu2404 --vnet-name va --subnet s'), up = (r: string) => `az network vnet subnet update -g rg1 --vnet-name va -n s --address-prefixes ${r}`;
  ok(sh, up('10.1.0.0/24')); has(err(sh, up('10.1.8.0/24')), /in use/); has(err(sh, 'az network vnet update -n va -g rg1 --address-prefixes 10.2.0.0/16'), /isn't inside/); ok(sh, 'az network vnet update -n va -g rg1 --address-prefixes 10.1.0.0/17');
});
const person = (n: string) => `${n}@practice.example`;
test('Entra users and groups live outside the subscription, and a group passes its role on', () => {
  const { e, sh } = withAccount();
  ok(sh, `az ad user create --display-name Meera --user-principal-name ${person('meera')} --password Practice-Only-1`); ok(sh, 'az ad group create --display-name sg-a --mail-nickname sg-a');
  assert.equal(JSON.stringify(e.state).includes('Practice-Only-1'), false, 'a password is never stored');
  assert.equal(e.list().length, 1, 'users are not resources of the subscription'); assert.doesNotMatch(ok(sh, 'az resource list'), /meera/);
  const meera = e.need('entra-user', person('meera')), group = e.need('entra-group', 'sg-a'), rg = e.needGroup('rg1');
  assert.throws(() => e.addChild(group, 'member', [], person('nobody'), {}, 'portal'), /no user/);
  e.addChild(group, 'member', [], person('meera'), {}, 'portal'); e.addRole(rg, 'sg-a (group)', 'Reader', 'portal');
  const see = () => e.runTest(e.def('entra-user').tests[0], meera, { resource: 'stone01' });
  assert.equal(see().data!.via, 'group'); assert.ok(e.hasRole(e.need(SA, 'stone01'), person('meera'), ['Reader']));
  e.update(meera, { accountEnabled: false }, 'portal'); assert.equal(see().data!.access, 'Deny'); e.update(meera, { accountEnabled: true }, 'portal');
  e.removeChild(group, [person('meera')], 'portal'); assert.equal(see().ok, false);
  e.addChild(group, 'member', [], person('meera'), {}, 'portal'); e.remove(meera, 'portal'); assert.equal(group.children.length, 0, 'a deleted user leaves the group'); e.remove(group, 'portal'); assert.equal(rg.roles.length, 0);
});
test('function schedules: six parts, UTC, and dates that never come', () => {
  const at = (s: string) => functions.nextRuns(s, new Date('2027-01-01T10:00:00Z'))?.map((d) => d.toISOString().slice(0, 16));
  assert.deepEqual(at('0 30 9 * * *'), ['2027-01-02T09:30', '2027-01-03T09:30', '2027-01-04T09:30']); assert.deepEqual(at('*/20 * * * *'), ['2027-01-01T10:20', '2027-01-01T10:40', '2027-01-01T11:00'], 'five parts');
  assert.deepEqual(at('0 0 8 * * 1-5')![0], '2027-01-04T08:00', 'the next Monday'); assert.deepEqual(at('0 0 0 31 2 *'), []); for (const bad of ['', 'daily', '0 61 * * * *', '0 0 25 * * *', '* * *']) assert.equal(at(bad), undefined, bad);
});
test('function packages replace each other, keep settings, and a function can only come from a package', () => {
  const { e, sh } = withAccount(); ok(sh, 'az functionapp create -n func-t1 -g rg1 --storage-account stone01 --flexconsumption-location eastus --runtime node --runtime-version 24'); const f = e.need('function-app', 'func-t1');
  assert.throws(() => e.addChild(f, 'function', [], 'x', {}, 'portal'), /when you deploy/); ok(sh, 'az functionapp config appsettings set -n func-t1 -g rg1 --settings GREETING=Hi'); ok(sh, 'az functionapp deployment source config-zip -n func-t1 -g rg1 --src shop.zip'); ok(sh, 'az functionapp deployment source config-zip -n func-t1 -g rg1 --src hello.zip');
  assert.deepEqual(f.children.map((c) => c.name).sort(), ['GREETING', 'hello']); assert.match(sh.run('curl https://func-t1.azurewebsites.net/api/hello').error!, /401/);
  const key = JSON.parse(ok(sh, 'az functionapp function keys list -n func-t1 -g rg1 --function-name hello'))[0].value; assert.match(ok(sh, `curl "https://func-t1.azurewebsites.net/api/hello?code=${key}"`), /Hi/);
  assert.match(sh.run('az functionapp create -n func-t2 -g rg1 --storage-account stone01 --flexconsumption-location eastus --runtime python --runtime-version 24').error!, /3\.14/);
});
test('Cosmos DB, SQL and Container Apps: cost follows what is inside, and limits hold', () => {
  const { e, sh } = withAccount(), base = e.total(); ok(sh, 'az cosmosdb create -n cosmos-t1 -g rg1'); ok(sh, 'az cosmosdb sql database create -a cosmos-t1 -g rg1 -n d'); ok(sh, 'az cosmosdb sql container create -a cosmos-t1 -g rg1 -d d -n c -p /id --throughput 400');
  const one = e.total() - base; assert.ok(one > 0); ok(sh, 'az cosmosdb sql container throughput update -a cosmos-t1 -g rg1 -d d -n c --throughput 800'); assert.equal(e.total() - base, one * 2);
  for (const bad of ['450', '300']) assert.ok(sh.run(`az cosmosdb sql container throughput update -a cosmos-t1 -g rg1 -d d -n c --throughput ${bad}`).error, bad); assert.throws(() => e.updateChild(e.need('cosmos-account', 'cosmos-t1'), ['d', 'c'], { partitionKey: '/x' }, 'portal'), /new container/);
  assert.match(sh.run('az sql server create -n sql-t1 -g rg1 --external-admin-name asha@practice.example').error!, /required/); assert.match(sh.run('az sql server create -n sql-t1 -g rg1 --enable-ad-only-auth false --external-admin-name asha@practice.example').error!, /Entra sign-in only/); assert.ok(sh.run('az sql server create -n sql-t1 -g rg1 --admin-user a --admin-password b').error);
  ok(sh, 'az sql server create -n sql-t1 -g rg1 --enable-ad-only-auth --external-admin-name asha@practice.example'); assert.ok(sh.run('az sql server firewall-rule create -g rg1 -s sql-t1 -n r --start-ip-address 10.0.0.9 --end-ip-address 10.0.0.1').error); assert.ok(sh.run('az sql db create -g rg1 -s sql-t1 -n d --service-objective GP_S_Gen5_1 --auto-pause-delay 5').error);
  ok(sh, 'az containerapp env create -n env-t -g rg1'); ok(sh, 'az containerapp create -n ca-t -g rg1 --environment env-t --image mcr.microsoft.com/k8se/quickstart:latest'); assert.match(sh.run('az containerapp env delete -n env-t -g rg1 --yes').error!, /ca-t/); assert.ok(sh.run('az containerapp update -n ca-t -g rg1 --min-replicas 20').error, 'more than the maximum');
});
test('an alert needs a practice address, a running VM and enough busy minutes', () => {
  const { e, sh } = withAccount(); assert.ok(sh.run('az monitor action-group create -n ag -g rg1 --action email me me@gmail.com').error, 'no real address'); ok(sh, 'az vm create -n vm1 -g rg1 --image Ubuntu2404'); ok(sh, 'az monitor metrics alert create -n a1 -g rg1 --scopes vm1 --condition "avg Percentage CPU > 50" --window-size 1h');
  const a = e.need('metric-alert', 'a1'), sim = (cpu: number, minutes: number) => e.runTest(e.def('metric-alert').tests[0], a, { cpu, minutes }).data!; assert.equal(sim(100, 10).fires, false); assert.equal(sim(100, 60).fires, true); assert.equal(sim(100, 60).notified, false); assert.equal(a.location, 'global'); assert.equal(a.props.severity, 2, 'the default of the command');
  ok(sh, 'az vm deallocate -n vm1 -g rg1'); assert.equal(sim(100, 60).fires, false); assert.ok(sh.run('az monitor metrics alert create -n a2 -g rg1 --scopes vm1 --condition "sum of bytes"').error);
  const b = bicepFor(e, a); assert.match(b, /'odata\.type': 'Microsoft\.Azure\.Monitor\.SingleResourceMultipleMetricCriteria'/); assert.match(b, /windowSize: 'PT1H'/); assert.match(b, /location: 'global'/); assert.match(b, /scopes: \[\s+resourceId\(/);
});
test('a shared setup brings users, groups, functions and nested items back', async () => {
  const { e, sh } = withAccount(); for (const c of ['az ad group create --display-name sg-a --mail-nickname x', `az ad user create --display-name M --user-principal-name ${person('meera')} --password x`, `az ad group member add --group sg-a --member-id ${person('meera')}`, 'az functionapp create -n func-t1 -g rg1 --storage-account stone01 --flexconsumption-location eastus --runtime node --runtime-version 24', 'az functionapp deployment source config-zip -n func-t1 -g rg1 --src shop.zip', 'az cosmosdb create -n cosmos-t1 -g rg1', 'az cosmosdb sql database create -a cosmos-t1 -g rg1 -n d', 'az cosmosdb sql container create -a cosmos-t1 -g rg1 -d d -n c -p /id', 'az containerapp env create -n env-t -g rg1', 'az containerapp create -n ca-t -g rg1 --environment env-t --image registry.practice.example/shop:v1']) ok(sh, c);
  e.addRole(e.needGroup('rg1'), 'sg-a (group)', 'Reader', 'portal'); const plain = (s: typeof e.state) => JSON.stringify([...s.resources].sort((a, b) => a.name.localeCompare(b.name)), (k, v) => (k === 'created' ? 0 : v));
  assert.equal(plain(rebuild(await readPacked(await pack(e.state, 't')), e.defs, e.handlers).state), plain(e.state));
});
test('planned labs are listed once and never repeat a finished lab', () => {
  const { soon } = readPortalData();
  for (const s of soon) assert.ok(s.labs.length, `${s.name} has no planned lab, so remove it`);
  const titles = [...labs.map((l) => l.title), ...soon.flatMap((s) => s.labs.map((l) => l.title))]; assert.equal(new Set(titles).size, titles.length);
});
test('DNS: names, CNAME rules and lookups', () => {
  const { e, sh } = fresh(); ok(sh, 'az group create -n rg1 -l eastus'); ok(sh, 'az network dns zone create -n shop.example -g rg1'); const at = '-g rg1 -z shop.example', look = (name: string) => e.runTest(e.def('dns-zone').tests[0], e.need('dns-zone', 'shop.example'), { name });
  assert.ok(sh.run('az network dns zone create -n contoso.com -g rg1').error, 'only practice domains'); assert.match(sh.run(`az network dns record-set cname set-record ${at} -n @ -c a.example`).error!, /top of the domain/);
  ok(sh, `az network dns record-set a add-record ${at} -n @ -a 203.0.113.9`); ok(sh, `az network dns record-set cname set-record ${at} -n www -c shop.example`); assert.equal(look('www.shop.example').data!.answer, '203.0.113.9');
  assert.ok(sh.run(`az network dns record-set a add-record ${at} -n www -a 203.0.113.8`).error, 'a CNAME shares its name with nothing'); assert.ok(sh.run(`az network dns record-set a add-record ${at} -n x -a 999.1.1.1`).error);
  ok(sh, `az network dns record-set a add-record ${at} -n api.shop.example -a 203.0.113.7`); assert.match(String(look('api.shop.example').data!.why), /adds its own name/); ok(sh, `az network dns record-set a add-record ${at} -n "*" -a 203.0.113.5`); assert.equal(look('any.shop.example').data!.answer, '203.0.113.5');
  ok(sh, `az network dns record-set cname set-record ${at} -n l1 -c l2.shop.example`); ok(sh, `az network dns record-set cname set-record ${at} -n l2 -c l1.shop.example`); assert.match(String(look('l1.shop.example').data!.why), /circle/); assert.equal(look('shop.other').ok, false);
});
test('Bastion: subnet, address, reach and network rules', () => {
  const { e, sh } = fresh(); for (const c of ['az group create -n rg1 -l eastus', 'az network vnet create -n v1 -g rg1 --address-prefixes 10.0.0.0/16 --subnet-name app --subnet-prefixes 10.0.0.0/24', 'az network public-ip create -n ip1 -g rg1', 'az vm create -n vm1 -g rg1 --image Ubuntu2404 --size Standard_B2ls_v2 --vnet-name v1 --subnet app --public-ip-address ""']) ok(sh, c);
  const make = 'az network bastion create -n b1 -g rg1 --vnet-name v1 --public-ip-address ip1 --sku Basic', go = () => e.runTest(e.def('bastion-host').tests[0], e.need('bastion-host', 'b1'), { vm: 'vm1' });
  assert.match(sh.run(make).error!, /AzureBastionSubnet/); ok(sh, 'az network vnet subnet create -g rg1 --vnet-name v1 -n AzureBastionSubnet --address-prefixes 10.0.1.0/27'); assert.match(sh.run(make).error!, /\/26 or larger/);
  ok(sh, 'az network vnet subnet update -g rg1 --vnet-name v1 -n AzureBastionSubnet --address-prefixes 10.0.1.0/26'); ok(sh, make); assert.equal(go().ok, true); assert.equal(go().data!.publicIp, false);
  assert.ok(sh.run('az network public-ip delete -n ip1 -g rg1').error, 'its address is in use'); assert.ok(sh.run('az network vnet subnet delete -g rg1 --vnet-name v1 -n AzureBastionSubnet').error, 'its subnet is in use');
  ok(sh, 'az network nsg create -n n1 -g rg1'); ok(sh, 'az network nsg rule create -g rg1 --nsg-name n1 -n no-ssh --priority 100 --access Deny --protocol Tcp --destination-port-ranges 22'); ok(sh, 'az network vnet subnet update -g rg1 --vnet-name v1 -n app --network-security-group n1'); assert.match(String(go().data!.why), /no-ssh/);
  ok(sh, 'az network vnet subnet update -g rg1 --vnet-name v1 -n app --network-security-group ""'); ok(sh, 'az vm deallocate -n vm1 -g rg1'); assert.equal(go().ok, false);
});
test('Azure Policy: refuses, reports and leaves old resources alone', () => {
  const { e, sh } = fresh(), L = 'e56962a6-4747-49cd-b67b-bf8b01975c4c', T = '871b6d14-10aa-478d-b590-94f262ecfa99', S = 'cccc23c7-8427-4f53-ad12-b6a63eb452b3', no = (c: string, re = /RequestDisallowedByPolicy/) => { const n = e.state.resources.length, r = sh.run(c); assert.match(r.error ?? '', re, c); assert.equal(e.state.resources.length, n, `${c} left something behind`); };
  for (const c of ['az group create -n rg1 -l eastus', 'az group create -n rg2 -l eastus', 'az storage account create -n stold0001 -g rg1', `az policy assignment create -n loc -g rg1 --policy ${L} -p '{"listOfAllowedLocations":{"value":["Central India","uksouth"]}}'`]) ok(sh, c);
  const loc = e.need('policy-assignment', 'loc'), test = (a = loc) => e.runTest(e.def(a.def).tests[0], a, {}); assert.equal(loc.props.locations, 'centralindia,uksouth');
  // The old account stays and is reported. It can't be changed while it breaks the rule, but it can be deleted.
  assert.deepEqual([test().data!.bad, test().data!.total], [1, 1]); no('az storage account create -n stnew0001 -g rg1 -l eastus'); no('az storage account update -n stold0001 -g rg1 --tags a=b'); no('az vm create -n vm1 -g rg1 --image Ubuntu2404');
  ok(sh, 'az storage account create -n stnew0001 -g rg1 -l uksouth'); ok(sh, 'az storage account create -n stfree001 -g rg2'); ok(sh, 'az network dns zone create -n shop.example -g rg1');
  const bad = e.validate({ def: 'storage-account', name: 'stform001', group: 'rg1', location: 'eastus', props: { ...e.need('storage-account', 'stnew0001').props }, tags: [] }); assert.deepEqual(bad.map((x) => [x.field, x.code]), [['location', 'RequestDisallowedByPolicy']]);
  // Report only, and the Audit and Disabled effects, refuse nothing.
  ok(sh, 'az policy assignment update -n loc -g rg1 --enforcement-mode DoNotEnforce'); ok(sh, 'az storage account update -n stold0001 -g rg1 --tags a=b'); assert.equal(test().data!.bad, 1); ok(sh, `az policy assignment update -n loc -g rg1 --enforcement-mode Default --params '{"effect":{"value":"Disabled"}}'`); assert.equal(test().data!.total, 0);
  // Tags: what is made together with a VM gets its tags, as with az vm create --tags.
  ok(sh, `az policy assignment create -n tag -g rg2 --policy ${T} --params "{'tagName':{'value':'Owner'}}"`); no('az vm create -n vm2 -g rg2 --image Ubuntu2404'); ok(sh, 'az vm create -n vm2 -g rg2 --image Ubuntu2404 --size Standard_B2ls_v2 --tags owner=me'); assert.ok(e.inGroup('rg2').filter((r) => r.def !== 'policy-assignment' && r.name !== 'stfree001').every((r) => r.tags.owner === 'me')); no('az vm update -n vm2 -g rg2 --tags a=b');
  // A resize is refused and undone.
  ok(sh, `az policy assignment create -n size -g rg2 --policy ${S} --params '{"listOfAllowedSKUs":{"value":["Standard_B2ls_v2"]}}'`); no('az vm resize -n vm2 -g rg2 --size Standard_D4s_v5'); assert.equal(e.need('virtual-machine', 'vm2').props.size, 'Standard_B2ls_v2'); ok(sh, 'az vm stop -n vm2 -g rg2');
  // Mistakes in the command.
  const make = (p: string, x = '') => `az policy assignment create -n x -g rg1 --policy ${p} ${x}`; no(make(L), /Allowed locations is required/); no(make('"Allowed locations"'), /az policy definition list/); no(make(L, '--params {tagName}'), /valid JSON/); no(make(L, `--params '{"tagName":{"value":"a"}}'`), /not a parameter here. Use listOfAllowedLocations, effect/); no(make(L, `--params '{"listOfAllowedLocations":{"value":"uksouth"}}'`), /needs a list/); no(make(L, `--params '{"listOfAllowedLocations":{"value":["mars"]}}'`), /'mars' is not offered/); no(make(L, `--params '{"constructor":{"value":1}}'`), /not a parameter/);
  assert.equal(ok(sh, `az policy definition list --query "[?displayName=='Allowed locations'].name" -o tsv`), L); assert.match(ok(sh, 'az policy state list -g rg2 -a size -o table'), /NonCompliant|Compliant/); assert.match(ok(sh, 'az policy assignment show -n tag -g rg2'), /"tagName": \{\s+"value": "Owner"/); assert.ok(sh.run('az policy state trigger-scan').note);
  const b = bicepFor(e, e.need('policy-assignment', 'size')); assert.match(b, /listOfAllowedSKUs: \{\s+value: \[\s+'Standard_B2ls_v2'/); assert.doesNotMatch(b, /location:|tags:/);
  ok(sh, 'az policy assignment delete -n tag -g rg2'); ok(sh, 'az vm update -n vm2 -g rg2 --tags a=b');
});
test('a shared setup with a policy opens, even when a resource breaks it', async () => {
  const { e, sh } = fresh(); for (const c of ['az group create -n rg1 -l eastus', 'az storage account create -n stold0001 -g rg1', `az policy assignment create -n loc -g rg1 --policy e56962a6-4747-49cd-b67b-bf8b01975c4c --params '{"listOfAllowedLocations":{"value":["uksouth"]}}'`]) ok(sh, c);
  const back = rebuild(await readPacked(await pack(e.state, 'x')), e.defs, e.handlers); assert.equal(back.state.resources.length, 3); assert.equal(back.state.resources.find((r) => r.def === 'policy-assignment')!.props.locations, 'uksouth');
});
test('Microsoft Foundry: models, shared quota, projects and grounded agents', () => {
  const { e, sh } = fresh(), A = 'az cognitiveservices account', mk = (n: string, l = 'eastus') => `${A} create -n ${n} -g rg1 -l ${l} --kind AIServices --sku S0 --yes`, dep = (n: string, d: string, c: number, x = '--model-name gpt-5-mini --model-version 2025-08-07') => `${A} deployment create -n ${n} -g rg1 --deployment-name ${d} ${x} --model-format OpenAI --sku-name GlobalStandard --sku-capacity ${c}`, no = (c: string, re: RegExp) => assert.match(sh.run(c).error ?? '', re, c);
  ok(sh, 'az group create -n rg1 -l eastus'); for (const [n, l] of [['fd-a-0042', 'eastus'], ['fd-b-0042', 'eastus'], ['fd-c-0042', 'uksouth']]) ok(sh, mk(n, l)); const a = e.need('foundry-resource', 'fd-a-0042'), run = (i: number, p: Record<string, string>) => e.runTest(e.def(a.def).tests[i], a, p);
  assert.equal(a.props.domain, 'fd-a-0042'); assert.match(ok(sh, `${A} show -n fd-a-0042 -g rg1`), /"kind": "AIServices"/); assert.ok(e.principals().includes('fd-a-0042 (app identity)'));
  // One quota for a region, model and type, across resources.
  ok(sh, dep('fd-a-0042', 'chat', 60)); no(dep('fd-b-0042', 'chat', 50), /40K of 100K/); ok(sh, dep('fd-c-0042', 'chat', 100)); ok(sh, dep('fd-b-0042', 'vec', 100, '--model-name text-embedding-3-small --model-version 1')); ok(sh, dep('fd-a-0042', 'chat', 100)); assert.equal(a.children.length, 1); no(dep('fd-a-0042', 'xx', 1, '--model-name gpt-5-mini --model-version 1999-01-01'), /DeploymentModelNotSupported/); no(mk('openai'), /CustomDomainInUse/);
  assert.equal(run(1, { deployment: 'chat', calls: '200', tokens: '500' }).ok, true); assert.equal(run(1, { deployment: 'chat', calls: '201', tokens: '500' }).data!.answered, 200); assert.match(run(0, { deployment: 'gpt-5-mini', message: 'x' }).title, /404/); assert.equal(e.runTest(e.def(a.def).tests[0], e.need(a.def, 'fd-b-0042'), { deployment: 'vec', message: 'x' }).ok, false);
  // Projects need the switch. An agent needs a chat model, and answers from its files only with File search on.
  ok(sh, `${A} update -n fd-c-0042 -g rg1 --allow-project-management false`); no(`${A} project create -n fd-c-0042 -g rg1 --project-name p1 -l uksouth`, /Project management is off/); ok(sh, `${A} project create -n fd-a-0042 -g rg1 --project-name p1 -l eastus`); assert.match(ok(sh, `${A} project show -n fd-a-0042 -g rg1 --project-name p1`), /fd-a-0042\.services\.ai\.azure\.com\/api\/projects\/p1/);
  const agent = { model: 'chat', instructions: 'Be kind.' }; e.addChild(a, 'agent', ['p1'], 'helper', agent, 'portal'); e.addChild(a, 'file', ['p1', 'helper'], 'r.md', { text: 'We open at nine. Toys can be returned within 30 days.' }, 'portal');
  const ask = (question: string) => run(2, { agent: 'helper', question }); assert.equal(ask('When can I return a toy?').data!.grounded, false); e.updateChild(a, ['p1', 'helper'], { fileSearch: true }, 'portal'); assert.match(ask('How long can I return toys?').text, /^Toys can be returned within 30 days\. \(Source: r\.md\)/); assert.equal(ask('Who is the president?').data!.grounded, false);
  assert.throws(() => e.addChild(e.need(a.def, 'fd-b-0042'), 'project', [], 'p2', {}, 'portal') && e.addChild(e.need(a.def, 'fd-b-0042'), 'agent', ['p2'], 'bad', { model: 'vec', instructions: 'x' }, 'portal'), /embedding model/);
  const b = bicepFor(e, a); assert.match(b, /accounts\/deployments@/); assert.match(b, /accounts\/projects@[^]*location: 'eastus'/); assert.match(b, /allowProjectManagement: true/);
});
test('Service Bus: tiers, copies and dead letters', () => {
  const { e, sh } = fresh(), at = '-g rg1 --namespace-name sbns-t-0042'; ok(sh, 'az group create -n rg1 -l eastus'); ok(sh, 'az servicebus namespace create -n sbns-t-0042 -g rg1 --sku Basic'); const ns = e.need('service-bus-namespace', 'sbns-t-0042'), run = (i: number, p: Record<string, string>) => e.runTest(e.def(ns.def).tests[i], ns, p);
  assert.match(sh.run(`az servicebus topic create ${at} -n t1`).error!, /Basic tier has no topics/); assert.ok(sh.run('az servicebus namespace create -n shop-sb -g rg1').error); ok(sh, 'az servicebus namespace update -n sbns-t-0042 -g rg1 --sku Standard'); ok(sh, `az servicebus topic create ${at} -n t1`);
  assert.equal(run(0, { topic: 't1' }).ok, false); ok(sh, `az servicebus topic subscription create ${at} --topic-name t1 -n s1`); assert.equal(run(0, { topic: 't1' }).data!.copies, 1); assert.ok(sh.run('az servicebus namespace update -n sbns-t-0042 -g rg1 --sku Basic').error, 'topics hold it on Standard'); assert.ok(sh.run('az servicebus namespace update -n sbns-t-0042 -g rg1 --sku Premium').error);
  ok(sh, `az servicebus queue create ${at} -n q1 --max-delivery-count 2`); assert.equal(run(1, { queue: 'q1', tries: '2' }).ok, true); assert.equal(run(1, { queue: 'q1', tries: '3' }).data!.deadLetter, true); assert.ok(sh.run(`az servicebus queue create ${at} -n q2 --max-delivery-count 0`).error);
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
  assert.deepEqual(LAB_PAGES.map((p) => p.lab).sort(), labs.filter((l) => l.mode !== 'exam').map((l) => l.id).sort(), 'every lab has one page, and exam labs have none');
  for (const k of ['path', 'title', 'description', 'h1'] as const) assert.equal(new Set(LAB_PAGES.map((p) => p[k])).size, LAB_PAGES.length, `two lab pages share a ${k}`);
  for (const p of LAB_PAGES) assert.ok(resources.some((r) => r.id === p.resource), p.resource);
  for (const p of [...SERVICE_PAGES, ...ERROR_PAGES, ...LAB_PAGES, ...ORG_PAGES]) { assert.ok(n(p.answer) >= 40 && n(p.answer) <= 60, `${p.path}: ${n(p.answer)} words`); assert.ok(p.title.length <= 65 && p.description.length >= 70 && p.description.length <= 165, `${p.path}: title ${p.title.length}, description ${p.description.length}`); }
});
test('lab packs: six of them, and every lab exists once per pack', () => {
  assert.equal(PACKS.length, 6);
  for (const p of PACKS) { const l = packLabs(p); assert.equal(new Set(l).size, l.length, p.id); for (const r of l) assert.ok(r.startsWith('portal-') ? labs.some((x) => x.id === r) : labsForExam(r.split('/')[0]).some((x) => x.id === r.split('/')[1]), `${p.id}: ${r}`); }
  for (const o of ORG_PAGES) for (const p of o.packs) assert.ok(PACKS.some((x) => x.id === p), p);
});
const homework: Assignment = { v: 1, id: 'abcd1234', title: 'Week 3: café & storage', labs: ['portal-storage-publish-image', 'az-900/locks-and-tags'], mode: 'exam', due: '2027-02-01' };
test('an assignment link comes back the same, and damaged or odd links are refused', () => {
  const code = encodeAssignment(homework); assert.match(code, /^[\w-]+$/); assert.deepEqual(decodeAssignment(code), homework); assert.match(newId(), /^[a-z0-9]{8}$/);
  const raw = (o: unknown) => btoa(JSON.stringify(o)), good = { v: 1, i: 'abcd1234', t: 'x', l: ['portal-a'], m: 'p' }; assert.ok(decodeAssignment(raw(good)));
  for (const bad of ['', 'zzz', code.slice(0, 20), raw({ ...good, v: 2 }), raw({ ...good, l: [] }), raw({ ...good, l: ['../evil'] }), raw({ ...good, l: ['javascript:alert(1)'] }), raw({ ...good, l: Array.from({ length: 41 }, (_, i) => `portal-${i}`) }), raw({ ...good, d: '2027-02-31' }), raw({ ...good, i: '<b>' })]) assert.equal(decodeAssignment(bad), null, bad);
});
test('a result file is read back, edits are noticed, and the newest copy wins', () => {
  const r = makeResult(homework, 'Seat 12', [{ id: 'portal-storage-publish-image', done: true, score: 75, minutes: 9, at: '2027-01-30T10:00:00.000Z' }], new Date('2027-01-30T11:00:00Z')), text = JSON.stringify(r, null, 2);
  assert.equal(readResult(text)!.intact, true); assert.equal(readResult(text.replace('75', '100'))!.intact, false); assert.equal(readResult(text.replace('Seat 12', 'Seat 13'))!.intact, false);
  for (const bad of ['', '[]', '{}', 'null', text.replace('portal-storage-publish-image', '<img src=x>')]) assert.equal(readResult(bad), null);
  const later = makeResult(homework, 'seat 12', r.labs, new Date('2027-01-31T11:00:00Z')); assert.deepEqual(newestOnly([{ file: later }, { file: r }]).map((x) => x.file.created), [later.created]);
  assert.equal(isLate('2027-02-01T12:00:00', '2027-02-01'), false); assert.equal(isLate('2027-02-02T00:00:01', '2027-02-01'), true); assert.equal(isLate(null, '2027-02-01'), false);
});
test('the CSV is labelled as not verified and cannot start a formula', () => {
  const csv = toCsv([{ file: makeResult({ ...homework, title: 'A, "B"' }, '=HYPERLINK("x")', [{ id: 'portal-vm-exam', done: false, score: null, minutes: null, at: null }]), intact: true }], () => '+lab'), row = csv.split('\r\n')[1];
  assert.equal(row, `"A, ""B""","'=HYPERLINK(""x"")",'+lab,No,,,,,Unchanged,"Self-reported, not verified"`); assert.ok(csv.startsWith('\ufeff'));
});

/* ---------- guided labs: what is still different ---------- */
const atStep = (id: string, n: number) => {
  const lab = labs.find((l) => l.id === id)!, { e, sh } = fresh(); for (const c of [...lab.startState, ...lab.tasks.slice(0, n).map((t) => t.cli).filter(Boolean)]) ok(sh, c);
  return { e, sh, t: lab.tasks[n], tell: (line: string) => { const was = snapshot(e); ok(sh, line); return missing(e, lab.tasks[n], was); } };
};
test('guided labs say what is different when a step stays open', () => {
  const rg = atStep('portal-rg-project', 0);
  assert.equal(nameToCopy(rg.e, rg.t), 'rg-website');
  assert.equal(rg.tell('az group create -n rg-webiste -l centralindia'), 'You created rg-webiste. This step needs the name rg-website.');
  assert.equal(atStep('portal-rg-project', 1).tell('az group update -n rg-website --tags env=prod'), 'rg-website still needs the tag env = dev.');
  const two = atStep('portal-rg-project', 2); ok(two.sh, 'az group create -n rg-other -l eastus');
  assert.equal(two.tell('az network vnet create -n vnet-website -g rg-other'), 'vnet-website is in rg-other. This step needs it in rg-website.');
  assert.match(atStep('portal-storage-publish-image', 1).tell('az storage account create -n stweb0142 -g rg-web --sku Standard_LRS'), /^On stweb0142, .+ is Off\. This step needs On\.$/);
  const box = atStep('portal-storage-publish-image', 2);
  assert.match(box.tell('az storage container create --account-name stweb0142 -n image --public-access blob'), /^You added image \(.+\)\. This step needs images\.$/);
  assert.match(box.tell('az storage container create --account-name stweb0142 -n images'), /^On images, .+ This step needs .+\.$/);
  // Something unrelated to the step says nothing.
  assert.equal(atStep('portal-storage-publish-image', 1).tell('az group create -n rg-else -l eastus'), '');
});
test('a name to copy is always one the open step asks for', () => {
  let found = 0;
  for (const lab of labs.filter((l) => l.mode === 'guided')) lab.tasks.forEach((t, i) => { const { e } = (() => { try { return atStep(lab.id, i); } catch { return { e: null }; } })(); if (!e) return; const n = nameToCopy(e, t); if (n) { found++; assert.ok(t.text.includes(`**${n}**`)); } });
  assert.ok(found > 20, `only ${found} names`);
});
