/**
 * SC-500 posture commands for the simulated Cloud Shell (EDUCATION ONLY):
 * Defender for Cloud (CSPM) and Microsoft Sentinel.
 *
 *   az security assessment list|show                      sec.assessment.list|show {count,unhealthy,name}
 *   az security secure-scores list|show                   sec.securescore {current,max,percentage}
 *   az security regulatory-compliance-standards list      sec.compliance.standards
 *   az security regulatory-compliance-controls list       sec.compliance.controls {standard,failed}
 *   az security alert list|show|update                    sec.alert.list | sec.alert.update {name,status}
 *   az security security-connector create|show|list|delete   sec.connector {name,environment,offerings}
 *   az sentinel onboarding-state create|show|list|delete  sec.sentinel.onboard {workspace}
 *   az sentinel data-connector create|list|show|delete    sec.sentinel.connector {workspace,name,kind}
 *   az sentinel alert-rule create|list|show|delete        sec.sentinel.rule {workspace,name,kind,severity,table}
 *   az sentinel alert-rule template list|show             sec.sentinel.template
 *   az sentinel automation-rule create|list|show|delete   sec.sentinel.automation {workspace,name,trigger,actions}
 *   az sentinel incident create|list|show|update          sec.sentinel.incident {workspace,name,status,...}
 *   az role assignment create (Microsoft Sentinel roles)  sec.sentinel.role {principal,role,scope}
 *   az monitor log-analytics workspace table create|update|show|list|delete   sec.table {workspace,name,plan,retention,total}
 *
 * Assessments are computed from the simulated world (storage accounts, NSGs, VMs, Key Vaults);
 * Defender plans come from sec-defender.ts (planOn). Content Hub installs, attack paths, EASM,
 * Purview audit and Security Copilot have no CLI, so they stay on the portal walkthroughs.
 */
import { SimError, adm, has, lc, many, one, out, req, run, SUB_ID, type AdminOut, type Cmd, type Parsed, type Res, type World } from './kit';
import { planOn } from './sec-defender';

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */
interface Incident { name: string; title: string; severity: string; status: string; classification?: string; owner?: string; labels: string[]; number: number }
interface WsState {
  onboarded: boolean;
  connectors: { name: string; kind: string }[];
  rules: { name: string; kind: string; severity: string; query: string; frequency: string; period: string; enabled: boolean; operator: string; threshold: number; display: string; table: string }[];
  automation: { name: string; display: string; order: number; trigger: string; when: string; enabled: boolean; actions: any[] }[];
  incidents: Incident[];
  tables: Record<string, { plan: string; retention: number; total: number; columns: Record<string, string>; custom: boolean }>;
}
interface PostureState { ws: Record<string, WsState>; alerts: Record<string, string>; connectors: any[] }
const S = (w: World): PostureState => (adm(w).secPosture ??= { ws: {}, alerts: {}, connectors: [] });
const wsOf = (w: World, name: string): WsState => (S(w).ws[lc(name)] ??= { onboarded: false, connectors: [], rules: [], automation: [], incidents: [], tables: {} });
const rgOf = (p: Parsed) => one(p, '--resource-group');
const json2 = (v: unknown) => JSON.stringify(v, null, 2);

/** Resolve the Log Analytics workspace named by -w/--workspace-name in the resource group. */
function workspace(w: World, p: Parsed): { res: Res; st: WsState } {
  req(p, [['--resource-group', '-g'], ['--workspace-name', '-w']]);
  const res = w.need('law', rgOf(p)!, one(p, '--workspace-name')!);
  return { res, st: wsOf(w, res.name) };
}
function onboarded(w: World, p: Parsed): { res: Res; st: WsState } {
  const x = workspace(w, p);
  if (!x.st.onboarded) throw new SimError(`Workspace '${x.res.name}' isn't onboarded to Microsoft Sentinel. Run 'az sentinel onboarding-state create -n default -g ${x.res.rg} -w ${x.res.name}' first.`, 'WorkspaceNotOnboarded');
  return x;
}
const wsId = (r: Res) => `/subscriptions/${SUB_ID}/resourceGroups/${r.rg}/providers/Microsoft.OperationalInsights/workspaces/${r.name}`;
const sentinelId = (r: Res, kind: string, name: string) => `${wsId(r)}/providers/Microsoft.SecurityInsights/${kind}/${name}`;
/** FNV-style hash so ids stay the same on every run. */
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const guid = (seed: string) => { const h = (n: number) => hash(seed + n).toString(16).padStart(8, '0'); return `${h(1)}-${h(2).slice(0, 4)}-4${h(3).slice(0, 3)}-a${h(4).slice(0, 3)}-${h(5)}${h(6).slice(0, 4)}`; };

