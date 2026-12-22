/**
 * SC-500 identity commands for the simulated Cloud Shell (EDUCATION ONLY).
 *
 *   App registrations and consent
 *     az ad app create|show|list|delete
 *     az ad app permission add|list|delete|grant|admin-consent|list-grants
 *     az ad app credential reset
 *     az ad app federated-credential create|list
 *     az ad sp create --id
 *   Key Vault hardening (extends devsvc.ts: create, show, secret set/show/list)
 *     az keyvault update|network-rule add|list|remove
 *     az keyvault key create|list|show|rotate|delete|recover|purge|list-deleted
 *     az keyvault key rotation-policy update|show
 *     az keyvault secret set-attributes|delete|recover|purge|list-deleted
 *     az keyvault certificate get-default-policy|create|list|show|delete|recover|purge
 *   Custom roles
 *     az role definition create|update|delete, az role definition list --custom-role-only
 *
 * PIM, Conditional Access and consent settings are Microsoft Graph in real Azure
 * and have no az command, so nothing is invented for them here.
 *
 * Events: sec.app.create, sec.app.permission, sec.app.grant, sec.app.consent,
 * sec.app.credential, sec.app.federated, sec.sp.create, sec.kv.update,
 * sec.kv.netrule, sec.kv.blocked, sec.kv.key, sec.kv.rotation, sec.kv.secret.attrs,
 * sec.kv.cert, sec.kv.delete, sec.kv.recover, sec.kv.purge, sec.kv.purge.blocked,
 * sec.role.def.
 * State lives under adm(w).secIdentity.
 */
import { SimError, adm, has, hex, lc, many, now, one, out, req, run, uuid, SUB_ID, type AdminOut, type Cmd, type Handler, type Parsed, type Res, type World } from './kit';
import { ROLE_DEFS } from './identity';

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */
interface Perm { api: string; id: string; type: 'Scope' | 'Role'; consented: boolean }
interface App { appId: string; objectId: string; displayName: string; audience: string; perms: Perm[]; secrets: number; fed: { name: string; issuer: string; subject: string; audiences: string[] }[]; hasSp: boolean; created: string }
interface Item { versions: number; kty?: string; size?: number; curve?: string; policy?: any; subject?: string; value?: any; deletedAt?: string }
interface KvState { defaultAction: 'Allow' | 'Deny'; bypass: 'AzureServices' | 'None'; publicAccess: 'Enabled' | 'Disabled'; ips: string[]; vnets: string[]; keys: Record<string, Item>; certs: Record<string, Item>; deleted: { secret: Record<string, Item>; key: Record<string, Item>; cert: Record<string, Item> }; expiry: Record<string, string> }
interface CustomRole { name: string; id: string; description: string; actions: string[]; notActions: string[]; dataActions: string[]; notDataActions: string[]; scopes: string[] }
interface State { apps: App[]; kv: Record<string, KvState>; roles: CustomRole[] }
const st = (w: World): State => (adm(w).secIdentity ??= { apps: [], kv: {}, roles: [] } as State);

/** The learner's public address in this practice tenant (shown in firewall refusals). */
export const CLIENT_IP = '203.0.113.25';
const GRAPH = '00000003-0000-0000-c000-000000000000';
const TENANT = '11111111-2222-3333-4444-555555555555';
const PERMS: Record<string, string> = {
  'e1fe6dd8-ba31-4d61-89e7-88639da4683d|Scope': 'User.Read',
  '01d4889c-1287-42c6-ac1f-5d1e02578ef6|Role': 'Files.Read.All',
  'df85f4d6-205c-4ac5-a5ea-6bf408dba283|Scope': 'Files.Read.All',
  '810c84a8-4a9e-49e6-bf7d-12d183f40d01|Role': 'Mail.Read',
  '570282fd-fa5c-430d-a7fd-fc8dc98a9dca|Scope': 'Mail.Read',
  '7ab1d382-f21e-4acd-a863-ba3e13f7da61|Role': 'Directory.Read.All',
  '332a536c-c7ef-4017-ab91-336970924f0d|Role': 'Sites.Read.All',
  'df021288-bdef-4463-88db-98f22de89214|Role': 'User.Read.All',
  'a154be20-db9c-4678-8ab7-66f6cc099a59|Scope': 'User.Read.All',
};
const permName = (id: string, type: string) => PERMS[`${id}|${type}`];
const idOfPerm = (name: string, type: string) => Object.keys(PERMS).find((k) => PERMS[k] === name && k.endsWith(`|${type}`))?.split('|')[0];
const broad = (n: string) => /\.All$/.test(n);

/* ------------------------------------------------------------------ */
/* App registrations and consent                                       */
/* ------------------------------------------------------------------ */
const needApp = (w: World, id?: string): App => {
  const a = st(w).apps.find((x) => lc(x.appId) === lc(id) || lc(x.objectId) === lc(id) || lc(x.displayName) === lc(id));
  if (!a) throw new SimError(`Resource '${id ?? ''}' does not exist or one of its queried reference-property objects are not present. Create the app first with az ad app create --display-name <name>.`, 'ResourceNotFound');
  return a;
};
const appView = (a: App) => ({
  id: a.objectId, appId: a.appId, displayName: a.displayName, signInAudience: a.audience, createdDateTime: a.created,
  requiredResourceAccess: a.perms.length ? [{ resourceAppId: GRAPH, resourceAccess: a.perms.map((x) => ({ id: x.id, type: x.type })) }] : [],
  passwordCredentials: Array.from({ length: a.secrets }, (_, i) => ({ displayName: `secret ${i + 1}` })),
  web: { redirectUris: [] },
});
const permRows = (a: App) => a.perms.map((x) => ({ Permission: permName(x.id, x.type) ?? x.id, Type: x.type === 'Scope' ? 'Delegated' : 'Application', Api: 'Microsoft Graph' }));

const appCreate: Handler = (p, w) => {
  req(p, [['--display-name', '']]);
  const displayName = one(p, '--display-name')!;
  const aud = one(p, '--sign-in-audience') ?? 'AzureADMyOrg';
  const valid = ['AzureADMyOrg', 'AzureADMultipleOrgs', 'AzureADandPersonalMicrosoftAccount', 'PersonalMicrosoftAccount'];
  const audience = valid.find((v) => lc(v) === lc(aud));
  if (!audience) throw new SimError(`Invalid --sign-in-audience '${aud}'. Use one of: ${valid.join(', ')}.`, 'InvalidArgumentValue');
  const a: App = { appId: uuid(), objectId: uuid(), displayName, audience, perms: [], secrets: 0, fed: [], hasSp: false, created: now() };
  st(w).apps.push(a);
  w.emit('sec.app.create', { appId: a.appId, displayName, audience });
  return out(p, appView(a));
};
const appShow: Handler = (p, w) => { req(p, [['--id', '']]); return out(p, appView(needApp(w, one(p, '--id')))); };
const appList: Handler = (p, w) => {
  const f = one(p, '--display-name');
  const list = st(w).apps.filter((a) => !f || lc(a.displayName) === lc(f));
  return out(p, list.map(appView), list.map((a) => ({ DisplayName: a.displayName, AppId: a.appId, Audience: a.audience })), ['DisplayName', 'AppId', 'Audience']);
};
const appDelete: Handler = (p, w) => {
  req(p, [['--id', '']]);
  const a = needApp(w, one(p, '--id'));
  st(w).apps = st(w).apps.filter((x) => x !== a);
  w.emit('sec.app.delete', { appId: a.appId });
  return { out: '' };
};

