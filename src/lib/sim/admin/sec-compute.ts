/**
 * SC-500 secure compute commands for the simulated Cloud Shell (EDUCATION ONLY).
 *
 * Servers and VMs
 *   az vm create --security-type TrustedLaunch --enable-secure-boot true --enable-vtpm true   → sec.vm.trustedlaunch
 *   az vm update --security-type TrustedLaunch --enable-secure-boot --enable-vtpm            → sec.vm.trustedlaunch
 *   az vm identity assign|show                                                              → sec.vm.identity
 *   az vm extension set --name ConfigurationForLinux --publisher Microsoft.GuestConfiguration → sec.vm.extension
 *   az policy assignment create --policy <guest configuration built-in> [--mi-system-assigned --location] → sec.policy.assign
 *   az guestconfig guest-assignment list|show                                               → sec.guestconfig
 * Containers
 *   az aks create|update|show|enable-addons|get-credentials (security flags)                → sec.aks
 *   az acr update --anonymous-pull-enabled / --public-network-enabled                       → sec.acr.update
 *   az acr token create                                                                      → sec.acr.token
 * Web and API
 *   az network application-gateway waf-policy create|show|policy-setting update|managed-rule rule-set add|custom-rule create|match-condition add|list → sec.waf.*
 *   az network front-door waf-policy create, managed-rules add                              → sec.waf.*
 *   az apim create, az apim api import, az rest (APIM policy)                               → sec.apim.*
 *
 * State lives under adm(w).secCompute. DSPM for AI, Copilot Studio, Entra Agent ID and
 * Foundry guardrails have no az CLI, so nothing here pretends otherwise.
 */
import { SimError, SUB_ID, adm, has, hex, lc, many, need, one, out, req, run, uuid, type AdminOut, type Cmd, type Parsed, type World } from './kit';

interface Sc {
  gc: { name: string; def: string; os: 'Linux' | 'Windows' | 'Any'; scope: string }[];
  waf: Record<string, Waf>;
  apim: Record<string, Apim>;
}
interface Waf {
  kind: 'appgw' | 'afd'; name: string; rg: string; sku?: string; mode: string; state: string;
  ruleSets: { type: string; version: string }[]; rules: Rule[];
}
interface Rule { name: string; priority: number; ruleType: string; action: string; threshold?: number; duration?: string; conditions: { variable: string; operator: string; values: string[] }[] }
interface Apim { name: string; rg: string; sku: string; location: string; apis: Record<string, { id: string; path: string; display: string; policy?: string }>; policy?: string }
const S = (w: World): Sc => (adm(w).secCompute ??= { gc: [], waf: {}, apim: {} });
const rgOf = (p: Parsed) => one(p, '--resource-group')!;
const fail = (msg: string, code: string): never => { throw new SimError(msg, code); };
const bl = (p: Parsed, flag: string) => !/^(false|0|no)$/i.test(one(p, flag) ?? 'true');

/* ================= VMs: trusted launch, identity, extensions ================= */
const GEN1 = /gen1|ubuntuserver|:2016-datacenter|:2019-datacenter:/i;
const TL_UNSUPPORTED = /^Standard_B\d+(s|ms)$/i;

function tlRules(w: World, name: string, gen: 1 | 2, size: string) {
  if (gen === 1) {
    w.emit('sec.vm.trustedlaunch.refused', { name, reason: 'gen1' });
    fail(`Trusted launch isn't supported for generation 1 images. Pick a Gen2 image (for example Ubuntu2204, or an image whose SKU ends in -gen2) and create the VM again. A Gen1 VM can't be upgraded in place.`, 'BadRequest');
  }
  if (TL_UNSUPPORTED.test(size)) {
    w.emit('sec.vm.trustedlaunch.refused', { name, reason: 'size' });
    fail(`VM size '${size}' doesn't support trusted launch. The B-series (v1) sizes aren't supported. Use a supported size such as Standard_D2s_v5.`, 'BadRequest');
  }
}
const profile = (v: { type: string; secureBoot: boolean; vtpm: boolean }) => ({ securityType: v.type, uefiSettings: { secureBootEnabled: v.secureBoot, vTpmEnabled: v.vtpm } });
const SEC_TYPES = ['Standard', 'TrustedLaunch', 'ConfidentialVM'];
const hasTL = (p: Parsed) => has(p, '--security-type') || has(p, '--enable-secure-boot') || has(p, '--enable-vtpm');

const vmCreate: Cmd = {
  when: hasTL,
  run: (p, w) => {
    req(p, [['--resource-group', '-g'], ['--name', '-n'], ['--image', '']]);
    const rg = rgOf(p), name = one(p, '--name')!, image = one(p, '--image')!;
    const type = SEC_TYPES.find((t) => lc(t) === lc(one(p, '--security-type') ?? 'Standard'));
    if (!type) return fail(`--security-type must be Standard, TrustedLaunch or ConfidentialVM.`, 'InvalidParameter');
    const sb = has(p, '--enable-secure-boot') ? bl(p, '--enable-secure-boot') : type === 'TrustedLaunch';
    const vt = has(p, '--enable-vtpm') ? bl(p, '--enable-vtpm') : type === 'TrustedLaunch';
    if (type === 'Standard' && (sb || vt)) {
      w.emit('sec.vm.trustedlaunch.refused', { name, reason: 'needs-type' });
      return fail(`--enable-secure-boot and --enable-vtpm only apply with --security-type TrustedLaunch (or ConfidentialVM). Add --security-type TrustedLaunch.`, 'InvalidParameter');
    }
    const gen: 1 | 2 = GEN1.test(image) ? 1 : 2;
    const size = one(p, '--size') ?? 'Standard_B1s';
    if (type !== 'Standard') tlRules(w, name, gen, size);
    const vm = w.createVm({ rg, name, image, size, location: one(p, '--location'), zone: one(p, '--zone'), admin: one(p, '--admin-username') }, 'cli');
    vm.props.gen = gen;
    vm.props.security = { type, secureBoot: sb, vtpm: vt };
    w.emit('sec.vm.trustedlaunch', { rg: vm.rg, name: vm.name, type, secureBoot: sb, vtpm: vt, gen, size: vm.props.size, at: 'create' });
    return out(p, { id: vm.id, location: vm.location, powerState: 'VM running', privateIpAddress: vm.props.privateIp, publicIpAddress: vm.props.publicIp, resourceGroup: vm.rg, securityProfile: profile(vm.props.security), zones: vm.props.zone || '' });
  },
};

