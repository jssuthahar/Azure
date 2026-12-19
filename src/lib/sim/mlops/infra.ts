/**
 * AI-300 "infra" Cloud Shell commands (EDUCATION ONLY). Owned paths:
 *   az ml workspace | datastore | compute | data | environment | component | registry
 *   az deployment group create | what-if   (only for infra-ml-workspace.bicep)
 *   gh / git                               (only for the ML repo churn-mlops)
 *   python infra_*.py, cat infra-* files
 * Everything else returns null so other exams keep working.
 *
 * State lives in one scratch object per simulated world (adm(w).mloInfra).
 * Nothing calls Azure. Output is simplified from Azure CLI v2 (`ml` extension).
 * Limits that matter here (quota, name lengths) are teaching examples for the
 * practice subscription, not promises about your real subscription.
 */
import type { World } from '../world';
import { SimError, SUB_ID, run, one, many, has, req, json, uuid, adm, out as fmt, type AdminOut, type Parsed, type Handler, type Cmd } from '../admin/kit';

const TENANT_ID = '11111111-2222-4333-8444-555555555555';
const ORG = 'contoso';
const REPO = 'churn-mlops';
const WS_ARM = 'Microsoft.MachineLearningServices/workspaces';

/* ------------------------------------------------------------------ */
/* files the learner can read and pass to commands                     */
/* ------------------------------------------------------------------ */
const FILES: Record<string, string> = {
  'infra-datastore-blob.yml': `$schema: https://azuremlschemas.azureedge.net/latest/azureBlob.schema.json
name: churn_blob
type: azure_blob
description: Churn training data (identity-based access)
account_name: stchurnprod01
container_name: training-data
# no credentials block: the datastore uses Microsoft Entra identity`,
  'infra-datastore-adls.yml': `$schema: https://azuremlschemas.azureedge.net/latest/azureDataLakeGen2.schema.json
name: churn_adls
type: azure_data_lake_gen2
description: Raw churn events in the data lake (identity-based access)
account_name: stchurnlake01
filesystem: raw`,
  'infra-datastore-files.yml': `$schema: https://azuremlschemas.azureedge.net/latest/azureFile.schema.json
name: churn_files
type: azure_file
description: Shared reports (credential-based access)
account_name: stchurnprod01
file_share_name: reports
credentials:
  account_key: <storage-account-key>`,
  'infra-compute-aks.yml': `$schema: https://azuremlschemas.azureedge.net/latest/kubernetesCompute.schema.json
name: aks-ml-prod
type: kubernetes
resource_id: /subscriptions/${SUB_ID}/resourceGroups/rg-mlops-prod/providers/Microsoft.ContainerService/managedClusters/aks-contoso-ml
identity:
  type: system_assigned
namespace: ml-prod`,
  'infra-conda.yml': `name: churn-train
channels:
  - conda-forge
dependencies:
  - python=3.10
  - pip
  - pip:
      - mlflow==2.14.3
      - azureml-mlflow
      - scikit-learn==1.5.1
      - pandas==2.2.2`,
  'infra-component-prep.yml': `$schema: https://azuremlschemas.azureedge.net/latest/commandComponent.schema.json
type: command
name: prep_churn_data
display_name: Prepare churn data
version: 1
inputs:
  raw_data:
    type: uri_folder
outputs:
  clean_data:
    type: uri_folder
code: ./src
environment: azureml:churn-train-env@latest
command: >-
  python prep.py --raw \${{inputs.raw_data}} --out \${{outputs.clean_data}}`,
  'infra-component-prep-registry.yml': `$schema: https://azuremlschemas.azureedge.net/latest/commandComponent.schema.json
type: command
name: prep_churn_data
display_name: Prepare churn data
version: 1
inputs:
  raw_data:
    type: uri_folder
outputs:
  clean_data:
    type: uri_folder
code: ./src
environment: azureml://registries/reg-contoso-ml/environments/churn-train-env/versions/1
command: >-
  python prep.py --raw \${{inputs.raw_data}} --out \${{outputs.clean_data}}`,
  'infra-registry.yml': `name: reg-contoso-ml
tags:
  description: Shared ML assets for Contoso teams
location: westeurope
replication_locations:
  - location: westeurope
  - location: eastus`,
  'infra-workspace-managed-vnet.yml': `$schema: https://azuremlschemas.azureedge.net/latest/workspace.schema.json
name: mlw-churn-iso
location: westeurope
display_name: Churn workspace (network isolated)
description: Private workspace for the churn team
public_network_access: disabled
managed_network:
  isolation_mode: allow_only_approved_outbound
  outbound_rules:
    - name: allow-pypi
      type: fqdn
      destination: pypi.org`,
  'infra-ml-workspace.bicep': `@description('Name of the Azure Machine Learning workspace')
param workspaceName string
param location string = resourceGroup().location
@allowed([ 'Enabled', 'Disabled' ])
param publicNetworkAccess string = 'Enabled'

var suffix = uniqueString(resourceGroup().id)

resource st 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'st\${suffix}'
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: { allowBlobPublicAccess: false, minimumTlsVersion: 'TLS1_2' }
}

resource kv 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: 'kv\${take(suffix, 20)}'
  location: location
  properties: {
    tenantId: tenant().tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true
  }
}

resource log 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: 'log-\${workspaceName}'
  location: location
  properties: { sku: { name: 'PerGB2018' } }
}

resource appi 'Microsoft.Insights/components@2020-02-02' = {
  name: 'appi-\${workspaceName}'
  location: location
  kind: 'web'
  properties: { Application_Type: 'web', WorkspaceResourceId: log.id }
}

resource mlw 'Microsoft.MachineLearningServices/workspaces@2024-04-01' = {
  name: workspaceName
  location: location
  identity: { type: 'SystemAssigned' }
  sku: { name: 'Basic', tier: 'Basic' }
  properties: {
    friendlyName: workspaceName
    storageAccount: st.id
    keyVault: kv.id
    applicationInsights: appi.id
    publicNetworkAccess: publicNetworkAccess
  }
}

output workspaceId string = mlw.id`,
  'infra-deploy-ml-v1.yml': `name: Deploy ML infrastructure (first draft)
on: [push]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: azure/login@v1
        with:
          creds: \${{ secrets.AZURE_CREDENTIALS }}   # service principal JSON, never expires until it does
      - run: az deployment group create -g rg-mlops-prod -f infra/main.bicep -p workspaceName=mlw-churn-prod`,
  'infra-deploy-ml.yml': `name: Deploy ML infrastructure
on:
  push:
    branches: [main]
    paths: ['infra/**']
  workflow_dispatch:
permissions:
  id-token: write      # lets the job ask GitHub for an OIDC token
  contents: read
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production        # required reviewers live here
    steps:
      - uses: actions/checkout@v4
      - uses: azure/login@v2
        with:
          client-id: \${{ secrets.AZURE_CLIENT_ID }}
          tenant-id: \${{ secrets.AZURE_TENANT_ID }}
          subscription-id: \${{ secrets.AZURE_SUBSCRIPTION_ID }}
      - run: az deployment group create -g rg-mlops-prod -f infra/main.bicep -p workspaceName=mlw-churn-prod`,
};

const SCRIPTS: Record<string, string> = {
  'infra_rbac.py': `# infra_rbac.py: practice helper around "az role assignment" for an Azure ML workspace
# usage: python infra_rbac.py list | assign --user U --role R --scope workspace|storage|resource-group | check --user U --action A`,
  'infra_datastore_check.py': `# infra_datastore_check.py: can this person read data through a datastore?
# usage: python infra_datastore_check.py --datastore churn_blob [--as ravi@contoso.com]`,
  'infra_workflow_check.py': `# infra_workflow_check.py: lint a GitHub Actions workflow that deploys Azure ML
# usage: python infra_workflow_check.py infra-deploy-ml-v1.yml`,
  'infra_repo_check.py': `# infra_repo_check.py: audit a machine learning repo for Git hygiene
# usage: python infra_repo_check.py --repo before|after`,
  'infra_network_check.py': `# infra_network_check.py: read the network posture of a workspace
# usage: python infra_network_check.py --workspace mlw-churn-iso`,
};