const permTokens = (p: Parsed) => many(p, '--api-permissions').flatMap((t) => t.split(/\s+/)).filter(Boolean);
const permAdd: Handler = (p, w) => {
  req(p, [['--id', ''], ['--api', ''], ['--api-permissions', '']]);
  const a = needApp(w, one(p, '--id'));
  if (lc(one(p, '--api')) !== GRAPH) throw new SimError(`This practice tenant only knows Microsoft Graph (--api ${GRAPH}).`, 'ResourceNotFound');
  const added: string[] = [];
  const notes: string[] = [];
  for (const tok of permTokens(p)) {
    const [id, tIn] = tok.split('=');
    const type = lc(tIn) === 'role' ? 'Role' : lc(tIn) === 'scope' || !tIn ? 'Scope' : null;
    if (!type) throw new SimError(`Permission type '${tIn}' is not valid. Use <id>=Scope (delegated) or <id>=Role (application).`, 'InvalidArgumentValue');
    const name = permName(id, type);
    if (!name) throw new SimError(`Permission id '${id}' (${type}) was not found on Microsoft Graph. Practice ids: User.Read ${idOfPerm('User.Read', 'Scope')}=Scope, Files.Read.All ${idOfPerm('Files.Read.All', 'Role')}=Role (application) or ${idOfPerm('Files.Read.All', 'Scope')}=Scope (delegated).`, 'ResourceNotFound');
    if (!a.perms.some((x) => x.id === id && x.type === type)) a.perms.push({ api: GRAPH, id, type, consented: false });
    added.push(`${name} (${type === 'Role' ? 'application' : 'delegated'})`);
    w.emit('sec.app.permission', { action: 'add', appId: a.appId, permission: name, type: type === 'Role' ? 'application' : 'delegated', broad: broad(name) });
    if (type === 'Role') notes.push(`${name} is an APPLICATION permission: the app uses it with no user signed in, so it needs admin consent before it works${broad(name) ? `, and ${name} reaches data across the whole tenant` : ''}.`);
  }
  return { out: `Invoking "az ad app permission grant --id ${a.appId} --api ${GRAPH}" is needed to make the change effective for delegated permissions, and "az ad app permission admin-consent --id ${a.appId}" for application permissions.\nAdded: ${added.join(', ')}\n${notes.join('\n')}`.trim() };
};
const permList: Handler = (p, w) => {
  req(p, [['--id', '']]);
  const a = needApp(w, one(p, '--id'));
  w.emit('sec.app.permission.list', { appId: a.appId, count: a.perms.length });
  const value = a.perms.length ? [{ resourceAppId: GRAPH, resourceAccess: a.perms.map((x) => ({ id: x.id, type: x.type })) }] : [];
  return out(p, value, permRows(a), ['Permission', 'Type', 'Api']);
};
const permDelete: Handler = (p, w) => {
  req(p, [['--id', ''], ['--api', '']]);
  const a = needApp(w, one(p, '--id'));
  const ids = permTokens(p).map((t) => t.split('=')[0]);
  const gone = a.perms.filter((x) => !ids.length || ids.includes(x.id));
  if (!gone.length) throw new SimError("That permission is not in the app's requested permissions. Run az ad app permission list --id <appId> to see them.", 'ResourceNotFound');
  a.perms = a.perms.filter((x) => !gone.includes(x));
  for (const g of gone) w.emit('sec.app.permission', { action: 'remove', appId: a.appId, permission: permName(g.id, g.type), type: g.type === 'Role' ? 'application' : 'delegated', broad: broad(permName(g.id, g.type) ?? '') });
  return { out: `Removed: ${gone.map((g) => permName(g.id, g.type)).join(', ')}. If it was already consented, the grant is gone with the request in this practice tenant; in real Entra ID also check the enterprise application's permissions and revoke the old grant.` };
};
const needSp = (a: App) => {
  if (!a.hasSp) throw new SimError(`Service principal for application '${a.appId}' was not found in this tenant, so there is nothing to grant consent to. Create it first: az ad sp create --id ${a.appId}`, 'ServicePrincipalNotFound');
};
const permGrant: Handler = (p, w) => {
  req(p, [['--id', ''], ['--api', '']]);
  const a = needApp(w, one(p, '--id'));
  needSp(a);
  const wanted = (one(p, '--scope') ?? '').split(/\s+/).filter(Boolean);
  if (!wanted.length) throw new SimError('--scope is required: the delegated permission names to grant, for example --scope "User.Read".', 'MissingArgs');
  const done: string[] = [];
  for (const sc of wanted) {
    const perm = a.perms.find((x) => x.type === 'Scope' && lc(permName(x.id, x.type)) === lc(sc));
    if (!perm) throw new SimError(`'${sc}' is not a delegated permission this app requested. az ad app permission grant only covers delegated permissions (Scope). Application permissions (Role) are granted with az ad app permission admin-consent.`, 'InvalidPermission');
    perm.consented = true;
    done.push(sc);
  }
  w.emit('sec.app.grant', { appId: a.appId, scopes: done, count: done.length });
  return out(p, { clientId: a.objectId, consentType: 'AllPrincipals', resourceId: GRAPH, scope: done.join(' ') });
};
const permAdmin: Handler = (p, w) => {
  req(p, [['--id', '']]);
  const a = needApp(w, one(p, '--id'));
  needSp(a);
  const pending = a.perms.filter((x) => !x.consented);
  for (const x of pending) x.consented = true;
  const app = pending.filter((x) => x.type === 'Role');
  const del = pending.filter((x) => x.type === 'Scope');
  const warn = app.filter((x) => broad(permName(x.id, x.type) ?? '')).map((x) => permName(x.id, x.type));
  w.emit('sec.app.consent', { appId: a.appId, application: app.length, delegated: del.length, broad: warn.length > 0 });
  return { out: `Admin consent granted for ${pending.length} permission(s) (${app.length} application, ${del.length} delegated).${warn.length ? `\nReview: ${warn.join(', ')} can read data across the whole tenant. Is a narrower permission enough?` : ''}` };
};
const permGrants: Handler = (p, w) => {
  req(p, [['--id', '']]);
  const a = needApp(w, one(p, '--id'));
  const g = a.perms.filter((x) => x.consented);
  w.emit('sec.app.grants.list', { appId: a.appId, application: g.filter((x) => x.type === 'Role').length, delegated: g.filter((x) => x.type === 'Scope').length });
  const rows = g.map((x) => ({ Permission: permName(x.id, x.type), Type: x.type === 'Scope' ? 'Delegated' : 'Application', Consent: x.type === 'Scope' ? 'AllPrincipals' : 'Admin' }));
  return out(p, rows, rows, ['Permission', 'Type', 'Consent']);
};