const vmUpdate: Cmd = {
  when: hasTL,
  run: (p, w) => {
    req(p, [['--resource-group', '-g'], ['--name', '-n']]);
    const vm = need(w, 'vm', rgOf(p), one(p, '--name'));
    w.assertWritable(vm.rg, 'update');
    const cur = vm.props.security ?? { type: 'Standard', secureBoot: false, vtpm: false };
    const type = has(p, '--security-type') ? SEC_TYPES.find((t) => lc(t) === lc(one(p, '--security-type'))) : cur.type;
    if (!type) return fail(`--security-type must be Standard, TrustedLaunch or ConfidentialVM.`, 'InvalidParameter');
    const sb = has(p, '--enable-secure-boot') ? bl(p, '--enable-secure-boot') : cur.secureBoot;
    const vt = has(p, '--enable-vtpm') ? bl(p, '--enable-vtpm') : cur.vtpm;
    if (type === 'Standard' && (sb || vt)) {
      w.emit('sec.vm.trustedlaunch.refused', { name: vm.name, reason: 'needs-type' });
      return fail(`Secure boot and vTPM need security type TrustedLaunch. Add --security-type TrustedLaunch to the same command.`, 'InvalidParameter');
    }
    if (type !== 'Standard') {
      tlRules(w, vm.name, vm.props.gen ?? 2, vm.props.size);
      if (cur.type !== type && vm.props.power !== 'deallocated') {
        w.emit('sec.vm.trustedlaunch.refused', { name: vm.name, reason: 'running' });
        return fail(`Changing the security type needs the VM deallocated. Run az vm deallocate -g ${vm.rg} -n ${vm.name} first, then update and start it again.`, 'OperationNotAllowed');
      }
    }
    vm.props.security = { type, secureBoot: sb, vtpm: vt };
    w.emit('sec.vm.trustedlaunch', { rg: vm.rg, name: vm.name, type, secureBoot: sb, vtpm: vt, gen: vm.props.gen ?? 2, size: vm.props.size, at: 'update' });
    return out(p, { name: vm.name, securityProfile: profile(vm.props.security), powerState: `VM ${vm.props.power}` });
  },
};

const identityAssign: Cmd = {
  run: (p, w) => {
    req(p, [['--resource-group', '-g'], ['--name', '-n']]);
    const vm = need(w, 'vm', rgOf(p), one(p, '--name'));
    w.assertWritable(vm.rg, 'assign identity');
    const ids = many(p, '--identities');
    const sys = !ids.length || ids.some((i) => lc(i) === '[system]');
    const user = ids.filter((i) => lc(i) !== '[system]');
    const id = (vm.props.identity ??= { system: null as string | null, user: [] as string[] });
    if (sys) id.system ??= uuid();
    for (const u of user) if (!id.user.includes(u)) id.user.push(u);
    w.emit('sec.vm.identity', { rg: vm.rg, name: vm.name, system: !!id.system, user: id.user.length });
    return out(p, { systemAssignedIdentity: id.system ?? '', userAssignedIdentities: Object.fromEntries(id.user.map((u: string) => [u, { clientId: uuid(), principalId: uuid() }])) });
  },
};
const identityShow: Cmd = {
  run: (p, w) => {
    req(p, [['--resource-group', '-g'], ['--name', '-n']]);
    const vm = need(w, 'vm', rgOf(p), one(p, '--name'));
    const id = vm.props.identity;
    return out(p, id?.system || id?.user?.length ? { type: id.system && id.user.length ? 'SystemAssigned, UserAssigned' : id.system ? 'SystemAssigned' : 'UserAssigned', principalId: id.system ?? null, tenantId: uuid() } : null);
  },
};

const GC_EXT = ['configurationforlinux', 'configurationforwindows', 'azurepolicyforlinux', 'azurepolicyforwindows'];
const ATTEST: Record<string, string> = { 'microsoft.azure.security.linuxattestation': 'Linux', 'microsoft.azure.security.windowsattestation': 'Windows' };
const extSet: Cmd = {
  when: (p) => lc(one(p, '--publisher')) === 'microsoft.guestconfiguration' || GC_EXT.includes(lc(one(p, '--name'))) || lc(one(p, '--name')) === 'guestattestation' || lc(one(p, '--publisher')) in ATTEST,
  run: (p, w) => {
    req(p, [['--vm-name', ''], ['--name', '-n'], ['--publisher', ''], ['--resource-group', '-g']]);
    const vm = need(w, 'vm', rgOf(p), one(p, '--vm-name'));
    w.assertWritable(vm.rg, 'install extension');
    const name = one(p, '--name')!, pub = one(p, '--publisher')!;
    const bad = (m: string, reason: string) => { w.emit('sec.vm.extension', { vm: vm.name, name, publisher: pub, ok: false, reason }); return fail(m, 'InvalidTemplateDeployment'); };
    if (vm.props.power !== 'running') bad(`The VM '${vm.name}' must be running to install an extension. Start it with az vm start.`, 'not-running');
    const exts: Record<string, string>[] = (vm.props.extensions ??= []);
    if (GC_EXT.includes(lc(name)) || lc(pub) === 'microsoft.guestconfiguration') {
      if (lc(pub) !== 'microsoft.guestconfiguration') bad(`The machine configuration extension is published by Microsoft.GuestConfiguration, not '${pub}'.`, 'publisher');
      const want = lc(name).endsWith('windows') ? 'Windows' : lc(name).endsWith('linux') ? 'Linux' : '';
      if (!want) bad(`Unknown extension '${name}' for Microsoft.GuestConfiguration. Use ConfigurationForLinux or ConfigurationForWindows.`, 'name');
      if (want !== vm.props.os) bad(`'${name}' is the ${want} extension but '${vm.name}' runs ${vm.props.os}. Use ConfigurationFor${vm.props.os}.`, 'os');
    } else {
      const os = ATTEST[lc(pub)];
      if (!os || lc(name) !== 'guestattestation') bad(`Unknown extension '${name}' from publisher '${pub}'. The guest attestation extension is GuestAttestation from Microsoft.Azure.Security.LinuxAttestation or WindowsAttestation.`, 'name');
      if (os !== vm.props.os) bad(`The ${os} attestation extension can't run on a ${vm.props.os} VM.`, 'os');
      const s = vm.props.security;
      if (!(s?.type === 'TrustedLaunch' && s.secureBoot && s.vtpm)) bad(`Guest attestation needs a trusted launch VM with secure boot and vTPM on. Run az vm update --security-type TrustedLaunch --enable-secure-boot true --enable-vtpm true first.`, 'needs-trusted-launch');
    }
    if (!exts.some((e) => lc(e.name) === lc(name))) exts.push({ name, publisher: pub });
    w.emit('sec.vm.extension', { vm: vm.name, name, publisher: pub, ok: true });
    return out(p, { name, publisher: pub, typeHandlerVersion: '1.0', provisioningState: 'Succeeded', resourceGroup: vm.rg, virtualMachine: vm.name });
  },
};

