/**
 * "Take it to real Azure": every generated Bicep file is compiled with Microsoft's own compiler, and both scripts run
 * against a stand-in for `az`. Nothing here signs in to Azure.   npm run check:portal
 * Needs the Bicep CLI: az bicep install
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fresh, labs, ok, resources, solve } from './portal-kit';
import type { Engine } from '../../src/lib/portal/engine';
import type { ChildDef, FieldDef } from '../../src/lib/portal/schema';
import { RULES, addressProblem, wide } from '../../src/lib/portal/takeout/rules';
import { TAG, makeFiles, makePlan } from '../../src/lib/portal/takeout/plan';
import { zip } from '../../src/lib/portal/takeout/zip';

const KEY = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPracticeKeyForTestsOnlyNotARealKeyAtAll0000000';
const ROOT = mkdtempSync(join(tmpdir(), 'takeout-')); process.on('exit', () => rmSync(ROOT, { recursive: true, force: true }));
const BICEP = [process.env.BICEP, join(homedir(), '.azure/bin/bicep'), '/opt/homebrew/bin/bicep', '/usr/local/bin/bicep'].find((x) => x && existsSync(x));
const bicep = (...a: string[]) => { assert.ok(BICEP, 'The Bicep CLI is missing. Run: az bicep install'); const r = spawnSync(BICEP!, a, { encoding: 'utf8', env: { ...process.env, SSH_PUBLIC_KEY: KEY }, maxBuffer: 1e9 }); return { ok: r.status === 0, err: r.stderr, out: r.stdout }; };
const files = (e: Engine, g = 'rg1', address = '') => { const p = makePlan(e, e.needGroup(g)); return { p, f: makeFiles(p, address, '₹1,000', 'BRAND') }; };
const write = (dir: string, f: Record<string, string>) => { mkdirSync(dir, { recursive: true }); for (const [n, t] of Object.entries(f)) writeFileSync(join(dir, n), t); return dir; };
const build = (...lines: string[]) => { const x = fresh(); ok(x.sh, 'az group create -n rg1 -l centralindia'); for (const l of lines) ok(x.sh, l); return x; };
const FIVE = ['az storage account create -n stshop0142 -g rg1 --sku Standard_LRS --allow-blob-public-access true', 'az storage container create -n images --account-name stshop0142 --public-access blob', 'az storage container create -n logs --account-name stshop0142',
  'az network nsg create -n nsg1 -g rg1', 'az network nsg rule create -g rg1 --nsg-name nsg1 -n ssh --priority 100 --destination-port-ranges 22', 'az network nsg rule create -g rg1 --nsg-name nsg1 -n web --priority 110 --destination-port-ranges 80 443',
  'az network vnet create -n vnet1 -g rg1 --subnet-name web --subnet-prefixes 10.0.0.0/24', 'az network vnet subnet update -g rg1 --vnet-name vnet1 -n web --network-security-group nsg1',
  'az vm create -n vm1 -g rg1 --image Ubuntu2404 --size Standard_B2ls_v2 --vnet-name vnet1 --subnet web --nsg nsg1 --generate-ssh-keys', 'az vm run-command invoke -g rg1 -n vm1 --command-id RunShellScript --scripts "apt-get update && apt-get install -y nginx"'];
const why = (p: ReturnType<typeof makePlan>, kind?: string) => p.warnings.filter((w) => !kind || w.kind === kind).map((w) => w.text).join('\n'), gone = (p: ReturnType<typeof makePlan>) => p.left.map((l) => `${l.what}: ${l.why}`).join('\n');
/** Every allow rule in the Bicep text that lets everyone reach SSH or RDP. Reads the file itself, not our own rules. */
const exposed = (bicepText: string) => bicepText.split(/\n\s*\{\n\s*name: '/).slice(1).filter((b) => /access: 'Allow'/.test(b) && /direction: 'Inbound'/.test(b) && /sourceAddressPrefix(es)?: (\[[^\]]*)?'(\*|[Ii]nternet|(?!10\.)[\d.]+\/\d)'/.test(b)).filter((b) => {
  const ports = /destinationPortRanges: \[([^\]]*)\]/.exec(b)?.[1] ?? /destinationPortRange: ('[^']*')/.exec(b)?.[1] ?? '';
  return [...ports.matchAll(/'([^']*)'/g)].some(([, p]) => p === '*' || [22, 3389].some((n) => { const [x, y = x] = p.split('-').map(Number); return n >= x && n <= y; }));
});