function norm(v: any): any {
  if (Array.isArray(v)) return v.map(norm);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k.toLowerCase().replace(/-/g, ''), norm(x)]));
  return v;
}
/** Parse `key=value key2="a b"` shorthand or a JSON object into a map with lower-case keys and no dashes. */
function shorthand(raw: string): Record<string, any> {
  const t = raw.trim();
  if (t.startsWith('{') || t.startsWith('[')) {
    try { return norm(JSON.parse(t)); } catch { /* fall through to the shorthand reader (data-types={alerts:{...}} is not strict JSON) */ }
  }
  const res: Record<string, any> = {};
  const re = /(?:^|\s)(query|query-frequency|query-period|severity|trigger-operator|trigger-threshold|enabled|display-name|description|tactics|tenant-id|subscription-id|data-types|triggers-on|triggers-when|is-enabled|conditions)=/gi;
  const marks: { k: string; at: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) marks.push({ k: m[1], at: m.index, end: m.index + m[0].length });
  marks.forEach((x, i) => { res[x.k.toLowerCase().replace(/-/g, '')] = t.slice(x.end, marks[i + 1]?.at ?? t.length).trim().replace(/^(["'])([\s\S]*)\1$/, '$2'); });
  return res;
}
const flagText = (p: Parsed, name: string) => (p.flags[name] ?? []).join(' ');

/* ------------------------------------------------------------------ */
/* Defender CSPM: assessments, secure score, compliance                */
/* ------------------------------------------------------------------ */
interface Assessment { key: string; name: string; severity: 'High' | 'Medium' | 'Low'; weight: number; control: string; resource: string; resourceId: string; healthy: boolean; cause?: string; fix: string }

/** Build the recommendations from what actually exists in the simulated subscription. */
function assessments(w: World): Assessment[] {
  const list: Assessment[] = [];
  const add = (key: string, name: string, severity: Assessment['severity'], weight: number, control: string, r: Res, healthy: boolean, cause: string, fix: string) =>
    list.push({ key: `${key}/${r.name}`, name, severity, weight, control, resource: r.name, resourceId: r.id, healthy, cause: healthy ? undefined : cause, fix });
  for (const r of w.res.filter((x) => x.type === 'storage')) {
    add('storage-network', 'Storage accounts should restrict network access', 'Medium', 4, 'NS-2', r, r.props.publicAccess === 'Disabled', 'Public network access is enabled.', `az storage account update -g ${r.rg} -n ${r.name} --public-network-access Disabled`);
  }
  for (const r of w.res.filter((x) => x.type === 'nsg')) {
    const open = (r.props.inbound ?? []).filter((x: string) => ['22', '3389', '*'].includes(String(x)));
    add('mgmt-ports', 'Management ports should be closed on your virtual machines', 'High', 6, 'NS-1', r, open.length === 0, `Port ${open.join(', ')} is open to the Internet.`, `az network nsg rule delete -g ${r.rg} --nsg-name ${r.name} -n <rule>`);
  }
  for (const r of w.res.filter((x) => x.type === 'vm')) {
    add('endpoint-protection', 'Endpoint protection should be installed on your machines', 'High', 6, 'ES-1', r, planOn(w, 'VirtualMachines'), 'No endpoint detection and response agent found. Defender for Servers deploys Defender for Endpoint for you.', 'az security pricing create -n VirtualMachines --tier standard --subplan P2');
  }
  for (const r of w.res.filter((x) => x.type === 'kv')) {
    add('kv-purge', 'Key vaults should have deletion protection enabled', 'Medium', 4, 'DP-8', r, !!r.props.purgeProtection, 'Purge protection is off, so a deleted vault or secret can be purged early.', `az keyvault update -n ${r.name} --enable-purge-protection true`);
  }
  return list;
}
const assessView = (a: Assessment) => ({
  id: `${a.resourceId}/providers/Microsoft.Security/assessments/${guid(a.key.split('/')[0])}`,
  name: guid(a.key.split('/')[0]),
  displayName: a.name,
  resourceDetails: { source: 'Azure', id: a.resourceId },
  status: { code: a.healthy ? 'Healthy' : 'Unhealthy', cause: a.cause ?? null },
  metadata: { severity: a.severity, securityControl: a.control },
  type: 'Microsoft.Security/assessments',
});
const cspmNote = (w: World) => (planOn(w, 'CloudPosture') ? '' : '\nℹ Defender CSPM is off, so you get the free foundational recommendations only. Attack paths, agentless scanning and governance need: az security pricing create -n CloudPosture --tier standard');

const assessmentList: Cmd = {
  run: (p, w) => {
    const list = assessments(w);
    const rows = list.map(assessView);
    w.emit('sec.assessment.list', { count: rows.length, unhealthy: list.filter((a) => !a.healthy).length, cspm: planOn(w, 'CloudPosture') });
    if (!rows.length) return { out: '[]\nℹ No resources to assess yet. Create a storage account, a VM or a Key Vault first.' };
    const res = out(p, rows, rows.map((r) => ({ DisplayName: r.displayName, Resource: r.resourceDetails.id.split('/').pop(), Status: r.status.code, Severity: r.metadata.severity })), ['DisplayName', 'Resource', 'Status', 'Severity']);
    return { out: res.out + cspmNote(w) };
  },
};
const assessmentShow: Cmd = {
  run: (p, w) => {
    req(p, [['--name', '-n']]);
    const n = lc(one(p, '--name'));
    const all = assessments(w).filter((x) => lc(guid(x.key.split('/')[0])) === n);
    if (!all.length) throw new SimError(`Assessment '${one(p, '--name')}' wasn't found. Run 'az security assessment list' and copy the name (a GUID).`, 'AssessmentNotFound');
    const a = all.find((x) => x.resource === one(p, '--assessed-resource-id')?.split('/').pop()) ?? all.find((x) => !x.healthy) ?? all[0];
    w.emit('sec.assessment.show', { name: a.key.split('/')[0], resource: a.resource, healthy: a.healthy });
    return out(p, { ...assessView(a), remediation: a.healthy ? null : a.fix });
  },
};

function score(w: World) {
  const list = assessments(w);
  const max = list.reduce((s, a) => s + a.weight, 0);
  const current = list.filter((a) => a.healthy).reduce((s, a) => s + a.weight, 0);
  return { current, max, percentage: max ? Math.round((current / max) * 10000) / 10000 : 0 };
}
const scoreView = (w: World) => { const s = score(w); return { id: `/subscriptions/${SUB_ID}/providers/Microsoft.Security/secureScores/ascScore`, name: 'ascScore', displayName: 'ASC score', score: s, weight: 0, type: 'Microsoft.Security/secureScores' }; };
const scoresList: Cmd = {
  run: (p, w) => {
    const v = scoreView(w);
    w.emit('sec.securescore', { ...score(w) });
    return out(p, [v], [{ Name: v.name, Current: v.score.current, Max: v.score.max, Percentage: `${Math.round(v.score.percentage * 100)}%` }], ['Name', 'Current', 'Max', 'Percentage']);
  },
};

const MCSB = 'Microsoft-cloud-security-benchmark';
const CONTROLS: { id: string; desc: string; key: string }[] = [
  { id: 'NS-1', desc: 'Establish network segmentation boundaries', key: 'mgmt-ports' },
  { id: 'NS-2', desc: 'Secure cloud services with network controls', key: 'storage-network' },
  { id: 'ES-1', desc: 'Use Endpoint Detection and Response (EDR)', key: 'endpoint-protection' },
  { id: 'DP-8', desc: 'Ensure security of key and certificate repository', key: 'kv-purge' },
];
function controlStats(w: World) {
  const all = assessments(w);
  return CONTROLS.map((c) => {
    const mine = all.filter((a) => a.key.startsWith(c.key + '/'));
    const failed = mine.filter((a) => !a.healthy).length;
    return { ...c, passed: mine.length - failed, failed, state: !mine.length ? 'Skipped' : failed ? 'Failed' : 'Passed' };
  });
}
const standardsList: Cmd = {
  run: (p, w) => {
    const cs = controlStats(w);
    const failed = cs.filter((c) => c.state === 'Failed').length;
    const passed = cs.filter((c) => c.state === 'Passed').length;
    const v = { id: `/subscriptions/${SUB_ID}/providers/Microsoft.Security/regulatoryComplianceStandards/${MCSB}`, name: MCSB, state: failed ? 'Failed' : passed ? 'Passed' : 'Skipped', passedControls: passed, failedControls: failed, skippedControls: cs.length - passed - failed, unsupportedControls: 0, type: 'Microsoft.Security/regulatoryComplianceStandards' };
    w.emit('sec.compliance.standards', { standards: 1, failed });
    const res = out(p, [v], [{ Name: v.name, State: v.state, Passed: v.passedControls, Failed: v.failedControls, Skipped: v.skippedControls }], ['Name', 'State', 'Passed', 'Failed', 'Skipped']);
    return { out: res.out + '\nℹ Microsoft cloud security benchmark is assigned by default. Other standards (PCI DSS, ISO 27001, NIST SP 800-53) are added in Environment settings > Standards, which assigns an Azure Policy initiative.' };
  },
};
const controlsList: Cmd = {
  run: (p, w) => {
    req(p, [['--standard-name', '']]);
    if (lc(one(p, '--standard-name')) !== lc(MCSB)) throw new SimError(`Standard '${one(p, '--standard-name')}' isn't assigned to this subscription. Run 'az security regulatory-compliance-standards list' to see the assigned ones (here: ${MCSB}).`, 'StandardNotFound');
    const cs = controlStats(w);
    const rows = cs.map((c) => ({ id: `/subscriptions/${SUB_ID}/providers/Microsoft.Security/regulatoryComplianceStandards/${MCSB}/regulatoryComplianceControls/${c.id}`, name: c.id, description: c.desc, state: c.state, passedAssessments: c.passed, failedAssessments: c.failed, skippedAssessments: 0 }));
    w.emit('sec.compliance.controls', { standard: MCSB, failed: cs.filter((c) => c.state === 'Failed').length });
    return out(p, rows, rows.map((r) => ({ Control: r.name, Description: r.description, State: r.state, Passed: r.passedAssessments, Failed: r.failedAssessments })), ['Control', 'Description', 'State', 'Passed', 'Failed']);
  },
};

/* ---- Defender for Cloud alerts (sample alerts from the plans that are on) ---- */
function alerts(w: World) {
  const st = S(w).alerts;
  const mk = (plan: string, r: Res, display: string, severity: string, tactic: string) => {
    const name = guid(`${plan}/${r.name}`);
    return { id: `${r.id}/providers/Microsoft.Security/locations/${r.location}/alerts/${name}`, name, alertDisplayName: display, severity, status: st[name] ?? 'Active', compromisedEntity: r.name, intent: tactic, productName: 'Microsoft Defender for Cloud', location: r.location, resourceGroup: r.rg };
  };
  const res: ReturnType<typeof mk>[] = [];
  if (planOn(w, 'StorageAccounts')) for (const r of w.res.filter((x) => x.type === 'storage')) res.push(mk('st', r, 'Access from a Tor exit node to a storage account (sample)', 'High', 'InitialAccess'));
  if (planOn(w, 'KeyVaults')) for (const r of w.res.filter((x) => x.type === 'kv')) res.push(mk('kv', r, 'Suspicious secret listing and query in a key vault (sample)', 'Medium', 'CredentialAccess'));
  if (planOn(w, 'VirtualMachines')) for (const r of w.res.filter((x) => x.type === 'vm')) res.push(mk('vm', r, 'Suspicious process executed (sample)', 'High', 'Execution'));
  return res;
}
const alertList: Cmd = {
  run: (p, w) => {
    const rows = alerts(w);
    w.emit('sec.alert.list', { count: rows.length });
    if (!rows.length) return { out: '[]\nℹ No alerts. Defender plans raise alerts for the resources they cover: turn one on (for example az security pricing create -n StorageAccounts --tier standard) and create a matching resource.' };
    return out(p, rows, rows.map((r) => ({ Alert: r.alertDisplayName, Severity: r.severity, Status: r.status, Entity: r.compromisedEntity })), ['Alert', 'Severity', 'Status', 'Entity']);
  },
};
const alertShow: Cmd = {
  run: (p, w) => {
    req(p, [['--name', '-n']]);
    const a = alerts(w).find((x) => lc(x.name) === lc(one(p, '--name')));
    if (!a) throw new SimError(`Alert '${one(p, '--name')}' wasn't found.`, 'AlertNotFound');
    return out(p, a);
  },
};
const alertUpdate: Cmd = {
  run: (p, w) => {
    req(p, [['--name', '-n'], ['--status', '']]);
    const status = ({ dismiss: 'Dismissed', activate: 'Active', resolve: 'Resolved', inprogress: 'InProgress' } as Record<string, string>)[lc(one(p, '--status'))];
    if (!status) throw new SimError('--status must be one of: Activate, Dismiss, InProgress, Resolve.', 'InvalidArgumentValue');
    const a = alerts(w).find((x) => lc(x.name) === lc(one(p, '--name')));
    if (!a) throw new SimError(`Alert '${one(p, '--name')}' wasn't found.`, 'AlertNotFound');
    S(w).alerts[a.name] = status;
    w.emit('sec.alert.update', { name: a.name, status });
    return { out: `Alert ${a.name} is now ${status}.` };
  },
};

/* ---- multicloud security connectors ---- */
const ENVS = ['AWS', 'GCP', 'AzureDevOps', 'Github', 'GitLab'];
const connectorCreate: Cmd = {
  run: (p, w) => {
    req(p, [['--name', '-n'], ['--resource-group', '-g'], ['--environment-name', ''], ['--hierarchy-identifier', '']]);
    const env = ENVS.find((e) => lc(e) === lc(one(p, '--environment-name')));
    if (!env) throw new SimError(`--environment-name must be one of: ${ENVS.join(', ')}.`, 'InvalidArgumentValue');
    w.needRg(rgOf(p)!);
    const hid = one(p, '--hierarchy-identifier')!;
    if (env === 'AWS' && !/^\d{12}$/.test(hid)) throw new SimError(`For AWS, --hierarchy-identifier is the 12-digit AWS account id (got '${hid}').`, 'InvalidHierarchyIdentifier');
    if (env === 'GCP' && !/^\d{6,15}$/.test(hid)) throw new SimError(`For GCP, --hierarchy-identifier is the numeric project number (got '${hid}').`, 'InvalidHierarchyIdentifier');
    let offerings: any[] = [];
    const raw = flagText(p, '--offerings');
    if (raw) { try { const j = JSON.parse(raw); offerings = norm(Array.isArray(j) ? j : [j]); } catch { throw new SimError('--offerings must be JSON, for example \'[{"offeringType":"CspmMonitorAws"}]\'.', 'InvalidJson'); } }
    const types = offerings.map((o) => String(o.offeringtype ?? ''));
    const crossed = types.find((t) => /(Aws|Gcp)$/.test(t) && !t.endsWith(env === 'AWS' ? 'Aws' : 'Gcp'));
    if (crossed) throw new SimError(`Offering '${crossed}' doesn't match environment ${env}.`, 'InvalidOffering');
    const cspm = types.find((t) => t.startsWith('DefenderCspm'));
    if (cspm && !planOn(w, 'CloudPosture')) throw new SimError(`Offering '${cspm}' needs the Defender CSPM plan. Run: az security pricing create -n CloudPosture --tier standard`, 'PlanNotEnabled');
    const c = { id: `/subscriptions/${SUB_ID}/resourceGroups/${rgOf(p)}/providers/Microsoft.Security/securityConnectors/${one(p, '--name')}`, name: one(p, '--name')!, location: one(p, '--location') ?? 'centralus', environmentName: env, hierarchyIdentifier: hid, offerings: types.map((t) => ({ offeringType: t })), type: 'Microsoft.Security/securityconnectors' };
    const st = S(w);
    st.connectors = st.connectors.filter((x) => lc(x.name) !== lc(c.name)).concat(c);
    w.emit('sec.connector', { name: c.name, environment: env, offerings: types });
    return out(p, c);
  },
};
const connectorList: Cmd = { run: (p, w) => out(p, S(w).connectors, S(w).connectors.map((c) => ({ Name: c.name, Environment: c.environmentName, Account: c.hierarchyIdentifier })), ['Name', 'Environment', 'Account']) };
const connectorShow: Cmd = {
  run: (p, w) => {
    req(p, [['--name', '-n']]);
    const c = S(w).connectors.find((x) => lc(x.name) === lc(one(p, '--name')));
    if (!c) throw new SimError(`Security connector '${one(p, '--name')}' was not found.`, 'ResourceNotFound');
    return out(p, c);
  },
};
const connectorDelete: Cmd = {
  run: (p, w) => {
    req(p, [['--name', '-n']]);
    const st = S(w); const before = st.connectors.length;
    st.connectors = st.connectors.filter((x) => lc(x.name) !== lc(one(p, '--name')));
    if (st.connectors.length === before) throw new SimError(`Security connector '${one(p, '--name')}' was not found.`, 'ResourceNotFound');
    w.emit('sec.connector.delete', { name: one(p, '--name') });
    return { out: '' };
  },
};

/* ------------------------------------------------------------------ */
/* Microsoft Sentinel                                                  */
/* ------------------------------------------------------------------ */
/** Tables a Sentinel rule may query without a workspace table of its own. */
const BUILTIN_TABLES = ['SecurityEvent', 'SigninLogs', 'AuditLogs', 'AADNonInteractiveUserSignInLogs', 'Syslog', 'CommonSecurityLog', 'AzureActivity', 'AzureDiagnostics', 'OfficeActivity', 'SecurityAlert', 'SecurityIncident', 'Heartbeat', 'Event', 'StorageBlobLogs', 'DeviceLogonEvents', 'DeviceProcessEvents', 'EmailEvents', 'IdentityLogonEvents', 'ThreatIntelligenceIndicator', 'Watchlist', 'BehaviorEntities', 'DnsEvents'];
const builtin = (name: string) => BUILTIN_TABLES.find((b) => lc(b) === lc(name));
const tableExists = (w: World, ws: string, table: string) => !!builtin(table) || Object.keys(wsOf(w, ws).tables).some((t) => lc(t) === lc(table));

const onboardCreate: Cmd = {
  run: (p, w) => {
    const { res, st } = workspace(w, p);
    req(p, [['--name', '-n']]);
    if (lc(one(p, '--name')) !== 'default') throw new SimError(`The onboarding state name must be 'default' (got '${one(p, '--name')}').`, 'InvalidResourceName');
    st.onboarded = true;
    w.emit('sec.sentinel.onboard', { workspace: res.name, rg: res.rg });
    return out(p, { id: sentinelId(res, 'onboardingStates', 'default'), name: 'default', type: 'Microsoft.SecurityInsights/onboardingStates', properties: { customerManagedKey: false } });
  },
};
const onboardShow: Cmd = {
  run: (p, w) => {
    const { res, st } = workspace(w, p);
    if (!st.onboarded) throw new SimError(`Workspace '${res.name}' isn't onboarded to Microsoft Sentinel.`, 'ResourceNotFound');
    return out(p, { id: sentinelId(res, 'onboardingStates', 'default'), name: 'default', properties: { customerManagedKey: false } });
  },
};
const onboardList: Cmd = {
  run: (p, w) => {
    const { res, st } = workspace(w, p);
    return out(p, { value: st.onboarded ? [{ id: sentinelId(res, 'onboardingStates', 'default'), name: 'default' }] : [] });
  },
};
const onboardDelete: Cmd = {
  run: (p, w) => {
    const { res, st } = workspace(w, p);
    st.onboarded = false;
    w.emit('sec.sentinel.offboard', { workspace: res.name });
    return { out: '' };
  },
};

const CONNECTOR_FLAGS: Record<string, string> = { '--azure-active-directory': 'AzureActiveDirectory', '--azure-security-center': 'AzureSecurityCenter', '--office365': 'Office365', '--threat-intelligence': 'ThreatIntelligence', '--microsoft-cloud-app-security': 'MicrosoftCloudAppSecurity', '--microsoft-defender-advanced-threat-protection': 'MicrosoftDefenderAdvancedThreatProtection', '--aws-cloud-trail': 'AmazonWebServicesCloudTrail' };
const CONNECTOR_TABLES: Record<string, string> = { AzureActiveDirectory: 'SigninLogs, AuditLogs', AzureSecurityCenter: 'SecurityAlert', Office365: 'OfficeActivity', ThreatIntelligence: 'ThreatIntelligenceIndicator', MicrosoftCloudAppSecurity: 'SecurityAlert', MicrosoftDefenderAdvancedThreatProtection: 'SecurityAlert', AmazonWebServicesCloudTrail: 'AWSCloudTrail' };
const sconnCreate: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n']]);
    const flag = Object.keys(CONNECTOR_FLAGS).find((f) => has(p, f));
    if (!flag) throw new SimError(`Choose the connector kind with one of: ${Object.keys(CONNECTOR_FLAGS).join(', ')}.`, 'MissingArgs');
    const kind = CONNECTOR_FLAGS[flag];
    const cfg = shorthand(flagText(p, flag));
    if (kind === 'AzureSecurityCenter' && !cfg.subscriptionid) throw new SimError(`The Defender for Cloud connector needs subscription-id, for example --azure-security-center "subscription-id=${SUB_ID} data-types={alerts:{state:Enabled}}".`, 'MissingProperty');
    if (['AzureActiveDirectory', 'Office365', 'MicrosoftDefenderAdvancedThreatProtection', 'MicrosoftCloudAppSecurity'].includes(kind) && !cfg.tenantid) throw new SimError(`This connector needs tenant-id, for example ${flag} "tenant-id=<tenant guid> data-types={alerts:{state:Enabled}}".`, 'MissingProperty');
    st.connectors = st.connectors.filter((c) => lc(c.name) !== lc(one(p, '--name'))).concat({ name: one(p, '--name')!, kind });
    w.emit('sec.sentinel.connector', { workspace: res.name, name: one(p, '--name'), kind });
    return out(p, { id: sentinelId(res, 'dataConnectors', one(p, '--name')!), name: one(p, '--name'), kind, properties: { tenantId: cfg.tenantid ?? null, subscriptionId: cfg.subscriptionid ?? null }, dataLandsIn: CONNECTOR_TABLES[kind] ?? null });
  },
};
const sconnList: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    const rows = st.connectors.map((c) => ({ id: sentinelId(res, 'dataConnectors', c.name), name: c.name, kind: c.kind }));
    w.emit('sec.sentinel.connector.list', { workspace: res.name, count: rows.length });
    return out(p, rows, rows.map((r) => ({ Name: r.name, Kind: r.kind })), ['Name', 'Kind']);
  },
};
const sconnShow: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n']]);
    const c = st.connectors.find((x) => lc(x.name) === lc(one(p, '--name')));
    if (!c) throw new SimError(`Data connector '${one(p, '--name')}' was not found in ${res.name}.`, 'ResourceNotFound');
    return out(p, { id: sentinelId(res, 'dataConnectors', c.name), name: c.name, kind: c.kind });
  },
};
const sconnDelete: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n']]);
    const before = st.connectors.length;
    st.connectors = st.connectors.filter((c) => lc(c.name) !== lc(one(p, '--name')));
    if (st.connectors.length === before) throw new SimError(`Data connector '${one(p, '--name')}' was not found.`, 'ResourceNotFound');
    w.emit('sec.sentinel.connector.delete', { workspace: res.name, name: one(p, '--name') });
    return { out: '' };
  },
};