/* ================= Machine Configuration (guest configuration) ================= */
const GC_DEFS: { id: string; key: string; label: string; os: 'Linux' | 'Windows' | 'Any'; effect: 'AuditIfNotExists' | 'DeployIfNotExists' | 'Modify'; baseline?: string }[] = [
  { id: 'fc9b3da7-8347-4380-8e70-0a0361d8dedd', key: 'linux-baseline', label: 'Linux machines should meet requirements for the Azure compute security baseline', os: 'Linux', effect: 'AuditIfNotExists', baseline: 'AzureLinuxBaseline' },
  { id: '72650e9f-97bc-4b2a-ab5f-9781a9fcecbc', key: 'windows-baseline', label: 'Windows machines should meet requirements of the Azure compute security baseline', os: 'Windows', effect: 'AuditIfNotExists', baseline: 'AzureWindowsBaseline' },
  { id: '331e8ea8-378a-410f-a2e5-ae22f38bb0da', key: 'deploy-linux-extension', label: 'Deploy the Linux Guest Configuration extension to enable Guest Configuration assignments on Linux VMs', os: 'Linux', effect: 'DeployIfNotExists' },
  { id: '385f5831-96d4-41db-9a3c-cd3af78aaae6', key: 'deploy-windows-extension', label: 'Deploy the Windows Guest Configuration extension to enable Guest Configuration assignments on Windows VMs', os: 'Windows', effect: 'DeployIfNotExists' },
  { id: '3cf2ab00-13f1-4d0c-8971-2ac904541a7e', key: 'add-system-identity', label: 'Add system-assigned managed identity to enable Guest Configuration assignments on virtual machines with no identities', os: 'Any', effect: 'Modify' },
];
const gcDef = (policy?: string) => { const v = lc(policy); return v ? GC_DEFS.find((d) => v.includes(d.id) || v === d.key) : undefined; };
const policyAssign: Cmd = {
  when: (p) => !!gcDef(one(p, '--policy')),
  run: (p, w) => {
    req(p, [['--name', '-n'], ['--policy', '']]);
    const d = gcDef(one(p, '--policy'))!;
    const scope = one(p, '--scope') ?? (has(p, '--resource-group') ? `/subscriptions/${SUB_ID}/resourceGroups/${rgOf(p)}` : `/subscriptions/${SUB_ID}`);
    if (has(p, '--resource-group')) w.needRg(rgOf(p));
    const mi = has(p, '--mi-system-assigned') || has(p, '--mi-user-assigned');
    if (d.effect !== 'AuditIfNotExists') {
      if (!mi) {
        w.emit('sec.policy.assign.refused', { name: one(p, '--name'), def: d.key, reason: 'identity' });
        return fail(`'${d.label}' deploys or changes resources, so the assignment needs a managed identity. Add --mi-system-assigned --location <region>, then give that identity the roles it needs.`, 'InvalidPolicyAssignmentIdentity');
      }
      if (has(p, '--mi-system-assigned') && !has(p, '--location')) return fail('A system-assigned identity needs --location for the assignment.', 'MissingArgs');
    }
    const name = one(p, '--name')!;
    const s = S(w);
    s.gc = s.gc.filter((g) => g.name !== name).concat({ name, def: d.key, os: d.os, scope });
    w.emit('sec.policy.assign', { name, def: d.key, defId: d.id, os: d.os, effect: d.effect, identity: has(p, '--mi-system-assigned') ? 'SystemAssigned' : has(p, '--mi-user-assigned') ? 'UserAssigned' : null, scope });
    return out(p, {
      name, displayName: d.label, policyDefinitionId: `/providers/Microsoft.Authorization/policyDefinitions/${d.id}`, scope, enforcementMode: 'Default',
      identity: mi ? { type: has(p, '--mi-system-assigned') ? 'SystemAssigned' : 'UserAssigned', principalId: has(p, '--mi-system-assigned') ? uuid() : undefined } : undefined, location: one(p, '--location'),
      note: d.effect === 'AuditIfNotExists' ? 'Audit only. A machine is assessed once it has a system-assigned identity and the machine configuration extension. Evaluation can take about 15 minutes in real Azure.' : undefined,
    });
  },
};

function guestAssignments(w: World, vm: ReturnType<typeof need>) {
  const exts = (vm.props.extensions ?? []) as { name: string }[];
  const hasExt = exts.some((e) => GC_EXT.includes(lc(e.name)));
  const hasId = !!vm.props.identity?.system;
  const rows = S(w).gc.filter((g) => { const d = GC_DEFS.find((x) => x.key === g.def)!; return d.baseline && d.os === vm.props.os && (g.scope === `/subscriptions/${SUB_ID}` || lc(g.scope).endsWith(`/resourcegroups/${lc(vm.rg)}`)); });
  if (!rows.length) return { reason: 'no-assignment', rows: [] as any[] };
  if (!hasId) return { reason: 'no-identity', rows: [] as any[] };
  if (!hasExt) return { reason: 'no-extension', rows: [] as any[] };
  const base = GC_DEFS.find((x) => x.key === rows[0].def)!.baseline!;
  return { reason: 'ok', rows: [{ name: base, complianceStatus: 'NonCompliant', lastComplianceStatusChecked: new Date().toISOString().slice(0, 19) + 'Z', provisioningState: 'Succeeded', vmid: vm.name, configuration: base, nonCompliantRules: vm.props.os === 'Linux' ? 7 : 11 }] };
}
const gcHint = (reason: string) => ({ 'no-assignment': 'No machine configuration policy applies to this VM. Assign the security baseline policy first.', 'no-identity': 'The VM has no system-assigned managed identity, so it can\'t be assessed. Run az vm identity assign.', 'no-extension': 'The machine configuration extension isn\'t installed on the VM. Run az vm extension set with publisher Microsoft.GuestConfiguration.' } as Record<string, string>)[reason];
const gcList: Cmd = {
  run: (p, w) => {
    req(p, [['--resource-group', '-g'], ['--vm-name', '']]);
    const vm = need(w, 'vm', rgOf(p), one(p, '--vm-name'));
    const r = guestAssignments(w, vm);
    w.emit('sec.guestconfig', { vm: vm.name, count: r.rows.length, status: r.rows[0]?.complianceStatus ?? null, reason: r.reason });
    if (!r.rows.length) return { out: `[]\n(${gcHint(r.reason)})` };
    return out(p, r.rows, r.rows.map((x) => ({ Name: x.name, Status: x.complianceStatus, Rules: x.nonCompliantRules })), ['Name', 'Status', 'Rules']);
  },
};
const gcShow: Cmd = {
  run: (p, w) => {
    req(p, [['--resource-group', '-g'], ['--vm-name', ''], ['--name', '-n']]);
    const vm = need(w, 'vm', rgOf(p), one(p, '--vm-name'));
    const r = guestAssignments(w, vm);
    const row = r.rows.find((x) => lc(x.name) === lc(one(p, '--name')));
    w.emit('sec.guestconfig', { vm: vm.name, count: row ? 1 : 0, status: row?.complianceStatus ?? null, reason: r.reason });
    if (!row) return fail(`The guest configuration assignment '${one(p, '--name')}' was not found on '${vm.name}'. ${gcHint(r.reason) ?? ''}`.trim(), 'ResourceNotFound');
    return out(p, row);
  },
};