/** Designs to compile. They are compiled together at the end of this file, which is much faster than one by one. */
const designs = new Map<string, Record<string, string>>();
const keep = (name: string, f: Record<string, string>) => { if (![...designs.values()].some((x) => x['main.bicep'] === f['main.bicep'] && x['resources.bicep'] === f['resources.bicep'])) designs.set(name.replace(/\W+/g, '-'), f); };

test('the five services go out in full, and the files compile on their own without one warning', () => {
  const { e } = build(...FIVE), { p, f } = files(e, 'rg1', '203.0.113.25'); keep('five', f);
  assert.deepEqual(Object.keys(f), ['main.bicep', 'resources.bicep', 'main.bicepparam', 'README.md', 'deploy.sh', 'cleanup.sh']); assert.deepEqual(p.left, []);
  const r = bicep('build-params', join(write(join(ROOT, 'five'), f), 'main.bicepparam'), '--stdout'); assert.ok(r.ok, r.err); assert.equal(r.err.trim(), '');
  const { templateJson, parametersJson } = JSON.parse(r.out), main = JSON.parse(templateJson), of = (t: any): any[] => Object.values(t.resources), inner = of(main).find((x: any) => x.type === 'Microsoft.Resources/deployments'), made = of(inner.properties.template);
  const group = of(main).find((x: any) => x.type === 'Microsoft.Resources/resourceGroups'); assert.equal(group.tags.createdBy, TAG); assert.match(main.$schema, /subscriptionDeploymentTemplate/);
  for (const t of ['Storage/storageAccounts', 'Storage/storageAccounts/blobServices/containers', 'Network/virtualNetworks', 'Network/networkSecurityGroups', 'Network/networkInterfaces', 'Network/publicIPAddresses', 'Compute/virtualMachines']) assert.ok(made.some((x: any) => x.type === `Microsoft.${t}`), t);
  for (const x of made) if (!/blobServices/.test(x.type)) assert.equal(x.tags.createdBy, TAG, x.type);
  const vm = made.find((x: any) => x.type.endsWith('/virtualMachines')).properties; assert.equal(vm.osProfile.adminPassword, undefined); assert.equal(vm.osProfile.linuxConfiguration.disablePasswordAuthentication, true); assert.equal(vm.osProfile.linuxConfiguration.ssh.publicKeys[0].keyData, "[parameters('sshPublicKey')]");
  assert.equal(vm.storageProfile.osDisk.managedDisk.storageAccountType, 'Premium_LRS'); assert.match(vm.osProfile.customData, /nginx/);
  const params = JSON.parse(parametersJson).parameters; assert.equal(params.resourceGroupName.value, 'practice-rg1'); assert.equal(params.allowedAddress.value, '203.0.113.25'); assert.equal(params.adminUsername.value, 'azureuser');
  assert.match(why(p, 'public'), /Anyone on the internet can read blobs in images/); assert.match(why(p, 'names'), /stshop0142 must be unique/); assert.match(why(p, 'ports'), /rule ssh: it opens port 22 to everyone/); assert.match(why(p, 'ports'), /ports 80, 443 are open to everyone/); assert.doesNotMatch(why(p), /OsDisk/);
  assert.match(f['README.md'], /Welcome to nginx!/); assert.match(f['README.md'], /doesn't stop spending/); assert.match(f['README.md'], /pricing\/calculator/); assert.match(f['README.md'], /Sample price/);
});
test('Bicep follows the shared state, not fixed text', () => {
  const { e, sh } = build(...FIVE), one = files(e).f['resources.bicep']; ok(sh, 'az network nsg rule delete -g rg1 --nsg-name nsg1 -n web'); ok(sh, 'az storage container create -n extra --account-name stshop0142');
  const two = files(e).f['resources.bicep']; assert.match(one, /'443'/); assert.doesNotMatch(two, /'443'/); assert.match(two, /name: 'extra'/);
});
test('SSH and RDP are never open to everyone', () => {
  const n = 'az network nsg rule create -g rg1 --nsg-name nsg1', { e } = build('az network nsg create -n nsg1 -g rg1', `${n} -n any --priority 100 --destination-port-ranges "*"`, `${n} -n range --priority 110 --destination-port-ranges 20-30 --source-address-prefixes Internet`, `${n} -n rdp --priority 120 --destination-port-ranges 80 3389 --source-address-prefixes 0.0.0.0/0`, `${n} -n half --priority 130 --destination-port-ranges 22 --source-address-prefixes 0.0.0.0/1 128.0.0.0/1`,
    `${n} -n mine --priority 140 --destination-port-ranges 22 --source-address-prefixes 203.0.113.9`, `${n} -n inside --priority 150 --destination-port-ranges 22 --source-address-prefixes 10.0.0.0/8`, `${n} -n block --priority 160 --destination-port-ranges 22 --access Deny`, `${n} -n web --priority 170 --destination-port-ranges 80`);
  const { p, f } = files(e), b = f['resources.bicep']; keep('open-ports', f); assert.deepEqual(exposed(b), []); assert.equal(b.match(/sourceAddressPrefix: adminAddress/g)!.length, 4); assert.match(b, /sourceAddressPrefix: '203\.0\.113\.9'/); assert.match(b, /access: 'Deny'/); assert.match(b, /name: 'web'/);
  assert.match(f['main.bicepparam'], /param allowedAddress = ''/, 'closed by default'); assert.match(b, /empty\(adminAddress\) \? \[\]/); assert.match(why(p, 'ports'), /give that port a rule of its own/); assert.ok(p.need.address); assert.equal(exposed("x\n      {\n        name: 'bad'\n  direction: 'Inbound'\n access: 'Allow'\n sourceAddressPrefix: '*'\n destinationPortRange: '22'").length, 1, 'the check itself works');
});
test('the allowed address: one address or a small public range, never everyone', () => {
  for (const v of ['', '203.0.113.25', ' 8.8.8.8 ', '203.0.113.0/24']) assert.equal(addressProblem(v), '', v);
  for (const v of ['*', 'Internet', '0.0.0.0', '0.0.0.0/0', '128.0.0.0/1', '203.0.0.0/16', '10.0.0.4', '192.168.1.5', '127.0.0.1', '172.16.0.1', '300.1.1.1', "8.8.8.8' ", 'abc', '8.8.8.8 9.9.9.9', '::1']) assert.ok(addressProblem(v), v);
  for (const v of ['*', 'Internet', 'internet', '0.0.0.0/0', '8.0.0.0/8', '10.0.0.4, *']) assert.ok(wide(v), v); for (const v of ['10.0.0.0/8', 'VirtualNetwork', '203.0.113.0/24', '8.8.8.8']) assert.ok(!wide(v), v);
});
test('unsupported parts are named, never dropped in silence', () => {
  const { e, sh } = build(...FIVE, 'az keyvault create -n kv-t-0142 -g rg1', 'az lock create -n keep -g rg1 --lock-type CanNotDelete', 'az storage blob upload --account-name stshop0142 -c images -n logo.png --file logo.png', 'az vm create -n win1 -g rg1 --image Win2022AzureEditionCore --size Standard_B2s_v2 --admin-username azureuser', 'az group create -n rg2 -l centralindia', 'az network vnet create -n far -g rg2 --address-prefixes 10.9.0.0/16');
  e.addChild(e.need('virtual-network', 'vnet1'), 'peering', [], 'to-far', { remoteVnet: 'far', allowVnetAccess: true }, 'portal'); e.addRole(e.needGroup('rg1'), e.principals()[1], 'Reader', 'portal'); void sh;
  const { p, f } = files(e), t = gone(p); keep('left-out', f);
  for (const re of [/kv-t-0142 \(key vault\): This service can't be exported yet/, /win1 \(virtual machine\): A Windows VM needs a password/, /win1_OsDisk_1 \(disk\): It belongs to win1/, /1 blob in stshop0142: logo\.png/, /Lock keep on rg1/, /Role assignments on rg1/, /Peering to-far of vnet1: far is in the resource group rg2/]) { assert.match(t, re); assert.match(f['README.md'], re.source.includes('\\(') ? re : re); }
  // Every resource is either exported or named as left out.
  for (const r of e.inGroup('rg1')) assert.ok(p.items.some((i) => i.r === r) !== p.left.some((l) => l.what.startsWith(`${r.name} (`)), r.name);
});
test('a VM whose network is in another group is left out, with everything that needs it', () => {
  const { e } = build('az group create -n rg2 -l centralindia', 'az network vnet create -n shared -g rg2 --subnet-name s --subnet-prefixes 10.0.0.0/24'); const v = e.find('virtual-network', 'shared')!;
  e.create({ def: 'virtual-machine', name: 'vm1', group: 'rg1', location: v.location, props: { ...Object.fromEntries(e.def('virtual-machine').tabs.flatMap((t) => t.fields).filter((f) => f.default !== undefined).map((f) => [f.id, f.default!])), vnet: 'shared', subnet: 's' } }, 'portal');
  const { p, f } = files(e), t = gone(p); keep('other-group', f); assert.match(t, /network interface\): It needs s.*|network interface\): It needs shared/); assert.match(t, /vm1 \(virtual machine\): It needs/); assert.match(t, /OsDisk_1 \(disk\): It belongs to vm1/); assert.match(why(p, 'cost'), /nothing in this export uses it/); assert.ok(!p.need.key); assert.doesNotMatch(f['main.bicepparam'], /sshPublicKey/);
});
test('special characters, a stopped VM, no public IP, an empty group', () => {
  const nasty = `it's \${x} \\ "q" \n// */ ''' é 日本`, { e, sh } = build(...FIVE, 'az group create -n "(odd)._Group-1" -l eastus', 'az group create -n empty -l eastus');
  e.setTags(e.need('storage-account', 'stshop0142'), { "owner's ${tag}": nasty, CREATEDBY: 'someone', '1a': '' }, 'portal'); e.setTags(e.needGroup('rg1'), { note: nasty }, 'portal'); ok(sh, 'az vm deallocate -g rg1 -n vm1');
  const { p, f } = files(e); keep('nasty', f); assert.match(why(p, 'changed'), /vm1 is stopped here\. Azure starts a new VM/); assert.ok(p.usd > e.total('rg1'), 'the price is for a running VM'); assert.equal(f['resources.bicep'].match(/someone/), null);
  ok(sh, 'az network vnet create -n v-1.a_b -g "(odd)._Group-1" --subnet-name a.b_c --subnet-prefixes 10.0.0.0/24'); ok(sh, 'az vm create -n vm.2 -g "(odd)._Group-1" --image Ubuntu2204 --size Standard_B2ts_v2 --vnet-name v-1.a_b --subnet a.b_c --public-ip-address "" --admin-username second');
  const odd = files(e, '(odd)._Group-1'); keep('odd', odd.f); assert.equal(odd.p.target, 'practice-(odd)._Group-1'); assert.equal(odd.p.folder, 'practice-odd-Group-1'); assert.match(why(odd.p, 'changed'), /no public IP address/);
  const none = files(e, 'empty'); keep('empty', none.f); assert.deepEqual(Object.keys(none.f), ['main.bicep', 'main.bicepparam', 'README.md', 'deploy.sh', 'cleanup.sh']); assert.match(none.f['README.md'], /The group is empty/);
});
test('containers stay private when the account blocks anonymous access; peered networks compile', () => {
  const { e, sh } = build(...FIVE, 'az storage account update -n stshop0142 -g rg1 --allow-blob-public-access false', 'az network vnet create -n vnet2 -g rg1 --address-prefixes 10.1.0.0/16 --subnet-name b --subnet-prefixes 10.1.0.0/24', 'az network vnet peering create -g rg1 -n a-b --vnet-name vnet1 --remote-vnet vnet2 --allow-vnet-access', 'az network vnet peering create -g rg1 -n b-a --vnet-name vnet2 --remote-vnet vnet1 --allow-vnet-access', 'az vm create -n vm2 -g rg1 --image Ubuntu2404 --size Standard_B2ts_v2 --admin-username other --generate-ssh-keys'); void sh;
  const { p, f } = files(e); keep('peered', f); assert.match(gone(p), /Anonymous access on images/); assert.doesNotMatch(f['resources.bicep'], /publicAccess: '(Blob|Container)'/); assert.match(f['main.bicepparam'], /param adminUsername2 = 'other'/); assert.equal(f['resources.bicep'].match(/virtualNetworks\/virtualNetworkPeerings@/g)!.length, 2);
});
test('every setting of an exported service reaches Bicep, or is known not to', () => {
  /** Used to fill in another part of the form. The result is exported. */
  const FORM_ONLY = ['virtual-network/peering/remoteName'];
  for (const d of resources.filter((x) => x.takeout)) {
    const rule = d.takeout!.rule; if (rule) assert.ok(RULES[rule], `${d.id} names the unknown rule ${rule}`);
    const look = (at: string, fs: FieldDef[]) => { for (const f of fs) assert.ok(f.arm || f.createOnly || f.armTrue || f.options?.some((o) => o.arm) || fs.some((x) => x.child?.of === f.id) || RULES[rule ?? '']?.handles?.includes(f.id) || FORM_ONLY.includes(`${at}/${f.id}`), `${at}/${f.id} would be dropped in silence`); };
    look(d.id, d.tabs.flatMap((t) => t.fields)); d.children.filter((c: ChildDef) => c.arm || c.armResource).forEach((c) => look(`${d.id}/${c.id}`, c.fields));
  }
});
test('nothing secret, no account details, no Microsoft endorsement in any file', () => {
  const { e } = build(...FIVE), all = Object.values(files(e).f).join('\n');
  assert.doesNotMatch(all, /adminPassword|accountKey|PRIVATE KEY-----|BEGIN OPENSSH|00000000-0000/i); assert.match(all, /not made or endorsed by Microsoft/i); assert.doesNotMatch(all, /—/);
});
for (const lab of labs) test(`lab ${lab.id}: every group exports`, () => {
  const { e } = solve(lab);
  for (const g of e.groups()) { const { p, f } = files(e, g.name); keep(`${lab.id}-${g.name}`, f); assert.deepEqual(exposed(f['resources.bicep'] ?? ''), []); for (const r of e.inGroup(g.name)) assert.ok(p.items.some((i) => i.r === r) !== p.left.some((l) => l.what.startsWith(`${r.name} (`)), r.name); }
});
test('200 random designs: everything exported or named, and SSH closed', () => {
  let s = 7; const rnd = (n: number) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor((s / 2147483648) * n); }, pick = <T>(l: T[]) => l[rnd(l.length)];
  for (let i = 0; i < 200; i++) {
    const { e, sh } = build('az network nsg create -n n -g rg1', 'az network vnet create -n net -g rg1 --subnet-name s --subnet-prefixes 10.0.0.0/24');
    for (let k = 0; k < 1 + rnd(5); k++) ok(sh, `az network nsg rule create -g rg1 --nsg-name n -n r${k} --priority ${100 + k} --direction ${pick(['Inbound', 'Inbound', 'Outbound'])} --access ${pick(['Allow', 'Allow', 'Deny'])} --protocol ${pick(['Tcp', 'Udp', '"*"'])} --source-address-prefixes ${pick(['"*"', 'Internet', '0.0.0.0/0', '10.0.0.0/24', '203.0.113.7', 'VirtualNetwork', '8.0.0.0/8 9.9.9.9'])} --destination-port-ranges ${pick(['22', '80', '"*"', '20-25', '443 3389', '1000-4000', '8080'])}`);
    if (rnd(2)) ok(sh, `az storage account create -n st${i}abc -g rg1 --sku ${pick(['Standard_LRS', 'Standard_ZRS', 'Standard_RAGRS'])} --https-only ${pick(['true', 'false'])} --allow-blob-public-access ${pick(['true', 'false'])}`);
    if (rnd(2)) ok(sh, `az vm create -n vm${i} -g rg1 --image ${pick(['Ubuntu2404', 'Ubuntu2204'])} --size ${pick(['Standard_B2ts_v2', 'Standard_D2s_v5'])} --vnet-name net --subnet s --nsg ${pick(['n', '""'])} --public-ip-address ${pick(['""', 'ip'])} --storage-sku ${pick(['Premium_LRS', 'Standard_LRS'])} --generate-ssh-keys`);
    const { f } = files(e, 'rg1', pick(['', '203.0.113.25'])); assert.deepEqual(exposed(f['resources.bicep']), [], `design ${i}`); if (i < 40) keep(`random-${i}`, f);
  }
});
test('Microsoft\'s compiler accepts every design, with no warning', () => {
  const dir = join(ROOT, 'all'), names = [...designs.keys()]; assert.ok(names.length > 60, `${names.length} designs`);
  for (const n of names) write(join(dir, n), designs.get(n)!);
  const args = (t: string) => [...t.matchAll(/^param (\w+) string$/gm)].map(([, p]) => `${p}: ${p === 'location' ? "'eastus'" : p === 'sshPublicKey' ? `'${KEY}'` : `'${p}'`}`).join('\n    ');
  writeFileSync(join(dir, 'all.bicep'), `targetScope = 'subscription'\n${names.map((n, i) => `module m${i} '${n}/main.bicep' = {\n  params: {\n    ${args(designs.get(n)!['main.bicep'])}\n  }\n}`).join('\n')}\n`);
  const r = bicep('build', join(dir, 'all.bicep'), '--stdout'); assert.ok(r.ok, r.err.slice(0, 4000)); assert.equal(r.err.replaceAll(dir, '').trim(), ''); assert.equal(Object.keys(JSON.parse(r.out).resources).length, names.length);
  for (const n of ['nasty', 'odd', 'empty', 'peered', 'left-out'].filter((x) => designs.has(x))) { const q = bicep('build-params', join(dir, n, 'main.bicepparam'), '--stdout'); assert.ok(q.ok, q.err); assert.equal(q.err.trim(), ''); }
  const back = (Object.values(JSON.parse(bicep('build', join(dir, 'nasty', 'resources.bicep'), '--stdout').out).resources) as any[]).find((x: any) => x.type === 'Microsoft.Storage/storageAccounts').tags; assert.equal(back["owner's ${tag}"], `it's \${x} \\ "q" \n// */ ''' é 日本`); assert.equal(back.createdBy, TAG); assert.equal(back.CREATEDBY, undefined);
  console.log(`# compiled ${names.length} designs with ${bicep('--version').out.trim()}`);
});

/* ---------- the scripts, with a stand-in for az ---------- */
const AZ = `#!/bin/bash
printf '%s\\n' "$*" >> "$LOG"
case "$*" in
  'version '*) echo "\${AZ_VERSION:-2.79.0}" ;;
  'account show --query id '*) [ -n "$SIGNED_OUT" ] && exit 1; echo sub-1 ;;
  'account show --query name '*) echo 'Practice sub' ;;
  'group exists '*) if [ -f "$STATE" ]; then echo true; else echo false; fi ;;
  'group show '*) cat "$STATE" ;;
  'deployment sub validate '*) printf 'KEY=%s\\n' "$SSH_PUBLIC_KEY" >> "$LOG"; [ -z "$BAD" ] ;;
  'deployment sub create '*) [ -n "$FAIL" ] && exit 1; echo msdevbuild-practice > "$STATE" ;;
  'group delete '*) [ -n "$LOCKED" ] && exit 1; rm "$STATE" ;;
esac`;
let n = 0;
function run(script: 'deploy.sh' | 'cleanup.sh', input: string, o: { env?: Record<string, string>; tag?: string; f?: Record<string, string>; home?: (dir: string) => void } = {}) {
  const dir = write(join(ROOT, `run ${n++}`), o.f ?? files(build(...FIVE).e).f), bin = join(dir, 'bin'), home = join(dir, 'home'), log = join(dir, 'log'), state = join(dir, 'state');
  mkdirSync(bin); mkdirSync(join(home, '.ssh'), { recursive: true }); writeFileSync(join(bin, 'az'), AZ); chmodSync(join(bin, 'az'), 0o755); writeFileSync(log, ''); if (o.tag !== undefined) writeFileSync(state, `${o.tag}\n`);
  if (o.home) o.home(home); else writeFileSync(join(home, '.ssh/id_ed25519.pub'), `${KEY} me@my-laptop\n`);
  const r = spawnSync('/bin/bash', [join(dir, script)], { input, encoding: 'utf8', cwd: tmpdir(), env: { PATH: `${bin}:/usr/bin:/bin`, HOME: home, LOG: log, STATE: state, ...o.env } });
  return { code: r.status, text: `${r.stdout}${r.stderr}`, log: readFileSync(log, 'utf8'), made: existsSync(state) };
}
test('deploy.sh: checks, previews, asks, and only then deploys', () => {
  const r = run('deploy.sh', 'yes\ndeploy\n'); assert.equal(r.code, 0, r.text); const at = (s: string) => r.log.indexOf(s);
  assert.ok(at('account show') < at('sub validate') && at('sub validate') < at('sub what-if') && at('sub what-if') < at('sub create'), r.log); assert.match(r.text, /Practice sub \(sub-1\)[\s\S]*practice-rg1/);
  for (const l of r.log.split('\n').filter((x) => /^(group|deployment)/.test(x))) assert.match(l, /--subscription sub-1/); assert.match(r.log, new RegExp(`KEY=${KEY.replace(/[+/]/g, '.')}\\n`), 'the key goes without its comment'); assert.doesNotMatch(r.log, /my-laptop/);
});
test('deploy.sh: stops before creating anything when something is off', () => {
  const cases: [string, Parameters<typeof run>[1], Parameters<typeof run>[2], RegExp][] = [
    ['signed out', 'yes\ndeploy\n', { env: { SIGNED_OUT: '1' } }, /az login/], ['wrong subscription', 'no\n', {}, /az account set/], ['no answer', '', {}, /Nothing was created/], ['changed their mind', 'yes\nno\n', {}, /Nothing was created/], ['only yes', 'yes\nyes\n', {}, /Nothing was created/],
    ['someone else\'s group', 'yes\ndeploy\n', { tag: '' }, /isn't a practice group/], ['another tag', 'yes\ndeploy\n', { tag: 'terraform' }, /isn't a practice group/], ['old az', 'yes\ndeploy\n', { env: { AZ_VERSION: '2.52.0' } }, /too old/], ['no version', 'yes\ndeploy\n', { env: { AZ_VERSION: 'x' } }, /version/], ['validation fails', 'yes\ndeploy\n', { env: { BAD: '1' } }, /found a problem/],
    ['no key', 'yes\ndeploy\n', { home: () => {} }, /ssh-keygen/], ['private key', 'yes\ndeploy\n', { home: (h) => writeFileSync(join(h, 'id'), '-----BEGIN OPENSSH PRIVATE KEY-----'), env: { SSH_PUBLIC_KEY_FILE: 'PLACE' } }, /ssh-keygen|not a \.pub file/], ['a key Azure refuses', 'yes\ndeploy\n', { home: (h) => writeFileSync(join(h, '.ssh/id_rsa.pub'), 'ecdsa-sha2-nistp256 AAAA me') }, /ED25519 or RSA/]];
  for (const [name, input, o, re] of cases) { const r = run('deploy.sh', input, o); assert.notEqual(r.code, 0, name); assert.match(r.text, re, name); assert.doesNotMatch(r.log, /sub create/, name); }
  const again = run('deploy.sh', 'yes\ndeploy\n', { tag: TAG }); assert.equal(again.code, 0); assert.match(again.text, /exists already/); const bad = run('deploy.sh', 'yes\ndeploy\n', { env: { FAIL: '1' } }); assert.notEqual(bad.code, 0); assert.match(bad.text, /cleanup\.sh/);
});
test('the scripts refuse a group name that could be a command', () => {
  const { f } = files(build(...FIVE).e);
  for (const name of ['a; touch hacked', '$(touch hacked)', '`touch hacked`', 'a b', '', '*', 'x/y', 'end.']) for (const s of ['deploy.sh', 'cleanup.sh'] as const) { const r = run(s, `yes\n${name}\ndeploy\n`, { f: { ...f, 'main.bicepparam': f['main.bicepparam'].replace('practice-rg1', () => name) }, tag: TAG }); assert.notEqual(r.code, 0, name); assert.match(r.text, /not a valid name/); assert.doesNotMatch(r.log, /group|create|delete/); }
  const odd = files(build('az group create -n "(odd)._Group-1" -l eastus').e, '(odd)._Group-1').f, r = run('cleanup.sh', 'practice-(odd)._Group-1\n', { f: odd, tag: TAG }); assert.equal(r.code, 0, r.text);
});
test('cleanup.sh: lists first, and deletes only the named practice group after its name is typed', () => {
  const r = run('cleanup.sh', 'practice-rg1\n', { tag: TAG }); assert.equal(r.code, 0, r.text); assert.equal(r.made, false); assert.ok(r.log.indexOf('resource list') < r.log.indexOf('group delete')); assert.deepEqual(r.log.split('\n').filter((l) => /delete/.test(l)), ['group delete --subscription sub-1 --name practice-rg1 --yes']);
  for (const [name, input, o, re] of [['another name', 'practice-rg2\n', { tag: TAG }, /does not match/], ['yes', 'yes\n', { tag: TAG }, /does not match/], ['no answer', '', { tag: TAG }, /does not match/], ['upper case', 'PRACTICE-RG1\n', { tag: TAG }, /does not match/], ['no tag', 'practice-rg1\n', { tag: '' }, /Nothing was deleted/], ['another tag', 'practice-rg1\n', { tag: 'x' }, /Nothing was deleted/], ['signed out', 'practice-rg1\n', { tag: TAG, env: { SIGNED_OUT: '1' } }, /az login/]] as const) { const x = run('cleanup.sh', input, o as never); assert.notEqual(x.code, 0, name); assert.match(x.text, re, name); assert.doesNotMatch(x.log, /group delete/, name); assert.ok(x.made, name); }
  const none = run('cleanup.sh', 'practice-rg1\n'); assert.equal(none.code, 0); assert.match(none.text, /Nothing to delete/); const locked = run('cleanup.sh', 'practice-rg1\n', { tag: TAG, env: { LOCKED: '1' } }); assert.notEqual(locked.code, 0); assert.match(locked.text, /can still cost money/);
});
test('the ZIP opens with the system\'s own unzip, with scripts that can run', () => {
  const { f } = files(build(...FIVE).e), dir = join(ROOT, 'zip'); mkdirSync(dir); writeFileSync(join(dir, 'd.zip'), zip({ ...Object.fromEntries(Object.entries(f).map(([k, v]) => [`practice-rg1/${k}`, v])), 'practice-rg1/é.txt': '日本 ₹' }));
  execFileSync('/usr/bin/unzip', ['-tq', join(dir, 'd.zip')]); execFileSync('/usr/bin/unzip', ['-q', join(dir, 'd.zip'), '-d', dir]);
  for (const [k, v] of Object.entries(f)) assert.equal(readFileSync(join(dir, 'practice-rg1', k), 'utf8'), v); assert.ok(statSync(join(dir, 'practice-rg1/deploy.sh')).mode & 0o100); assert.ok(!(statSync(join(dir, 'practice-rg1/README.md')).mode & 0o100));
});