/** ISO 8601 duration to minutes (PT5M, PT1H, P1D, P14D). */
function minutes(iso: string, flag: string): number {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/i.exec(iso ?? '');
  if (!m || !iso || /^PT?$/i.test(iso)) throw new SimError(`${flag} must be an ISO 8601 duration such as PT5M, PT1H or P1D (got '${iso}').`, 'InvalidDuration');
  return Number(m[1] ?? 0) * 1440 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}
const SEVERITIES = ['High', 'Medium', 'Low', 'Informational'];
const OPERATORS = ['GreaterThan', 'LessThan', 'Equal', 'NotEqual'];
const alertRuleCreate: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n']]);
    const kind = has(p, '--nrt') ? 'NRT' : has(p, '--scheduled') ? 'Scheduled' : '';
    if (!kind) throw new SimError('Choose a rule kind: --scheduled "query=… query-frequency=PT1H query-period=PT1H severity=High trigger-operator=GreaterThan trigger-threshold=0 enabled=true display-name=…" (or --nrt).', 'MissingArgs');
    const cfg = shorthand(flagText(p, kind === 'NRT' ? '--nrt' : '--scheduled'));
    const query = String(cfg.query ?? '');
    if (!query) throw new SimError('The rule needs a KQL query, for example query="SigninLogs | where ResultType == 50126".', 'MissingProperty');
    const severity = SEVERITIES.find((s) => lc(s) === lc(cfg.severity));
    if (!severity) throw new SimError(`severity must be one of: ${SEVERITIES.join(', ')}.`, 'InvalidArgumentValue');
    const tableName = query.trim().split(/[\s|(]/)[0];
    if (!tableExists(w, res.name, tableName)) throw new SimError(`Failed to resolve table or column expression named '${tableName}'. Built-in tables arrive with a data connector; a custom table (ends in _CL) must be created first with 'az monitor log-analytics workspace table create'.`, 'SemanticError');
    let frequency = 'PT5M', period = 'PT5H', operator = 'GreaterThan', threshold = 0;
    let warn = '';
    if (kind === 'Scheduled') {
      frequency = String(cfg.queryfrequency ?? ''); period = String(cfg.queryperiod ?? '');
      const f = minutes(frequency, 'query-frequency'), q = minutes(period, 'query-period');
      if (f < 5 || f > 14 * 1440) throw new SimError('query-frequency must be between 5 minutes (PT5M) and 14 days (P14D).', 'InvalidFrequency');
      if (q < 5 || q > 14 * 1440) throw new SimError('query-period must be between 5 minutes (PT5M) and 14 days (P14D).', 'InvalidPeriod');
      const op = OPERATORS.find((o) => lc(o) === lc(cfg.triggeroperator ?? 'GreaterThan'));
      if (!op) throw new SimError(`trigger-operator must be one of: ${OPERATORS.join(', ')}.`, 'InvalidArgumentValue');
      operator = op;
      threshold = Number(cfg.triggerthreshold ?? 0);
      if (Number.isNaN(threshold)) throw new SimError('trigger-threshold must be a number.', 'InvalidArgumentValue');
      if (q < f) warn = '\n⚠ query-period is shorter than query-frequency, so events between runs are never looked at. Make the lookback at least as long as the frequency.';
    }
    const display = String(cfg.displayname ?? one(p, '--name'));
    const enabled = !/^(false|0)$/i.test(String(cfg.enabled ?? 'true'));
    st.rules = st.rules.filter((r) => lc(r.name) !== lc(one(p, '--name'))).concat({ name: one(p, '--name')!, kind, severity, query, frequency, period, enabled, operator, threshold, display, table: lc(tableName) });
    w.emit('sec.sentinel.rule', { workspace: res.name, name: one(p, '--name'), kind, severity, table: lc(tableName), frequency, period, enabled });
    return { out: json2({ id: sentinelId(res, 'alertRules', one(p, '--name')!), name: one(p, '--name'), kind, properties: { displayName: display, enabled, severity, query, queryFrequency: kind === 'Scheduled' ? frequency : undefined, queryPeriod: kind === 'Scheduled' ? period : undefined, triggerOperator: kind === 'Scheduled' ? operator : undefined, triggerThreshold: kind === 'Scheduled' ? threshold : undefined } }) + warn };
  },
};
const ruleView = (res: Res, r: WsState['rules'][number]) => ({ id: sentinelId(res, 'alertRules', r.name), name: r.name, kind: r.kind, properties: { displayName: r.display, enabled: r.enabled, severity: r.severity, query: r.query, queryFrequency: r.frequency, queryPeriod: r.period } });
const alertRuleList: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    w.emit('sec.sentinel.rule.list', { workspace: res.name, count: st.rules.length });
    return out(p, st.rules.map((r) => ruleView(res, r)), st.rules.map((r) => ({ Name: r.name, Kind: r.kind, Severity: r.severity, Enabled: r.enabled, Frequency: r.frequency })), ['Name', 'Kind', 'Severity', 'Enabled', 'Frequency']);
  },
};
const alertRuleShow: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n']]);
    const r = st.rules.find((x) => lc(x.name) === lc(one(p, '--name')));
    if (!r) throw new SimError(`Alert rule '${one(p, '--name')}' was not found in ${res.name}.`, 'ResourceNotFound');
    return out(p, ruleView(res, r));
  },
};
const alertRuleDelete: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n']]);
    const before = st.rules.length;
    st.rules = st.rules.filter((r) => lc(r.name) !== lc(one(p, '--name')));
    if (st.rules.length === before) throw new SimError(`Alert rule '${one(p, '--name')}' was not found.`, 'ResourceNotFound');
    w.emit('sec.sentinel.rule.delete', { workspace: res.name, name: one(p, '--name') });
    return { out: '' };
  },
};
const TEMPLATES = [
  { name: 'a7bf1c3e-0c6d-4b55-9d0e-1d1e5a2f0001', displayName: 'Brute force attack against Azure Portal', severity: 'Medium', kind: 'Scheduled', table: 'SigninLogs', tactics: ['CredentialAccess'] },
  { name: 'a7bf1c3e-0c6d-4b55-9d0e-1d1e5a2f0002', displayName: 'Rare and potentially high-risk Office operations', severity: 'Medium', kind: 'Scheduled', table: 'OfficeActivity', tactics: ['Persistence'] },
  { name: 'a7bf1c3e-0c6d-4b55-9d0e-1d1e5a2f0003', displayName: 'Sign-in from an unfamiliar country (Microsoft Entra ID)', severity: 'Low', kind: 'Scheduled', table: 'SigninLogs', tactics: ['InitialAccess'] },
  { name: 'a7bf1c3e-0c6d-4b55-9d0e-1d1e5a2f0004', displayName: 'Advanced Multistage Attack Detection', severity: 'High', kind: 'Fusion', table: 'SecurityAlert', tactics: ['Execution', 'Impact'] },
];
const templateList: Cmd = {
  run: (p, w) => {
    const { res } = onboarded(w, p);
    w.emit('sec.sentinel.template', { workspace: res.name, count: TEMPLATES.length });
    return out(p, TEMPLATES.map((t) => ({ id: sentinelId(res, 'alertRuleTemplates', t.name), ...t })), TEMPLATES.map((t) => ({ Name: t.name, Display: t.displayName, Kind: t.kind, Severity: t.severity })), ['Name', 'Display', 'Kind', 'Severity']);
  },
};
const templateShow: Cmd = {
  run: (p, w) => {
    onboarded(w, p);
    req(p, [['--name', '-n']]);
    const t = TEMPLATES.find((x) => x.name === one(p, '--name'));
    if (!t) throw new SimError(`Rule template '${one(p, '--name')}' was not found. List them with az sentinel alert-rule template list.`, 'ResourceNotFound');
    return out(p, t);
  },
};