/* ================= AKS ================= */
const AKS_SEC = ['--enable-private-cluster', '--enable-aad', '--enable-azure-rbac', '--disable-azure-rbac', '--disable-local-accounts', '--enable-local-accounts', '--enable-oidc-issuer', '--enable-workload-identity', '--disable-workload-identity'];
/** Only security flags claim aks create/update; other add-ons (monitoring…) fall through to the base command. */
const aksSecFlags = (p: Parsed) => AKS_SEC.some((f) => has(p, f)) || many(p, '--enable-addons').some((a) => a.split(',').map(lc).includes('azure-policy'));
interface AksSec { aad: boolean; rbac: boolean; noLocal: boolean; oidc: boolean; wi: boolean; priv: boolean; policy: boolean }
const aksSec = (k: { props: Record<string, any> }): AksSec => (k.props.sec ??= { aad: false, rbac: false, noLocal: false, oidc: false, wi: false, priv: false, policy: false });
function aksView(k: ReturnType<typeof need>) {
  const s = aksSec(k);
  return {
    name: k.name, location: k.location, kubernetesVersion: k.props.version, provisioningState: 'Succeeded',
    agentPoolProfiles: [{ name: 'nodepool1', count: k.props.nodes, vmSize: 'Standard_B2s' }],
    apiServerAccessProfile: { enablePrivateCluster: s.priv, privateDnsZone: s.priv ? 'system' : null },
    privateFqdn: s.priv ? `${k.name}-${hex(6)}.privatelink.${k.location}.azmk8s.io` : null,
    aadProfile: s.aad ? { managed: true, enableAzureRbac: s.rbac } : null,
    disableLocalAccounts: s.noLocal,
    oidcIssuerProfile: { enabled: s.oidc, issuerUrl: s.oidc ? `https://${k.location}.oic.prod-aks.azure.com/${SUB_ID.slice(-12)}/${hex(16)}/` : null },
    securityProfile: { workloadIdentity: { enabled: s.wi } },
    addonProfiles: { azurepolicy: { enabled: s.policy } },
  };
}
const aksEvent = (w: World, k: { rg: string; name: string; props: Record<string, any> }, at: string) => {
  const s = aksSec(k);
  w.emit('sec.aks', { rg: k.rg, name: k.name, at, private: s.priv, aad: s.aad, azureRbac: s.rbac, localAccountsDisabled: s.noLocal, oidc: s.oidc, workloadIdentity: s.wi, azurePolicy: s.policy });
};
function aksApply(p: Parsed, w: World, k: { name: string; props: Record<string, any> }, at: 'create' | 'update') {
  const s = aksSec(k);
  const refuse = (reason: string, msg: string) => { w.emit('sec.aks.refused', { name: k.name, reason, at }); return fail(msg, 'InvalidParameter'); };
  if (at === 'update' && has(p, '--enable-private-cluster')) refuse('private-at-update', `unrecognized arguments: --enable-private-cluster. A cluster is private only from the day it is created: the API server gets a private endpoint and the setting can't be switched on later. Create a new cluster with az aks create --enable-private-cluster and move the workloads.`);
  const aad = s.aad || has(p, '--enable-aad');
  if (has(p, '--enable-azure-rbac') && !aad) refuse('rbac-needs-aad', `--enable-azure-rbac needs Microsoft Entra integration. Add --enable-aad (managed) to the same command.`);
  if (has(p, '--disable-local-accounts') && !aad) refuse('local-needs-aad', `Disabling local accounts needs Microsoft Entra integration, otherwise nobody could sign in. Add --enable-aad first.`);
  const oidc = s.oidc || has(p, '--enable-oidc-issuer');
  if (has(p, '--enable-workload-identity') && !oidc) refuse('wi-needs-oidc', `Workload identity needs the OIDC issuer. Add --enable-oidc-issuer to the same command or enable it first.`);
  if (has(p, '--enable-private-cluster')) s.priv = true;
  if (has(p, '--enable-aad')) s.aad = true;
  if (has(p, '--enable-azure-rbac')) s.rbac = true;
  if (has(p, '--disable-azure-rbac')) s.rbac = false;
  if (has(p, '--disable-local-accounts')) s.noLocal = true;
  if (has(p, '--enable-local-accounts')) s.noLocal = false;
  if (has(p, '--enable-oidc-issuer')) s.oidc = true;
  if (has(p, '--enable-workload-identity')) s.wi = true;
  if (has(p, '--disable-workload-identity')) s.wi = false;
  if (many(p, '--enable-addons').some((a) => a.split(',').map(lc).includes('azure-policy'))) s.policy = true;
}
const aksCreate: Cmd = {
  when: aksSecFlags,
  run: (p, w) => {
    req(p, [['--resource-group', '-g'], ['--name', '-n']]);
    const rg = rgOf(p), name = one(p, '--name')!;
    // Check the flag rules first, so a refused create leaves no cluster behind.
    const draft = { name, rg, props: {} as Record<string, any> };
    aksApply(p, w, draft, 'create');
    const k = w.createAks({ rg, name, nodes: Number(one(p, '--node-count') ?? 3) }, 'cli');
    k.props.sec = aksSec(draft);
    aksEvent(w, k, 'create');
    return out(p, aksView(k));
  },
};
const aksUpdate: Cmd = {
  when: aksSecFlags,
  run: (p, w) => {
    req(p, [['--resource-group', '-g'], ['--name', '-n']]);
    const k = need(w, 'aks', rgOf(p), one(p, '--name'));
    w.assertWritable(k.rg, 'update cluster');
    aksApply(p, w, k, 'update');
    aksEvent(w, k, 'update');
    return out(p, aksView(k));
  },
};
const aksShow: Cmd = { run: (p, w) => { req(p, [['--resource-group', '-g'], ['--name', '-n']]); return out(p, aksView(need(w, 'aks', rgOf(p), one(p, '--name')))); } };
const aksAddons: Cmd = {
  when: (p) => many(p, '--addons').some((a) => a.split(',').map(lc).includes('azure-policy')),
  run: (p, w) => {
    req(p, [['--resource-group', '-g'], ['--name', '-n']]);
    const k = need(w, 'aks', rgOf(p), one(p, '--name'));
    w.assertWritable(k.rg, 'enable add-on');
    aksSec(k).policy = true;
    aksEvent(w, k, 'addon');
    return out(p, aksView(k));
  },
};
const aksCreds: Cmd = {
  // devsvc.ts owns plain get-credentials; only the --admin variant (static credentials) is claimed here.
  when: (p) => has(p, '--admin'),
  run: (p, w) => {
    req(p, [['--resource-group', '-g'], ['--name', '-n']]);
    const k = need(w, 'aks', rgOf(p), one(p, '--name'));
    const s = aksSec(k);
    if (has(p, '--admin') && s.noLocal) {
      w.emit('sec.aks.credentials', { name: k.name, admin: true, ok: false });
      return fail(`Getting static credential is not allowed because this cluster is set to disable local accounts.`, 'BadRequest');
    }
    w.emit('sec.aks.credentials', { name: k.name, admin: has(p, '--admin'), ok: true });
    return { out: `Merged "${k.name}${has(p, '--admin') ? '-admin' : ''}" as current context in /home/learner/.kube/config${s.aad ? '\n(Sign-in goes through Microsoft Entra. Run kubelogin convert-kubeconfig -l azurecli, then kubectl asks for your Entra token.)' : ''}` };
  },
};