/* ------------------------------------------------------------------ */
/* state                                                               */
/* ------------------------------------------------------------------ */
interface Rule { name: string; type: string; destination: string }
interface Ws { name: string; rg: string; location: string; display: string; desc: string; storage: string; kv: string; appi: string; principal: string; pna: 'Enabled' | 'Disabled'; isolation: string; provisioned: boolean; rules: Rule[]; via: string }
interface Ds { ws: string; name: string; type: string; account: string; container: string; mode: 'identity' | 'credential'; desc: string }
interface Cp { ws: string; name: string; type: 'amlcompute' | 'computeinstance' | 'kubernetes'; size: string; min: number; max: number; idle: number; tier: string; identity: string; publicIp: boolean; state: string; attached: boolean }
interface Da { scope: string; name: string; version: string; type: string; path: string; archived: boolean }
interface Ev { scope: string; name: string; version: string; image: string; conda: boolean }
interface Co { scope: string; name: string; version: string; env: string }
interface Reg { name: string; rg: string; regions: string[] }
interface Ra { user: string; role: string; scope: string }
interface RepoState { secrets: string[]; branch: string; staged: boolean; commits: { branch: string; msg: string }[]; pushed: string[]; prs: { n: number; title: string; head: string; merged: boolean }[]; runs: { id: number; event: string; conclusion: string; note: string }[]; onMain: boolean }
interface Store { ws: Ws[]; ds: Ds[]; cp: Cp[]; da: Da[]; ev: Ev[]; co: Co[]; reg: Reg[]; ra: Ra[]; repo: RepoState | null }