/* ---- incidents and automation rules ---- */
const STATUSES = ['New', 'Active', 'Closed'];
const CLASSES = ['BenignPositive', 'FalsePositive', 'TruePositive', 'Undetermined'];
const incView = (res: Res, i: Incident) => ({ id: sentinelId(res, 'incidents', i.name), name: i.name, properties: { incidentNumber: i.number, title: i.title, severity: i.severity, status: i.status, classification: i.classification ?? null, owner: { assignedTo: i.owner ?? null }, labels: i.labels.map((l) => ({ labelName: l })) } });
const ownerOf = (w: World, raw?: string): string | undefined => {
  if (!raw) return undefined;
  const v = /(?:assigned-?to|user-?principal-?name|email)=(\S+)/i.exec(raw)?.[1] ?? raw.trim();
  const u = w.findUser(v);
  if (!u) throw new SimError(`Cannot find user '${v}' in Microsoft Entra ID to assign the incident to.`, 'PrincipalNotFound');
  return u.upn;
};
/** Run every enabled automation rule that triggers when an incident is created, in order. */
function runAutomation(w: World, res: Res, st: WsState, inc: Incident): string[] {
  const applied: string[] = [];
  for (const a of [...st.automation].filter((x) => x.enabled && x.trigger === 'Incidents' && x.when === 'Created').sort((x, y) => x.order - y.order)) {
    for (const act of [...a.actions].sort((x, y) => (x.order ?? 0) - (y.order ?? 0))) {
      const c = act.actionconfiguration ?? {};
      if (act.actiontype === 'ModifyProperties') {
        if (c.severity) inc.severity = SEVERITIES.find((s) => lc(s) === lc(c.severity)) ?? inc.severity;
        if (c.status) inc.status = STATUSES.find((s) => lc(s) === lc(c.status)) ?? inc.status;
        if (c.classification) inc.classification = c.classification;
        if (c.owner) inc.owner = typeof c.owner === 'string' ? c.owner : (c.owner.userprincipalname ?? c.owner.assignedto);
        if (Array.isArray(c.labels)) inc.labels.push(...c.labels.map((l: any) => String(l.labelname ?? l)));
      } else if (act.actiontype === 'RunPlaybook') inc.labels.push(`playbook:${String(c.logicappresourceid ?? '').split('/').pop()}`);
    }
    applied.push(a.name);
  }
  if (applied.length) w.emit('sec.sentinel.automation.run', { workspace: res.name, incident: inc.name, rules: applied });
  return applied;
}
const incidentCreate: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n'], ['--title', ''], ['--severity', ''], ['--status', '']]);
    const severity = SEVERITIES.find((s) => lc(s) === lc(one(p, '--severity')));
    if (!severity) throw new SimError(`--severity must be one of: ${SEVERITIES.join(', ')}.`, 'InvalidArgumentValue');
    const status = STATUSES.find((s) => lc(s) === lc(one(p, '--status')));
    if (!status) throw new SimError(`--status must be one of: ${STATUSES.join(', ')}.`, 'InvalidArgumentValue');
    if (st.incidents.some((i) => lc(i.name) === lc(one(p, '--name')))) throw new SimError(`Incident '${one(p, '--name')}' already exists.`, 'Conflict');
    const inc: Incident = { name: one(p, '--name')!, title: one(p, '--title')!, severity, status, owner: ownerOf(w, flagText(p, '--owner')), labels: [], number: st.incidents.length + 1 };
    st.incidents.push(inc);
    const applied = runAutomation(w, res, st, inc);
    w.emit('sec.sentinel.incident', { workspace: res.name, name: inc.name, severity: inc.severity, status: inc.status, owner: inc.owner ?? '', automated: applied.length > 0, created: true });
    return { out: json2(incView(res, inc)) + (applied.length ? `\n⚙ Automation rule(s) ran when the incident was created: ${applied.join(', ')}` : '') };
  },
};
const incidentList: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    w.emit('sec.sentinel.incident.list', { workspace: res.name, count: st.incidents.length });
    return out(p, st.incidents.map((i) => incView(res, i)), st.incidents.map((i) => ({ Number: i.number, Title: i.title, Severity: i.severity, Status: i.status, Owner: i.owner ?? '' })), ['Number', 'Title', 'Severity', 'Status', 'Owner']);
  },
};
const incidentShow: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n']]);
    const i = st.incidents.find((x) => lc(x.name) === lc(one(p, '--name')));
    if (!i) throw new SimError(`Incident '${one(p, '--name')}' was not found in ${res.name}.`, 'ResourceNotFound');
    return out(p, incView(res, i));
  },
};
const incidentUpdate: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n']]);
    const i = st.incidents.find((x) => lc(x.name) === lc(one(p, '--name')));
    if (!i) throw new SimError(`Incident '${one(p, '--name')}' was not found in ${res.name}.`, 'ResourceNotFound');
    const status = has(p, '--status') ? STATUSES.find((s) => lc(s) === lc(one(p, '--status'))) : i.status;
    if (!status) throw new SimError(`--status must be one of: ${STATUSES.join(', ')}.`, 'InvalidArgumentValue');
    const cls = has(p, '--classification') ? CLASSES.find((c) => lc(c) === lc(one(p, '--classification'))) : i.classification;
    if (has(p, '--classification') && !cls) throw new SimError(`--classification must be one of: ${CLASSES.join(', ')}.`, 'InvalidArgumentValue');
    if (status === 'Closed' && !cls) throw new SimError(`To close an incident you must say why. Add --classification ${CLASSES.join('|')}.`, 'MissingClassification');
    if (has(p, '--severity')) { const s = SEVERITIES.find((x) => lc(x) === lc(one(p, '--severity'))); if (!s) throw new SimError(`--severity must be one of: ${SEVERITIES.join(', ')}.`, 'InvalidArgumentValue'); i.severity = s; }
    if (has(p, '--owner')) i.owner = ownerOf(w, flagText(p, '--owner'));
    if (has(p, '--title')) i.title = one(p, '--title')!;
    i.status = status; i.classification = cls;
    w.emit('sec.sentinel.incident', { workspace: res.name, name: i.name, severity: i.severity, status: i.status, owner: i.owner ?? '', classification: i.classification ?? '', created: false });
    return out(p, incView(res, i));
  },
};