/* ================= ACR ================= */
const needAcr = (w: World, name?: string) => {
  const r = w.res.find((x) => x.type === 'acr' && lc(x.name) === lc(name));
  if (!r) fail(`Container registry '${name}' was not found. Create it with az acr create.`, 'ResourceNotFound');
  return r!;
};
const acrUpdate: Cmd = {
  when: (p) => has(p, '--anonymous-pull-enabled') || has(p, '--public-network-enabled'),
  run: (p, w) => {
    req(p, [['--name', '-n']]);
    const acr = needAcr(w, one(p, '--name'));
    w.assertWritable(acr.rg, 'update container registry');
    const refuse = (reason: string, msg: string, code: string) => { w.emit('sec.acr.refused', { name: acr.name, reason, sku: acr.props.sku }); return fail(msg, code); };
    const from = acr.props.sku;
    if (has(p, '--sku')) {
      const sku = ['Basic', 'Standard', 'Premium'].find((s) => lc(s) === lc(one(p, '--sku')));
      if (!sku) refuse('sku', '--sku must be Basic, Standard or Premium.', 'InvalidSku');
      acr.props.sku = sku;
    }
    if (has(p, '--admin-enabled')) acr.props.adminUserEnabled = bl(p, '--admin-enabled');
    const sec = (acr.props.sec ??= { anonymousPull: false, publicNetwork: true });
    if (has(p, '--anonymous-pull-enabled') && bl(p, '--anonymous-pull-enabled') && acr.props.sku === 'Basic')
      refuse('anon-basic', `Anonymous pull access isn't available in the Basic tier. Move the registry to Standard or Premium first.`, 'SkuNotSupported');
    if (has(p, '--public-network-enabled') && !bl(p, '--public-network-enabled') && acr.props.sku !== 'Premium')
      refuse('public-needs-premium', `Turning off public network access needs the Premium tier, because it is paired with Private Link. Registry '${acr.name}' is ${acr.props.sku}. Upgrade with az acr update -n ${acr.name} --sku Premium.`, 'SkuNotSupported');
    if (has(p, '--anonymous-pull-enabled')) sec.anonymousPull = bl(p, '--anonymous-pull-enabled');
    if (has(p, '--public-network-enabled')) sec.publicNetwork = bl(p, '--public-network-enabled');
    w.emit('sec.acr.update', { name: acr.name, sku: acr.props.sku, anonymousPull: sec.anonymousPull, publicNetwork: sec.publicNetwork, adminUserEnabled: !!acr.props.adminUserEnabled });
    w.emit('adm.acr.update', { name: acr.name, sku: acr.props.sku, from, adminUserEnabled: !!acr.props.adminUserEnabled });
    return out(p, { name: acr.name, sku: { name: acr.props.sku, tier: acr.props.sku }, adminUserEnabled: !!acr.props.adminUserEnabled, anonymousPullEnabled: sec.anonymousPull, publicNetworkAccess: sec.publicNetwork ? 'Enabled' : 'Disabled', loginServer: acr.props.loginServer });
  },
};
const ACTIONS = ['content/read', 'content/write', 'content/delete', 'metadata/read', 'metadata/write'];
const acrToken: Cmd = {
  extra: { '-r': '--registry' },
  run: (p, w) => {
    req(p, [['--name', '-n'], ['--registry', '-r']]);
    const acr = needAcr(w, one(p, '--registry'));
    const refuse = (reason: string, msg: string) => { w.emit('sec.acr.token.refused', { registry: acr.name, reason }); return fail(msg, 'InvalidArgument'); };
    const repo = many(p, '--repository'), map = one(p, '--scope-map');
    if (!repo.length && !map) refuse('no-scope', `A token needs permissions. Use --repository <name> <actions…> or --scope-map <name>.`);
    if (repo.length && map) refuse('both', `Use either --repository or --scope-map, not both.`);
    let scope = map ?? '', actions: string[] = [];
    if (repo.length) {
      const [r, ...acts] = repo;
      actions = acts;
      if (!actions.length) refuse('no-actions', `--repository ${r} needs at least one action, for example content/read.`);
      const bad = actions.find((a) => !ACTIONS.includes(lc(a)));
      if (bad) refuse('bad-action', `'${bad}' isn't an action. Use: ${ACTIONS.join(', ')}.`);
      scope = `repositories/${r}`;
    } else actions = map === '_repositories_pull' ? ['content/read'] : [];
    w.assertWritable(acr.rg, 'create token');
    const name = one(p, '--name')!;
    w.emit('sec.acr.token', { registry: acr.name, name, scope, actions: actions.map(lc), pullOnly: actions.length > 0 && actions.every((a) => /read$/i.test(a)) });
    return out(p, {
      name, status: 'enabled', scopeMapId: `${acr.id}/scopeMaps/${map ?? `${name}-scope-map`}`,
      credentials: { username: name, passwords: [{ name: 'password1', value: hex(32) }, { name: 'password2', value: hex(32) }] },
      note: 'Save the password now: it isn\'t shown again.',
    });
  },
};

