/**
 * SC-500 data and network security commands for the simulated Cloud Shell
 * (EDUCATION ONLY): Azure SQL, Defender for Databases, Virtual Network Manager,
 * Azure Firewall and a little Virtual WAN. State lives under adm(w).secData.
 *
 *   az sql server create|show|list|update|delete            → sec.sql.server / sec.sql.update
 *   az sql server ad-admin create|list                       → sec.sql.adadmin
 *   az sql server ad-only-auth enable|disable|get            → sec.sql.adonly
 *   az sql server firewall-rule create|delete|list           → sec.sql.fw
 *   az sql server audit-policy show|update                   → sec.sql.audit
 *   az sql server advanced-threat-protection-setting show|update → sec.sql.atp
 *   az sql server key create, tde-key set|show               → sec.sql.cmk
 *   az sql db create|show|list, az sql db tde show|set       → sec.sql.db / sec.sql.tde
 *   az network manager create|show, group create|list, group static-member create
 *   az network manager security-admin-config create|show, … rule-collection create, … rule create
 *   az network manager post-commit                           → sec.vnm.create|group|member|config|collection|rule|commit
 *   az network firewall policy create|show, … rule-collection-group create, … collection add-filter-collection
 *   az network firewall create|show, ip-config create       → sec.fw.policy|group|rule|create|ipconfig
 *   az network vwan create, vhub create, vhub routing-intent create → sec.vwan.create|hub|intent
 *
 * Microsoft Entra Private Access and Global Secure Access have no az CLI, so
 * nothing here pretends otherwise.
 *
 * Shared hook (done inside this module): `az network watcher test-ip-flow` is
 * claimed only when a committed Virtual Network Manager security admin rule
 * decides the flow, so admin rules are seen before NSG rules; everything else
 * falls through to network.ts. Other modules can call `securityAdminVerdict()`
 * if effective NSG evaluation should honour admin rules too.
 */
import { cidr } from '../world';
import { SimError, SUB_ID, adm, bool, has, idOf, lc, many, now, one, out, parse, req, run, uuid, type AdminOut, type Cmd, type Parsed, type Res, type World } from './kit';
import { planOn } from './sec-defender';

/* ---------------------------------------------------------------- state */
interface Server {
  name: string; rg: string; location: string; adminUser?: string; adOnly: boolean; extAdmin?: { type: string; name: string; sid: string };
  tls: string; restrictOutbound: boolean; publicNetwork: boolean; identity: boolean;
  fw: { name: string; start: string; end: string }[];
  audit: { state: boolean; blob: boolean; la: boolean; storage?: string; lawri?: string; retention: number };
  atp?: boolean; dbs: Record<string, { name: string; objective: string; tde: boolean }>; kid?: string;
}
interface Rule { name: string; access: string; priority: number; direction: string; protocol: string; destPorts: string[]; sources: string[]; destinations: string[] }
interface Collection { name: string; groups: string[]; rules: Rule[] }
interface Manager {
  name: string; rg: string; location: string; scope: string; access: string[];
  groups: Record<string, string[]>; configs: Record<string, { name: string; collections: Record<string, Collection> }>;
  deployed: Record<string, string>; // location → config name
}
interface RuleColl { name: string; priority: number; type: string; action: string; rules: any[] }
interface Policy { name: string; rg: string; location: string; sku: string; threatIntel: string; idps?: string; groups: Record<string, { name: string; priority: number; colls: Record<string, RuleColl> }> }
interface Fw { name: string; rg: string; location: string; sku: string; tier: string; policy?: string; ipcs: { name: string; pip: string; subnetId: string; privateIp: string }[]; vhub?: string }
interface Data {
  servers: Record<string, Server>; managers: Record<string, Manager>; policies: Record<string, Policy>; fws: Record<string, Fw>;
  vwans: Record<string, { name: string; rg: string; type: string }>; vhubs: Record<string, { name: string; rg: string; vwan: string; prefix: string; intents: any[] }>;
}
const D = (w: World): Data => (adm(w).secData ??= { servers: {}, managers: {}, policies: {}, fws: {}, vwans: {}, vhubs: {} } as Data);
const RG = '--resource-group';
const g = (p: Parsed) => one(p, RG)!;
const nm = (p: Parsed) => one(p, '--name')!;
const key = (rg: string, n: string) => `${lc(rg)}/${lc(n)}`;
const ARM = (rg: string, prov: string, name: string) => `/subscriptions/${SUB_ID}/resourceGroups/${rg}/providers/${prov}/${name}`;
const isIp = (s?: string) => !!s && /^\d{1,3}(\.\d{1,3}){3}$/.test(s) && s.split('.').every((o) => Number(o) <= 255);
const ipN = (ip: string) => ip.split('.').reduce((a, o) => a * 256 + Number(o), 0);
const numIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
const list = (p: Parsed, f: string) => many(p, f).flatMap((x) => x.split(/[\s,]+/)).filter(Boolean);
const oneOf = (v: string | undefined, opts: string[], flag: string) => {
  const m = opts.find((o) => lc(o) === lc(v));
  if (!m) throw new SimError(`${flag} must be one of: ${opts.join(', ')}.`, 'InvalidArgumentValue');
  return m;
};
const tail = (s: string) => s.split('/').pop()!;