const credReset: Handler = (p, w) => {
  req(p, [['--id', '']]);
  const a = needApp(w, one(p, '--id'));
  const years = Number(one(p, '--years') ?? 1);
  if (!has(p, '--append')) a.secrets = 0;
  a.secrets++;
  w.emit('sec.app.credential', { appId: a.appId, kind: 'secret', years, secrets: a.secrets });
  const pw = hex(8) + '~' + hex(24);
  return { out: `WARNING: A client secret is a password that anyone holding it can use, and it expires. A certificate or a federated credential (az ad app federated-credential create) is safer, because there is nothing to leak. Store this value in Key Vault, not in code.\n${JSON.stringify({ appId: a.appId, password: pw, tenant: TENANT }, null, 2)}` };
};
const fedCreate: Handler = (p, w) => {
  req(p, [['--id', ''], ['--parameters', '']]);
  const a = needApp(w, one(p, '--id'));
  let body: any;
  try { body = JSON.parse(one(p, '--parameters')!); } catch { throw new SimError('--parameters must be JSON, for example \'{"name":"gh-main","issuer":"https://token.actions.githubusercontent.com","subject":"repo:msdevbuild/eats:ref:refs/heads/main","audiences":["api://AzureADTokenExchange"]}\'', 'InvalidArgumentValue'); }
  const miss = ['name', 'issuer', 'subject', 'audiences'].filter((k) => !body?.[k] || (k === 'audiences' && !Array.isArray(body[k])));
  if (miss.length) throw new SimError(`The federated credential needs: ${miss.join(', ')}. audiences is a list, usually ["api://AzureADTokenExchange"].`, 'InvalidArgumentValue');
  if (!/^https:\/\//i.test(body.issuer)) throw new SimError(`The issuer '${body.issuer}' must be an https URL (for GitHub Actions: https://token.actions.githubusercontent.com).`, 'InvalidArgumentValue');
  if (a.fed.some((f) => lc(f.name) === lc(body.name))) throw new SimError(`A federated credential named '${body.name}' already exists on this app.`, 'Conflict');
  a.fed.push({ name: body.name, issuer: body.issuer, subject: body.subject, audiences: body.audiences });
  w.emit('sec.app.federated', { appId: a.appId, name: body.name, issuer: body.issuer, subject: body.subject });
  return out(p, { id: uuid(), name: body.name, issuer: body.issuer, subject: body.subject, audiences: body.audiences, description: body.description ?? null });
};
const fedList: Handler = (p, w) => {
  req(p, [['--id', '']]);
  const a = needApp(w, one(p, '--id'));
  return out(p, a.fed, a.fed.map((f) => ({ Name: f.name, Issuer: f.issuer, Subject: f.subject })), ['Name', 'Issuer', 'Subject']);
};
const spCreate: Handler = (p, w) => {
  req(p, [['--id', '']]);
  const a = needApp(w, one(p, '--id'));
  if (a.hasSp) throw new SimError(`A service principal for '${a.displayName}' already exists in this tenant.`, 'Conflict');
  a.hasSp = true;
  w.emit('sec.sp.create', { appId: a.appId, displayName: a.displayName });
  return out(p, { id: uuid(), appId: a.appId, displayName: a.displayName, servicePrincipalType: 'Application', accountEnabled: true });
};

/* ------------------------------------------------------------------ */
/* Key Vault hardening                                                 */
/* ------------------------------------------------------------------ */
const P = (r: Res) => r.props as Record<string, any>;
const vaultOf = (w: World, name?: string): Res => {
  const v = w.res.find((r) => r.type === 'kv' && lc(r.name) === lc(name));
  if (!v) throw new SimError(`Key vault '${name ?? ''}' was not found. Create it first with az keyvault create.`, 'ResourceNotFound');
  return v;
};
const kvs = (w: World, v: Res): KvState => (st(w).kv[lc(v.name)] ??= { defaultAction: 'Allow', bypass: 'AzureServices', publicAccess: 'Enabled', ips: [], vnets: [], keys: {}, certs: {}, deleted: { secret: {}, key: {}, cert: {} }, expiry: {} });
const dataRoles = (w: World): { principal: string; role: string; scope: string }[] => (w as any).dev?.roles ?? [];
const hasRole = (w: World, v: Res, names: string[]) => dataRoles(w).some((a) => lc(a.principal) === lc(w.current) && names.some((n) => lc(n) === lc(a.role)) && (lc(v.id) === lc(a.scope) || lc(v.id).startsWith(lc(a.scope) + '/')));
const WRITERS = ['Key Vault Secrets Officer', 'Key Vault Administrator'];
const ADMINS = ['Key Vault Administrator'];
function guard(w: World, v: Res, roles: string[], what: string, item: string) {
  if (!P(v).rbac || hasRole(w, v, roles)) return;
  w.emit('kv.denied', { vault: v.name, action: what, user: w.current });
  throw new SimError(`Caller is not authorized to perform action on resource.\nCaller: name=${w.current}\nAction: 'Microsoft.KeyVault/vaults/${what}'\nResource: '${v.id.toLowerCase()}/${item}'\nAssignment: (not found)\nGive yourself ${roles[0]}${roles.length > 1 ? ` (or ${roles.slice(1).join(', ')})` : ''} on the vault. Owner is a control-plane role and does not read or write data.`, 'Forbidden');
}
const ipIn = (ip: string, rule: string) => {
  if (!rule.includes('/')) return ip === rule;
  const [base, bits] = rule.split('/');
  const n = (s: string) => s.split('.').reduce((a, o) => (a << 8) + Number(o), 0) >>> 0;
  const mask = Number(bits) === 0 ? 0 : (~0 << (32 - Number(bits))) >>> 0;
  return (n(ip) & mask) === (n(base) & mask);
};
/** Firewall: public access off, or default Deny without a matching rule, refuses data-plane calls from the shell. */
function firewall(w: World, v: Res, what: string) {
  const k = st(w).kv[lc(v.name)];
  if (!k) return;
  if (k.publicAccess === 'Disabled') {
    w.emit('sec.kv.blocked', { vault: v.name, reason: 'publicAccess', action: what });
    throw new SimError(`Public network access is disabled and request is not from a trusted service nor via an approved private link.\nClient address: ${CLIENT_IP}\nVault: ${v.name};location=${v.location}\nUse a private endpoint from inside the network, or re-enable public access: az keyvault update -n ${v.name} --public-network-access Enabled`, 'Forbidden');
  }
  if (k.defaultAction === 'Deny' && !k.ips.some((ip) => ipIn(CLIENT_IP, ip))) {
    w.emit('sec.kv.blocked', { vault: v.name, reason: 'firewall', action: what });
    throw new SimError(`Client address is not authorized and caller is not a trusted service.\nClient address: ${CLIENT_IP}\nVault: ${v.name};location=${v.location}\nThe firewall default action is Deny. Allow your address: az keyvault network-rule add -n ${v.name} --ip-address ${CLIENT_IP}/32`, 'Forbidden');
  }
}
const IP_RE = /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/;

const netView = (k: KvState) => ({ bypass: k.bypass, defaultAction: k.defaultAction, ipRules: k.ips.map((value) => ({ value })), virtualNetworkRules: k.vnets.map((id) => ({ id })) });
const vaultView = (v: Res, k: KvState) => ({ id: v.id, name: v.name, location: v.location, properties: { vaultUri: P(v).uri, enableRbacAuthorization: !!P(v).rbac, enableSoftDelete: true, softDeleteRetentionInDays: P(v).softDeleteDays ?? 90, enablePurgeProtection: P(v).purgeProtection ? true : null, publicNetworkAccess: k.publicAccess, networkAcls: netView(k), sku: { name: 'standard' } } });
const kvUpdate: Handler = (p, w) => {
  req(p, [['--name', '']]);
  const v = vaultOf(w, one(p, '--name'));
  const k = kvs(w, v);
  const notes: string[] = [];
  if (has(p, '--default-action')) {
    const d = one(p, '--default-action');
    if (!/^(allow|deny)$/i.test(d ?? '')) throw new SimError('--default-action must be Allow or Deny.', 'InvalidArgumentValue');
    k.defaultAction = /deny/i.test(d!) ? 'Deny' : 'Allow';
    if (k.defaultAction === 'Deny' && !k.ips.some((ip) => ipIn(CLIENT_IP, ip))) notes.push(`Default action is Deny and no rule allows ${CLIENT_IP}. Data calls from this shell are refused until you add one: az keyvault network-rule add -n ${v.name} --ip-address ${CLIENT_IP}/32`);
  }
  if (has(p, '--bypass')) {
    const b = one(p, '--bypass');
    if (!/^(azureservices|none)$/i.test(b ?? '')) throw new SimError('--bypass must be AzureServices or None.', 'InvalidArgumentValue');
    k.bypass = /none/i.test(b!) ? 'None' : 'AzureServices';
  }
  if (has(p, '--public-network-access')) {
    const a = one(p, '--public-network-access');
    if (!/^(enabled|disabled)$/i.test(a ?? '')) throw new SimError('--public-network-access must be Enabled or Disabled.', 'InvalidArgumentValue');
    k.publicAccess = /dis/i.test(a!) ? 'Disabled' : 'Enabled';
    if (k.publicAccess === 'Disabled') notes.push('Public access is off. Only a private endpoint (or a trusted service when bypass is AzureServices) can reach the data plane now.');
  }
  if (has(p, '--enable-purge-protection')) {
    const on = !/^(false|0|no)$/i.test(one(p, '--enable-purge-protection') ?? 'true');
    if (!on && P(v).purgeProtection) throw new SimError('Purge protection cannot be turned off once it is on. That is the point: nobody, an attacker included, can purge a deleted secret, key or certificate before the retention period ends.', 'BadRequest');
    if (on) P(v).purgeProtection = true;
  }
  if (has(p, '--enable-rbac-authorization')) P(v).rbac = !/^(false|0|no)$/i.test(one(p, '--enable-rbac-authorization') ?? 'true');
  if (has(p, '--retention-days')) throw new SimError('The soft-delete retention period can only be set when the vault is created. Create a new vault with --retention-days to change it.', 'BadRequest');
  w.emit('sec.kv.update', { vault: v.name, defaultAction: k.defaultAction, bypass: k.bypass, publicAccess: k.publicAccess, purgeProtection: !!P(v).purgeProtection, rbac: !!P(v).rbac });
  const o = out(p, vaultView(v, k));
  return { out: (o.out ?? '') + (notes.length ? '\n' + notes.map((n) => `Note: ${n}`).join('\n') : '') };
};
const netAdd: Handler = (p, w) => {
  req(p, [['--name', '']]);
  const v = vaultOf(w, one(p, '--name'));
  const k = kvs(w, v);
  const ip = one(p, '--ip-address');
  const subnet = one(p, '--subnet');
  if (!ip && !subnet) throw new SimError('Give a source to allow: --ip-address <ip or CIDR> or --vnet-name <vnet> --subnet <subnet>.', 'MissingArgs');
  if (ip) {
    for (const a of ip.split(/\s+/)) {
      if (!IP_RE.test(a)) throw new SimError(`'${a}' is not an IPv4 address or CIDR range (for example 203.0.113.25 or 203.0.113.0/24).`, 'InvalidArgumentValue');
      if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a)) throw new SimError(`'${a}' is a private address. The Key Vault firewall only accepts public IP ranges; use a service endpoint or private endpoint for private networks.`, 'InvalidArgumentValue');
      if (!k.ips.includes(a)) k.ips.push(a);
      w.emit('sec.kv.netrule', { vault: v.name, action: 'add', ip: a, allowsClient: k.ips.some((r) => ipIn(CLIENT_IP, r)) });
    }
  } else {
    const id = `/subscriptions/${SUB_ID}/resourceGroups/${v.rg}/providers/Microsoft.Network/virtualNetworks/${one(p, '--vnet-name') ?? 'vnet'}/subnets/${subnet}`;
    if (!k.vnets.includes(id)) k.vnets.push(id);
    w.emit('sec.kv.netrule', { vault: v.name, action: 'add', subnet });
  }
  return out(p, vaultView(v, k));
};
const netList: Handler = (p, w) => {
  req(p, [['--name', '']]);
  const v = vaultOf(w, one(p, '--name'));
  const k = kvs(w, v);
  w.emit('sec.kv.netrule.list', { vault: v.name, rules: k.ips.length + k.vnets.length });
  const n = netView(k);
  return out(p, n, [...n.ipRules.map((r) => ({ Type: 'IP', Value: r.value })), ...n.virtualNetworkRules.map((r) => ({ Type: 'Subnet', Value: r.id.split('/').slice(-3).join('/') }))], ['Type', 'Value']);
};
const netRemove: Handler = (p, w) => {
  req(p, [['--name', '']]);
  const v = vaultOf(w, one(p, '--name'));
  const k = kvs(w, v);
  const ip = one(p, '--ip-address');
  if (ip) {
    if (!k.ips.includes(ip)) throw new SimError(`No firewall rule for '${ip}' on ${v.name}. Run az keyvault network-rule list -n ${v.name}.`, 'ResourceNotFound');
    k.ips = k.ips.filter((x) => x !== ip);
  } else if (one(p, '--subnet')) k.vnets = k.vnets.filter((x) => !x.endsWith(`/${one(p, '--subnet')}`));
  else throw new SimError('Give the rule to remove: --ip-address or --subnet.', 'MissingArgs');
  w.emit('sec.kv.netrule', { vault: v.name, action: 'remove', ip });
  return out(p, vaultView(v, k));
};