const ACTION_TYPES = ['ModifyProperties', 'RunPlaybook', 'AddIncidentTask'];
const autoCreate: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n']]);
    const rawTrig = flagText(p, '--triggering-logic');
    if (!rawTrig) throw new SimError('--triggering-logic is required, for example \'{"isEnabled":true,"triggersOn":"Incidents","triggersWhen":"Created","conditions":[]}\'.', 'MissingArgs');
    const trig = shorthand(rawTrig);
    const triggersOn = ['Incidents', 'Alerts'].find((x) => lc(x) === lc(trig.triggerson));
    const triggersWhen = ['Created', 'Updated'].find((x) => lc(x) === lc(trig.triggerswhen));
    if (!triggersOn || !triggersWhen) throw new SimError('triggers-on must be Incidents or Alerts, and triggers-when must be Created or Updated.', 'InvalidTrigger');
    if (triggersOn === 'Alerts' && triggersWhen === 'Updated') throw new SimError("Alerts can only trigger 'Created'. Only incidents have an update trigger.", 'InvalidTrigger');
    const rawActs = flagText(p, '--actions');
    if (!rawActs) throw new SimError('--actions is required: an automation rule has to do something (ModifyProperties, RunPlaybook or AddIncidentTask).', 'MissingArgs');
    let actions: any[];
    try { const j = JSON.parse(rawActs); actions = norm(Array.isArray(j) ? j : [j]); } catch { throw new SimError('--actions must be JSON, for example \'[{"order":1,"actionType":"ModifyProperties","actionConfiguration":{"status":"Active"}}]\'.', 'InvalidJson'); }
    const order = Number(one(p, '--order') ?? 1);
    if (!Number.isInteger(order) || order < 1 || order > 1000) throw new SimError('--order must be a whole number from 1 to 1000.', 'InvalidArgumentValue');
    if (st.automation.some((a) => a.order === order && lc(a.name) !== lc(one(p, '--name')))) throw new SimError(`Another automation rule already uses order ${order}. Orders must be unique, and rules run lowest first.`, 'Conflict');
    const warn: string[] = [];
    for (const a of actions) {
      const t = ACTION_TYPES.find((x) => lc(x) === lc(a.actiontype));
      if (!t) throw new SimError(`actionType must be one of: ${ACTION_TYPES.join(', ')} (got '${a.actiontype}').`, 'InvalidAction');
      a.actiontype = t;
      const c = a.actionconfiguration ?? {};
      if (t === 'ModifyProperties') {
        if (triggersOn === 'Alerts') throw new SimError('Alert-triggered rules can only run playbooks. Use ModifyProperties on an incident trigger.', 'InvalidAction');
        if (c.status && !STATUSES.find((s) => lc(s) === lc(c.status))) throw new SimError(`status must be one of: ${STATUSES.join(', ')}.`, 'InvalidAction');
        if (lc(c.status) === 'closed' && !c.classification) throw new SimError('A ModifyProperties action that closes incidents needs a classification (BenignPositive, FalsePositive, TruePositive or Undetermined).', 'MissingClassification');
      }
      if (t === 'RunPlaybook') {
        if (!c.logicappresourceid) throw new SimError('RunPlaybook needs actionConfiguration.logicAppResourceId (the Logic App) and tenantId.', 'InvalidAction');
        if (!w.roles.some((r) => /Azure Security Insights/i.test(r.principal) && /Automation Contributor/i.test(r.role))) warn.push("⚠ Rule saved, but the playbook will not run yet: Microsoft Sentinel's own identity ('Azure Security Insights') needs the Microsoft Sentinel Automation Contributor role on the playbook's resource group.");
      }
    }
    const rule = { name: one(p, '--name')!, display: one(p, '--display-name') ?? one(p, '--name')!, order, trigger: triggersOn, when: triggersWhen, enabled: !/^(false|0)$/i.test(String(trig.isenabled ?? 'true')), actions };
    st.automation = st.automation.filter((a) => lc(a.name) !== lc(rule.name)).concat(rule);
    w.emit('sec.sentinel.automation', { workspace: res.name, name: rule.name, trigger: `${triggersOn}.${triggersWhen}`, order, actions: actions.map((a) => a.actiontype), enabled: rule.enabled });
    return { out: json2({ id: sentinelId(res, 'automationRules', rule.name), name: rule.name, properties: { displayName: rule.display, order, triggeringLogic: { isEnabled: rule.enabled, triggersOn, triggersWhen }, actions: actions.map((a) => ({ order: a.order, actionType: a.actiontype })) } }) + (warn.length ? '\n' + warn.join('\n') : '') };
  },
};
const autoView = (res: Res, a: WsState['automation'][number]) => ({ id: sentinelId(res, 'automationRules', a.name), name: a.name, properties: { displayName: a.display, order: a.order, triggeringLogic: { isEnabled: a.enabled, triggersOn: a.trigger, triggersWhen: a.when }, actions: a.actions.map((x) => ({ order: x.order, actionType: x.actiontype })) } });
const autoList: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    w.emit('sec.sentinel.automation.list', { workspace: res.name, count: st.automation.length });
    return out(p, st.automation.map((a) => autoView(res, a)), st.automation.map((a) => ({ Name: a.name, Order: a.order, Trigger: `${a.trigger}.${a.when}`, Enabled: a.enabled })), ['Name', 'Order', 'Trigger', 'Enabled']);
  },
};
const autoShow: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n']]);
    const a = st.automation.find((x) => lc(x.name) === lc(one(p, '--name')));
    if (!a) throw new SimError(`Automation rule '${one(p, '--name')}' was not found.`, 'ResourceNotFound');
    return out(p, autoView(res, a));
  },
};
const autoDelete: Cmd = {
  run: (p, w) => {
    const { res, st } = onboarded(w, p);
    req(p, [['--name', '-n']]);
    const before = st.automation.length;
    st.automation = st.automation.filter((a) => lc(a.name) !== lc(one(p, '--name')));
    if (st.automation.length === before) throw new SimError(`Automation rule '${one(p, '--name')}' was not found.`, 'ResourceNotFound');
    w.emit('sec.sentinel.automation.delete', { workspace: res.name, name: one(p, '--name') });
    return { out: '' };
  },
};