/* ================================================================ Azure SQL */
const SQ = { '-s': '--server', '-d': '--database', '-u': '--admin-user', '-p': '--admin-password' };
/** The server comes from --server/-s, or from --name/-n on `az sql server …` commands. */
function needServer(w: World, p: Parsed, allowName = true): Server {
  req(p, [[RG, '-g']]);
  const n = one(p, '--server', '--server-name') ?? (allowName ? one(p, '--name') : undefined);
  if (!n) throw new SimError('the following arguments are required: --server/-s (or --name/-n)', 'MissingArgs');
  const s = D(w).servers[key(g(p), n)];
  if (!s) { w.needRg(g(p)); throw new SimError(`The Resource 'Microsoft.Sql/servers/${n}' under resource group '${g(p)}' was not found.`, 'ResourceNotFound'); }
  return s;
}
function serverView(s: Server) {
  return {
    id: ARM(s.rg, 'Microsoft.Sql', `servers/${s.name}`), name: s.name, type: 'Microsoft.Sql/servers', location: s.location,
    fullyQualifiedDomainName: `${s.name}.database.windows.net`, version: '12.0', state: 'Ready',
    administratorLogin: s.adminUser ?? null,
    administrators: s.extAdmin ? { administratorType: 'ActiveDirectory', login: s.extAdmin.name, sid: s.extAdmin.sid, principalType: s.extAdmin.type, tenantId: '00000000-0000-0000-0000-00000000a001', azureAdOnlyAuthentication: s.adOnly } : null,
    minimalTlsVersion: s.tls, publicNetworkAccess: s.publicNetwork ? 'Enabled' : 'Disabled', restrictOutboundNetworkAccess: s.restrictOutbound ? 'Enabled' : 'Disabled',
    identity: s.identity ? { type: 'SystemAssigned', principalId: '0b1e0000-0000-0000-0000-00000000c0de' } : null,
  };
}
function pwCheck(user: string, pw: string) {
  const kinds = [/[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  if (pw.length < 8 || pw.length > 128 || kinds < 3 || (user && lc(pw).includes(lc(user)))) throw new SimError('Password validation failed. The password does not meet policy requirements because it is not complex enough: 8 to 128 characters, three of upper case, lower case, digits and symbols, and it can\'t contain the login name.', 'InvalidParameterValue');
}
function sqlCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n']]);
  const n = nm(p);
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(n)) throw new SimError(`Server name '${n}' is invalid. Use 1-63 lower-case letters, numbers and hyphens, not starting or ending with a hyphen.`, 'InvalidServerName');
  const rg = w.needRg(g(p));
  w.assertWritable(rg.name, 'create SQL server');
  if (Object.values(D(w).servers).some((s) => s.name === n)) throw new SimError(`The server name '${n}' is already taken. SQL server names are global (they become ${n}.database.windows.net).`, 'NameAlreadyExists');
  const adOnlyOn = has(p, '--enable-ad-only-auth');
  const user = one(p, '--admin-user');
  const pw = one(p, '--admin-password');
  const extName = one(p, '--external-admin-name'); const extSid = one(p, '--external-admin-sid'); const extType = one(p, '--external-admin-principal-type');
  if (adOnlyOn) {
    if (user || pw) throw new SimError('Microsoft Entra-only authentication is on, so a SQL administrator login and password can\'t be set. Remove --admin-user and --admin-password, or leave out --enable-ad-only-auth.', 'AzureADOnlyAuthenticationConflict');
    if (!extName || !extSid || !extType) throw new SimError('--enable-ad-only-auth needs a Microsoft Entra admin: pass --external-admin-principal-type (User, Group or Application), --external-admin-name and --external-admin-sid.', 'AzureADAdminRequired');
  } else {
    if (!user || !pw) throw new SimError('Give a SQL administrator with --admin-user/-u and --admin-password/-p, or create the server with --enable-ad-only-auth and an external admin.', 'MissingArgs');
    if (['admin', 'administrator', 'sa', 'root', 'dbmanager', 'loginmanager', 'dbo', 'guest', 'public'].includes(lc(user))) throw new SimError(`The login name '${user}' is not allowed. Pick a name that isn't a reserved SQL login such as admin, sa or root.`, 'InvalidParameterValue');
    pwCheck(user, pw);
  }
  const tls = oneOf(one(p, '--minimal-tls-version') ?? '1.2', ['1.0', '1.1', '1.2', '1.3'], '--minimal-tls-version');
  const s: Server = {
    name: n, rg: rg.name, location: one(p, '--location') ?? rg.location, adminUser: user, adOnly: adOnlyOn,
    extAdmin: extName ? { type: oneOf(extType ?? 'User', ['User', 'Group', 'Application'], '--external-admin-principal-type'), name: extName, sid: extSid ?? uuid() } : undefined,
    tls, restrictOutbound: bool(p, '--restrict-outbound-network-access', false), publicNetwork: bool(p, '--enable-public-network', true), identity: has(p, '--assign-identity') || !!one(p, '--identity-type'),
    fw: [], audit: { state: false, blob: false, la: false, retention: 0 }, dbs: {},
  };
  D(w).servers[key(rg.name, n)] = s;
  w.emit('sec.sql.server', { name: n, rg: rg.name, adOnly: adOnlyOn, tls, publicNetwork: s.publicNetwork, restrictOutbound: s.restrictOutbound, sqlLogin: !!user });
  return out(p, serverView(s));
}
function sqlUpdate(p: Parsed, w: World): AdminOut {
  const s = needServer(w, p);
  const ch: Record<string, unknown> = {};
  if (one(p, '--admin-password')) {
    if (s.adOnly) throw new SimError('This server uses Microsoft Entra-only authentication, so there is no SQL password to change. Disable it first with az sql server ad-only-auth disable.', 'AzureADOnlyAuthenticationConflict');
    pwCheck(s.adminUser ?? '', one(p, '--admin-password')!); ch.passwordChanged = true;
  }
  if (has(p, '--restrict-outbound-network-access')) { s.restrictOutbound = bool(p, '--restrict-outbound-network-access', true); ch.restrictOutbound = s.restrictOutbound; }
  if (one(p, '--minimal-tls-version')) { s.tls = oneOf(one(p, '--minimal-tls-version'), ['1.0', '1.1', '1.2', '1.3'], '--minimal-tls-version'); ch.tls = s.tls; }
  if (has(p, '--enable-public-network')) { s.publicNetwork = bool(p, '--enable-public-network', true); ch.publicNetwork = s.publicNetwork; }
  if (has(p, '--assign-identity')) { s.identity = true; ch.identity = true; }
  if (!Object.keys(ch).length) throw new SimError('Nothing to update. Try --restrict-outbound-network-access, --minimal-tls-version, --enable-public-network, --assign-identity or --admin-password.', 'MissingArgs');
  w.emit('sec.sql.update', { server: s.name, ...ch });
  return out(p, serverView(s));
}
function adAdminCreate(p: Parsed, w: World): AdminOut {
  req(p, [['--display-name', ''], ['--object-id', '']]);
  const s = needServer(w, p, false);
  s.extAdmin = { type: 'User', name: one(p, '--display-name')!, sid: one(p, '--object-id')! };
  w.emit('sec.sql.adadmin', { server: s.name, login: s.extAdmin.name });
  return out(p, { administratorType: 'ActiveDirectory', login: s.extAdmin.name, sid: s.extAdmin.sid, tenantId: '00000000-0000-0000-0000-00000000a001' });
}
function adOnly(on: boolean) {
  return (p: Parsed, w: World): AdminOut => {
    const s = needServer(w, p);
    if (on && !s.extAdmin) throw new SimError(`Microsoft Entra-only authentication needs a Microsoft Entra admin on the server first. Run: az sql server ad-admin create --display-name <name> --object-id <id> -g ${s.rg} -s ${s.name}`, 'AzureADAdminRequired');
    if (!on && !s.adminUser) throw new SimError('This server has no SQL administrator login, so turning Entra-only authentication off would leave nobody able to sign in with SQL authentication. Keep Entra-only on, or recreate the server with a SQL admin.', 'SqlAdminRequired');
    s.adOnly = on;
    w.emit('sec.sql.adonly', { server: s.name, enabled: on });
    return out(p, { azureAdOnlyAuthentication: on, name: 'Default', type: 'Microsoft.Sql/servers/azureADOnlyAuthentications' });
  };
}
function fwRuleCreate(p: Parsed, w: World): AdminOut {
  req(p, [['--name', '-n'], ['--start-ip-address', ''], ['--end-ip-address', '']]);
  const s = needServer(w, p, false);
  const a = one(p, '--start-ip-address')!; const b = one(p, '--end-ip-address')!;
  if (!isIp(a) || !isIp(b)) throw new SimError('Start and end must be IPv4 addresses such as 203.0.113.10.', 'InvalidIpAddress');
  if (ipN(a) > ipN(b)) throw new SimError(`The start address ${a} is higher than the end address ${b}.`, 'InvalidFirewallRule');
  const name = nm(p);
  s.fw = s.fw.filter((r) => lc(r.name) !== lc(name)).concat({ name, start: a, end: b });
  const everyone = a === '0.0.0.0' && b === '255.255.255.255';
  const azure = a === '0.0.0.0' && b === '0.0.0.0';
  w.emit('sec.sql.fw', { server: s.name, rule: name, start: a, end: b, action: 'create', everyone, azureServices: azure });
  const warn = everyone ? `\n# WARNING: ${a} - ${b} lets the whole internet reach ${s.name}.database.windows.net. Only the login stands in the way. Use your own address range instead.` : azure ? '\n# 0.0.0.0 - 0.0.0.0 is the special "Allow Azure services and resources to access this server" rule: any Azure customer\'s resource, not only yours. Prefer a private endpoint or a virtual network rule.' : '';
  return { out: JSON.stringify({ name, startIpAddress: a, endIpAddress: b, type: 'Microsoft.Sql/servers/firewallRules' }, null, 2) + warn };
}
function fwRuleDelete(p: Parsed, w: World): AdminOut {
  req(p, [['--name', '-n']]);
  const s = needServer(w, p, false);
  const name = nm(p);
  if (!s.fw.some((r) => lc(r.name) === lc(name))) throw new SimError(`The firewall rule '${name}' was not found on server '${s.name}'.`, 'ResourceNotFound');
  s.fw = s.fw.filter((r) => lc(r.name) !== lc(name));
  w.emit('sec.sql.fw', { server: s.name, rule: name, action: 'delete' });
  return { out: `Deleted firewall rule '${name}'.` };
}
function fwRuleList(p: Parsed, w: World): AdminOut {
  const s = needServer(w, p, false);
  const rows = s.fw.map((r) => ({ Name: r.name, StartIpAddress: r.start, EndIpAddress: r.end }));
  return out(p, rows, rows, ['Name', 'StartIpAddress', 'EndIpAddress']);
}
function auditView(s: Server) {
  const a = s.audit;
  return { state: a.state ? 'Enabled' : 'Disabled', blobStorageTargetState: a.blob ? 'Enabled' : 'Disabled', isAzureMonitorTargetEnabled: a.la, logAnalyticsTargetState: a.la ? 'Enabled' : 'Disabled', storageEndpoint: a.storage ? `https://${a.storage}.blob.core.windows.net/` : null, retentionDays: a.retention, workspaceResourceId: a.lawri ?? null, auditActionsAndGroups: ['SUCCESSFUL_DATABASE_AUTHENTICATION_GROUP', 'FAILED_DATABASE_AUTHENTICATION_GROUP', 'BATCH_COMPLETED_GROUP'], name: s.name };
}
function auditUpdate(p: Parsed, w: World): AdminOut {
  const s = needServer(w, p);
  const on = (v?: string) => (v === undefined ? undefined : oneOf(v, ['Enabled', 'Disabled'], 'state') === 'Enabled');
  const state = on(one(p, '--state')); const blob = on(one(p, '--blob-storage-target-state', '--bsts')); const la = on(one(p, '--log-analytics-target-state', '--lats'));
  const a = s.audit;
  const next = { ...a };
  if (blob) {
    const acct = one(p, '--storage-account');
    if (!acct) throw new SimError('Blob storage auditing needs --storage-account (or --storage-endpoint and --storage-key).', 'MissingArgs');
    if (!w.res.some((r) => r.type === 'storage' && lc(r.name) === lc(acct))) throw new SimError(`Storage account '${acct}' was not found. Create it first with az storage account create.`, 'ResourceNotFound');
    next.storage = acct;
  }
  if (la) {
    const ws = one(p, '--log-analytics-workspace-resource-id', '--lawri');
    if (!ws) throw new SimError('Sending audit logs to Azure Monitor needs --log-analytics-workspace-resource-id (--lawri).', 'MissingArgs');
    if (!w.res.some((r) => r.type === 'law' && (lc(r.id) === lc(ws) || lc(r.name) === lc(tail(ws))))) throw new SimError(`Log Analytics workspace '${tail(ws)}' was not found.`, 'ResourceNotFound');
    next.lawri = ws;
  }
  if (blob !== undefined) next.blob = blob;
  if (la !== undefined) next.la = la;
  if (state !== undefined) next.state = state;
  if (one(p, '--retention-days')) next.retention = Number(one(p, '--retention-days'));
  if (next.state && !next.blob && !next.la) throw new SimError('Auditing is enabled but has no destination. Add a target: --blob-storage-target-state Enabled --storage-account <name>, or --log-analytics-target-state Enabled --log-analytics-workspace-resource-id <id>.', 'AuditDestinationRequired');
  s.audit = next;
  w.emit('sec.sql.audit', { server: s.name, state: next.state, blob: next.blob, la: next.la, storage: next.storage, lawri: next.lawri });
  return out(p, auditView(s));
}
const atpState = (w: World, s: Server) => s.atp ?? planOn(w, 'SqlServers');
function atpShow(p: Parsed, w: World): AdminOut {
  const s = needServer(w, p);
  const on = atpState(w, s);
  w.emit('sec.sql.atp.show', { server: s.name, enabled: on });
  return { out: JSON.stringify({ name: 'Default', state: on ? 'Enabled' : 'Disabled', type: 'Microsoft.Sql/servers/advancedThreatProtectionSettings', creationTime: now() }, null, 2) + (on ? '' : '\n# Defender for Azure SQL is off for this server. Turn it on for the whole subscription with: az security pricing create -n SqlServers --tier standard') };
}
function atpUpdate(p: Parsed, w: World): AdminOut {
  req(p, [['--state', '']]);
  const s = needServer(w, p);
  s.atp = oneOf(one(p, '--state'), ['Enabled', 'Disabled', 'New'], '--state') !== 'Disabled';
  w.emit('sec.sql.atp', { server: s.name, enabled: s.atp });
  return atpShow(p, w);
}
const KID = /^https:\/\/([a-z0-9-]{3,24})\.vault\.azure\.net\/keys\/([A-Za-z0-9-]+)(\/[0-9a-f]{32})?$/;
function cmkSet(p: Parsed, w: World): AdminOut {
  const s = needServer(w, p, false);
  const type = oneOf(one(p, '--server-key-type') ?? 'AzureKeyVault', ['ServiceManaged', 'AzureKeyVault'], '--server-key-type');
  if (type === 'ServiceManaged') { s.kid = undefined; w.emit('sec.sql.cmk', { server: s.name, type, kid: null }); return out(p, { serverKeyType: 'ServiceManaged', serverKeyName: 'ServiceManaged', kind: 'servicemanaged' }); }
  const kid = one(p, '--kid');
  if (!kid) throw new SimError('--server-key-type AzureKeyVault needs --kid, the key identifier such as https://kv-sql-keys.vault.azure.net/keys/tde-key.', 'MissingArgs');
  const m = KID.exec(kid);
  if (!m) throw new SimError(`'${kid}' is not a Key Vault key identifier. Expected https://<vault>.vault.azure.net/keys/<key>[/<version>].`, 'InvalidKeyIdentifier');
  if (!s.identity) throw new SimError(`Server '${s.name}' has no managed identity to reach Key Vault with. Run az sql server update -g ${s.rg} -n ${s.name} --assign-identity, then give that identity access to the key (Key Vault Crypto Service Encryption User).`, 'ServerIdentityRequired');
  const kv = w.res.find((r) => r.type === 'kv' && lc(r.name) === lc(m[1]));
  if (!kv) throw new SimError(`Key vault '${m[1]}' was not found. Create it with az keyvault create --enable-purge-protection true.`, 'ResourceNotFound');
  if (!kv.props.purgeProtection) throw new SimError(`Key vault '${kv.name}' has no purge protection. A customer-managed TDE protector needs soft delete and purge protection, otherwise deleting the key would make the databases unreadable forever. Recreate it with --enable-purge-protection true.`, 'KeyVaultNotProtected');
  s.kid = kid;
  w.emit('sec.sql.cmk', { server: s.name, type, kid, vault: kv.name });
  return out(p, { serverKeyType: 'AzureKeyVault', serverKeyName: `${kv.name}_${m[2]}`, uri: kid, kind: 'azurekeyvault' });
}
function cmkShow(p: Parsed, w: World): AdminOut {
  const s = needServer(w, p, false);
  return out(p, s.kid ? { serverKeyType: 'AzureKeyVault', uri: s.kid, kind: 'azurekeyvault' } : { serverKeyType: 'ServiceManaged', serverKeyName: 'ServiceManaged', kind: 'servicemanaged' });
}
function dbOf(w: World, p: Parsed) {
  const s = needServer(w, p, false);
  const n = one(p, '--database', '--name');
  if (!n) throw new SimError('the following arguments are required: --database/-d', 'MissingArgs');
  const d = s.dbs[lc(n)];
  if (!d) throw new SimError(`The database '${n}' on server '${s.name}' was not found.`, 'ResourceNotFound');
  return { s, d };
}
function dbCreate(p: Parsed, w: World): AdminOut {
  req(p, [['--name', '-n'], ['--server', '']]);
  const s = needServer(w, p, false);
  const n = nm(p);
  if (lc(n) === 'master') throw new SimError('master is reserved.', 'InvalidDatabaseName');
  s.dbs[lc(n)] = { name: n, objective: one(p, '--service-objective') ?? 'GP_S_Gen5_1', tde: true };
  w.emit('sec.sql.db', { server: s.name, name: n });
  return out(p, { id: ARM(s.rg, 'Microsoft.Sql', `servers/${s.name}/databases/${n}`), name: n, status: 'Online', currentServiceObjectiveName: s.dbs[lc(n)].objective, location: s.location, requestedBackupStorageRedundancy: 'Geo' });
}
const tdeView = (s: Server, d: { name: string; tde: boolean }) => ({ name: 'current', state: d.tde ? 'Enabled' : 'Disabled', databaseName: d.name, protector: s.kid ? 'AzureKeyVault' : 'ServiceManaged', type: 'Microsoft.Sql/servers/databases/transparentDataEncryption' });
function tdeSet(p: Parsed, w: World): AdminOut {
  req(p, [['--status', '']]);
  const { s, d } = dbOf(w, p);
  d.tde = oneOf(one(p, '--status'), ['Enabled', 'Disabled'], '--status') === 'Enabled';
  w.emit('sec.sql.tde', { server: s.name, db: d.name, enabled: d.tde });
  return { out: JSON.stringify(tdeView(s, d), null, 2) + (d.tde ? '' : '\n# TDE is off: the data files and backups of this database are no longer encrypted at rest. Turn it back on unless you have a very good reason.') };
}
const T_SQL: Record<string, Cmd> = {
  'sql server create': { run: sqlCreate, extra: SQ },
  'sql server show': { run: (p, w) => out(p, serverView(needServer(w, p))), extra: SQ },
  'sql server list': { run: (p, w) => { const rows = Object.values(D(w).servers).filter((s) => !one(p, RG) || lc(s.rg) === lc(one(p, RG))).map(serverView); return out(p, rows, rows.map((r) => ({ Name: r.name, Location: r.location, Tls: r.minimalTlsVersion })), ['Name', 'Location', 'Tls']); } },
  'sql server update': { run: sqlUpdate, extra: SQ },
  'sql server delete': { run: (p, w) => { const s = needServer(w, p); delete D(w).servers[key(s.rg, s.name)]; w.emit('sec.sql.deleted', { server: s.name }); return { out: '' }; }, extra: SQ },
  'sql server ad-admin create': { run: adAdminCreate, extra: { '-s': '--server', '-u': '--display-name', '-i': '--object-id' } },
  'sql server ad-admin list': { run: (p, w) => { const s = needServer(w, p, false); return out(p, s.extAdmin ? [{ administratorType: 'ActiveDirectory', login: s.extAdmin.name, sid: s.extAdmin.sid }] : []); }, extra: SQ },
  'sql server ad-only-auth enable': { run: adOnly(true), extra: SQ },
  'sql server ad-only-auth disable': { run: adOnly(false), extra: SQ },
  'sql server ad-only-auth get': { run: (p, w) => out(p, { azureAdOnlyAuthentication: needServer(w, p).adOnly, name: 'Default' }), extra: SQ },
  'sql server firewall-rule create': { run: fwRuleCreate, extra: SQ },
  'sql server firewall-rule delete': { run: fwRuleDelete, extra: SQ },
  'sql server firewall-rule list': { run: fwRuleList, extra: SQ },
  'sql server audit-policy show': { run: (p, w) => out(p, auditView(needServer(w, p))), extra: SQ },
  'sql server audit-policy update': { run: auditUpdate, extra: SQ },
  'sql server advanced-threat-protection-setting update': { run: atpUpdate, extra: SQ },
  'sql server advanced-threat-protection-setting show': { run: atpShow, extra: SQ },
  'sql server key create': { run: (p, w) => { req(p, [['--kid', '']]); p.flags['--server-key-type'] = ['AzureKeyVault']; return cmkSet(p, w); }, extra: SQ },
  'sql server tde-key set': { run: cmkSet, extra: SQ },
  'sql server tde-key show': { run: cmkShow, extra: SQ },
  'sql db create': { run: dbCreate, extra: SQ },
  'sql db show': { run: (p, w) => { const { s, d } = dbOf(w, p); return out(p, { name: d.name, status: 'Online', currentServiceObjectiveName: d.objective, location: s.location }); }, extra: SQ },
  'sql db list': { run: (p, w) => { const s = needServer(w, p, false); const rows = Object.values(s.dbs).map((d) => ({ Name: d.name, Objective: d.objective, Status: 'Online' })); return out(p, rows, rows, ['Name', 'Objective', 'Status']); }, extra: SQ },
  'sql db tde show': { run: (p, w) => { const { s, d } = dbOf(w, p); w.emit('sec.sql.tde.show', { server: s.name, db: d.name, enabled: d.tde }); return out(p, tdeView(s, d)); }, extra: SQ },
  'sql db tde set': { run: tdeSet, extra: SQ },
};