/* ================= WAF ================= */
const RS: Record<string, string[]> = { Microsoft_DefaultRuleSet: ['2.2', '2.1', '2.0', '1.2'], OWASP: ['3.2', '3.1', '3.0', '2.2.9'], Microsoft_BotManagerRuleSet: ['1.1', '1.0', '0.1'], Microsoft_HTTPDDoSRuleSet: ['1.0'] };
const rsName = (t?: string) => Object.keys(RS).find((k) => lc(k) === lc(t));
const wafKey = (kind: string, rg: string, name: string) => `${kind}/${lc(rg)}/${lc(name)}`;
const wafNeed = (w: World, kind: 'appgw' | 'afd', rg: string, name?: string): Waf => S(w).waf[wafKey(kind, rg, name ?? '')] ?? fail(`WAF policy '${name}' was not found in resource group '${rg}'. Create it with az network ${kind === 'appgw' ? 'application-gateway' : 'front-door'} waf-policy create.`, 'ResourceNotFound');
const wafView = (x: Waf) => ({
  name: x.name, resourceGroup: x.rg, sku: x.sku ? { name: x.sku } : undefined,
  policySettings: { mode: x.mode, state: x.state, requestBodyCheck: true, maxRequestBodySizeInKb: 128, fileUploadLimitInMb: 100 },
  managedRules: { managedRuleSets: x.ruleSets.map((r) => ({ ruleSetType: r.type, ruleSetVersion: r.version, ruleGroupOverrides: [] })) },
  customRules: x.rules.map((r) => ({ name: r.name, priority: r.priority, ruleType: r.ruleType, action: r.action, rateLimitThreshold: r.threshold, rateLimitDuration: r.duration, state: 'Enabled', matchConditions: r.conditions.map((c) => ({ matchVariables: [{ variableName: c.variable }], operator: c.operator, matchValues: c.values })) })),
  provisioningState: 'Succeeded',
});
function addRuleSet(w: World, x: Waf, type: string, version: string) {
  const t = rsName(type);
  if (!t) fail(`Rule set type '${type}' isn't valid. Use ${Object.keys(RS).join(', ')}.`, 'InvalidParameter');
  if (!RS[t!].includes(version)) { w.emit('sec.waf.refused', { policy: x.name, reason: 'bad-version', type: t, version }); fail(`Version '${version}' doesn't exist for ${t}. Valid versions: ${RS[t!].join(', ')}.`, 'InvalidParameter'); }
  const primary = (n: string) => n === 'OWASP' || n === 'Microsoft_DefaultRuleSet';
  x.ruleSets = x.ruleSets.filter((r) => (primary(t!) ? !primary(r.type) : r.type !== t)).concat({ type: t!, version });
  w.emit('sec.waf.ruleset', { policy: x.name, kind: x.kind, type: t, version, sets: x.ruleSets.map((r) => `${r.type} ${r.version}`) });
}
const wafCreate = (kind: 'appgw' | 'afd'): Cmd => ({
  run: (p, w) => {
    req(p, [['--name', '-n'], ['--resource-group', '-g']]);
    const rg = w.needRg(rgOf(p)).name, name = one(p, '--name')!;
    const key = wafKey(kind, rg, name);
    if (S(w).waf[key]) fail(`The WAF policy '${name}' already exists.`, 'Conflict');
    w.assertWritable(rg, 'create WAF policy');
    let sku: string | undefined;
    if (kind === 'afd') {
      sku = ['Classic_AzureFrontDoor', 'Standard_AzureFrontDoor', 'Premium_AzureFrontDoor'].find((s) => lc(s) === lc(one(p, '--sku') ?? 'Classic_AzureFrontDoor'));
      if (!sku) fail(`--sku must be Classic_AzureFrontDoor, Standard_AzureFrontDoor or Premium_AzureFrontDoor.`, 'InvalidParameter');
    }
    const mode = ['Detection', 'Prevention'].find((m) => lc(m) === lc(one(p, '--mode') ?? 'Detection'));
    if (!mode) fail(`--mode must be Detection or Prevention.`, 'InvalidParameter');
    const x: Waf = { kind, name, rg, sku, mode: mode!, state: 'Enabled', ruleSets: [], rules: [] };
    if (kind === 'appgw') addRuleSet(w, x, one(p, '--type') ?? 'Microsoft_DefaultRuleSet', one(p, '--version') ?? '2.1');
    S(w).waf[key] = x;
    w.emit('sec.waf.policy', { policy: name, kind, sku: sku ?? null, mode: x.mode, state: x.state, sets: x.ruleSets.map((r) => `${r.type} ${r.version}`) });
    return out(p, wafView(x));
  },
});
const wafShow: Cmd = { run: (p, w) => { req(p, [['--name', '-n'], ['--resource-group', '-g']]); return out(p, wafView(wafNeed(w, 'appgw', rgOf(p), one(p, '--name')))); } };
const wafSetting: Cmd = {
  run: (p, w) => {
    req(p, [['--policy-name', ''], ['--resource-group', '-g']]);
    const x = wafNeed(w, 'appgw', rgOf(p), one(p, '--policy-name'));
    if (has(p, '--mode')) {
      const m = ['Detection', 'Prevention'].find((v) => lc(v) === lc(one(p, '--mode')));
      if (!m) fail(`--mode must be Detection or Prevention.`, 'InvalidParameter');
      x.mode = m!;
    }
    if (has(p, '--state')) {
      const s = ['Enabled', 'Disabled'].find((v) => lc(v) === lc(one(p, '--state')));
      if (!s) fail(`--state must be Enabled or Disabled.`, 'InvalidParameter');
      x.state = s!;
    }
    w.emit('sec.waf.setting', { policy: x.name, mode: x.mode, state: x.state });
    return out(p, wafView(x).policySettings);
  },
};
const wafRuleSetAdd = (kind: 'appgw' | 'afd'): Cmd => ({
  run: (p, w) => {
    req(p, [['--policy-name', ''], ['--resource-group', '-g'], ['--type', ''], ['--version', '']]);
    const x = wafNeed(w, kind, rgOf(p), one(p, '--policy-name'));
    if (x.kind === 'afd' && x.sku !== 'Premium_AzureFrontDoor') {
      w.emit('sec.waf.refused', { policy: x.name, reason: 'afd-sku', sku: x.sku });
      return fail(`Managed rule sets need the Premium_AzureFrontDoor SKU. Policy '${x.name}' is ${x.sku}, which supports custom rules only. Create the policy with --sku Premium_AzureFrontDoor.`, 'BadRequest');
    }
    addRuleSet(w, x, one(p, '--type')!, one(p, '--version')!);
    return out(p, wafView(x).managedRules);
  },
});
const MATCHVARS = ['RemoteAddr', 'RequestMethod', 'QueryString', 'PostArgs', 'RequestUri', 'RequestHeaders', 'RequestBody', 'RequestCookies'];
const wafCustomRule: Cmd = {
  run: (p, w) => {
    req(p, [['--policy-name', ''], ['--resource-group', '-g'], ['--name', '-n'], ['--priority', ''], ['--rule-type', ''], ['--action', '']]);
    const x = wafNeed(w, 'appgw', rgOf(p), one(p, '--policy-name'));
    const refuse = (reason: string, msg: string) => { w.emit('sec.waf.refused', { policy: x.name, reason }); return fail(msg, 'InvalidParameter'); };
    const type = ['MatchRule', 'RateLimitRule'].find((t) => lc(t) === lc(one(p, '--rule-type')));
    if (!type) refuse('rule-type', `--rule-type must be MatchRule or RateLimitRule.`);
    const action = ['Allow', 'Block', 'Log', 'JSChallenge'].find((a) => lc(a) === lc(one(p, '--action')));
    if (!action) refuse('action', `--action must be Allow, Block, Log or JSChallenge.`);
    const priority = Number(one(p, '--priority'));
    if (!(priority >= 1 && priority <= 100)) refuse('priority', `--priority must be between 1 and 100. Lower numbers run first.`);
    const name = one(p, '--name')!;
    if (!/^[A-Za-z][A-Za-z0-9]{0,127}$/.test(name)) refuse('name', `A custom rule name must start with a letter and use letters and numbers only (no hyphens).`);
    if (x.rules.some((r) => r.priority === priority)) refuse('priority-dup', `Priority ${priority} is already used by rule '${x.rules.find((r) => r.priority === priority)!.name}'. Each custom rule needs its own priority.`);
    if (x.rules.some((r) => lc(r.name) === lc(name))) refuse('dup', `A custom rule named '${name}' already exists in this policy.`);
    let threshold: number | undefined, duration: string | undefined;
    if (type === 'RateLimitRule') {
      if (action === 'Allow') refuse('rate-allow', `A rate limit rule can Block, Log or JSChallenge, but not Allow. Allowing traffic over a limit would defeat the rule.`);
      threshold = Number(one(p, '--rate-limit-threshold'));
      if (!(threshold >= 1)) refuse('threshold', `A RateLimitRule needs --rate-limit-threshold (1 or more requests) and optionally --rate-limit-duration OneMin or FiveMins.`);
      duration = ['OneMin', 'FiveMins'].find((d) => lc(d) === lc(one(p, '--rate-limit-duration') ?? 'OneMin'));
      if (!duration) refuse('duration', `--rate-limit-duration must be OneMin or FiveMins.`);
    }
    x.rules.push({ name, priority, ruleType: type!, action: action!, threshold, duration, conditions: [] });
    w.emit('sec.waf.rule', { policy: x.name, name, priority, ruleType: type, action, threshold: threshold ?? null, duration: duration ?? null });
    return out(p, wafView(x).customRules.find((r) => r.name === name));
  },
};
const wafCondition: Cmd = {
  run: (p, w) => {
    req(p, [['--policy-name', ''], ['--resource-group', '-g'], ['--name', '-n'], ['--match-variables', ''], ['--operator', ''], ['--values', '']]);
    const x = wafNeed(w, 'appgw', rgOf(p), one(p, '--policy-name'));
    const r = x.rules.find((q) => lc(q.name) === lc(one(p, '--name')));
    if (!r) return fail(`Custom rule '${one(p, '--name')}' was not found in policy '${x.name}'. Create it with custom-rule create.`, 'ResourceNotFound');
    const variable = one(p, '--match-variables')!.split(/[ ,]/)[0].split('.')[0];
    const mv = MATCHVARS.find((m) => lc(m) === lc(variable));
    if (!mv) return fail(`'${variable}' isn't a match variable. Use one of: ${MATCHVARS.join(', ')}.`, 'InvalidParameter');
    r.conditions.push({ variable: mv, operator: one(p, '--operator')!, values: many(p, '--values') });
    w.emit('sec.waf.condition', { policy: x.name, rule: r.name, variable: mv, operator: one(p, '--operator'), values: many(p, '--values') });
    return out(p, wafView(x).customRules.find((q) => q.name === r.name));
  },
};
const wafRuleList: Cmd = {
  run: (p, w) => {
    req(p, [['--policy-name', ''], ['--resource-group', '-g']]);
    const x = wafNeed(w, 'appgw', rgOf(p), one(p, '--policy-name'));
    return out(p, wafView(x).customRules, x.rules.map((r) => ({ Name: r.name, Priority: r.priority, Type: r.ruleType, Action: r.action })), ['Name', 'Priority', 'Type', 'Action']);
  },
};