const store = (w: World): Store => (adm(w).mloInfra ??= { ws: [], ds: [], cp: [], da: [], ev: [], co: [], reg: [], ra: [{ user: 'meera@contoso.com', role: 'Owner', scope: 'resource-group' }, { user: 'meera@contoso.com', role: 'Storage Blob Data Contributor', scope: 'storage' }], repo: null } as Store);
const wsId = (x: { rg: string; name: string }) => `/subscriptions/${SUB_ID}/resourceGroups/${x.rg}/providers/${WS_ARM}/workspaces/${x.name}`;
const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const y = (t: string, key: string) => { const m = new RegExp(`^\\s*(?:- )?${key}:\\s*(.+?)\\s*$`, 'm').exec(t); return m ? m[1].replace(/^['"]|['"]$/g, '') : undefined; };
const EX = { '-w': '--workspace-name', '-v': '--version' };
const C = (fn: Handler, extra: Record<string, string> = {}): Cmd => ({ run: fn, extra: { ...EX, ...extra } });
const fileOf = (p: Parsed) => { const f = one(p, '--file'); return f ? f.replace(/^\.\//, '') : undefined; };
const readFile = (f: string) => { const t = FILES[f]; if (!t) throw new SimError(`Cannot find file '${f}'. Files you can use here: ${Object.keys(FILES).filter((k) => k.endsWith('.yml')).join(', ')}`, 'FileNotFoundError'); return t; };
const nf = (what: string, name: string, where: string) => new SimError(`The ${what} '${name}' was not found in ${where}.`, 'ResourceNotFound');

function wsOf(p: Parsed, w: World): Ws {
  req(p, [['--workspace-name', '-w'], ['--resource-group', '-g']]);
  const rg = w.needRg(one(p, '--resource-group')!);
  const name = one(p, '--workspace-name')!;
  const x = store(w).ws.find((k) => k.rg === rg.name && k.name.toLowerCase() === name.toLowerCase());
  if (!x) throw new SimError(`The Resource '${WS_ARM}/${name}' under resource group '${rg.name}' was not found.`, 'ResourceNotFound');
  return x;
}
interface Scope { key: string; label: string; ws?: Ws; reg?: Reg }
function scopeOf(p: Parsed, w: World): Scope {
  const rn = one(p, '--registry-name');
  if (rn) {
    const r = store(w).reg.find((x) => x.name.toLowerCase() === rn.toLowerCase());
    if (!r) throw new SimError(`The registry '${rn}' was not found. Create it first with: az ml registry create -f infra-registry.yml -g rg-mlops-prod`, 'ResourceNotFound');
    return { key: `reg:${r.name}`, label: `registry '${r.name}'`, reg: r };
  }
  const x = wsOf(p, w);
  return { key: `ws:${x.name}`, label: `workspace '${x.name}'`, ws: x };
}
const nextVersion = (existing: string[]) => String(Math.max(0, ...existing.map((v) => Number(v) || 0)) + 1);

/* ------------------------------------------------------------------ */
/* workspaces                                                          */
/* ------------------------------------------------------------------ */
function createWs(w: World, o: { name: string; rg: string; location: string; via: string; display?: string; desc?: string; pna?: 'Enabled' | 'Disabled'; isolation?: string; rules?: Rule[] }): { ws: Ws; existed: boolean } {
  const s = store(w);
  const had = s.ws.find((x) => x.rg === o.rg && x.name.toLowerCase() === o.name.toLowerCase());
  if (had) return { ws: had, existed: true };
  const c = clean(o.name).slice(0, 14);
  const ws: Ws = { name: o.name, rg: o.rg, location: o.location, display: o.display ?? o.name, desc: o.desc ?? '', storage: `st${c}${uuid().slice(0, 6).replace(/-/g, '')}`, kv: `kv${c}${uuid().slice(0, 6).replace(/-/g, '')}`, appi: `appi-${o.name}`, principal: uuid(), pna: o.pna ?? 'Enabled', isolation: o.isolation ?? 'disabled', provisioned: false, rules: o.rules ?? [], via: o.via };
  s.ws.push(ws);
  for (const [n, t, ct] of [['workspaceblobstore', 'azure_blob', 'azureml-blobstore-' + uuid().slice(0, 8)], ['workspacefilestore', 'azure_file', 'azureml-filestore-' + uuid().slice(0, 8)]]) s.ds.push({ ws: ws.name, name: n, type: t, account: ws.storage, container: ct, mode: 'credential', desc: 'Default datastore created with the workspace' });
  w.emit('mlo.infra.workspace', { name: ws.name, rg: ws.rg, via: o.via, pna: ws.pna, isolation: ws.isolation });
  return { ws, existed: false };
}
const wsJson = (x: Ws) => ({
  name: x.name, id: wsId(x), location: x.location, resource_group: x.rg, display_name: x.display, description: x.desc,
  storage_account: `/subscriptions/${SUB_ID}/resourceGroups/${x.rg}/providers/Microsoft.Storage/storageAccounts/${x.storage}`,
  key_vault: `/subscriptions/${SUB_ID}/resourceGroups/${x.rg}/providers/Microsoft.KeyVault/vaults/${x.kv}`,
  application_insights: `/subscriptions/${SUB_ID}/resourceGroups/${x.rg}/providers/Microsoft.Insights/components/${x.appi}`,
  container_registry: null,
  public_network_access: x.pna,
  identity: { type: 'system_assigned', principal_id: x.principal, tenant_id: TENANT_ID },
  managed_network: { isolation_mode: x.isolation, status: x.isolation === 'disabled' ? null : x.provisioned ? 'Active' : 'Inactive', outbound_rules: x.rules.map((r) => ({ name: r.name, type: r.type, destination: r.destination })) },
  mlflow_tracking_uri: `azureml://${x.location}.api.azureml.ms/mlflow/v1.0${wsId(x)}`,
});
const findWsByName = (w: World, name: string | undefined) => { const s = store(w); return name ? s.ws.find((x) => x.name.toLowerCase() === name.toLowerCase()) : s.ws.length === 1 ? s.ws[0] : undefined; };

/* ------------------------------------------------------------------ */
/* az commands                                                         */
/* ------------------------------------------------------------------ */
const SIZES: Record<string, number> = { Standard_DS2_v2: 2, Standard_DS3_v2: 4, Standard_DS11_v2: 2, Standard_D4s_v3: 4, Standard_NC6s_v3: 6, Standard_NC24ads_A100_v4: 24 };
const ASSET_TYPES = ['uri_file', 'uri_folder', 'mltable'];

const AZ: Record<string, Cmd | Handler> = {
  /* ---------- workspace ---------- */
  'ml workspace create': C((p, w) => {
    const file = fileOf(p);
    const text = file ? readFile(file) : '';
    const name = one(p, '--name') ?? y(text, 'name');
    if (!name) throw new SimError('the following arguments are required: --name/-n (or a --file with a name)', 'MissingArgs');
    req(p, [['--resource-group', '-g']]);
    const rg = w.needRg(one(p, '--resource-group')!);
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,32}$/.test(name)) throw new SimError(`Workspace name '${name}' is invalid. Use 3-33 letters, numbers, hyphens or underscores, starting with a letter or number.`, 'InvalidWorkspaceName');
    const pna = (one(p, '--public-network-access') ?? y(text, 'public_network_access') ?? 'enabled').toLowerCase() === 'disabled' ? 'Disabled' : 'Enabled';
    const rules: Rule[] = [...text.matchAll(/- name:\s*(\S+)\s*\n\s*type:\s*(\S+)\s*\n\s*destination:\s*(\S+)/g)].map((m) => ({ name: m[1], type: m[2], destination: m[3] }));
    const { ws, existed } = createWs(w, { name, rg: rg.name, location: one(p, '--location') ?? y(text, 'location') ?? rg.location, via: 'cli', display: one(p, '--display-name') ?? y(text, 'display_name'), desc: one(p, '--description') ?? y(text, 'description'), pna, isolation: y(text, 'isolation_mode') ?? 'disabled', rules });
    return { out: (existed ? '' : `Creating the workspace with its storage account, key vault and Application Insights...\n`) + json(wsJson(ws)) };
  }),
  'ml workspace show': C((p, w) => {
    req(p, [['--name', '-n'], ['--resource-group', '-g']]);
    const rg = w.needRg(one(p, '--resource-group')!);
    const x = store(w).ws.find((k) => k.rg === rg.name && k.name.toLowerCase() === one(p, '--name')!.toLowerCase());
    if (!x) throw new SimError(`The Resource '${WS_ARM}/${one(p, '--name')}' under resource group '${rg.name}' was not found.`, 'ResourceNotFound');
    w.emit('mlo.infra.ws.show', { name: x.name, identity: 'system_assigned', pna: x.pna, via: x.via });
    return { out: json(wsJson(x)) };
  }),
  'ml workspace list': C((p, w) => {
    req(p, [['--resource-group', '-g']]);
    const rg = w.needRg(one(p, '--resource-group')!);
    const rows = store(w).ws.filter((x) => x.rg === rg.name).map((x) => ({ name: x.name, location: x.location, resource_group: x.rg, public_network_access: x.pna }));
    return fmt(p, rows, rows, ['name', 'location', 'resource_group', 'public_network_access']);
  }),
  'ml workspace update': C((p, w) => {
    req(p, [['--name', '-n'], ['--resource-group', '-g']]);
    const rg = w.needRg(one(p, '--resource-group')!);
    const x = store(w).ws.find((k) => k.rg === rg.name && k.name.toLowerCase() === one(p, '--name')!.toLowerCase());
    if (!x) throw new SimError(`The Resource '${WS_ARM}/${one(p, '--name')}' under resource group '${rg.name}' was not found.`, 'ResourceNotFound');
    const pna = one(p, '--public-network-access');
    if (pna) {
      if (!/^(enabled|disabled)$/i.test(pna)) throw new SimError(`argument --public-network-access: invalid choice: '${pna}' (choose from 'Enabled', 'Disabled')`, 'InvalidArgument');
      x.pna = /^disabled$/i.test(pna) ? 'Disabled' : 'Enabled';
    }
    if (one(p, '--description')) x.desc = one(p, '--description')!;
    w.emit('mlo.infra.ws.update', { name: x.name, pna: x.pna });
    return { out: json(wsJson(x)) };
  }),
  'ml workspace provision-network': C((p, w) => {
    req(p, [['--name', '-n'], ['--resource-group', '-g']]);
    const rg = w.needRg(one(p, '--resource-group')!);
    const x = store(w).ws.find((k) => k.rg === rg.name && k.name.toLowerCase() === one(p, '--name')!.toLowerCase());
    if (!x) throw new SimError(`The Resource '${WS_ARM}/${one(p, '--name')}' under resource group '${rg.name}' was not found.`, 'ResourceNotFound');
    if (x.isolation === 'disabled') throw new SimError(`Workspace '${x.name}' has no managed network. Create it with managed_network.isolation_mode set (see infra-workspace-managed-vnet.yml).`, 'NoManagedNetwork');
    x.provisioned = true;
    w.emit('mlo.infra.network.provision', { name: x.name });
    return { out: `Provisioning the managed virtual network for '${x.name}'... status: Active` };
  }),
  'ml workspace outbound-rule set': C((p, w) => {
    req(p, [['--rule', ''], ['--type', ''], ['--workspace-name', '-w'], ['--resource-group', '-g']]);
    const x = wsOf(p, w);
    if (x.isolation === 'disabled') throw new SimError(`Workspace '${x.name}' has no managed network, so outbound rules do not apply.`, 'NoManagedNetwork');
    const type = one(p, '--type')!.toLowerCase();
    if (!['fqdn', 'private_endpoint', 'service_tag'].includes(type)) throw new SimError(`argument --type: invalid choice: '${type}' (choose from fqdn, private_endpoint, service_tag)`, 'InvalidArgument');
    const dest = type === 'fqdn' ? one(p, '--destination') : type === 'private_endpoint' ? one(p, '--service-resource-id') : one(p, '--destination');
    if (!dest) throw new SimError(type === 'private_endpoint' ? '--service-resource-id and --subresource-target are required for a private_endpoint rule' : '--destination is required for this rule type', 'MissingArgs');
    const name = one(p, '--rule')!;
    x.rules = x.rules.filter((r) => r.name !== name);
    x.rules.push({ name, type, destination: dest });
    w.emit('mlo.infra.network.rule', { ws: x.name, rule: name, type, destination: dest });
    return { out: json({ name, type, destination: dest, status: 'Active' }) };
  }),
  'ml workspace outbound-rule list': C((p, w) => {
    req(p, [['--workspace-name', '-w'], ['--resource-group', '-g']]);
    const x = wsOf(p, w);
    return { out: json([{ name: 'pypi-required (system)', type: 'fqdn', destination: 'required by the service', category: 'required' }, ...x.rules.map((r) => ({ ...r, category: 'user_defined' }))].filter((r) => x.isolation !== 'disabled' || r.category !== 'required')) };
  }),

  /* ---------- datastores ---------- */
  'ml datastore create': C((p, w) => {
    const x = wsOf(p, w);
    const file = fileOf(p);
    if (!file) throw new SimError('the following arguments are required: --file/-f', 'MissingArgs');
    const t = readFile(file);
    const name = y(t, 'name')!;
    const type = y(t, 'type') ?? '';
    if (!['azure_blob', 'azure_data_lake_gen2', 'azure_file'].includes(type)) throw new SimError(`Unsupported datastore type '${type}'. Use azure_blob, azure_data_lake_gen2 or azure_file.`, 'ValidationError');
    if (!/^[a-z][a-z0-9_]{2,254}$/.test(name)) throw new SimError(`Datastore name '${name}' is invalid. Use lowercase letters, numbers and underscores.`, 'ValidationError');
    const mode: 'identity' | 'credential' = /^\s*credentials:/m.test(t) ? 'credential' : 'identity';
    const s = store(w);
    s.ds = s.ds.filter((d) => !(d.ws === x.name && d.name === name));
    s.ds.push({ ws: x.name, name, type, account: y(t, 'account_name') ?? '', container: y(t, 'container_name') ?? y(t, 'filesystem') ?? y(t, 'file_share_name') ?? '', mode, desc: y(t, 'description') ?? '' });
    w.emit('mlo.infra.datastore', { ws: x.name, name, type, mode });
    return { out: json({ name, type, account_name: y(t, 'account_name'), credentials: mode === 'identity' ? { type: 'none (uses your Microsoft Entra identity)' } : { type: 'account_key', stored_in: x.kv } }) };
  }),
  'ml datastore show': C((p, w) => {
    req(p, [['--name', '-n']]);
    const x = wsOf(p, w);
    const d = store(w).ds.find((k) => k.ws === x.name && k.name === one(p, '--name'));
    if (!d) throw nf('datastore', one(p, '--name')!, `workspace '${x.name}'`);
    return { out: json({ name: d.name, type: d.type, account_name: d.account, container_name: d.container, access: d.mode === 'identity' ? 'identity-based' : 'credential-based (key kept in the workspace key vault)' }) };
  }),
  'ml datastore list': C((p, w) => {
    const x = wsOf(p, w);
    const rows = store(w).ds.filter((d) => d.ws === x.name).map((d) => ({ name: d.name, type: d.type, account: d.account, access: d.mode }));
    w.emit('mlo.infra.datastore.list', { ws: x.name, count: rows.length });
    return fmt(p, rows, rows, ['name', 'type', 'account', 'access']);
  }),

  /* ---------- compute ---------- */
  'ml compute create': C((p, w) => {
    const x = wsOf(p, w);
    const name = one(p, '--name');
    if (!name) throw new SimError('the following arguments are required: --name/-n', 'MissingArgs');
    const type = (one(p, '--type') ?? 'amlcompute').toLowerCase();
    if (!['amlcompute', 'computeinstance'].includes(type)) throw new SimError(`Compute type '${type}' is not created with 'az ml compute create'. Use amlcompute or computeinstance, or 'az ml compute attach' for Kubernetes.`, 'ValidationError');
    const lim = type === 'amlcompute' ? [2, 16] : [3, 24];
    if (name.length < lim[0] || name.length > lim[1] || !/^[A-Za-z][A-Za-z0-9-]*$/.test(name)) throw new SimError(`Compute name '${name}' is invalid. For a ${type === 'amlcompute' ? 'cluster' : 'compute instance'} use ${lim[0]}-${lim[1]} characters: a letter first, then letters, numbers or hyphens.`, 'InvalidComputeName');
    const size = one(p, '--size') ?? 'Standard_DS3_v2';
    if (!/^Standard_[A-Za-z0-9_]+$/.test(size)) throw new SimError(`VM size '${size}' is not a valid size name, such as Standard_DS3_v2.`, 'InvalidVmSize');
    const cores = SIZES[size] ?? 4;
    const tier = (one(p, '--tier') ?? 'dedicated').toLowerCase();
    if (!['dedicated', 'low_priority'].includes(tier)) throw new SimError(`argument --tier: invalid choice: '${tier}' (choose from dedicated, low_priority)`, 'InvalidArgument');
    const min = type === 'amlcompute' ? Number(one(p, '--min-instances') ?? 0) : 1;
    const max = type === 'amlcompute' ? Number(one(p, '--max-instances') ?? 4) : 1;
    if (min > max) throw new SimError(`--min-instances (${min}) can't be larger than --max-instances (${max}).`, 'InvalidScaleSettings');
    const family = size.startsWith('Standard_NC');
    const quota = family ? (tier === 'low_priority' ? 12 : 0) : 100;
    if (type === 'amlcompute' && max * cores > quota) { w.emit('mlo.infra.compute.blocked', { ws: x.name, name, reason: 'quota', tier }); }
    if (type === 'amlcompute' && max * cores > quota) throw new SimError(`Not enough ${tier === 'low_priority' ? 'low-priority' : 'dedicated'} quota for ${size} in ${x.location}: you asked for ${max * cores} cores and the practice subscription allows ${quota}. Request a quota increase, pick a smaller size or lower --max-instances.`, 'QuotaExceeded');
    const ip = (one(p, '--enable-node-public-ip') ?? 'true').toLowerCase() !== 'false';
    const identity = (one(p, '--identity-type') ?? 'none').toLowerCase();
    const s = store(w);
    s.cp = s.cp.filter((c) => !(c.ws === x.name && c.name === name));
    s.cp.push({ ws: x.name, name, type: type as Cp['type'], size, min, max, idle: Number(one(p, '--idle-time-before-scale-down') ?? 120), tier, identity, publicIp: ip, state: type === 'amlcompute' ? 'Succeeded (0 nodes running)' : 'Running', attached: false });
    w.emit('mlo.infra.compute', { ws: x.name, name, type, size, min, max, tier, identity, publicIp: ip, idle: Number(one(p, '--idle-time-before-scale-down') ?? 120) });
    return { out: json({ name, type, size, ...(type === 'amlcompute' ? { min_instances: min, max_instances: max, idle_time_before_scale_down: Number(one(p, '--idle-time-before-scale-down') ?? 120), tier } : { state: 'Running' }), identity: { type: identity === 'none' ? 'none' : identity }, enable_node_public_ip: ip, provisioning_state: 'Succeeded', ...(x.isolation !== 'disabled' && ip ? { note: 'The nodes have a public IP, which is the default. Add --enable-node-public-ip false to remove it.' } : {}) }) };
  }),
  'ml compute attach': C((p, w) => {
    const x = wsOf(p, w);
    const file = fileOf(p);
    if (!file) throw new SimError('the following arguments are required: --file/-f', 'MissingArgs');
    const t = readFile(file);
    const type = y(t, 'type');
    if (type !== 'kubernetes') throw new SimError(`Only a Kubernetes compute is attached in this practice (type: kubernetes). Got '${type}'.`, 'ValidationError');
    const name = y(t, 'name')!;
    const s = store(w);
    s.cp = s.cp.filter((c) => !(c.ws === x.name && c.name === name));
    s.cp.push({ ws: x.name, name, type: 'kubernetes', size: 'your AKS nodes', min: 0, max: 0, idle: 0, tier: 'n/a', identity: y(t, 'type') ? 'system_assigned' : 'none', publicIp: false, state: 'Succeeded', attached: true });
    w.emit('mlo.infra.compute', { ws: x.name, name, type: 'kubernetes', attached: true });
    return { out: json({ name, type: 'kubernetes', namespace: y(t, 'namespace'), resource_id: y(t, 'resource_id'), provisioning_state: 'Succeeded', note: 'You manage the cluster, its nodes and its cost. Azure Machine Learning only schedules work on it.' }) };
  }),
  'ml compute show': C((p, w) => {
    req(p, [['--name', '-n']]);
    const x = wsOf(p, w);
    const c = store(w).cp.find((k) => k.ws === x.name && k.name === one(p, '--name'));
    if (!c) throw nf('compute', one(p, '--name')!, `workspace '${x.name}'`);
    return { out: json(c) };
  }),
  'ml compute list': C((p, w) => {
    const x = wsOf(p, w);
    const rows = store(w).cp.filter((c) => c.ws === x.name).map((c) => ({ name: c.name, type: c.type, size: c.size, state: c.state, tier: c.tier }));
    w.emit('mlo.infra.compute.list', { ws: x.name, count: rows.length });
    if (!rows.length && !one(p, '--output')) return { out: '[]\n(No compute yet. Jobs can still run on serverless compute: you pick a VM size and Azure Machine Learning manages the rest.)' };
    return fmt(p, rows, rows, ['name', 'type', 'size', 'state', 'tier']);
  }),
  'ml compute update': C((p, w) => {
    req(p, [['--name', '-n']]);
    const x = wsOf(p, w);
    const c = store(w).cp.find((k) => k.ws === x.name && k.name === one(p, '--name'));
    if (!c) throw nf('compute', one(p, '--name')!, `workspace '${x.name}'`);
    if (c.type !== 'amlcompute') throw new SimError(`Scale settings only apply to a compute cluster, and '${c.name}' is a ${c.type}.`, 'ValidationError');
    const min = Number(one(p, '--min-instances') ?? c.min), max = Number(one(p, '--max-instances') ?? c.max);
    if (min > max) throw new SimError(`--min-instances (${min}) can't be larger than --max-instances (${max}).`, 'InvalidScaleSettings');
    c.min = min; c.max = max;
    if (one(p, '--idle-time-before-scale-down')) c.idle = Number(one(p, '--idle-time-before-scale-down'));
    w.emit('mlo.infra.compute.update', { ws: x.name, name: c.name, min, max, idle: c.idle });
    return { out: json(c) };
  }),
  'ml compute stop': C((p, w) => compState(p, w, 'Stopped')),
  'ml compute start': C((p, w) => compState(p, w, 'Running')),

  /* ---------- data assets ---------- */
  'ml data create': C((p, w) => {
    const sc = scopeOf(p, w);
    const name = one(p, '--name');
    const path = one(p, '--path');
    if (!name) throw new SimError('the following arguments are required: --name/-n', 'MissingArgs');
    if (!path) throw new SimError('the following arguments are required: --path', 'MissingArgs');
    const type = (one(p, '--type') ?? 'uri_folder').toLowerCase();
    if (!ASSET_TYPES.includes(type)) throw new SimError(`argument --type: invalid choice: '${type}' (choose from uri_file, uri_folder, mltable)`, 'InvalidArgument');
    const isFile = /\.[A-Za-z0-9]{2,8}$/.test(path.replace(/\/$/, ''));
    if (type === 'uri_file' && !isFile) throw new SimError(`Type uri_file needs a path to one file, but '${path}' looks like a folder. Use uri_folder, or point to a file.`, 'ValidationError');
    if (type === 'uri_folder' && isFile) throw new SimError(`Type uri_folder needs a folder, but '${path}' looks like a single file. Use uri_file, or point to its folder.`, 'ValidationError');
    let full = path;
    const m = /^azureml:\/\/datastores\/([A-Za-z0-9_]+)\//.exec(path);
    if (m) {
      if (!sc.ws || !store(w).ds.some((d) => d.ws === sc.ws!.name && d.name === m[1])) throw nf('datastore', m[1], sc.label);
    } else if (/^(\.\/|\/|~)/.test(path) || !/^[a-z]+:/.test(path)) full = `azureml://datastores/workspaceblobstore/paths/LocalUpload/${uuid().slice(0, 8)}/${path.replace(/^\.?\//, '').replace(/\/$/, '')}`;
    const s = store(w);
    const mine = s.da.filter((d) => d.scope === sc.key && d.name === name);
    const version = one(p, '--version') ?? nextVersion(mine.map((d) => d.version));
    const had = mine.find((d) => d.version === version);
    if (had && had.path !== full) {
      w.emit('mlo.infra.data.conflict', { name, version });
      throw new SimError(`Data asset '${name}' version '${version}' already exists and points to a different path. Versions are immutable: create version '${nextVersion(mine.map((d) => d.version))}' instead.`, 'UserError');
    }
    if (!had) s.da.push({ scope: sc.key, name, version, type, path: full, archived: false });
    w.emit('mlo.infra.data', { scope: sc.key, name, version, type, path: full, existed: !!had });
    return { out: json({ name, version, type, path: full, description: one(p, '--description') ?? null, id: `azureml:${name}:${version}` }) };
  }),
  'ml data show': C((p, w) => {
    req(p, [['--name', '-n']]);
    const sc = scopeOf(p, w);
    const name = one(p, '--name')!;
    const mine = store(w).da.filter((d) => d.scope === sc.key && d.name === name && !d.archived);
    const d = one(p, '--version') ? mine.find((k) => k.version === one(p, '--version')) : mine.sort((a, b) => Number(b.version) - Number(a.version))[0];
    w.emit('mlo.infra.lookup', { kind: 'data', scope: sc.key, name, found: !!d });
    if (!d) throw nf('data asset', name, sc.label);
    return { out: json({ name: d.name, version: d.version, type: d.type, path: d.path }) };
  }),
  'ml data list': C((p, w) => {
    const sc = scopeOf(p, w);
    const all = store(w).da.filter((d) => d.scope === sc.key && !d.archived);
    const latest = [...new Set(all.map((d) => d.name))].map((n) => all.filter((d) => d.name === n).sort((a, b) => Number(b.version) - Number(a.version))[0]);
    const rows = (one(p, '--name') ? all.filter((d) => d.name === one(p, '--name')) : latest).map((d) => ({ name: d.name, version: d.version, type: d.type, path: d.path }));
    w.emit('mlo.infra.data.list', { scope: sc.key, count: rows.length });
    return fmt(p, rows, rows, ['name', 'version', 'type', 'path']);
  }),
  'ml data archive': C((p, w) => {
    req(p, [['--name', '-n']]);
    const sc = scopeOf(p, w);
    const hit = store(w).da.filter((d) => d.scope === sc.key && d.name === one(p, '--name') && (!one(p, '--version') || d.version === one(p, '--version')));
    if (!hit.length) throw nf('data asset', one(p, '--name')!, sc.label);
    hit.forEach((d) => (d.archived = true));
    w.emit('mlo.infra.data.archive', { name: one(p, '--name'), versions: hit.length });
    return { out: `Archived ${hit.length} version(s) of '${one(p, '--name')}'. They stay readable by id, and they no longer show in lists.` };
  }),

  /* ---------- environments ---------- */
  'ml environment create': C((p, w) => {
    const sc = scopeOf(p, w);
    const name = one(p, '--name');
    if (!name) throw new SimError('the following arguments are required: --name/-n', 'MissingArgs');
    const image = one(p, '--image');
    if (!image) throw new SimError('Provide --image (a base Docker image). You can add --conda-file for the Python packages.', 'MissingArgs');
    const conda = one(p, '--conda-file');
    if (conda) readFile(conda.replace(/^\.\//, ''));
    const s = store(w);
    const mine = s.ev.filter((e) => e.scope === sc.key && e.name === name);
    const version = one(p, '--version') ?? nextVersion(mine.map((e) => e.version));
    const had = mine.find((e) => e.version === version);
    if (had && (had.image !== image || had.conda !== !!conda)) throw new SimError(`Environment '${name}' version '${version}' already exists with a different definition. Versions are immutable: create version '${nextVersion(mine.map((e) => e.version))}'.`, 'UserError');
    if (!had) s.ev.push({ scope: sc.key, name, version, image, conda: !!conda });
    w.emit('mlo.infra.env', { scope: sc.key, name, version, image, conda: !!conda, existed: !!had });
    return { out: json({ name, version, image, conda_file: conda ?? null, build: 'The image is built in the workspace container registry the first time a job uses it.', id: `azureml:${name}:${version}` }) };
  }),
  'ml environment show': C((p, w) => {
    req(p, [['--name', '-n']]);
    const sc = scopeOf(p, w);
    const name = one(p, '--name')!;
    const mine = store(w).ev.filter((e) => e.scope === sc.key && e.name === name);
    const e = one(p, '--version') ? mine.find((k) => k.version === one(p, '--version')) : mine.sort((a, b) => Number(b.version) - Number(a.version))[0];
    w.emit('mlo.infra.lookup', { kind: 'environment', scope: sc.key, name, found: !!e });
    if (!e) throw nf('environment', name, sc.label);
    return { out: json({ name: e.name, version: e.version, image: e.image, conda_dependencies: e.conda }) };
  }),
  'ml environment list': C((p, w) => {
    const sc = scopeOf(p, w);
    const rows = store(w).ev.filter((e) => e.scope === sc.key).map((e) => ({ name: e.name, version: e.version, image: e.image }));
    if (sc.ws && !one(p, '--name')) rows.push({ name: 'AzureML-sklearn-…  (curated)', version: 'latest', image: 'maintained by Microsoft, patched regularly' });
    w.emit('mlo.infra.env.list', { scope: sc.key, count: rows.length });
    return fmt(p, rows, rows, ['name', 'version', 'image']);
  }),

  /* ---------- components ---------- */
  'ml component create': C((p, w) => {
    const sc = scopeOf(p, w);
    const file = fileOf(p);
    if (!file) throw new SimError('the following arguments are required: --file/-f', 'MissingArgs');
    const t = readFile(file);
    const name = y(t, 'name')!;
    const version = one(p, '--version') ?? y(t, 'version') ?? '1';
    const envRef = y(t, 'environment') ?? '';
    const s = store(w);
    if (sc.reg) {
      const m = /^azureml:\/\/registries\/([^/]+)\/environments\/([^/]+)\/versions\/([^/]+)$/.exec(envRef);
      if (!m) {
        w.emit('mlo.infra.registry.blocked', { name, reason: 'workspace-env' });
        throw new SimError(`A component in a registry can only use an environment that is also in a registry. '${envRef}' lives in a workspace. Publish the environment to the registry first and point the component at azureml://registries/${sc.reg.name}/environments/<name>/versions/<n>.`, 'ValidationError');
      }
      if (!s.ev.some((e) => e.scope === `reg:${m[1]}` && e.name === m[2] && e.version === m[3])) { w.emit('mlo.infra.registry.blocked', { name, reason: 'env-missing' }); throw nf('environment', `${m[2]}:${m[3]}`, `registry '${m[1]}'`); }
    } else {
      const m = /^azureml:([^@:]+)(?:[:@](.+))?$/.exec(envRef);
      if (m && !s.ev.some((e) => e.scope === sc.key && e.name === m[1])) throw nf('environment', m[1], sc.label);
    }
    const had = s.co.find((c) => c.scope === sc.key && c.name === name && c.version === version);
    if (!had) s.co.push({ scope: sc.key, name, version, env: envRef });
    w.emit('mlo.infra.component', { scope: sc.key, name, version, existed: !!had });
    return { out: json({ name, version, type: 'command', environment: envRef, id: sc.reg ? `azureml://registries/${sc.reg.name}/components/${name}/versions/${version}` : `azureml:${name}:${version}` }) };
  }),
  'ml component show': C((p, w) => {
    req(p, [['--name', '-n']]);
    const sc = scopeOf(p, w);
    const name = one(p, '--name')!;
    const mine = store(w).co.filter((c) => c.scope === sc.key && c.name === name);
    const c = one(p, '--version') ? mine.find((k) => k.version === one(p, '--version')) : mine.sort((a, b) => Number(b.version) - Number(a.version))[0];
    w.emit('mlo.infra.lookup', { kind: 'component', scope: sc.key, name, found: !!c });
    if (!c) throw nf('component', name, sc.label);
    return { out: json({ name: c.name, version: c.version, environment: c.env, scope: sc.label }) };
  }),
  'ml component list': C((p, w) => {
    const sc = scopeOf(p, w);
    const rows = store(w).co.filter((c) => c.scope === sc.key).map((c) => ({ name: c.name, version: c.version, environment: c.env }));
    w.emit('mlo.infra.component.list', { scope: sc.key, count: rows.length });
    return fmt(p, rows, rows, ['name', 'version', 'environment']);
  }),

  /* ---------- registries ---------- */
  'ml registry create': C((p, w) => {
    const file = fileOf(p);
    if (!file) throw new SimError('the following arguments are required: --file/-f', 'MissingArgs');
    req(p, [['--resource-group', '-g']]);
    const rg = w.needRg(one(p, '--resource-group')!);
    const t = readFile(file);
    const name = one(p, '--name') ?? y(t, 'name');
    if (!name || !/^[A-Za-z0-9][A-Za-z0-9_-]{2,32}$/.test(name)) throw new SimError(`Registry name '${name}' is invalid.`, 'InvalidName');
    const regions = [...t.matchAll(/- location:\s*(\S+)/g)].map((m) => m[1]);
    const s = store(w);
    if (!s.reg.some((r) => r.name === name)) s.reg.push({ name, rg: rg.name, regions: regions.length ? regions : [y(t, 'location') ?? rg.location] });
    w.emit('mlo.infra.registry', { name, regions: regions.length, rg: rg.name });
    return { out: json({ name, resource_group: rg.name, location: y(t, 'location'), replication_locations: regions.map((l) => ({ location: l })), identity: 'system assigned', note: 'Assets you publish are copied to each replication region, so training in either region reads a local copy.' }) };
  }),
  'ml registry show': C((p, w) => {
    const r = store(w).reg.find((x) => x.name === one(p, '--name'));
    if (!r) throw nf('registry', one(p, '--name') ?? '', 'this subscription');
    return { out: json({ name: r.name, resource_group: r.rg, replication_locations: r.regions }) };
  }),
  'ml registry list': C((p, w) => {
    req(p, [['--resource-group', '-g']]);
    const rows = store(w).reg.map((r) => ({ name: r.name, resource_group: r.rg, regions: r.regions.join(', ') }));
    return fmt(p, rows, rows, ['name', 'resource_group', 'regions']);
  }),

  /* ---------- Bicep deployments (only for infra-ml-workspace.bicep) ---------- */
  'deployment group what-if': { run: (p, w) => deploy(p, w, true), when: isMyBicep },
  'deployment group create': { run: (p, w) => deploy(p, w, false), when: isMyBicep },
};

function isMyBicep(p: Parsed): boolean {
  return /infra-ml-workspace\.bicep$/.test(one(p, '--template-file', '--file') ?? '');
}
function compState(p: Parsed, w: World, state: 'Stopped' | 'Running'): AdminOut {
  req(p, [['--name', '-n']]);
  const x = wsOf(p, w);
  const c = store(w).cp.find((k) => k.ws === x.name && k.name === one(p, '--name'));
  if (!c) throw nf('compute', one(p, '--name')!, `workspace '${x.name}'`);
  if (c.type !== 'computeinstance') throw new SimError(`Only a compute instance can be ${state === 'Stopped' ? 'stopped' : 'started'}. A cluster scales itself and a Kubernetes compute is yours to run.`, 'ValidationError');
  c.state = state;
  w.emit('mlo.infra.compute.state', { ws: x.name, name: c.name, state });
  return { out: `${c.name}: ${state}${state === 'Stopped' ? ' (you stop paying for the VM; the disk is kept)' : ''}` };
}
function deploy(p: Parsed, w: World, whatIf: boolean): AdminOut {
  req(p, [['--resource-group', '-g']]);
  const rg = w.needRg(one(p, '--resource-group')!);
  const params: Record<string, string> = {};
  for (const kv of [...many(p, '--parameters'), ...many(p, '-p')]) { const i = kv.indexOf('='); if (i > 0) params[kv.slice(0, i)] = kv.slice(i + 1); }
  if (!params.workspaceName) throw new SimError("Deployment template validation failed: The template parameter 'workspaceName' is not provided. Pass it with --parameters workspaceName=<name>.", 'InvalidTemplateDeployment');
  const pna = /^disabled$/i.test(params.publicNetworkAccess ?? '') ? 'Disabled' : 'Enabled';
  const exists = store(w).ws.find((x) => x.rg === rg.name && x.name.toLowerCase() === params.workspaceName.toLowerCase());
  const items = ['Microsoft.Storage/storageAccounts/st<uniqueString>', 'Microsoft.KeyVault/vaults/kv<uniqueString>', `Microsoft.OperationalInsights/workspaces/log-${params.workspaceName}`, `Microsoft.Insights/components/appi-${params.workspaceName}`, `${WS_ARM}/${params.workspaceName}`];
  const changes = exists ? (exists.pna !== pna ? 1 : 0) : items.length;
  if (whatIf) {
    w.emit('mlo.infra.deploy', { whatIf: true, changes, workspace: params.workspaceName });
    return { out: ['Resource and property changes are indicated with these symbols:', '  + Create   ~ Modify   = NoChange', '', `Scope: /subscriptions/${SUB_ID}/resourceGroups/${rg.name}`, '', ...items.map((i) => `  ${exists ? (i.startsWith(WS_ARM) && changes ? '~' : '=') : '+'} ${i}`), '', changes ? `Resource changes: ${exists ? '1 to modify' : `${changes} to create`}.` : 'Resource changes: no change.'].join('\n') };
  }
  const { ws, existed } = createWs(w, { name: params.workspaceName, rg: rg.name, location: one(p, '--location') ?? rg.location, via: 'bicep', pna });
  if (existed) ws.pna = pna;
  w.emit('mlo.infra.deploy', { whatIf: false, changes, workspace: ws.name, pna: ws.pna, existed });
  return { out: json({ name: 'infra-ml-workspace', properties: { provisioningState: 'Succeeded', mode: 'Incremental', changes, outputs: { workspaceId: { type: 'String', value: wsId(ws) } } } }) };
}

export function az(tokens: string[], w: World): AdminOut | null {
  return run(AZ, tokens, w);
}

/* ------------------------------------------------------------------ */
/* shell: cat, python, gh, git                                         */
/* ------------------------------------------------------------------ */
const flag = (argv: string[], name: string) => { const i = argv.findIndex((a) => a === name || a.startsWith(name + '=')); if (i < 0) return undefined; return argv[i].includes('=') ? argv[i].split('=').slice(1).join('=') : argv[i + 1]; };
const ROLE_ACTIONS: Record<string, string[]> = {
  Owner: ['view workspace', 'submit job', 'create environment', 'create compute', 'modify workspace', 'assign roles'],
  Contributor: ['view workspace', 'submit job', 'create environment', 'create compute', 'modify workspace'],
  Reader: ['view workspace'],
  'AzureML Data Scientist': ['view workspace', 'submit job', 'create environment'],
  'AzureML Compute Operator': ['view workspace', 'create compute'],
  'Storage Blob Data Reader': ['read datastore data'],
  'Storage Blob Data Contributor': ['read datastore data'],
};
const SCOPE_ROLES: Record<string, string[]> = { workspace: ['Owner', 'Contributor', 'Reader', 'AzureML Data Scientist', 'AzureML Compute Operator'], 'resource-group': ['Owner', 'Contributor', 'Reader', 'AzureML Data Scientist', 'AzureML Compute Operator'], storage: ['Storage Blob Data Reader', 'Storage Blob Data Contributor'] };
const allowedBy = (s: Store, user: string, action: string) => s.ra.filter((r) => r.user.toLowerCase() === user.toLowerCase() && ROLE_ACTIONS[r.role]?.includes(action)).map((r) => r.role);

const SCRIPT_RUN: Record<string, (argv: string[], w: World) => string> = {
  'infra_rbac.py': (argv, w) => {
    const s = store(w);
    const sub = argv[0];
    const ws = s.ws[0];
    if (!ws) throw new SimError('LookupError: no Azure Machine Learning workspace yet. Create one first: az ml workspace create -n mlw-churn-prod -g rg-mlops-prod', 'Python');
    if (sub === 'list') {
      w.emit('mlo.infra.rbac.list', { count: s.ra.length });
      return [`Role assignments for ${ws.name} (workspace, its resource group and its storage account)`, 'USER                  ROLE                              SCOPE', ...s.ra.map((r) => `${r.user.padEnd(21)} ${r.role.padEnd(33)} ${r.scope}`)].join('\n');
    }
    if (sub === 'assign') {
      const user = flag(argv, '--user'), role = flag(argv, '--role'), scope = flag(argv, '--scope') ?? 'workspace';
      if (!user || !role) throw new SimError('usage: python infra_rbac.py assign --user <upn> --role "<role>" --scope workspace|storage|resource-group', 'Python');
      const exact = Object.keys(ROLE_ACTIONS).find((r) => r.toLowerCase() === role.toLowerCase());
      if (!exact) throw new SimError(`ValueError: unknown role '${role}'. Known: ${Object.keys(ROLE_ACTIONS).join(', ')}`, 'Python');
      if (!SCOPE_ROLES[scope]) throw new SimError(`ValueError: scope must be workspace, storage or resource-group.`, 'Python');
      if (!SCOPE_ROLES[scope].includes(exact)) throw new SimError(`ValueError: '${exact}' is not assigned at the ${scope} scope. ${scope === 'storage' ? 'Data access to storage uses a Storage Blob Data role.' : 'Pick an AzureML or general role.'}`, 'Python');
      if (!s.ra.some((r) => r.user === user && r.role === exact && r.scope === scope)) s.ra.push({ user, role: exact, scope });
      w.emit('mlo.infra.rbac.assign', { user, role: exact, scope });
      const target = scope === 'workspace' ? wsId(ws) : scope === 'storage' ? `/subscriptions/${SUB_ID}/resourceGroups/${ws.rg}/providers/Microsoft.Storage/storageAccounts/${ws.storage}` : `/subscriptions/${SUB_ID}/resourceGroups/${ws.rg}`;
      return [`Assigned '${exact}' to ${user} at ${scope} scope.`, 'Same as:', `  az role assignment create --assignee ${user} --role "${exact}" --scope ${target}`].join('\n');
    }
    if (sub === 'check') {
      const user = flag(argv, '--user'), action = flag(argv, '--action');
      if (!user || !action) throw new SimError('usage: python infra_rbac.py check --user <upn> --action "create compute"', 'Python');
      if (!Object.values(ROLE_ACTIONS).some((a) => a.includes(action))) throw new SimError(`ValueError: unknown action '${action}'. Try: view workspace, submit job, create environment, create compute, modify workspace, read datastore data, assign roles`, 'Python');
      const by = allowedBy(s, user, action);
      w.emit('mlo.infra.rbac.check', { user, action, allowed: by.length > 0 });
      if (by.length) return `✅ ${user} can "${action}" through: ${[...new Set(by)].join(', ')}`;
      const have = s.ra.filter((r) => r.user.toLowerCase() === user.toLowerCase()).map((r) => r.role);
      const fix = Object.entries(ROLE_ACTIONS).filter(([, a]) => a.includes(action)).map(([r]) => r);
      return `⛔ ${user} can't "${action}". Roles held: ${have.length ? have.join(', ') : 'none'}.\nRoles that allow it: ${fix.join(', ')}.`;
    }
    throw new SimError('usage: python infra_rbac.py list | assign … | check …', 'Python');
  },
  'infra_datastore_check.py': (argv, w) => {
    const name = flag(argv, '--datastore');
    if (!name) throw new SimError('usage: python infra_datastore_check.py --datastore <name> [--as <upn>]', 'Python');
    const d = store(w).ds.find((k) => k.name === name);
    if (!d) throw new SimError(`LookupError: no datastore named '${name}'. Create one with az ml datastore create -f <file>.`, 'Python');
    const user = flag(argv, '--as') ?? 'meera@contoso.com';
    const ok = d.mode === 'credential' ? true : allowedBy(store(w), user, 'read datastore data').length > 0;
    w.emit('mlo.infra.dscheck', { datastore: name, mode: d.mode, user, ok });
    if (d.mode === 'credential') return [`Datastore ${name} (${d.type}) on ${d.account}`, 'Auth: credential-based. The account key sits in the workspace key vault and the service uses it for everyone.', '✅ Read works for anyone who can use the datastore, and you cannot tell people apart in the storage logs.', 'Risk: the key can leak, and it has to be rotated.'].join('\n');
    return [`Datastore ${name} (${d.type}) on ${d.account}`, `Auth: identity-based. The data is read as ${user}.`, ok ? `✅ ${user} holds a Storage Blob Data role, so the read works and the storage logs show who read it.` : `⛔ 403 AuthorizationPermissionMismatch: ${user} has no Storage Blob Data Reader role on ${d.account}. Assign it (python infra_rbac.py assign … --scope storage).`].join('\n');
  },
  'infra_workflow_check.py': (argv, w) => {
    const file = argv[0];
    const text = file ? FILES[file] : undefined;
    if (!file || !text || !/^infra-deploy-ml/.test(file)) throw new SimError('FileNotFoundError: pass infra-deploy-ml-v1.yml or infra-deploy-ml.yml', 'Python');
    const bad: string[] = [];
    if (/secrets\.AZURE_CREDENTIALS|creds:/.test(text)) bad.push('Logs in with a stored service principal secret (AZURE_CREDENTIALS). It is long-lived and it expires or leaks. Use OIDC with a federated credential instead.');
    if (!/id-token:\s*write/.test(text)) bad.push('No "permissions: id-token: write", so the job cannot request an OIDC token.');
    if (!/environment:/.test(text)) bad.push('No "environment:", so there is no required reviewer before production changes.');
    if (/on:\s*\[push\]/.test(text)) bad.push('Runs on every push to every branch. Limit it to main and to the infra/ path.');
    if (/@v1\b|@v3\b/.test(text)) bad.push('Uses old action versions (azure/login@v1, checkout@v3). Use azure/login@v2 and actions/checkout@v4.');
    w.emit('mlo.infra.wfcheck', { file, findings: bad.length, passed: bad.length === 0 });
    return [`Checking ${file}`, ...(bad.length ? bad.map((b, i) => `⚠️ ${i + 1}. ${b}`) : ['✅ OIDC login, id-token permission, protected environment, branch and path filter, current action versions.']), '', bad.length ? `${bad.length} findings.` : 'No findings.'].join('\n');
  },
  'infra_repo_check.py': (argv, w) => {
    const repo = (flag(argv, '--repo') ?? 'after').toLowerCase();
    if (!['before', 'after'].includes(repo)) throw new SimError('ValueError: --repo must be before or after.', 'Python');
    const after = repo === 'after';
    const rows: [string, string][] = [['.gitignore with data/, models/ and *.pt', 'raw data and trained models stay out of Git'], ['.amlignore', 'keeps big folders out of job snapshots'], ['environment.yml (pinned)', 'the same packages on every machine'], ['notebooks cleared of output', 'no results, keys or personal data in diffs'], ['branch protection on main', 'changes arrive through a reviewed pull request']];
    w.emit('mlo.infra.repocheck', { repo, missing: after ? 0 : rows.length, passed: after });
    return [`Auditing the ${repo} repo`, ...rows.map(([a, b]) => `${after ? 'ok     ' : 'missing'} ${a.padEnd(38)} ${b}`), after ? '\n✅ Code, config and pipelines are versioned. Data and models are tracked in Azure Machine Learning, not in Git.' : `\n${rows.length} things missing: a 2 GB data file is one commit away from being in history for good.`].join('\n');
  },
  'infra_network_check.py': (argv, w) => {
    const x = findWsByName(w, flag(argv, '--workspace'));
    if (!x) throw new SimError('LookupError: pass --workspace <name> for an existing workspace.', 'Python');
    const pubIp = store(w).cp.filter((c) => c.ws === x.name && c.publicIp).length;
    const lines = [`Network posture of ${x.name}`, `Inbound  public_network_access: ${x.pna} ${x.pna === 'Disabled' ? '✅' : '⚠️ anyone on the internet can reach the endpoint (they still need to sign in)'}`, `Outbound isolation_mode: ${x.isolation} ${x.isolation === 'allow_only_approved_outbound' ? '✅' : x.isolation === 'allow_internet_outbound' ? '⚠️ jobs can reach the whole internet' : '⚠️ no managed network'}`, `Outbound rules you added: ${x.rules.length ? x.rules.map((r) => `${r.name} (${r.type})`).join(', ') : 'none'}`, `Compute with a public IP: ${pubIp} ${pubIp ? '⚠️' : '✅'}`];
    if (x.pna === 'Disabled') lines.push('Note: with public access off, add a private endpoint in your own virtual network so your team can still reach the workspace (az network private-endpoint create, group id amlworkspace).');
    const passed = x.pna === 'Disabled' && x.isolation === 'allow_only_approved_outbound' && x.rules.length > 0 && pubIp === 0;
    w.emit('mlo.infra.netcheck', { workspace: x.name, public: x.pna, isolation: x.isolation, rules: x.rules.length, pubIp, passed });
    lines.push(passed ? '\n✅ Private in, approved out. Nothing else to open.' : '\nNot isolated yet.');
    return lines.join('\n');
  },
};

function python(file: string, argv: string[], w: World): AdminOut {
  const emit = (ok: boolean, extra: Record<string, any> = {}) => w.emit('py.run', { file, ok, args: argv, ...extra });
  try {
    const out = SCRIPT_RUN[file](argv, w);
    emit(true);
    return { out };
  } catch (e) {
    if (e instanceof SimError) {
      emit(false, { error: e.message.split('\n')[0] });
      return { error: `Traceback (most recent call last):\n  File "/home/learner/${file}", line 12, in <module>\n${e.message}` };
    }
    throw e;
  }
}

/* ---------- gh and git for churn-mlops ---------- */
const mineRepo = (s: string | undefined) => !!s && (s === REPO || s.endsWith('/' + REPO));
const repoOf = (w: World): RepoState => { const r = store(w).repo; if (!r) throw new SimError(`could not resolve to a Repository with the name '${ORG}/${REPO}'. Create it first: gh repo create ${REPO} --private`, 'GhError'); return r; };
const SECRETS = ['AZURE_CLIENT_ID', 'AZURE_TENANT_ID', 'AZURE_SUBSCRIPTION_ID'];

function runWorkflow(w: World, event: string): string {
  const r = repoOf(w);
  const id = r.runs.length + 1;
  let conclusion = 'success';
  let note = 'deployed rg-mlops-prod/mlw-churn-prod';
  const missing = SECRETS.filter((x) => !r.secrets.includes(x));
  if (missing.length) { conclusion = 'failure'; note = "Error: Login failed with Error: Using auth-type: SERVICE_PRINCIPAL. Not all values are present. Ensure 'client-id' and 'tenant-id' are supplied."; }
  else if (!w.rg('rg-mlops-prod')) { conclusion = 'failure'; note = "Error: (ResourceGroupNotFound) Resource group 'rg-mlops-prod' could not be found."; }
  else createWs(w, { name: 'mlw-churn-prod', rg: 'rg-mlops-prod', location: w.rg('rg-mlops-prod')!.location, via: 'github-actions' });
  r.runs.push({ id, event, conclusion, note });
  w.emit('mlo.infra.gh.run', { id, event, conclusion, missing: missing.length });
  return `✓ Run #${id} (${event}) ${conclusion === 'success' ? 'completed: ' : 'failed: '}${note}`;
}

function gh(rest: string[], w: World): AdminOut | null {
  const repoFlag = flag(rest, '--repo') ?? flag(rest, '-R');
  const [a, b] = [rest[0], rest[1]];
  if (a === 'repo' && b === 'create') {
    const name = rest[2];
    if (!mineRepo(name)) return null;
    const s = store(w);
    if (!s.repo) s.repo = { secrets: [], branch: 'main', staged: false, commits: [], pushed: ['main'], prs: [], runs: [], onMain: false };
    w.emit('mlo.infra.gh.repo', { name: REPO, private: rest.includes('--private') });
    return { out: `✓ Created repository ${ORG}/${REPO} on GitHub (${rest.includes('--public') ? 'public' : 'private'})\n✓ Cloned into ./${REPO}. Your infra/main.bicep and .github/workflows/infra-deploy-ml.yml are ready to commit.` };
  }
  if (!mineRepo(repoFlag)) return null;
  const r = repoOf(w);
  if (a === 'secret' && b === 'set') {
    const name = rest[2];
    if (!name || !/^[A-Z][A-Z0-9_]*$/.test(name)) return { error: 'accepts 1 arg(s): a secret name in UPPER_CASE' };
    if (!r.secrets.includes(name)) r.secrets.push(name);
    w.emit('mlo.infra.gh.secret', { name });
    return { out: `✓ Set secret ${name} for ${ORG}/${REPO}` };
  }
  if (a === 'secret' && b === 'list') return { out: r.secrets.length ? r.secrets.map((x) => `${x}\tUpdated just now`).join('\n') : '(no secrets)' };
  if (a === 'pr' && b === 'create') {
    const head = flag(rest, '--head') ?? r.branch;
    if (head === 'main') return { error: 'could not find any commits between main and main. Make your change on a branch.' };
    if (!r.pushed.includes(head)) return { error: `aborted: you must first push the current branch to a remote, or use the --head flag` };
    const n = r.prs.length + 1;
    r.prs.push({ n, title: flag(rest, '--title') ?? head, head, merged: false });
    w.emit('mlo.infra.gh.pr', { n, head });
    return { out: `https://github.com/${ORG}/${REPO}/pull/${n}\n(The pull request runs checks and waits for review before it can merge into main.)` };
  }
  if (a === 'pr' && b === 'merge') {
    const pr = r.prs.find((x) => String(x.n) === rest[2]);
    if (!pr) return { error: `no pull request found for '${rest[2]}'` };
    if (pr.merged) return { error: `Pull request #${pr.n} was already merged` };
    pr.merged = true;
    r.onMain = true;
    w.emit('mlo.infra.gh.merge', { n: pr.n });
    return { out: `✓ Squashed and merged pull request #${pr.n} (${pr.title})\n${runWorkflow(w, 'push')}` };
  }
  if (a === 'workflow' && b === 'run') {
    if (rest[2] !== 'infra-deploy-ml.yml' || !r.onMain) return { error: `could not find any workflows named ${rest[2] ?? ''}. A workflow can be run by hand only after the file is on the default branch (merge your pull request first).` };
    return { out: `✓ Created workflow_dispatch event for infra-deploy-ml.yml at main\n${runWorkflow(w, 'workflow_dispatch')}` };
  }
  if (a === 'run' && b === 'list') {
    w.emit('mlo.infra.gh.runlist', { count: r.runs.length });
    return { out: r.runs.length ? ['STATUS  CONCLUSION  EVENT              ID   NOTE', ...r.runs.map((x) => `completed  ${x.conclusion.padEnd(9)}  ${x.event.padEnd(17)}  #${x.id}  ${x.note}`)].join('\n') : 'No runs yet. A workflow runs after a push to main or by hand.' };
  }
  return null;
}

function git(rest: string[], w: World): AdminOut | null {
  if (rest[0] !== '-C' || !mineRepo(rest[1])) return null;
  const r = repoOf(w);
  const sub = rest[2];
  if (sub === 'checkout' && rest[3] === '-b' && rest[4]) { r.branch = rest[4]; return { out: `Switched to a new branch '${rest[4]}'` }; }
  if (sub === 'add') { r.staged = true; return { out: '' }; }
  if (sub === 'status') return { out: [`On branch ${r.branch}`, r.staged ? 'Changes to be committed:\n  new file:   infra/main.bicep\n  new file:   .github/workflows/infra-deploy-ml.yml' : r.commits.some((c) => c.branch === r.branch) ? 'nothing to commit, working tree clean' : 'Untracked files:\n  infra/main.bicep\n  .github/workflows/infra-deploy-ml.yml'].join('\n') };
  if (sub === 'commit') {
    const msg = flag(rest, '-m');
    if (!msg) return { error: 'Aborting commit due to empty commit message. Use -m "message".' };
    if (!r.staged) return { error: `On branch ${r.branch}\nnothing added to commit but untracked files present (use "git add" to track)` };
    r.staged = false;
    r.commits.push({ branch: r.branch, msg });
    w.emit('mlo.infra.git.commit', { branch: r.branch, msg });
    return { out: `[${r.branch} ${uuid().slice(0, 7)}] ${msg}\n 2 files changed` };
  }
  if (sub === 'push') {
    if (r.branch !== 'main' && !r.commits.some((c) => c.branch === r.branch)) return { error: 'Everything up-to-date. Nothing to push: commit first.' };
    if (!r.pushed.includes(r.branch)) r.pushed.push(r.branch);
    w.emit('mlo.infra.git.push', { branch: r.branch });
    return { out: `To https://github.com/${ORG}/${REPO}.git\n * [new branch]      ${r.branch} -> ${r.branch}\nbranch '${r.branch}' set up to track 'origin/${r.branch}'.` };
  }
  if (sub === 'log') return { out: r.commits.length ? r.commits.slice().reverse().map((c) => `${uuid().slice(0, 7)} ${c.msg}  (${c.branch})`).join('\n') : 'a1b2c3d Initial commit' };
  return null;
}

export function shell(tokens: string[], w: World): AdminOut | null {
  const c = tokens[0]?.toLowerCase();
  const rest = tokens.slice(1);
  if (c === 'cat' && rest[0] && (SCRIPTS[rest[0]] || FILES[rest[0].replace(/^\.\//, '')])) {
    const f = rest[0].replace(/^\.\//, '');
    w.emit('py.view', { file: f });
    return { out: SCRIPTS[f] ?? FILES[f] };
  }
  if ((c === 'python' || c === 'python3') && rest[0] && SCRIPT_RUN[rest[0]]) return python(rest[0], rest.slice(1), w);
  if (c === 'gh') return gh(rest, w);
  if (c === 'git') return git(rest, w);
  return null;
}

export const COMPLETIONS: string[] = [
  'az ml workspace create', 'az ml workspace show', 'az ml workspace update', 'az ml workspace list', 'az ml workspace provision-network', 'az ml workspace outbound-rule set', 'az ml workspace outbound-rule list',
  'az ml datastore create', 'az ml datastore show', 'az ml datastore list',
  'az ml compute create', 'az ml compute attach', 'az ml compute show', 'az ml compute list', 'az ml compute update', 'az ml compute stop', 'az ml compute start',
  'az ml data create', 'az ml data show', 'az ml data list', 'az ml data archive',
  'az ml environment create', 'az ml environment show', 'az ml environment list',
  'az ml component create', 'az ml component show', 'az ml component list',
  'az ml registry create', 'az ml registry show', 'az ml registry list',
  'az deployment group what-if', 'az deployment group create',
  `gh repo create ${REPO}`, 'gh secret set', 'gh pr create', 'gh pr merge', 'gh run list', 'gh workflow run',
  ...Object.keys(SCRIPT_RUN).map((s) => `python ${s}`), ...Object.keys(SCRIPTS).map((s) => `cat ${s}`), ...Object.keys(FILES).map((s) => `cat ${s}`),
];
void has;