/* ================================================== Virtual Network Manager */
const mgrId = (m: Manager) => ARM(m.rg, 'Microsoft.Network', `networkManagers/${m.name}`);
const grpId = (m: Manager, n: string) => `${mgrId(m)}/networkGroups/${n}`;
const cfgId = (m: Manager, n: string) => `${mgrId(m)}/securityAdminConfigurations/${n}`;
function needMgr(w: World, p: Parsed): Manager {
  req(p, [[RG, '-g']]);
  const n = one(p, '--network-manager-name') ?? one(p, '--name');
  if (!n) throw new SimError('the following arguments are required: --network-manager-name', 'MissingArgs');
  const m = D(w).managers[key(g(p), n)];
  if (!m) { w.needRg(g(p)); throw new SimError(`The Resource 'Microsoft.Network/networkManagers/${n}' under resource group '${g(p)}' was not found.`, 'ResourceNotFound'); }
  return m;
}
const mgrView = (m: Manager) => ({ id: mgrId(m), name: m.name, type: 'Microsoft.Network/networkManagers', location: m.location, networkManagerScopes: { subscriptions: [m.scope], managementGroups: [] }, networkManagerScopeAccesses: m.access, provisioningState: 'Succeeded' });
function mgrCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n'], ['--scope-accesses', ''], ['--network-manager-scopes', '']]);
  const rg = w.needRg(g(p));
  w.assertWritable(rg.name, 'create network manager');
  const access = list(p, '--scope-accesses').map((a) => oneOf(a, ['SecurityAdmin', 'Connectivity', 'Routing', 'SecurityUser'], '--scope-accesses'));
  const sc = list(p, '--network-manager-scopes');
  const sub = sc.map((x) => /^subscriptions=(.+)$/i.exec(x)?.[1]).find(Boolean);
  const mg = sc.some((x) => /^management-groups=/i.test(x));
  if (!sub && !mg) throw new SimError(`--network-manager-scopes needs subscriptions=<subscription id> and/or management-groups=<id>, for example subscriptions=/subscriptions/${SUB_ID}`, 'InvalidArgumentValue');
  if (sub && tail(sub) !== SUB_ID) throw new SimError(`Subscription '${tail(sub)}' is not one you can manage here. This practice shell uses subscription ${SUB_ID}.`, 'SubscriptionNotFound');
  const m: Manager = { name: nm(p), rg: rg.name, location: one(p, '--location') ?? rg.location, scope: sub ? `/subscriptions/${SUB_ID}` : 'management-group', access, groups: {}, configs: {}, deployed: {} };
  D(w).managers[key(rg.name, m.name)] = m;
  w.emit('sec.vnm.create', { name: m.name, access, scope: m.scope });
  return out(p, mgrView(m));
}
function grpCreate(p: Parsed, w: World): AdminOut {
  req(p, [['--name', '-n'], ['--network-manager-name', '']]);
  const m = needMgr(w, p);
  const mt = oneOf(one(p, '--member-type') ?? 'VirtualNetwork', ['VirtualNetwork', 'Subnet'], '--member-type');
  m.groups[nm(p)] = m.groups[nm(p)] ?? [];
  w.emit('sec.vnm.group', { manager: m.name, group: nm(p) });
  return out(p, { id: grpId(m, nm(p)), name: nm(p), type: 'Microsoft.Network/networkManagers/networkGroups', memberType: mt, provisioningState: 'Succeeded' });
}
function memberCreate(p: Parsed, w: World): AdminOut {
  req(p, [['--name', '-n'], ['--network-group-name', ''], ['--network-manager-name', ''], ['--resource-id', '']]);
  const m = needMgr(w, p);
  const grp = one(p, '--network-group-name')!;
  if (!m.groups[grp]) throw new SimError(`Network group '${grp}' was not found in '${m.name}'. Create it with az network manager group create.`, 'ResourceNotFound');
  const rid = one(p, '--resource-id')!;
  const v = w.res.find((r) => r.type === 'vnet' && lc(r.id) === lc(rid));
  if (!v) throw new SimError(`'${rid}' is not the resource ID of a virtual network. Use the full ID, for example ${idOf(w, 'vnet', 'rg-name', 'vnet-name')}.`, 'InvalidResourceId');
  if (!m.groups[grp].includes(lc(v.id))) m.groups[grp].push(lc(v.id));
  w.emit('sec.vnm.member', { manager: m.name, group: grp, vnet: v.name });
  return out(p, { id: `${grpId(m, grp)}/staticMembers/${nm(p)}`, name: nm(p), resourceId: v.id, region: v.location, provisioningState: 'Succeeded' });
}
function cfgCreate(p: Parsed, w: World): AdminOut {
  req(p, [['--configuration-name', ''], ['--network-manager-name', '']]);
  const m = needMgr(w, p);
  if (!m.access.includes('SecurityAdmin')) throw new SimError(`Network manager '${m.name}' has no SecurityAdmin scope access, so it can't hold security admin configurations. Recreate it with --scope-accesses SecurityAdmin.`, 'ScopeAccessNotEnabled');
  const n = one(p, '--configuration-name')!;
  m.configs[n] = m.configs[n] ?? { name: n, collections: {} };
  w.emit('sec.vnm.config', { manager: m.name, config: n });
  return out(p, { id: cfgId(m, n), name: n, type: 'Microsoft.Network/networkManagers/securityAdminConfigurations', applyOnNetworkIntentPolicyBasedServices: [one(p, '--apply-on-network-intent-policy-based-services') ?? 'None'], provisioningState: 'Succeeded' });
}
function needCfg(m: Manager, p: Parsed) {
  const n = one(p, '--configuration-name')!;
  const c = m.configs[n];
  if (!c) throw new SimError(`Security admin configuration '${n}' was not found in '${m.name}'.`, 'ResourceNotFound');
  return c;
}
function collCreate(p: Parsed, w: World): AdminOut {
  req(p, [['--configuration-name', ''], ['--network-manager-name', ''], ['--rule-collection-name', ''], ['--applies-to-groups', '']]);
  const m = needMgr(w, p); const c = needCfg(m, p);
  const raw = many(p, '--applies-to-groups').join(' ');
  const ids = [...raw.matchAll(/network-group-id=(\S+)/gi)].map((x) => x[1]);
  if (!ids.length) throw new SimError('--applies-to-groups needs network-group-id=<network group resource id>.', 'InvalidArgumentValue');
  const groups = ids.map((id) => { const gn = tail(id); if (!m.groups[gn]) throw new SimError(`Network group '${gn}' doesn't exist in '${m.name}'.`, 'ResourceNotFound'); return gn; });
  const n = one(p, '--rule-collection-name')!;
  c.collections[n] = c.collections[n] ?? { name: n, groups: [], rules: [] };
  c.collections[n].groups = groups;
  w.emit('sec.vnm.collection', { manager: m.name, config: c.name, collection: n, groups });
  return out(p, { name: n, type: 'Microsoft.Network/networkManagers/securityAdminConfigurations/ruleCollections', appliesToGroups: groups.map((x) => ({ networkGroupId: grpId(m, x) })), provisioningState: 'Succeeded' });
}
/** `address-prefix=* address-prefix-type=IPPrefix` style values → list of prefixes. */
function prefixes(p: Parsed, flag: string): string[] {
  const raw = many(p, flag).join(' ');
  const v = [...raw.matchAll(/address-prefix=(\S+)/gi)].map((x) => x[1]);
  return v.length ? v : ['*'];
}
function ruleCreate(p: Parsed, w: World): AdminOut {
  req(p, [['--configuration-name', ''], ['--network-manager-name', ''], ['--rule-collection-name', ''], ['--rule-name', ''], ['--access', ''], ['--priority', ''], ['--direction', ''], ['--protocol', '']]);
  const m = needMgr(w, p); const c = needCfg(m, p);
  const coll = c.collections[one(p, '--rule-collection-name')!];
  if (!coll) throw new SimError(`Rule collection '${one(p, '--rule-collection-name')}' was not found. Create it with az network manager security-admin-config rule-collection create.`, 'ResourceNotFound');
  const access = oneOf(one(p, '--access'), ['Allow', 'Deny', 'AlwaysAllow'], '--access');
  const prio = Number(one(p, '--priority'));
  if (!Number.isInteger(prio) || prio < 1 || prio > 4096) throw new SimError('--priority must be a whole number from 1 to 4096. A lower number is checked first.', 'InvalidPriority');
  const direction = oneOf(one(p, '--direction'), ['Inbound', 'Outbound'], '--direction');
  const protocol = oneOf(one(p, '--protocol'), ['Tcp', 'Udp', 'Icmp', 'Esp', 'Ah', 'Any'], '--protocol');
  const destPorts = list(p, '--dest-port-ranges');
  for (const r of destPorts) if (r !== '*' && !/^\d{1,5}(-\d{1,5})?$/.test(r)) throw new SimError(`Port range '${r}' is not valid. Use a port such as 3389, a range such as 1000-2000 or *.`, 'InvalidPortRange');
  const rule: Rule = { name: one(p, '--rule-name')!, access, priority: prio, direction, protocol, destPorts: destPorts.length ? destPorts : ['*'], sources: prefixes(p, '--sources'), destinations: prefixes(p, '--destinations') };
  coll.rules = coll.rules.filter((r) => r.name !== rule.name).concat(rule);
  w.emit('sec.vnm.rule', { manager: m.name, config: c.name, collection: coll.name, name: rule.name, access, priority: prio, direction, protocol, ports: rule.destPorts });
  return out(p, { name: rule.name, kind: 'Custom', access, priority: prio, direction, protocol, destinationPortRanges: rule.destPorts, sources: rule.sources.map((x) => ({ addressPrefix: x, addressPrefixType: 'IPPrefix' })), destinations: rule.destinations.map((x) => ({ addressPrefix: x, addressPrefixType: 'IPPrefix' })), provisioningState: 'Succeeded' });
}
function postCommit(p: Parsed, w: World): AdminOut {
  req(p, [['--network-manager-name', ''], ['--commit-type', ''], ['--target-locations', '']]);
  const m = needMgr(w, p);
  const type = oneOf(one(p, '--commit-type'), ['SecurityAdmin', 'Connectivity'], '--commit-type');
  if (type === 'SecurityAdmin' && !m.access.includes('SecurityAdmin')) throw new SimError(`'${m.name}' has no SecurityAdmin scope access.`, 'ScopeAccessNotEnabled');
  const locs = list(p, '--target-locations').map(lc);
  const ids = list(p, '--configuration-ids');
  if (!ids.length) {
    for (const l of locs) delete m.deployed[l];
    w.emit('sec.vnm.commit', { manager: m.name, config: null, locations: locs, rules: 0, removed: true });
    return out(p, { commitType: type, targetLocations: locs, configurationIds: [], note: 'Empty configuration list: the earlier deployment is removed from these regions.' });
  }
  const cfg = m.configs[tail(ids[0])];
  if (!cfg) throw new SimError(`Configuration '${tail(ids[0])}' was not found in '${m.name}'. Pass its full ID with --configuration-ids.`, 'ResourceNotFound');
  const colls = Object.values(cfg.collections);
  if (!colls.some((c) => c.rules.length)) throw new SimError(`Configuration '${cfg.name}' has no rules to deploy. Add a rule collection that applies to a network group, then a rule, before you commit.`, 'EmptyConfiguration');
  if (colls.every((c) => !c.groups.some((gn) => m.groups[gn]?.length))) throw new SimError(`None of the network groups in '${cfg.name}' have members, so the rules would apply to nothing. Add a virtual network with az network manager group static-member create.`, 'EmptyNetworkGroup');
  for (const l of locs) m.deployed[l] = cfg.name;
  const rules = colls.reduce((a, c) => a + c.rules.length, 0);
  w.emit('sec.vnm.commit', { manager: m.name, config: cfg.name, locations: locs, rules, type });
  return out(p, { commitType: type, commitId: uuid(), configurationIds: [cfgId(m, cfg.name)], targetLocations: locs, deploymentStatus: 'Deployed', note: 'Security admin rules are evaluated before NSG rules in every virtual network in these groups. A Deny rule can\'t be overridden by an NSG.' });
}
const portIn = (ranges: string[], port: number) => ranges.some((r) => r === '*' || (r.includes('-') ? port >= Number(r.split('-')[0]) && port <= Number(r.split('-')[1]) : Number(r) === port));
const srcMatch = (l: string[], ip: string) => l.some((x) => x === '*' || x === ip || (/^internet$/i.test(x) && !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)) || (x.includes('/') && (() => { try { const [a, b] = cidr(x); const n = ipN(ip); return n >= a && n <= b; } catch { return false; } })()));
export interface AdminVerdict { access: 'Deny' | 'Allow' | 'AlwaysAllow'; rule: string; manager: string; config: string; collection: string }
/** What a committed security admin rule says about a flow in or out of a VNet, or null when none decides it (so NSGs run). */
export function securityAdminVerdict(w: World, vnet: Res, dir: 'Inbound' | 'Outbound', proto: string, port: number, srcIp: string): AdminVerdict | null {
  const hits: { r: Rule; m: Manager; c: Collection; cfg: string }[] = [];
  for (const m of Object.values(D(w).managers)) {
    const cfgName = m.deployed[lc(vnet.location)];
    const cfg = cfgName ? m.configs[cfgName] : undefined;
    if (!cfg) continue;
    for (const c of Object.values(cfg.collections)) {
      if (!c.groups.some((gn) => m.groups[gn]?.includes(lc(vnet.id)))) continue;
      for (const r of c.rules) hits.push({ r, m, c, cfg: cfg.name });
    }
  }
  hits.sort((a, b) => a.r.priority - b.r.priority);
  const h = hits.find(({ r }) => r.direction === dir && (r.protocol === 'Any' || lc(r.protocol) === lc(proto)) && portIn(r.destPorts, port) && (dir === 'Outbound' || srcMatch(r.sources, srcIp)));
  return h ? { access: h.r.access as AdminVerdict['access'], rule: h.r.name, manager: h.m.name, config: h.cfg, collection: h.c.name } : null;
}
/** `az network watcher test-ip-flow`: answered here only when a security admin rule decides, otherwise network.ts does it. */
function ipFlowAdmin(tokens: string[], w: World): AdminOut | null {
  if (!Object.values(D(w).managers).some((m) => Object.keys(m.deployed).length)) return null;
  const p = parse(tokens);
  if (!one(p, '--local') || !one(p, '--remote') || !one(p, '--vm')) return null;
  const nic = w.res.find((r) => r.type === 'nic' && (lc(r.props.vm) === lc(one(p, '--vm')) || lc(r.name) === lc(one(p, '--nic'))) && (!one(p, RG) || lc(r.rg) === lc(one(p, RG))));
  const vnet = nic && w.res.find((r) => r.type === 'vnet' && lc(r.name) === lc(nic.props.vnet) && r.rg === nic.rg);
  if (!nic || !vnet) return null;
  const [lip, lport] = one(p, '--local')!.split(':'); const [rip, rport] = one(p, '--remote')!.split(':');
  const dir = lc(one(p, '--direction')) === 'outbound' ? 'Outbound' : 'Inbound';
  const proto = lc(one(p, '--protocol')) === 'udp' ? 'Udp' : 'Tcp';
  const port = Number(dir === 'Inbound' ? lport : rport);
  const v = securityAdminVerdict(w, vnet, dir, proto, port, dir === 'Inbound' ? rip : lip);
  if (!v || v.access === 'Allow') return null; // Allow hands the packet on to the NSGs
  const access = v.access === 'Deny' ? 'Deny' : 'Allow';
  w.emit('sec.vnm.flow', { nic: nic.name, vm: nic.props.vm, direction: dir, port, access, rule: v.rule, adminRule: true, alwaysAllow: v.access === 'AlwaysAllow' });
  return { out: JSON.stringify({ access, ruleName: `SecurityAdmin/${v.manager}/${v.config}/${v.collection}/${v.rule}` }, null, 2) + `\n# ${dir} ${proto} ${dir === 'Inbound' ? rip : lip} -> ${dir === 'Inbound' ? lip : rip}:${port} is ${access === 'Deny' ? 'DENIED' : 'ALLOWED'} by a Virtual Network Manager security admin rule, checked BEFORE any NSG.${v.access === 'Deny' ? ' No NSG rule can override it.' : ' AlwaysAllow skips the NSGs completely.'}` };
}
const T_VNM: Record<string, Cmd> = {
  'network manager create': { run: mgrCreate },
  'network manager show': { run: (p, w) => out(p, mgrView(needMgr(w, p))) },
  'network manager group create': { run: grpCreate },
  'network manager group list': { run: (p, w) => { const m = needMgr(w, p); const rows = Object.entries(m.groups).map(([n, v]) => ({ Name: n, Members: v.length })); return out(p, rows, rows, ['Name', 'Members']); } },
  'network manager group static-member create': { run: memberCreate },
  'network manager security-admin-config create': { run: cfgCreate },
  'network manager security-admin-config show': { run: (p, w) => { const m = needMgr(w, p); const c = needCfg(m, p); return out(p, { id: cfgId(m, c.name), name: c.name, ruleCollections: Object.values(c.collections).map((x) => ({ name: x.name, groups: x.groups, rules: x.rules.map((r) => `${r.priority} ${r.access} ${r.direction} ${r.protocol} ${r.destPorts.join(',')}`) })), deployedTo: Object.entries(m.deployed).filter(([, v]) => v === c.name).map(([k]) => k) }); } },
  'network manager security-admin-config rule-collection create': { run: collCreate },
  'network manager security-admin-config rule-collection rule create': { run: ruleCreate },
  'network manager post-commit': { run: postCommit },
};