/* ================= API Management ================= */
const APIM_SKUS = ['Consumption', 'Developer', 'Basic', 'Standard', 'Premium', 'BasicV2', 'StandardV2', 'PremiumV2'];
const apimNeed = (w: World, name?: string): Apim => S(w).apim[lc(name)] ?? fail(`The API Management service '${name}' was not found. Create it with az apim create.`, 'ResourceNotFound');
const apimCreate: Cmd = {
  run: (p, w) => {
    req(p, [['--name', '-n'], ['--resource-group', '-g'], ['--publisher-email', ''], ['--publisher-name', '']]);
    const rg = w.needRg(rgOf(p)), name = one(p, '--name')!;
    if (!/^[a-zA-Z][a-zA-Z0-9-]{0,48}[a-zA-Z0-9]$/.test(name)) fail(`The service name '${name}' is invalid. Use 2 to 50 letters, numbers and hyphens, starting with a letter.`, 'ValidationError');
    if (S(w).apim[lc(name)]) { w.emit('sec.apim.refused', { name, reason: 'name-taken' }); fail(`The service name '${name}' is already taken. API Management names are global because they become https://${lc(name)}.azure-api.net.`, 'ServiceAlreadyExists'); }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(one(p, '--publisher-email')!)) fail(`--publisher-email must be a valid email address.`, 'ValidationError');
    const sku = APIM_SKUS.find((s) => lc(s) === lc(one(p, '--sku-name') ?? 'Developer'));
    if (!sku) fail(`--sku-name must be one of: ${APIM_SKUS.join(', ')}.`, 'InvalidParameter');
    w.assertWritable(rg.name, 'create API Management');
    const a: Apim = { name, rg: rg.name, sku: sku!, location: one(p, '--location') ? w.checkLocation(one(p, '--location')!) : rg.location, apis: {} };
    S(w).apim[lc(name)] = a;
    w.emit('sec.apim.create', { name, rg: rg.name, sku: a.sku });
    return out(p, {
      name, resourceGroup: rg.name, location: a.location, sku: { name: a.sku, capacity: a.sku === 'Consumption' ? 0 : Number(one(p, '--sku-capacity') ?? 1) },
      gatewayUrl: `https://${lc(name)}.azure-api.net`, publisherEmail: one(p, '--publisher-email'), publisherName: one(p, '--publisher-name'), provisioningState: 'Succeeded',
      note: ['Developer', 'Basic', 'Standard', 'Premium'].includes(a.sku) ? 'Simulated: a real classic-tier service takes 30 to 45 minutes to create. Consumption and the v2 tiers are much faster.' : undefined,
    });
  },
};
const apimImport: Cmd = {
  run: (p, w) => {
    req(p, [['--resource-group', '-g'], ['--service-name', ''], ['--path', '']]);
    const a = apimNeed(w, one(p, '--service-name'));
    const refuse = (reason: string, msg: string) => { w.emit('sec.apim.refused', { name: a.name, reason }); return fail(msg, 'ValidationError'); };
    const fmt = ['OpenApi', 'OpenApiJson', 'Swagger', 'Wsdl', 'Wadl', 'GraphQL'].find((f) => lc(f) === lc(one(p, '--specification-format') ?? 'OpenApi'));
    if (!fmt) refuse('format', `--specification-format must be OpenApi, OpenApiJson, Swagger, Wsdl, Wadl or GraphQL.`);
    if (!has(p, '--specification-url') && !has(p, '--specification-path')) refuse('no-spec', `Give the API definition with --specification-url or --specification-path.`);
    const path = one(p, '--path')!;
    if (/^\//.test(path) || /\s/.test(path)) refuse('path', `--path is the URL suffix without a leading slash or spaces, for example openai.`);
    const id = one(p, '--api-id') ?? path;
    if (a.apis[lc(id)]) refuse('dup', `An API with id '${id}' already exists on '${a.name}'.`);
    a.apis[lc(id)] = { id, path, display: one(p, '--display-name') ?? id };
    w.emit('sec.apim.api', { service: a.name, api: id, path, format: fmt });
    return out(p, { id: `/subscriptions/${SUB_ID}/resourceGroups/${a.rg}/providers/Microsoft.ApiManagement/service/${a.name}/apis/${id}`, name: id, displayName: a.apis[lc(id)].display, path, protocols: ['https'], subscriptionRequired: true, serviceUrl: one(p, '--service-url') ?? null });
  },
};
const AI_TOKEN = ['llm-token-limit', 'azure-openai-token-limit'];
const AI_METRIC = ['llm-emit-token-metric', 'azure-openai-emit-token-metric'];
const apimRest: Cmd = {
  when: (p) => /microsoft\.apimanagement\/service\//i.test(one(p, '--uri', '--url') ?? ''),
  run: (p, w) => {
    const uri = one(p, '--uri', '--url')!;
    const method = lc(one(p, '--method', '-m') ?? 'get');
    const m = /\/service\/([^/]+)(?:\/apis\/([^/]+))?\/policies\/policy/i.exec(uri);
    if (!m) return fail(`This practice shell understands az rest only for API Management policies: .../providers/Microsoft.ApiManagement/service/<name>/apis/<api>/policies/policy.`, 'NotSupported');
    const a = apimNeed(w, m[1]);
    const api = m[2] ? a.apis[lc(m[2])] ?? fail(`The API '${m[2]}' was not found on '${a.name}'. Import it with az apim api import.`, 'ResourceNotFound') : undefined;
    const holder = api ?? a;
    if (method === 'get') {
      if (!holder.policy) return fail(`The policy was not found at this scope.`, 'ResourceNotFound');
      return out(p, { name: 'policy', properties: { format: 'rawxml', value: holder.policy } });
    }
    if (method !== 'put') return fail(`This practice shell supports --method get and put for APIM policies.`, 'NotSupported');
    let body: any;
    try { body = JSON.parse(many(p, '--body').join(' ')); } catch { return fail(`--body must be JSON like {"properties":{"format":"rawxml","value":"<policies>…</policies>"}}.`, 'BadRequest'); }
    const xml: string = body?.properties?.value ?? '';
    const bad = (reason: string, msg: string) => { w.emit('sec.apim.policy.refused', { service: a.name, api: api?.id ?? null, reason }); return fail(msg, 'ValidationError'); };
    if (!/<policies>[\s\S]*<\/policies>/.test(xml) || !/<inbound>[\s\S]*<\/inbound>/.test(xml)) bad('shape', `The policy document must be <policies> with an <inbound> section.`);
    const used = Array.from(xml.matchAll(/<([a-z][a-z0-9-]*)[\s>/]/g)).map((x) => x[1]);
    const tok = AI_TOKEN.find((n) => used.includes(n)), met = AI_METRIC.find((n) => used.includes(n));
    if ((tok || met) && a.sku === 'Consumption') bad('consumption', `The policy '${tok ?? met}' isn't supported in the Consumption tier of API Management. Use Developer, a classic tier or a v2 tier.`);
    if (tok && !/counter-key=/.test(xml)) bad('counter-key', `'${tok}' needs counter-key, for example counter-key="@(context.Subscription.Id)".`);
    if (tok && !/tokens-per-minute=|token-quota=/.test(xml)) bad('no-limit', `'${tok}' needs tokens-per-minute, a token-quota with token-quota-period, or both.`);
    holder.policy = xml;
    const tpm = Number(/tokens-per-minute="(\d+)"/.exec(xml)?.[1] ?? 0) || null;
    w.emit('sec.apim.policy', { service: a.name, api: api?.id ?? null, scope: api ? 'api' : 'global', tokenLimit: !!tok, tokensPerMinute: tpm, estimatePrompt: /estimate-prompt-tokens="true"/.test(xml), tokenMetric: !!met, contentSafety: used.includes('llm-content-safety'), semanticCache: used.some((n) => /semantic-cache/.test(n)), managedIdentity: used.includes('authentication-managed-identity'), policies: Array.from(new Set(used.filter((n) => /llm-|openai|authentication|rate-limit|cache/.test(n)))) });
    return out(p, { name: 'policy', type: 'Microsoft.ApiManagement/service/apis/policies', properties: { format: 'rawxml', value: xml } });
  },
};

/* ================= table ================= */
const T: Record<string, Cmd | ((p: Parsed, w: World) => AdminOut)> = {
  'vm create': vmCreate,
  'vm update': vmUpdate,
  'vm identity assign': identityAssign,
  'vm identity show': identityShow,
  'vm extension set': extSet,
  'policy assignment create': policyAssign,
  'guestconfig guest-assignment list': gcList,
  'guestconfig guest-assignment show': gcShow,
  'aks create': aksCreate,
  'aks update': aksUpdate,
  'aks show': aksShow,
  'aks enable-addons': aksAddons,
  'aks get-credentials': aksCreds,
  'acr update': acrUpdate,
  'acr token create': acrToken,
  'network application-gateway waf-policy create': wafCreate('appgw'),
  'network application-gateway waf-policy show': wafShow,
  'network application-gateway waf-policy policy-setting update': wafSetting,
  'network application-gateway waf-policy managed-rule rule-set add': wafRuleSetAdd('appgw'),
  'network application-gateway waf-policy custom-rule create': wafCustomRule,
  'network application-gateway waf-policy custom-rule match-condition add': wafCondition,
  'network application-gateway waf-policy custom-rule list': wafRuleList,
  'network front-door waf-policy create': wafCreate('afd'),
  'network front-door waf-policy managed-rules add': wafRuleSetAdd('afd'),
  'apim create': apimCreate,
  'apim api import': apimImport,
  rest: apimRest,
};

export function az(tokens: string[], w: World): AdminOut | null { return run(T, tokens, w); }
export function shell(_tokens: string[], _w: World): AdminOut | null { return null; }
// Paths that only refine a base command (it already completes them) are left out.
export const COMPLETIONS: string[] = Object.keys(T).filter((k) => !['vm create', 'vm update', 'policy assignment create', 'aks create', 'aks update', 'acr update', 'rest'].includes(k)).map((k) => `az ${k}`);