/* ---- Microsoft Sentinel roles (az role assignment create) ---- */
const SENTINEL_ROLES = ['Microsoft Sentinel Reader', 'Microsoft Sentinel Responder', 'Microsoft Sentinel Contributor', 'Microsoft Sentinel Automation Contributor', 'Microsoft Sentinel Playbook Operator'];
const sentinelRoleName = (r?: string) => SENTINEL_ROLES.find((x) => lc(x) === lc(r));
const sentinelRole: Cmd = {
  when: (p) => !!sentinelRoleName(one(p, '--role')),
  run: (p, w) => {
    req(p, [['--assignee', ''], ['--role', '']]);
    const role = sentinelRoleName(one(p, '--role'))!;
    const who = one(p, '--assignee')!;
    let principal: string;
    const g = w.groups.find((x) => lc(x.name) === lc(who));
    if (g) principal = `group:${g.name}`;
    else if (/^azure security insights$/i.test(who)) principal = 'Azure Security Insights';
    else { const u = w.findUser(who); if (!u) throw new SimError(`Cannot find user or group '${who}'.`, 'PrincipalNotFound'); principal = u.upn; }
    const sc = one(p, '--scope') ?? '';
    const rg = rgOf(p) ?? /\/resourceGroups\/([^/]+)/i.exec(sc)?.[1];
    if (rg) w.needRg(rg);
    if (role === 'Microsoft Sentinel Playbook Operator' && /workspaces/i.test(sc)) throw new SimError('Playbook Operator is for Logic Apps, so assign it on the resource group (or Logic App) that holds the playbooks, not on the workspace.', 'InvalidScope');
    const scope = rg ? `rg/${w.needRg(rg).name}` : 'subscription';
    if (!w.roles.some((r) => r.principal === principal && r.role === role && r.scope === scope)) w.roles.push({ principal, role, scope } as any);
    w.emit('sec.sentinel.role', { principal, role, scope });
    const note = role.endsWith('Reader') ? 'Can read incidents, rules and data, and change nothing.' : role.endsWith('Responder') ? 'Can also manage incidents (assign, comment, close), but not create rules.' : role.endsWith('Sentinel Contributor') ? 'Can also create and edit rules, connectors and workbooks.' : role.endsWith('Automation Contributor') ? 'Meant for the Sentinel service itself: lets it add playbooks to automation rules.' : 'Can run playbooks manually, not edit them.';
    return out(p, { principalName: principal.replace(/^group:/, ''), roleDefinitionName: role, scope: rg ? `/subscriptions/${SUB_ID}/resourceGroups/${rg}` : `/subscriptions/${SUB_ID}`, note });
  },
};