/* ===================================================== Azure Firewall */
const polOf = (w: World, rg: string | undefined, name: string) => {
  const p = D(w).policies[key(rg ?? '', tail(name))] ?? Object.values(D(w).policies).find((x) => lc(x.name) === lc(tail(name)));
  if (!p) throw new SimError(`Firewall policy '${tail(name)}' was not found. Create it with az network firewall policy create.`, 'ResourceNotFound');
  return p;
};
const polId = (x: Policy) => ARM(x.rg, 'Microsoft.Network', `firewallPolicies/${x.name}`);
const polView = (x: Policy) => ({ id: polId(x), name: x.name, location: x.location, sku: { tier: x.sku }, threatIntelMode: x.threatIntel, intrusionDetection: x.idps ? { mode: x.idps } : null, ruleCollectionGroups: Object.values(x.groups).map((gg) => ({ name: gg.name, priority: gg.priority })), provisioningState: 'Succeeded' });
function polCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n']]);
  const rg = w.needRg(g(p));
  w.assertWritable(rg.name, 'create firewall policy');
  const sku = oneOf(one(p, '--sku') ?? 'Standard', ['Basic', 'Standard', 'Premium'], '--sku');
  const ti = oneOf(one(p, '--threat-intel-mode') ?? 'Alert', ['Alert', 'Deny', 'Off'], '--threat-intel-mode');
  const idps = one(p, '--idps-mode');
  if (idps && sku !== 'Premium') throw new SimError(`Intrusion detection and prevention (--idps-mode) is a Premium feature. This policy is ${sku}: recreate it with --sku Premium.`, 'FeatureRequiresPremium');
  const pol: Policy = { name: nm(p), rg: rg.name, location: one(p, '--location') ?? rg.location, sku, threatIntel: ti, idps: idps ? oneOf(idps, ['Alert', 'Deny', 'Off'], '--idps-mode') : undefined, groups: {} };
  D(w).policies[key(rg.name, pol.name)] = pol;
  w.emit('sec.fw.policy', { name: pol.name, sku, threatIntel: ti, idps: pol.idps });
  return out(p, polView(pol));
}
function rcgCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--policy-name', ''], ['--name', '-n'], ['--priority', '']]);
  const pol = polOf(w, g(p), one(p, '--policy-name')!);
  const prio = Number(one(p, '--priority'));
  if (!Number.isInteger(prio) || prio < 100 || prio > 65000) throw new SimError('--priority must be a whole number from 100 to 65000 (lower is processed first). Leave gaps, for example 100, 200, 300, so you can insert groups later.', 'InvalidPriority');
  const clash = Object.values(pol.groups).find((x) => x.priority === prio && lc(x.name) !== lc(nm(p)));
  if (clash) throw new SimError(`Priority ${prio} is already used by rule collection group '${clash.name}'. Priorities must be unique inside a policy.`, 'FirewallPolicyRuleCollectionGroupPriorityInUse');
  pol.groups[nm(p)] = { name: nm(p), priority: prio, colls: pol.groups[nm(p)]?.colls ?? {} };
  w.emit('sec.fw.group', { policy: pol.name, name: nm(p), priority: prio });
  return out(p, { name: nm(p), priority: prio, ruleCollections: [], type: 'Microsoft.Network/firewallPolicies/ruleCollectionGroups', provisioningState: 'Succeeded' });
}
function collAdd(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--policy-name', ''], ['--rule-collection-group-name', ''], ['--name', '-n'], ['--collection-priority', ''], ['--action', ''], ['--rule-name', ''], ['--rule-type', '']]);
  const pol = polOf(w, g(p), one(p, '--policy-name')!);
  const grp = pol.groups[one(p, '--rule-collection-group-name')!];
  if (!grp) throw new SimError(`Rule collection group '${one(p, '--rule-collection-group-name')}' was not found. Create it first with az network firewall policy rule-collection-group create (priority 100 to 65000).`, 'ResourceNotFound');
  const prio = Number(one(p, '--collection-priority'));
  if (!Number.isInteger(prio) || prio < 100 || prio > 65000) throw new SimError('--collection-priority must be a whole number from 100 to 65000.', 'InvalidPriority');
  const action = oneOf(one(p, '--action'), ['Allow', 'Deny'], '--action');
  const type = oneOf(one(p, '--rule-type'), ['ApplicationRule', 'NetworkRule', 'NatRule'], '--rule-type');
  if (type === 'NatRule') throw new SimError('NAT rules use az network firewall policy rule-collection-group collection add-nat-collection, not add-filter-collection.', 'WrongCommand');
  const src = list(p, '--source-addresses');
  if (!src.length) throw new SimError('--source-addresses is required, for example 10.60.2.0/24 (or * for any).', 'MissingArgs');
  let rule: any;
  if (type === 'ApplicationRule') {
    const fq = list(p, '--target-fqdns'); const tags = list(p, '--fqdn-tags');
    if (!fq.length && !tags.length) throw new SimError('An application rule needs --target-fqdns (for example *.microsoft.com) or --fqdn-tags.', 'MissingArgs');
    const protos = list(p, '--protocols');
    if (!protos.length) throw new SimError('An application rule needs --protocols in the form Https=443 (and/or Http=80, Mssql=1433).', 'MissingArgs');
    for (const x of protos) if (!/^(Http|Https|Mssql)=\d{1,5}$/i.test(x)) throw new SimError(`Protocol '${x}' is not valid. Use Https=443, Http=80 or Mssql=1433.`, 'InvalidArgumentValue');
    rule = { name: one(p, '--rule-name'), ruleType: type, sourceAddresses: src, targetFqdns: fq, fqdnTags: tags, protocols: protos };
  } else {
    const dst = list(p, '--destination-addresses'); const ports = list(p, '--destination-ports'); const ipp = list(p, '--ip-protocols');
    if (!dst.length || !ports.length || !ipp.length) throw new SimError('A network rule needs --destination-addresses, --destination-ports and --ip-protocols (TCP, UDP, ICMP or Any).', 'MissingArgs');
    ipp.forEach((x) => oneOf(x, ['TCP', 'UDP', 'ICMP', 'Any'], '--ip-protocols'));
    rule = { name: one(p, '--rule-name'), ruleType: type, sourceAddresses: src, destinationAddresses: dst, destinationPorts: ports, ipProtocols: ipp };
  }
  const clash = Object.values(grp.colls).find((x) => x.priority === prio && lc(x.name) !== lc(nm(p)));
  if (clash) throw new SimError(`Collection priority ${prio} is already used by '${clash.name}' in this group.`, 'InvalidPriority');
  const c = grp.colls[nm(p)] ?? (grp.colls[nm(p)] = { name: nm(p), priority: prio, type, action, rules: [] });
  if (c.type !== type || c.action !== action) throw new SimError(`Collection '${c.name}' is a ${c.action} ${c.type} collection. A collection holds one action and one rule type, so create another collection.`, 'InvalidCollection');
  c.rules = c.rules.filter((r) => r.name !== rule.name).concat(rule);
  w.emit('sec.fw.rule', { policy: pol.name, group: grp.name, collection: c.name, ruleType: type, action, priority: prio, rule: rule.name, fqdns: rule.targetFqdns ?? [], sources: src, protocols: rule.protocols ?? rule.ipProtocols });
  return out(p, { name: grp.name, priority: grp.priority, ruleCollections: Object.values(grp.colls).map((x) => ({ name: x.name, priority: x.priority, ruleCollectionType: 'FirewallPolicyFilterRuleCollection', action: { type: x.action }, rules: x.rules })) });
}
function fwSubnet(w: World, rg: string, vnetName: string) {
  const v = w.res.find((r) => r.type === 'vnet' && lc(r.name) === lc(vnetName) && lc(r.rg) === lc(rg)) ?? w.res.find((r) => r.type === 'vnet' && lc(r.name) === lc(vnetName));
  if (!v) throw new SimError(`Virtual network '${vnetName}' was not found.`, 'ResourceNotFound');
  const s = (v.props.subnetList ?? []).find((x: any) => lc(x.name) === 'azurefirewallsubnet');
  if (!s) throw new SimError(`Virtual network '${v.name}' has no subnet named AzureFirewallSubnet. Azure Firewall needs a dedicated subnet with exactly that name. Create it: az network vnet subnet create -g ${v.rg} --vnet-name ${v.name} -n AzureFirewallSubnet --address-prefixes <a /26 or larger>`, 'AzureFirewallSubnetNotFound');
  const [a, b] = cidr(s.prefix);
  if (b - a + 1 < 64) throw new SimError(`AzureFirewallSubnet is ${s.prefix}, which is too small. It must be /26 or larger (64 addresses) because the firewall scales out inside it.`, 'AzureFirewallSubnetTooSmall');
  return { v, s, privateIp: numIp(a + 4) };
}
function ipConfigAdd(w: World, f: Fw, name: string, pipName: string, vnetName: string) {
  const pip = w.res.find((r) => r.type === 'pip' && lc(r.name) === lc(tail(pipName)));
  if (!pip) throw new SimError(`Public IP '${tail(pipName)}' was not found. Create one: az network public-ip create -g ${f.rg} -n ${tail(pipName)} --sku Standard --allocation-method Static`, 'ResourceNotFound');
  const { v, s, privateIp } = fwSubnet(w, f.rg, vnetName);
  const first = f.ipcs[0]?.privateIp ?? privateIp;
  f.ipcs = f.ipcs.filter((x) => x.name !== name).concat({ name, pip: pip.name, subnetId: `${v.id}/subnets/${s.name}`, privateIp: first });
  w.emit('sec.fw.ipconfig', { firewall: f.name, name, pip: pip.name, privateIp: first, vnet: v.name });
  return first;
}
const fwId = (f: Fw) => ARM(f.rg, 'Microsoft.Network', `azureFirewalls/${f.name}`);
const fwView = (f: Fw) => ({ id: fwId(f), name: f.name, location: f.location, sku: { name: f.sku, tier: f.tier }, firewallPolicy: f.policy ? { id: f.policy } : null, ipConfigurations: f.ipcs.map((x) => ({ name: x.name, privateIPAddress: x.privateIp, publicIPAddress: { id: ARM(f.rg, 'Microsoft.Network', `publicIPAddresses/${x.pip}`) }, subnet: { id: x.subnetId } })), virtualHub: f.vhub ? { id: f.vhub } : null, provisioningState: 'Succeeded' });
function fwCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n']]);
  const rg = w.needRg(g(p));
  w.assertWritable(rg.name, 'create firewall');
  const sku = oneOf(one(p, '--sku') ?? 'AZFW_VNet', ['AZFW_VNet', 'AZFW_Hub'], '--sku');
  const tier = oneOf(one(p, '--tier') ?? 'Standard', ['Standard', 'Premium', 'Basic'], '--tier');
  if (tier === 'Basic') throw new SimError('The Basic tier needs a management subnet and public IP and isn\'t part of this practice. Use --tier Standard or Premium.', 'NotSimulated');
  let pol: Policy | undefined;
  const pref = one(p, '--firewall-policy');
  if (pref) {
    pol = polOf(w, g(p), pref);
    if (pol.sku !== tier) throw new SimError(`The firewall is ${tier} but policy '${pol.name}' is ${pol.sku}. The policy SKU must match the firewall tier: create the firewall with --tier ${pol.sku}, or use a ${tier} policy.`, 'FirewallPolicySkuMismatch');
  }
  const f: Fw = { name: nm(p), rg: rg.name, location: one(p, '--location') ?? rg.location, sku, tier, policy: pol ? polId(pol) : undefined, ipcs: [] };
  if (sku === 'AZFW_Hub') {
    const hub = one(p, '--vhub');
    if (!hub) throw new SimError('--sku AZFW_Hub puts the firewall in a Virtual WAN hub: pass --vhub <hub name> and --public-ip-count.', 'MissingArgs');
    const h = D(w).vhubs[key(g(p), tail(hub))];
    if (!h) throw new SimError(`Virtual hub '${tail(hub)}' was not found.`, 'ResourceNotFound');
    f.vhub = ARM(h.rg, 'Microsoft.Network', `virtualHubs/${h.name}`);
    f.ipcs = [{ name: 'hubIpConfig', pip: 'hub-managed', subnetId: f.vhub, privateIp: '10.100.0.132' }];
  } else {
    if (one(p, '--vhub')) throw new SimError('--vhub only goes with --sku AZFW_Hub.', 'InvalidArgumentValue');
    const vn = one(p, '--vnet-name'); const pip = one(p, '--public-ip');
    if (vn || pip) { if (!vn || !pip) throw new SimError('Give both --vnet-name and --public-ip, or neither and add the IP configuration afterwards with az network firewall ip-config create.', 'MissingArgs'); ipConfigAdd(w, f, 'ipconfig1', pip, vn); }
  }
  D(w).fws[key(rg.name, f.name)] = f;
  w.emit('sec.fw.create', { name: f.name, sku, tier, policy: pol?.name, ipconfigs: f.ipcs.length, privateIp: f.ipcs[0]?.privateIp, vhub: !!f.vhub });
  return { out: JSON.stringify(fwView(f), null, 2) + (f.ipcs.length ? '' : `\n# No IP configuration yet, so the firewall has no private IP and can't be a next hop. Add one: az network firewall ip-config create -g ${f.rg} -f ${f.name} -n ipconfig1 --public-ip-address <pip> --vnet-name <vnet>`) };
}
function ipcCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--firewall-name', ''], ['--name', '-n'], ['--public-ip-address', ''], ['--vnet-name', '']]);
  const f = D(w).fws[key(g(p), one(p, '--firewall-name')!)];
  if (!f) throw new SimError(`Firewall '${one(p, '--firewall-name')}' was not found.`, 'ResourceNotFound');
  if (f.sku === 'AZFW_Hub') throw new SimError('A hub firewall gets its IPs from the hub (--public-ip-count at creation).', 'InvalidArgumentValue');
  const ip = ipConfigAdd(w, f, nm(p), one(p, '--public-ip-address')!, one(p, '--vnet-name')!);
  return { out: JSON.stringify(fwView(f), null, 2) + `\n# Firewall private IP: ${ip}. Use it as the next hop (VirtualAppliance) in your route table.` };
}
const T_FW: Record<string, Cmd> = {
  'network firewall policy create': { run: polCreate },
  'network firewall policy show': { run: (p, w) => { req(p, [[RG, '-g'], ['--name', '-n']]); return out(p, polView(polOf(w, g(p), nm(p)))); } },
  'network firewall policy rule-collection-group create': { run: rcgCreate },
  'network firewall policy rule-collection-group collection add-filter-collection': { run: collAdd },
  'network firewall create': { run: fwCreate },
  'network firewall show': { run: (p, w) => { req(p, [[RG, '-g'], ['--name', '-n']]); const f = D(w).fws[key(g(p), nm(p))]; if (!f) throw new SimError(`Firewall '${nm(p)}' was not found.`, 'ResourceNotFound'); return out(p, fwView(f)); } },
  'network firewall ip-config create': { run: ipcCreate, extra: { '-f': '--firewall-name' } },
};