/* ---- keys ---- */
const KTY = ['RSA', 'EC', 'oct', 'RSA-HSM', 'EC-HSM'];
const recovery = (v: Res) => (P(v).purgeProtection ? 'Recoverable' : 'Recoverable+Purgeable');
const keyView = (v: Res, n: string, it: Item) => ({ attributes: { created: now(), enabled: true, expires: null, recoveryLevel: recovery(v), updated: now() }, key: { kid: `${P(v).uri}keys/${n}/${hex(8)}${it.versions.toString(16).padStart(24, '0')}`, kty: it.kty, keyOps: ['encrypt', 'decrypt', 'sign', 'verify', 'wrapKey', 'unwrapKey'], ...(it.size ? { keySize: it.size } : {}), ...(it.curve ? { crv: it.curve } : {}) }, name: n });
const needKey = (w: World, v: Res, name?: string) => {
  const it = kvs(w, v).keys[name ?? ''];
  if (!it) throw new SimError(`A key with (name/id) ${name} was not found in this key vault.`, 'KeyNotFound');
  return it;
};
const keyCreate: Handler = (p, w) => {
  req(p, [['--vault-name', ''], ['--name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  const k = kvs(w, v);
  const name = one(p, '--name')!;
  guard(w, v, ADMINS, 'keys/create/action', `keys/${name}`);
  const kty = KTY.find((x) => lc(x) === lc(one(p, '--kty') ?? 'RSA'));
  if (!kty) throw new SimError(`--kty must be one of ${KTY.join(', ')}.`, 'InvalidArgumentValue');
  const size = /^RSA/.test(kty) ? Number(one(p, '--size') ?? 2048) : undefined;
  if (size !== undefined && ![2048, 3072, 4096].includes(size)) throw new SimError(`RSA key size ${size} is not supported. Use 2048, 3072 or 4096.`, 'BadParameter');
  const curve = /^EC/.test(kty) ? one(p, '--curve') ?? 'P-256' : undefined;
  if (k.deleted.key[name]) throw new SimError(`Key '${name}' is currently in a deleted but recoverable state. Recover it (az keyvault key recover) or purge it before creating a new one with the same name.`, 'Conflict');
  const it = (k.keys[name] ??= { versions: 0, kty, size, curve });
  it.versions++;
  w.emit('sec.kv.key', { vault: v.name, name, kty, size: size ?? null, versions: it.versions });
  return out(p, keyView(v, name, it));
};
const keyList: Handler = (p, w) => {
  req(p, [['--vault-name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  guard(w, v, ADMINS, 'keys/read', 'keys');
  const rows = Object.entries(kvs(w, v).keys).map(([n, it]) => ({ Name: n, Type: it.kty, Versions: it.versions }));
  return out(p, rows.map((r) => ({ name: r.Name, kid: `${P(v).uri}keys/${r.Name}` })), rows, ['Name', 'Type', 'Versions']);
};
const keyShow: Handler = (p, w) => {
  req(p, [['--vault-name', ''], ['--name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  guard(w, v, ADMINS, 'keys/read', `keys/${one(p, '--name')}`);
  return out(p, keyView(v, one(p, '--name')!, needKey(w, v, one(p, '--name'))));
};
const keyRotate: Handler = (p, w) => {
  req(p, [['--vault-name', ''], ['--name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  guard(w, v, ADMINS, 'keys/rotate/action', `keys/${one(p, '--name')}`);
  const it = needKey(w, v, one(p, '--name'));
  it.versions++;
  w.emit('sec.kv.key', { vault: v.name, name: one(p, '--name'), kty: it.kty, size: it.size ?? null, versions: it.versions, rotated: true });
  return out(p, keyView(v, one(p, '--name')!, it));
};
const days = (d?: string): number | null => {
  const m = /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?$/i.exec(d ?? '');
  if (!m || d === 'P') return null;
  return Number(m[1] ?? 0) * 365 + Number(m[2] ?? 0) * 30 + Number(m[3] ?? 0);
};
const defaultPolicy = { lifetimeActions: [{ trigger: { timeBeforeExpiry: 'P30D' }, action: { type: 'Notify' } }], attributes: { expiryTime: null } };
const rotPolicyUpdate: Handler = (p, w) => {
  req(p, [['--vault-name', ''], ['--name', ''], ['--value', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  guard(w, v, ADMINS, 'keys/update/action', `keys/${one(p, '--name')}`);
  const it = needKey(w, v, one(p, '--name'));
  let body: any;
  try { body = JSON.parse(one(p, '--value')!); } catch { throw new SimError('--value must be JSON, for example \'{"lifetimeActions":[{"trigger":{"timeAfterCreate":"P90D"},"action":{"type":"Rotate"}},{"trigger":{"timeBeforeExpiry":"P30D"},"action":{"type":"Notify"}}],"attributes":{"expiryTime":"P2Y"}}\'', 'InvalidArgumentValue'); }
  const expiry = body?.attributes?.expiryTime;
  const expDays = days(expiry);
  if (!expiry || expDays === null) throw new SimError('attributes.expiryTime is required and must be an ISO 8601 duration such as P2Y, P18M or P90D.', 'InvalidArgumentValue');
  if (expDays < 28) throw new SimError(`expiryTime ${expiry} is too short. A rotation policy needs at least 28 days (P28D) between creation and expiry.`, 'BadParameter');
  const actions: any[] = Array.isArray(body.lifetimeActions) ? body.lifetimeActions : [];
  if (!actions.length) throw new SimError('lifetimeActions needs at least one action: Rotate or Notify.', 'InvalidArgumentValue');
  let rotateAfter: number | null = null, notify = false;
  for (const a of actions) {
    const type = a?.action?.type;
    if (!['Rotate', 'Notify'].includes(type)) throw new SimError(`Action type '${type}' is not valid. Use Rotate or Notify.`, 'InvalidArgumentValue');
    const after = a.trigger?.timeAfterCreate, before = a.trigger?.timeBeforeExpiry;
    const d = days(after ?? before);
    if (d === null) throw new SimError('Each trigger needs timeAfterCreate or timeBeforeExpiry as an ISO 8601 duration.', 'InvalidArgumentValue');
    const fromCreate = after ? d : expDays - d;
    if (type === 'Rotate') {
      if (fromCreate > expDays - 7) throw new SimError(`A Rotate action must fire at least 7 days before the key expires (this policy expires at ${expiry}). Move it earlier.`, 'BadParameter');
      rotateAfter = fromCreate;
    } else notify = true;
  }
  it.policy = body;
  w.emit('sec.kv.rotation', { vault: v.name, key: one(p, '--name'), expiry, expiryDays: expDays, rotateAfterDays: rotateAfter, notify });
  return out(p, { id: `${P(v).uri}keys/${one(p, '--name')}/rotationpolicy`, lifetimeActions: actions, attributes: { expiryTime: expiry, created: now(), updated: now() } });
};
const rotPolicyShow: Handler = (p, w) => {
  req(p, [['--vault-name', ''], ['--name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  guard(w, v, ADMINS, 'keys/read', `keys/${one(p, '--name')}`);
  return out(p, needKey(w, v, one(p, '--name')).policy ?? defaultPolicy);
};

/* ---- secrets: attributes ---- */
const secAttrs: Handler = (p, w) => {
  req(p, [['--vault-name', ''], ['--name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  const name = one(p, '--name')!;
  guard(w, v, WRITERS, 'secrets/setSecret/action', `secrets/${name}`);
  const versions = P(v).secrets?.[name];
  if (!versions) throw new SimError(`A secret with (name/id) ${name} was not found in this key vault.`, 'SecretNotFound');
  const exp = one(p, '--expires');
  let inDays: number | null = null;
  if (exp) {
    const t = Date.parse(exp);
    if (Number.isNaN(t)) throw new SimError(`'${exp}' is not a date. Use ISO 8601 UTC, for example 2027-06-30T00:00:00Z.`, 'InvalidArgumentValue');
    inDays = Math.round((t - Date.now()) / 86400000);
    kvs(w, v).expiry[name] = new Date(t).toISOString().slice(0, 19) + 'Z';
  }
  const en = has(p, '--enabled') ? !/^(false|0|no)$/i.test(one(p, '--enabled') ?? 'true') : true;
  w.emit('sec.kv.secret.attrs', { vault: v.name, name, expires: exp ?? null, inDays, enabled: en });
  const body = JSON.stringify({ id: `${P(v).uri}secrets/${name}/${versions.at(-1)?.version}`, attributes: { enabled: en, expires: exp ? kvs(w, v).expiry[name] : null, created: now(), recoveryLevel: recovery(v) }, name }, null, 2);
  return { out: body + (inDays !== null && inDays < 0 ? '\nNote: that date is already in the past, so the secret counts as expired. Consumers should treat it as invalid.' : '') + (inDays !== null && inDays > 365 ? '\nNote: an expiry more than a year out is a weak rotation reminder. 90 days is common.' : '') };
};

/* ---- soft delete, recover, purge for secrets, keys and certificates ---- */
type Kind = 'secret' | 'key' | 'cert';
const LABEL: Record<Kind, string> = { secret: 'secret', key: 'key', cert: 'certificate' };
const SUBCMD: Record<Kind, string> = { secret: 'secret', key: 'key', cert: 'certificate' };
const itemsOf = (v: Res, k: KvState, kind: Kind): Record<string, any> => (kind === 'secret' ? (P(v).secrets ??= {}) : kind === 'key' ? k.keys : k.certs);
const KIND_ROLES: Record<Kind, string[]> = { secret: WRITERS, key: ADMINS, cert: ADMINS };
const softDelete = (kind: Kind): Handler => (p, w) => {
  req(p, [['--vault-name', ''], ['--name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  const k = kvs(w, v);
  const name = one(p, '--name')!;
  guard(w, v, KIND_ROLES[kind], `${LABEL[kind]}s/delete`, `${LABEL[kind]}s/${name}`);
  const live = itemsOf(v, k, kind);
  if (!live[name]) throw new SimError(`A ${LABEL[kind]} with (name/id) ${name} was not found in this key vault.`, 'NotFound');
  k.deleted[kind][name] = { versions: 0, value: live[name], deletedAt: now() };
  delete live[name];
  const keep = P(v).softDeleteDays ?? 90;
  w.emit('sec.kv.delete', { vault: v.name, kind, name, purgeProtection: !!P(v).purgeProtection, retentionDays: keep });
  return out(p, { name, deletedDate: now(), recoveryId: `${P(v).uri}deleted${LABEL[kind]}s/${name}`, scheduledPurgeDate: P(v).purgeProtection ? `in ${keep} days (cannot be shortened)` : `in ${keep} days, or sooner if someone purges it` });
};
const recoverFn = (kind: Kind): Handler => (p, w) => {
  req(p, [['--vault-name', ''], ['--name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  const k = kvs(w, v);
  const name = one(p, '--name')!;
  guard(w, v, KIND_ROLES[kind], `${LABEL[kind]}s/recover/action`, `${LABEL[kind]}s/${name}`);
  const d = k.deleted[kind][name];
  if (!d) throw new SimError(`No deleted ${LABEL[kind]} named '${name}' in this vault. Either it was never deleted or it has been purged. Run az keyvault ${SUBCMD[kind]} list-deleted --vault-name ${v.name}.`, 'NotFound');
  itemsOf(v, k, kind)[name] = d.value;
  delete k.deleted[kind][name];
  w.emit('sec.kv.recover', { vault: v.name, kind, name });
  return out(p, { name, recovered: true });
};
const purgeFn = (kind: Kind): Handler => (p, w) => {
  req(p, [['--vault-name', ''], ['--name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  const k = kvs(w, v);
  const name = one(p, '--name')!;
  guard(w, v, ADMINS, `${LABEL[kind]}s/purge/action`, `${LABEL[kind]}s/${name}`);
  if (!k.deleted[kind][name]) throw new SimError(`No deleted ${LABEL[kind]} named '${name}' in this vault.`, 'NotFound');
  if (P(v).purgeProtection) {
    w.emit('sec.kv.purge.blocked', { vault: v.name, kind, name });
    throw new SimError(`Operation "purge" is not allowed because purge protection is enabled on vault '${v.name}'. A deleted ${LABEL[kind]} stays recoverable until its ${P(v).softDeleteDays ?? 90}-day retention ends, and nobody can shorten that.`, 'Forbidden');
  }
  delete k.deleted[kind][name];
  w.emit('sec.kv.purge', { vault: v.name, kind, name });
  return { out: '' };
};
const listDeleted = (kind: Kind): Handler => (p, w) => {
  req(p, [['--vault-name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  const rows = Object.entries(kvs(w, v).deleted[kind]).map(([n, d]) => ({ Name: n, DeletedDate: d.deletedAt }));
  w.emit('sec.kv.deleted.list', { vault: v.name, kind, count: rows.length });
  return out(p, rows.map((r) => ({ name: r.Name, deletedDate: r.DeletedDate })), rows, ['Name', 'DeletedDate']);
};

/* ---- certificates ---- */
const certDefault = () => ({
  issuerParameters: { name: 'Self' },
  keyProperties: { curve: null, exportable: true, keySize: 2048, keyType: 'RSA', reuseKey: true },
  lifetimeActions: [{ action: { actionType: 'AutoRenew' }, trigger: { daysBeforeExpiry: null, lifetimePercentage: 80 } }],
  secretProperties: { contentType: 'application/x-pkcs12' },
  x509CertificateProperties: { keyUsage: ['cRLSign', 'dataEncipherment', 'digitalSignature', 'keyEncipherment', 'keyAgreement', 'keyCertSign'], subject: 'CN=CLIDefaultPolicy', validityInMonths: 12 },
});
const certDefaultPolicy: Handler = (p, w) => { w.emit('sec.kv.cert.policy', {}); return out(p, certDefault()); };
const certCreate: Handler = (p, w) => {
  req(p, [['--vault-name', ''], ['--name', ''], ['--policy', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  const k = kvs(w, v);
  const name = one(p, '--name')!;
  guard(w, v, ADMINS, 'certificates/create/action', `certificates/${name}`);
  let pol: any;
  try { pol = JSON.parse(one(p, '--policy')!); } catch { throw new SimError('--policy must be JSON. Start from the default: az keyvault certificate get-default-policy', 'InvalidArgumentValue'); }
  const issuer = pol?.issuerParameters?.name;
  if (!issuer) throw new SimError('The policy needs issuerParameters.name: Self for a self-signed test certificate, or a configured CA such as DigiCert.', 'InvalidArgumentValue');
  if (!pol?.x509CertificateProperties?.subject) throw new SimError('The policy needs x509CertificateProperties.subject, for example "CN=eats.msdevbuild.com".', 'InvalidArgumentValue');
  const months = pol.x509CertificateProperties.validityInMonths ?? 12;
  if (months > 39) throw new SimError(`validityInMonths ${months} is too long. Public TLS certificates are limited to about 13 months, and shorter is better for rotation.`, 'BadParameter');
  const auto = (pol.lifetimeActions ?? []).some((a: any) => a?.action?.actionType === 'AutoRenew');
  if (k.deleted.cert[name]) throw new SimError(`Certificate '${name}' is deleted but recoverable. Recover or purge it first.`, 'Conflict');
  const it = (k.certs[name] ??= { versions: 0, subject: pol.x509CertificateProperties.subject });
  it.versions++;
  w.emit('sec.kv.cert', { vault: v.name, name, issuer, subject: it.subject, validityMonths: months, autoRenew: auto, exportable: pol.keyProperties?.exportable !== false });
  return out(p, { cancellationRequested: false, id: `${P(v).uri}certificates/${name}/pending`, issuer: { name: issuer }, name, status: 'completed', statusDetails: null, target: `${P(v).uri}certificates/${name}` });
};
const certList: Handler = (p, w) => {
  req(p, [['--vault-name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  guard(w, v, ADMINS, 'certificates/list', 'certificates');
  const rows = Object.entries(kvs(w, v).certs).map(([n, it]) => ({ Name: n, Subject: it.subject, Versions: it.versions }));
  return out(p, rows, rows, ['Name', 'Subject', 'Versions']);
};
const certShow: Handler = (p, w) => {
  req(p, [['--vault-name', ''], ['--name', '']]);
  const v = vaultOf(w, one(p, '--vault-name'));
  guard(w, v, ADMINS, 'certificates/read', `certificates/${one(p, '--name')}`);
  const it = kvs(w, v).certs[one(p, '--name')!];
  if (!it) throw new SimError(`A certificate with (name/id) ${one(p, '--name')} was not found in this key vault.`, 'CertificateNotFound');
  return out(p, { id: `${P(v).uri}certificates/${one(p, '--name')}`, name: one(p, '--name'), policy: { x509CertificateProperties: { subject: it.subject } }, attributes: { enabled: true, recoveryLevel: recovery(v) } });
};

/* ------------------------------------------------------------------ */
/* Custom roles                                                        */
/* ------------------------------------------------------------------ */
const ACTION_RE = /^(\*|[A-Za-z]+\.[A-Za-z]+(\/[A-Za-z0-9*.\-]+)*)$/;
function parseRole(p: Parsed): CustomRole {
  let b: any;
  try { b = JSON.parse(one(p, '--role-definition')!); } catch { throw new SimError('--role-definition must be JSON with Name, Description, Actions, NotActions, DataActions and AssignableScopes. A file path is not available in this practice shell, so paste the JSON.', 'InvalidArgumentValue'); }
  const name = b.Name ?? b.roleName;
  if (!name) throw new SimError('The role definition needs a Name.', 'InvalidArgumentValue');
  const arr = (x: any) => (Array.isArray(x) ? x.map(String) : []);
  const r: CustomRole = { name, id: uuid(), description: b.Description ?? b.description ?? '', actions: arr(b.Actions ?? b.actions), notActions: arr(b.NotActions ?? b.notActions), dataActions: arr(b.DataActions ?? b.dataActions), notDataActions: arr(b.NotDataActions ?? b.notDataActions), scopes: arr(b.AssignableScopes ?? b.assignableScopes) };
  if (!r.description) throw new SimError('The role definition needs a Description. Say what job it does, so a reviewer can tell whether it is still needed.', 'InvalidArgumentValue');
  if (!r.actions.length && !r.dataActions.length) throw new SimError('A role needs at least one entry in Actions or DataActions.', 'InvalidArgumentValue');
  for (const a of [...r.actions, ...r.notActions, ...r.dataActions, ...r.notDataActions]) if (!ACTION_RE.test(a)) throw new SimError(`'${a}' is not a valid operation. Operations look like Microsoft.Compute/virtualMachines/start/action or Microsoft.Compute/virtualMachines/*/read.`, 'InvalidOperation');
  if (!r.scopes.length) throw new SimError(`AssignableScopes is required, for example ["/subscriptions/${SUB_ID}"].`, 'InvalidArgumentValue');
  if (r.scopes.some((s) => s === '/')) throw new SimError('A custom role cannot be assignable at the root scope "/". Use a subscription, a resource group or a management group.', 'InvalidAssignableScope');
  if (r.scopes.some((s) => !/^\/(subscriptions|providers\/Microsoft\.Management\/managementGroups)\//i.test(s))) throw new SimError('AssignableScopes entries must start with /subscriptions/<id> or /providers/Microsoft.Management/managementGroups/<name>.', 'InvalidAssignableScope');
  return r;
}
const customView = (r: CustomRole) => ({ id: `/subscriptions/${SUB_ID}/providers/Microsoft.Authorization/roleDefinitions/${r.id}`, name: r.id, roleName: r.name, roleType: 'CustomRole', type: 'Microsoft.Authorization/roleDefinitions', description: r.description, assignableScopes: r.scopes, permissions: [{ actions: r.actions, notActions: r.notActions, dataActions: r.dataActions, notDataActions: r.notDataActions }] });
const roleEvent = (w: World, action: string, r: CustomRole) => w.emit('sec.role.def', { action, name: r.name, actions: r.actions, notActions: r.notActions, dataActions: r.dataActions, wildcard: r.actions.includes('*'), scopes: r.scopes });
const roleCreate: Handler = (p, w) => {
  req(p, [['--role-definition', '']]);
  const r = parseRole(p);
  const s = st(w);
  if (s.roles.some((x) => lc(x.name) === lc(r.name)) || Object.keys(ROLE_DEFS).some((k) => lc(k) === lc(r.name))) throw new SimError(`A role definition named '${r.name}' already exists. Role names must be unique in the tenant.`, 'RoleDefinitionWithSameNameExists');
  s.roles.push(r);
  syncRoles(w);
  roleEvent(w, 'create', r);
  return out(p, customView(r));
};
const roleUpdate: Handler = (p, w) => {
  req(p, [['--role-definition', '']]);
  const r = parseRole(p);
  const s = st(w);
  const i = s.roles.findIndex((x) => lc(x.name) === lc(r.name));
  if (i < 0) throw new SimError(`There is no custom role named '${r.name}' to update. Built-in roles cannot be changed. Create it first with az role definition create.`, 'RoleDefinitionNotFound');
  r.id = s.roles[i].id;
  s.roles[i] = r;
  syncRoles(w);
  roleEvent(w, 'update', r);
  return out(p, customView(r));
};
const roleDelete: Handler = (p, w) => {
  req(p, [['--name', '']]);
  const s = st(w);
  const n = one(p, '--name')!;
  const r = s.roles.find((x) => lc(x.name) === lc(n) || x.id === n);
  if (!r) throw new SimError(Object.keys(ROLE_DEFS).some((k) => lc(k) === lc(n)) ? `'${n}' is a built-in role and cannot be deleted.` : `No custom role '${n}' was found.`, 'RoleDefinitionNotFound');
  const used = ((adm(w).identity?.roles ?? []) as { role: string }[]).filter((a) => lc(a.role) === lc(r.name)).length;
  if (used) throw new SimError(`There are existing role assignments referencing role '${r.name}' (${used}). Remove the assignments first: az role assignment delete --role "${r.name}" --assignee <who>`, 'RoleDefinitionHasAssignments');
  s.roles = s.roles.filter((x) => x !== r);
  syncRoles(w);
  w.emit('sec.role.def', { action: 'delete', name: r.name });
  return { out: '' };
};
const roleList: Handler = (p, w) => {
  const s = st(w);
  const n = one(p, '--name');
  const customOnly = has(p, '--custom-role-only');
  const customs = s.roles.filter((r) => !n || lc(r.name) === lc(n));
  const builtins = customOnly ? [] : Object.keys(ROLE_DEFS).filter((k) => !s.roles.some((r) => r.name === k) && (!n || lc(k) === lc(n)));
  w.emit('sec.role.def.list', { customOnly, name: n ?? null, custom: customs.length });
  const value = [
    ...builtins.map((k) => ({ roleName: k, roleType: 'BuiltInRole', description: ROLE_DEFS[k].description, assignableScopes: ['/'], permissions: [{ actions: ROLE_DEFS[k].actions, notActions: ROLE_DEFS[k].notActions, dataActions: ROLE_DEFS[k].dataActions ?? [], notDataActions: [] }] })),
    ...customs.map(customView),
  ];
  const rows = [
    ...builtins.map((k) => ({ RoleName: k, Type: 'BuiltInRole', Description: ROLE_DEFS[k].description.slice(0, 70) })),
    ...customs.map((r) => ({ RoleName: r.name, Type: 'CustomRole', Description: r.description.slice(0, 70) })),
  ];
  return out(p, value, rows, ['RoleName', 'Type', 'Description']);
};
/** The AZ-104 assignment command reads the shared ROLE_DEFS table, so custom roles are mirrored into it for this world. */
const ADDED = new Set<string>();
function syncRoles(w: World) {
  const mine = st(w).roles;
  for (const n of [...ADDED]) if (!mine.some((r) => r.name === n)) { delete ROLE_DEFS[n]; ADDED.delete(n); }
  for (const r of mine) {
    ROLE_DEFS[r.name] = { kind: r.actions.some((a) => a === '*' || /Authorization/i.test(a)) ? 'privileged' : 'job', description: r.description, actions: r.actions, notActions: r.notActions, dataActions: r.dataActions };
    ADDED.add(r.name);
  }
}
let CUSTOM_PRESENT = false;

/* ------------------------------------------------------------------ */
const T: Record<string, Cmd | Handler> = {
  'ad app create': appCreate,
  'ad app show': appShow,
  'ad app list': appList,
  'ad app delete': appDelete,
  'ad app permission add': permAdd,
  'ad app permission list': permList,
  'ad app permission delete': permDelete,
  'ad app permission grant': permGrant,
  'ad app permission admin-consent': permAdmin,
  'ad app permission list-grants': permGrants,
  'ad app credential reset': credReset,
  'ad app federated-credential create': fedCreate,
  'ad app federated-credential list': fedList,
  'ad sp create': spCreate,
  'keyvault update': kvUpdate,
  'keyvault network-rule add': netAdd,
  'keyvault network-rule list': netList,
  'keyvault network-rule remove': netRemove,
  'keyvault key create': keyCreate,
  'keyvault key list': keyList,
  'keyvault key show': keyShow,
  'keyvault key rotate': keyRotate,
  'keyvault key rotation-policy update': rotPolicyUpdate,
  'keyvault key rotation-policy show': rotPolicyShow,
  'keyvault key delete': softDelete('key'),
  'keyvault key recover': recoverFn('key'),
  'keyvault key purge': purgeFn('key'),
  'keyvault key list-deleted': listDeleted('key'),
  'keyvault secret set-attributes': secAttrs,
  'keyvault secret delete': softDelete('secret'),
  'keyvault secret recover': recoverFn('secret'),
  'keyvault secret purge': purgeFn('secret'),
  'keyvault secret list-deleted': listDeleted('secret'),
  'keyvault certificate get-default-policy': certDefaultPolicy,
  'keyvault certificate create': certCreate,
  'keyvault certificate list': certList,
  'keyvault certificate show': certShow,
  'keyvault certificate delete': softDelete('cert'),
  'keyvault certificate recover': recoverFn('cert'),
  'keyvault certificate purge': purgeFn('cert'),
  'keyvault certificate list-deleted': listDeleted('cert'),
  'role definition create': roleCreate,
  'role definition update': roleUpdate,
  'role definition delete': roleDelete,
  'role definition list': { run: roleList, when: (p) => has(p, '--custom-role-only') || CUSTOM_PRESENT },
};

export function az(tokens: string[], w: World): AdminOut | null {
  const s = st(w);
  CUSTOM_PRESENT = s.roles.length > 0;
  if (ADDED.size || s.roles.length) syncRoles(w);
  const words = tokens.filter((t) => !t.startsWith('-')).slice(0, 3).map(lc);
  // Data-plane calls meet the vault firewall first, even the ones devsvc.ts owns (secret set, show, list).
  if (words[0] === 'keyvault' && ['secret', 'key', 'certificate'].includes(words[1]) && words[2] !== 'get-default-policy' && !tokens.some((t) => lc(t) === '--help')) {
    const i = tokens.findIndex((t) => lc(t) === '--vault-name');
    const v = i >= 0 ? w.res.find((r) => r.type === 'kv' && lc(r.name) === lc(tokens[i + 1])) : undefined;
    if (v) {
      try { firewall(w, v, words.join(' ')); } catch (e) {
        if (e instanceof SimError) {
          w.emit('cli', { command: `az ${words.join(' ')}`, path: words.join(' '), line: `az ${tokens.join(' ')}` });
          return { error: `(${e.code}) ${e.message}` };
        }
        throw e;
      }
    }
  }
  return run(T, tokens, w);
}
export function shell(_tokens: string[], _w: World): AdminOut | null { return null; }
export const COMPLETIONS: string[] = Object.keys(T).map((k) => `az ${k}`);