/* ------------------------------------------------------------------ */
/* Tables, plans and retention                                         */
/* ------------------------------------------------------------------ */
const COL_TYPES = ['string', 'int', 'long', 'real', 'boolean', 'datetime', 'guid', 'dynamic'];
const BASE = { plan: 'Analytics', retention: 30, total: 30, columns: { TimeGenerated: 'datetime' } as Record<string, string>, custom: false };
const tableWs = (w: World, p: Parsed) => {
  req(p, [['--resource-group', '-g'], ['--workspace-name', '']]);
  const res = w.need('law', rgOf(p)!, one(p, '--workspace-name')!);
  return { res, st: wsOf(w, res.name) };
};
const tableView = (res: Res, name: string, t: WsState['tables'][string]) => ({ id: `${wsId(res)}/tables/${name}`, name, type: 'Microsoft.OperationalInsights/workspaces/tables', plan: t.plan, retentionInDays: t.retention, totalRetentionInDays: t.total, archiveRetentionInDays: Math.max(0, t.total - t.retention), schema: { name, columns: Object.entries(t.columns).map(([n, ty]) => ({ name: n, type: ty })) }, provisioningState: 'Succeeded' });
/** Validate retention numbers (-1 means "inherit") against the az CLI ranges. */
function retentionArgs(p: Parsed, plan: string, dflt: { retention: number; total: number }) {
  let retention = dflt.retention, total = dflt.total;
  if (has(p, '--retention-time')) {
    const v = Number(one(p, '--retention-time'));
    if (!Number.isInteger(v) || (v !== -1 && (v < 4 || v > 730))) throw new SimError('--retention-time must be between 4 and 730 days (or -1 to use the workspace default).', 'InvalidArgumentValue');
    if (plan === 'Basic' && v !== -1 && v !== 30) throw new SimError('A Basic-plan table keeps 30 days of interactive retention and it cannot be changed. Use --total-retention-time for longer storage.', 'InvalidRetention');
    retention = v === -1 ? 30 : v;
  }
  if (has(p, '--total-retention-time')) {
    const v = Number(one(p, '--total-retention-time'));
    if (!Number.isInteger(v) || (v !== -1 && (v < 4 || v > 2556))) throw new SimError('--total-retention-time must be between 4 and 2556 days (about 7 years), or -1 to match --retention-time.', 'InvalidArgumentValue');
    total = v === -1 ? retention : v;
  } else if (total < retention) total = retention;
  if (total < retention) throw new SimError(`Total retention (${total} days) can't be shorter than interactive retention (${retention} days).`, 'InvalidRetention');
  return { retention, total };
}
const tableCreate: Cmd = {
  run: (p, w) => {
    const { res, st } = tableWs(w, p);
    req(p, [['--name', '-n']]);
    const name = one(p, '--name')!;
    if (!/_CL$/.test(name)) throw new SimError(`A custom table name must end with '_CL' (got '${name}').`, 'InvalidTableName');
    if (!/^[A-Za-z]\w*$/.test(name)) throw new SimError('Table names may only contain letters, numbers and underscores, and start with a letter.', 'InvalidTableName');
    if (st.tables[name]) throw new SimError(`Table '${name}' already exists in ${res.name}.`, 'Conflict');
    const columns: Record<string, string> = {};
    for (const c of many(p, '--columns')) {
      const [n, ty] = c.split('=');
      if (!n || !ty) throw new SimError(`Column '${c}' must be written column_name=column_type, for example Message=string.`, 'InvalidColumn');
      if (!COL_TYPES.includes(lc(ty))) throw new SimError(`Column type '${ty}' isn't valid. Use one of: ${COL_TYPES.join(', ')}.`, 'InvalidColumn');
      columns[n] = lc(ty);
    }
    if (!Object.keys(columns).some((c) => lc(c) === 'timegenerated')) throw new SimError('A custom table needs a TimeGenerated column: add --columns TimeGenerated=datetime Message=string.', 'MissingTimeGenerated');
    const plan = has(p, '--plan') ? ['Analytics', 'Basic'].find((x) => lc(x) === lc(one(p, '--plan'))) : 'Analytics';
    if (!plan) throw new SimError('--plan must be Analytics or Basic. (The Auxiliary plan is set from the portal or the API, not this command.)', 'InvalidArgumentValue');
    const r = retentionArgs(p, plan, { retention: plan === 'Basic' ? 30 : 30, total: 30 });
    st.tables[name] = { plan, retention: r.retention, total: r.total, columns, custom: true };
    w.emit('sec.table', { workspace: res.name, name, plan, retention: r.retention, total: r.total, action: 'create' });
    return out(p, tableView(res, name, st.tables[name]));
  },
};
const tableUpdate: Cmd = {
  run: (p, w) => {
    const { res, st } = tableWs(w, p);
    req(p, [['--name', '-n']]);
    const given = one(p, '--name')!;
    let key = Object.keys(st.tables).find((k) => lc(k) === lc(given));
    if (!key) {
      const b = builtin(given);
      if (!b) throw new SimError(`Table '${given}' was not found in ${res.name}.`, 'ResourceNotFound');
      key = b; st.tables[b] = { ...BASE, columns: { ...BASE.columns } };
    }
    const t = st.tables[key];
    if (has(p, '--plan')) {
      const plan = ['Analytics', 'Basic'].find((x) => lc(x) === lc(one(p, '--plan')));
      if (!plan) throw new SimError('--plan must be Analytics or Basic.', 'InvalidArgumentValue');
      if (plan === 'Basic' && !t.custom && !/^(syslog|commonsecuritylog|storagebloblogs|azurediagnostics)$/i.test(key)) throw new SimError(`Table '${key}' doesn't support the Basic plan. Basic is for high-volume, low-value logs such as custom tables and some resource logs.`, 'PlanNotSupported');
      t.plan = plan;
      if (plan === 'Basic') t.retention = 30;
    }
    const r = retentionArgs(p, t.plan, { retention: t.retention, total: t.total });
    t.retention = r.retention; t.total = r.total;
    w.emit('sec.table', { workspace: res.name, name: key, plan: t.plan, retention: t.retention, total: t.total, action: 'update' });
    return out(p, tableView(res, key, t));
  },
};
const tableShow: Cmd = {
  run: (p, w) => {
    const { res, st } = tableWs(w, p);
    req(p, [['--name', '-n']]);
    const key = Object.keys(st.tables).find((k) => lc(k) === lc(one(p, '--name'))) ?? builtin(one(p, '--name')!);
    if (!key) throw new SimError(`Table '${one(p, '--name')}' was not found in ${res.name}.`, 'ResourceNotFound');
    w.emit('sec.table.show', { workspace: res.name, name: key });
    return out(p, tableView(res, key, st.tables[key] ?? { ...BASE, columns: { ...BASE.columns } }));
  },
};
const tableList: Cmd = {
  run: (p, w) => {
    const { res, st } = tableWs(w, p);
    const names = [...new Set([...Object.keys(st.tables), 'AzureActivity', 'Heartbeat', 'Syslog', 'SecurityEvent'])];
    const rows = names.map((n) => tableView(res, n, st.tables[n] ?? { ...BASE, columns: { ...BASE.columns } }));
    return out(p, rows, rows.map((r) => ({ Name: r.name, Plan: r.plan, Retention: r.retentionInDays, Total: r.totalRetentionInDays })), ['Name', 'Plan', 'Retention', 'Total']);
  },
};
const tableDelete: Cmd = {
  run: (p, w) => {
    const { res, st } = tableWs(w, p);
    req(p, [['--name', '-n']]);
    const key = Object.keys(st.tables).find((k) => lc(k) === lc(one(p, '--name')));
    if (!key || !st.tables[key].custom) throw new SimError(`Only custom tables can be deleted; '${one(p, '--name')}' ${key ? 'is a built-in table' : 'was not found'}.`, key ? 'Forbidden' : 'ResourceNotFound');
    delete st.tables[key];
    w.emit('sec.table', { workspace: res.name, name: key, action: 'delete' });
    return { out: '' };
  },
};