/* ======================================================== Virtual WAN */
function vwanCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n']]);
  const rg = w.needRg(g(p));
  const type = oneOf(one(p, '--type') ?? 'Standard', ['Basic', 'Standard'], '--type');
  D(w).vwans[key(rg.name, nm(p))] = { name: nm(p), rg: rg.name, type };
  w.emit('sec.vwan.create', { name: nm(p), type });
  return out(p, { id: ARM(rg.name, 'Microsoft.Network', `virtualWans/${nm(p)}`), name: nm(p), type: 'Microsoft.Network/virtualWans', virtualWANType: type, allowBranchToBranchTraffic: bool(p, '--branch-to-branch-traffic', true), provisioningState: 'Succeeded' });
}
function vhubCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n'], ['--address-prefix', ''], ['--vwan', '']]);
  const rg = w.needRg(g(p));
  const wan = D(w).vwans[key(rg.name, tail(one(p, '--vwan')!))];
  if (!wan) throw new SimError(`Virtual WAN '${tail(one(p, '--vwan')!)}' was not found. Create it first with az network vwan create.`, 'ResourceNotFound');
  const pre = one(p, '--address-prefix')!;
  const [a, b] = cidr(pre);
  if (b - a + 1 < 256) throw new SimError(`The hub address prefix ${pre} is too small. A virtual hub needs at least a /24, and it must not overlap any spoke network.`, 'VirtualHubAddressPrefixTooSmall');
  D(w).vhubs[key(rg.name, nm(p))] = { name: nm(p), rg: rg.name, vwan: wan.name, prefix: pre, intents: [] };
  w.emit('sec.vwan.hub', { name: nm(p), vwan: wan.name, prefix: pre });
  return out(p, { id: ARM(rg.name, 'Microsoft.Network', `virtualHubs/${nm(p)}`), name: nm(p), addressPrefix: pre, sku: one(p, '--sku') ?? 'Standard', virtualWan: { id: ARM(rg.name, 'Microsoft.Network', `virtualWans/${wan.name}`) }, provisioningState: 'Succeeded' });
}
function intentCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--vhub', ''], ['--name', '-n'], ['--routing-policies', '']]);
  const h = D(w).vhubs[key(g(p), tail(one(p, '--vhub')!))];
  if (!h) throw new SimError(`Virtual hub '${tail(one(p, '--vhub')!)}' was not found.`, 'ResourceNotFound');
  const raw = many(p, '--routing-policies').join(' ');
  const policies = [...raw.matchAll(/\{([^{}]*)\}/g)].map((m) => ({ name: /name:\s*([\w-]+)/.exec(m[1])?.[1], dest: (/destinations:\s*\[([^\]]*)\]/.exec(m[1])?.[1] ?? '').split(/[,\s]+/).filter(Boolean), hop: /next-hop:\s*([^,\]}\s]+)/.exec(m[1])?.[1] }));
  if (!policies.length || policies.some((x) => !x.name || !x.dest.length || !x.hop)) throw new SimError('--routing-policies needs entries like "[{name:InternetTraffic,destinations:[Internet],next-hop:<firewall resource id>}]".', 'InvalidArgumentValue');
  const hubId = ARM(h.rg, 'Microsoft.Network', `virtualHubs/${h.name}`);
  for (const x of policies) {
    x.dest.forEach((d) => oneOf(d, ['Internet', 'PrivateTraffic'], 'destinations'));
    const fw = Object.values(D(w).fws).find((f) => lc(fwId(f)) === lc(x.hop) || lc(f.name) === lc(tail(x.hop!)));
    if (!fw) throw new SimError(`Next hop '${x.hop}' is not a firewall. Routing intent sends traffic to an Azure Firewall (or NVA) deployed in the hub.`, 'InvalidNextHop');
    if (lc(fw.vhub) !== lc(hubId)) throw new SimError(`Firewall '${fw.name}' is not deployed in hub '${h.name}'. Create it with --sku AZFW_Hub --vhub ${h.name}.`, 'FirewallNotInHub');
  }
  h.intents = policies;
  w.emit('sec.vwan.intent', { hub: h.name, internet: policies.some((x) => x.dest.includes('Internet')), privateTraffic: policies.some((x) => x.dest.includes('PrivateTraffic')) });
  return out(p, { name: nm(p), routingPolicies: policies.map((x) => ({ name: x.name, destinations: x.dest, nextHop: x.hop })), provisioningState: 'Succeeded', note: 'The hub is now a secured hub: this traffic goes through the firewall.' });
}
const T_VWAN: Record<string, Cmd> = {
  'network vwan create': { run: vwanCreate },
  'network vhub create': { run: vhubCreate },
  'network vhub routing-intent create': { run: intentCreate },
};

const TABLE: Record<string, Cmd> = { ...T_SQL, ...T_VNM, ...T_FW, ...T_VWAN };

export function az(tokens: string[], w: World): AdminOut | null {
  const head = lc(tokens[0]);
  if (head !== 'sql' && head !== 'network') return null;
  if (head === 'network' && lc(tokens[1]) === 'watcher' && lc(tokens[2]) === 'test-ip-flow') return ipFlowAdmin(tokens.slice(3), w);
  const r = run(TABLE, tokens, w);
  // Refused commands teach too, so labs can check that the learner saw the refusal.
  if (r?.error) w.emit('sec.refused', { area: head === 'sql' ? 'sql' : 'network', code: /^\((\w+)\)/.exec(r.error)?.[1] ?? 'MissingArgs', line: `az ${tokens.join(' ')}` });
  return r;
}
export function shell(_tokens: string[], _w: World): AdminOut | null { return null; }
export const COMPLETIONS: string[] = Object.keys(TABLE).map((k) => `az ${k}`);