/* ------------------------------------------------------------------ */
/* Command table                                                       */
/* ------------------------------------------------------------------ */
// `az sentinel ... -w` is the workspace name.
const WS: Record<string, string> = { '-w': '--workspace-name' };
const sn = (c: Cmd): Cmd => ({ ...c, extra: WS });
const T: Record<string, Cmd | ((p: Parsed, w: World) => AdminOut)> = {
  'security assessment list': assessmentList,
  'security assessment show': assessmentShow,
  'security secure-scores list': scoresList,
  'security secure-scores show': { run: (p, w) => { w.emit('sec.securescore', { ...score(w) }); return out(p, scoreView(w)); } },
  'security regulatory-compliance-standards list': standardsList,
  'security regulatory-compliance-controls list': controlsList,
  'security alert list': alertList,
  'security alert show': alertShow,
  'security alert update': alertUpdate,
  'security security-connector create': connectorCreate,
  'security security-connector list': connectorList,
  'security security-connector show': connectorShow,
  'security security-connector delete': connectorDelete,
  'sentinel onboarding-state create': sn(onboardCreate),
  'sentinel onboarding-state show': sn(onboardShow),
  'sentinel onboarding-state list': sn(onboardList),
  'sentinel onboarding-state delete': sn(onboardDelete),
  'sentinel data-connector create': sn(sconnCreate),
  'sentinel data-connector list': sn(sconnList),
  'sentinel data-connector show': sn(sconnShow),
  'sentinel data-connector delete': sn(sconnDelete),
  'sentinel alert-rule create': sn(alertRuleCreate),
  'sentinel alert-rule list': sn(alertRuleList),
  'sentinel alert-rule show': sn(alertRuleShow),
  'sentinel alert-rule delete': sn(alertRuleDelete),
  'sentinel alert-rule template list': sn(templateList),
  'sentinel alert-rule template show': sn(templateShow),
  'sentinel automation-rule create': sn(autoCreate),
  'sentinel automation-rule list': sn(autoList),
  'sentinel automation-rule show': sn(autoShow),
  'sentinel automation-rule delete': sn(autoDelete),
  'sentinel incident create': sn(incidentCreate),
  'sentinel incident list': sn(incidentList),
  'sentinel incident show': sn(incidentShow),
  'sentinel incident update': sn(incidentUpdate),
  'role assignment create': sentinelRole,
  'monitor log-analytics workspace table create': tableCreate,
  'monitor log-analytics workspace table update': tableUpdate,
  'monitor log-analytics workspace table show': tableShow,
  'monitor log-analytics workspace table list': tableList,
  'monitor log-analytics workspace table delete': tableDelete,
};

const ROOTS = ['security', 'sentinel', 'monitor', 'role'];
export function az(tokens: string[], w: World): AdminOut | null {
  if (!ROOTS.includes(lc(tokens[0]))) return null;
  return run(T, tokens, w);
}
export function shell(_tokens: string[], _w: World): AdminOut | null { return null; }
export const COMPLETIONS: string[] = Object.keys(T).map((k) => `az ${k}`);
