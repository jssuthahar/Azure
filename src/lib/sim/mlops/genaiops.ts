/**
 * AI-300 "genaiops" Cloud Shell commands (EDUCATION ONLY). Return null for
 * anything this area doesn't own (see the ownership list in ./index.ts).
 *
 * Reused from the base CLI (src/lib/sim/cli.ts, also used by AI-901 and
 * AI-103), NOT claimed here:
 *   az cognitiveservices account create | list | show | keys list
 *   az cognitiveservices account deployment create | list | delete
 *
 * Claimed here:
 * - az cognitiveservices account identity assign | show
 * - az cognitiveservices account network-rule add | list
 * - az cognitiveservices account deployment show
 * - az deployment group what-if | create, only for the Bicep files named
 *   genaiops-*.bicep below
 * - cat and python for the genaiops-* files and genaiops_*.py scripts below
 * - git -C support-prompts <log | status | diff | checkout -b | tag | revert>
 *
 * Nothing calls Azure or a model. Scores in the prompt and version scripts
 * are fixed teaching numbers, and the PTU ratio is illustrative: real sizing
 * uses the capacity calculator in Foundry. Every state change emits one
 * `mlo.genai.*` event so labs can check what the learner did.
 */
import type { World } from '../world';
import * as F from '../foundry';
import { SimError, run, one, has, req, json, uuid, adm, type AdminOut, type Parsed, type Handler, type Cmd } from '../admin/kit';

/* ------------------------------------------------------------------ */
/* files the commands and scripts read                                 */
/* ------------------------------------------------------------------ */
const FILES: Record<string, string> = {
  'genaiops-foundry.bicep': `// genaiops-foundry.bicep: one Foundry resource and a project per environment
param foundryName string
param location string = resourceGroup().location
param projectNames array = [ 'support-dev', 'support-test', 'support-prod' ]

resource foundry 'Microsoft.CognitiveServices/accounts@2025-06-01' = {
  name: foundryName
  location: location
  kind: 'AIServices'
  sku: { name: 'S0' }
  identity: { type: 'SystemAssigned' }
  properties: {
    allowProjectManagement: true
    customSubDomainName: foundryName
    disableLocalAuth: true            // no keys: Microsoft Entra ID only
  }
}

resource project 'Microsoft.CognitiveServices/accounts/projects@2025-06-01' = [for p in projectNames: {
  parent: foundry
  name: p
  location: location
  identity: { type: 'SystemAssigned' }
  properties: {}
}]

output endpoint string = 'https://\${foundryName}.services.ai.azure.com/'`,
  'genaiops-network.bicep': `// genaiops-network.bicep: close public access and add a private endpoint
param foundryName string
param vnetName string = 'vnet-contoso-prod'
param subnetName string = 'snet-private-endpoints'

resource foundry 'Microsoft.CognitiveServices/accounts@2025-06-01' existing = { name: foundryName }

resource pe 'Microsoft.Network/privateEndpoints@2024-05-01' = {
  name: 'pe-\${foundryName}'
  location: resourceGroup().location
  properties: {
    subnet: { id: resourceId('Microsoft.Network/virtualNetworks/subnets', vnetName, subnetName) }
    privateLinkServiceConnections: [ { name: 'foundry', properties: { privateLinkServiceId: foundry.id, groupIds: [ 'account' ] } } ]
  }
}
// private DNS zones: privatelink.cognitiveservices.azure.com, privatelink.openai.azure.com,
// privatelink.services.ai.azure.com, each linked to the virtual network
// publicNetworkAccess: 'Disabled' on the account`,
  'genaiops-access-v1.yaml': `# genaiops-access-v1.yaml: how the support app reaches contoso-foundry today
resource: contoso-foundry
authentication:
  local_auth: enabled              # API keys work
  app_uses: api-key                # key stored in an app setting
role_assignments:
  - principal: support-app         # the application
    role: Owner
    scope: contoso-foundry
  - principal: support-developers
    role: Contributor
    scope: rg-genaiops-prod        # includes the prod project`,
  'genaiops-access-v2.yaml': `# genaiops-access-v2.yaml: the reviewed access design
resource: contoso-foundry
authentication:
  local_auth: disabled             # Microsoft Entra ID only
  app_uses: managed-identity       # DefaultAzureCredential
role_assignments:
  - principal: id-support-app      # user-assigned managed identity
    role: Foundry User
    scope: contoso-foundry
  - principal: support-developers
    role: Foundry User
    scope: support-dev             # the dev project only
  - principal: platform-team
    role: Contributor
    scope: rg-genaiops-prod`,
  'genaiops-deployments-v1.yaml': `# genaiops-deployments-v1.yaml: model deployments in contoso-foundry (draft)
deployments:
  - name: support-chat
    project_env: prod
    model: gpt-4.1-mini
    version: 2025-04-14
    type: GlobalStandard
    version_update_policy: auto-update-to-default
    version_retires: 2026-12-31
  # no test deployment: new versions meet customers first`,
  'genaiops-deployments-v2.yaml': `# genaiops-deployments-v2.yaml: reviewed deployments
deployments:
  - name: support-chat-test
    project_env: test
    model: gpt-4.1-mini
    version: next-candidate
    type: GlobalStandard
    version_update_policy: no-auto-upgrade
  - name: support-chat
    project_env: prod
    model: gpt-4.1-mini
    version: 2025-04-14            # pinned, moved only after the test deployment passes
    type: GlobalStandard
    version_update_policy: no-auto-upgrade
    version_retires: 2026-12-31    # migration planned for November
  - name: support-chat-ptu
    project_env: prod
    model: gpt-4.1-mini
    type: GlobalProvisionedManaged
    capacity_ptus: 50              # steady base load; standard handles spikes`,
  'genaiops-prompt-a.prompty': `---
name: support-assistant
model: support-chat
---
system:
Help customers with refunds.`,
  'genaiops-prompt-b.prompty': `---
name: support-assistant
model: support-chat
inputs: { question: string, policy_text: string }
---
system:
You are Asha, a refund assistant for Contoso Retail.
Rules:
- Answer only from the Context. If it is not there, say you don't know.
- Never promise a refund.
Format: two sentences, then "Source: <policy name>".
Context: {{policy_text}}
user:
{{question}}`,
  'genaiops-prompt-c.prompty': `---
name: support-assistant
model: support-chat
inputs: { question: string, policy_text: string }
---
system:
You are Asha, a refund assistant for Contoso Retail.
Rules:
- Answer only from the Context. If it is not there, say you don't know.
- Never promise a refund.
Format: two sentences, then "Source: <policy name>".
Examples:
Q: Can I return an opened blender? A: Opened small appliances can be returned within 15 days. Source: Returns policy.
Q: Do you refund gift cards? A: Gift cards can't be refunded. Source: Gift card terms.
Context: {{policy_text}}
user:
{{question}}`,
};

const SCRIPTS: Record<string, string> = {
  'genaiops_env_check.py': `# genaiops_env_check.py: does the Foundry resource have a project per environment? (education only)
from azure.mgmt.cognitiveservices import CognitiveServicesManagementClient

client = CognitiveServicesManagementClient(credential, subscription_id)
account = client.accounts.get("rg-genaiops-prod", "contoso-foundry")
projects = [p.name for p in client.projects.list("rg-genaiops-prod", "contoso-foundry")]
for env in ("support-dev", "support-test", "support-prod"):
    print(("ok      " if env in projects else "missing ") + env)`,
  'genaiops_access_audit.py': `# genaiops_access_audit.py: review how an app reaches a Foundry resource (education only)
import sys, yaml

design = yaml.safe_load(open(sys.argv[1]))
if design["authentication"]["local_auth"] == "enabled":
    print("API keys are enabled")
if design["authentication"]["app_uses"] == "api-key":
    print("the app signs in with a key, not a managed identity")
for r in design["role_assignments"]:
    if r["role"] in ("Owner", "Contributor") and r["principal"] != "platform-team":
        print(f'{r["principal"]} holds {r["role"]} at {r["scope"]}')`,
  'genaiops_network_check.py': `# genaiops_network_check.py: can a caller reach the Foundry endpoint? (education only)
import socket, sys, requests

source = sys.argv[sys.argv.index("--from") + 1] if "--from" in sys.argv else "vnet"
host = "contoso-foundry.services.ai.azure.com"
print(host, "resolves to", socket.gethostbyname(host))     # private IP only with a private endpoint and linked DNS
print(requests.get(f"https://{host}/", timeout=5).status_code)`,
  'genaiops_model_picker.py': `# genaiops_model_picker.py: match a use case to a model and a hosting option (education only)
import sys

CHOICES = {
    "triage":  ("Phi-4-mini-instruct",       "serverless API"),   # narrow, high volume
    "refunds": ("o4-mini",                   "serverless API"),   # multistep reasoning
    "chat":    ("gpt-4.1-mini",              "serverless API"),   # general chat, low cost
    "search":  ("text-embedding-3-small",    "serverless API"),   # embeddings, not chat
    "private": ("Llama-3.3-70B-Instruct",    "managed compute"),  # you host open weights
}
usecase = sys.argv[sys.argv.index("--usecase") + 1] if "--usecase" in sys.argv else None
model, hosting = CHOICES[usecase]`,
  'genaiops_version_plan.py': `# genaiops_version_plan.py: review model versions and upgrade policies (education only)
import sys, yaml

plan = yaml.safe_load(open(sys.argv[1]))
envs = {d["project_env"] for d in plan["deployments"]}
for d in plan["deployments"]:
    if d["project_env"] == "prod" and d.get("version_update_policy") == "auto-update-to-default":
        print(d["name"], "auto-updates to the default version in production")
if "test" not in envs:
    print("no test deployment to try a new version first")
for d in plan["deployments"]:
    if d.get("version_retires") and "version_update_policy" in d and d["version_update_policy"] == "auto-update-to-default":
        print(d["name"], "retires", d["version_retires"], "with no migration plan")`,
  'genaiops_ptu_calc.py': `# genaiops_ptu_calc.py: rough PTU estimate from tokens per minute (education only)
import math, sys

TOKENS_PER_PTU_PER_MIN = 3000      # illustrative ratio. Use the capacity calculator in Foundry for real sizing.
tpm = int(sys.argv[sys.argv.index("--tpm") + 1])
ptus = math.ceil(tpm / TOKENS_PER_PTU_PER_MIN)
print("estimated PTUs:", ptus)`,
  'genaiops_prompt_lint.py': `# genaiops_prompt_lint.py: check a prompt file for the four parts of a good prompt (education only)
import sys

text = open(sys.argv[1]).read().lower()
for part, hint in [("you are", "role"), ("rules", "rules"), ("format", "output format"), ("{{", "grounding context slot")]:
    if part not in text:
        print("missing", hint)`,
  'genaiops_prompt_compare.py': `# genaiops_prompt_compare.py: score prompt variants on one test set (education only)
import sys

SCORES = {"a": (3.1, 3.6, 210), "b": (4.4, 4.3, 240), "c": (4.3, 4.4, 420)}   # groundedness, relevance, avg tokens
variants = sys.argv[sys.argv.index("--variants") + 1].split(",") if "--variants" in sys.argv else ["a", "b", "c"]
for v in variants:
    print(v, SCORES[v])`,
};

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
interface Mlo { identity: string; principalId: string; publicAccess: string; rules: string[]; pe: boolean; localAuth: boolean; bicep: boolean }
const mloOf = (r: { props: Record<string, any> }): Mlo => (r.props.mlo ??= { identity: 'None', principalId: '', publicAccess: 'Enabled', rules: [], pe: false, localAuth: true, bicep: false } as Mlo);
const foundryOf = (w: World, p: Parsed) => {
  req(p, [['--name', '-n'], ['--resource-group', '-g']]);
  return w.need('foundry', one(p, '--resource-group')!, one(p, '--name')!);
};
/** The named Foundry resource, or the first one in the practice world. */
function anyFoundry(w: World, name?: string) {
  const l = F.foundries(w);
  const r = name ? l.find((x) => x.name.toLowerCase() === name.toLowerCase()) : l[0];
  if (!r) throw new SimError(name ? `The Foundry resource '${name}' was not found.` : 'No Foundry resource exists yet. Create one first with: az cognitiveservices account create --kind AIServices', 'ResourceNotFound');
  return r;
}
const flag = (argv: string[], name: string) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const DNS_ZONES = ['privatelink.cognitiveservices.azure.com', 'privatelink.openai.azure.com', 'privatelink.services.ai.azure.com'];
const ENVS = ['support-dev', 'support-test', 'support-prod'];

/* ------------------------------------------------------------------ */
/* az                                                                  */
/* ------------------------------------------------------------------ */
function bicepParams(p: Parsed): Record<string, string> {
  const out: Record<string, string> = {};
  for (const kv of (p.flags['--parameters'] ?? [])) { const i = kv.indexOf('='); if (i > 0) out[kv.slice(0, i)] = kv.slice(i + 1); }
  return out;
}
const templateOf = (p: Parsed) => (one(p, '--template-file', '--file') ?? '').replace(/^\.\//, '');
const isMine = (p: Parsed) => /^genaiops-[a-z-]+\.bicep$/.test(templateOf(p)) && !!FILES[templateOf(p)];

function bicep(p: Parsed, w: World, whatIf: boolean): AdminOut {
  req(p, [['--resource-group', '-g']]);
  const tpl = templateOf(p);
  if (!one(p, '--template-file', '--file')) throw new SimError('the following arguments are required: --template-file/-f', 'MissingArgs');
  const rg = w.needRg(one(p, '--resource-group')!);
  const par = bicepParams(p);
  const name = par.foundryName;
  if (!name) throw new SimError(`The template parameter 'foundryName' is required. Pass it with --parameters foundryName=<name>.`, 'InvalidTemplate');
  const existing = F.foundries(w).find((x) => x.name.toLowerCase() === name.toLowerCase());
  const lines: string[] = [];
  let created = 0, projects = 0;
  if (tpl === 'genaiops-foundry.bicep') {
    let r = existing;
    if (r && r.rg.toLowerCase() !== rg.name.toLowerCase()) throw new SimError(`The custom subdomain '${name}' is already used by a resource in another resource group.`, 'CustomDomainInUse');
    if (!r) { lines.push(`  + Microsoft.CognitiveServices/accounts/${name}`); created++; }
    else lines.push(`  = Microsoft.CognitiveServices/accounts/${name}`);
    const have: string[] = r ? (r.props.projects as string[]) : [];
    for (const pj of ENVS) {
      const miss = !have.some((x) => x.toLowerCase() === pj);
      lines.push(`  ${miss ? '+' : '='} Microsoft.CognitiveServices/accounts/${name}/projects/${pj}`);
      if (miss) { created++; projects++; }
    }
    if (!whatIf) {
      if (!r) r = F.createFoundry(w, { rg: rg.name, name, location: par.location }, 'cli');
      for (const pj of ENVS) if (!(r.props.projects as string[]).some((x) => x.toLowerCase() === pj)) F.addProject(w, r, pj, 'cli');
      const m = mloOf(r);
      m.identity = 'SystemAssigned'; m.principalId ||= uuid(); m.localAuth = false; m.bicep = true;
    }
  } else {
    if (!existing) throw new SimError(`The Foundry resource '${name}' was not found in '${rg.name}'. Deploy genaiops-foundry.bicep first.`, 'ResourceNotFound');
    const m = mloOf(existing);
    if (!m.pe) { lines.push(`  + Microsoft.Network/privateEndpoints/pe-${name}`, `  ~ Microsoft.CognitiveServices/accounts/${name} (publicNetworkAccess: Enabled => Disabled)`); created += 1; }
    else lines.push(`  = Microsoft.Network/privateEndpoints/pe-${name}`);
    for (const z of DNS_ZONES) lines.push(`  ${m.pe ? '=' : '+'} Microsoft.Network/privateDnsZones/${z}`);
    if (!whatIf) { m.pe = true; m.publicAccess = 'Disabled'; }
  }
  w.emit('mlo.genai.bicep', { file: tpl, rg: rg.name, name, whatIf, created, projects });
  if (whatIf) return { out: [`Note: The result may contain false positives that predict changes that will not occur.`, '', 'Resource and property changes are indicated with these symbols:', '  + Create   ~ Modify   = No change', '', `Scope: /subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/${rg.name}`, '', ...lines, '', `Resource changes: ${created} to create${created === 0 ? ', all others unchanged' : ''}.`].join('\n') };
  return { out: json({ name: tpl.replace(/\.bicep$/, ''), resourceGroup: rg.name, properties: { provisioningState: 'Succeeded', mode: 'Incremental', parameters: Object.fromEntries(Object.entries(par).map(([k, v]) => [k, { value: v }])), outputs: tpl === 'genaiops-foundry.bicep' ? { endpoint: { type: 'String', value: `https://${name}.services.ai.azure.com/` } } : {} } }) };
}

const AZ: Record<string, Cmd | Handler> = {
  'cognitiveservices account identity assign': (p, w) => {
    const r = foundryOf(w, p);
    const m = mloOf(r);
    if (has(p, '--user-assigned')) throw new SimError('This practice command assigns the system-assigned identity. Use --system-assigned.', 'NotSupported');
    if (m.identity === 'None') { m.identity = 'SystemAssigned'; m.principalId = uuid(); w.emit('mlo.genai.identity', { resource: r.name, type: 'SystemAssigned' }); }
    return { out: json({ type: 'SystemAssigned', principalId: m.principalId, tenantId: '11111111-2222-3333-4444-555555555555' }) };
  },
  'cognitiveservices account identity show': (p, w) => {
    const r = foundryOf(w, p);
    const m = mloOf(r);
    return { out: json(m.identity === 'None' ? { type: 'None' } : { type: m.identity, principalId: m.principalId, tenantId: '11111111-2222-3333-4444-555555555555' }) };
  },
  'cognitiveservices account network-rule add': (p, w) => {
    const r = foundryOf(w, p);
    const m = mloOf(r);
    const ip = one(p, '--ip-address'); const subnet = one(p, '--subnet');
    if (!ip && !subnet) throw new SimError('Give a rule to add: --ip-address <range> or --vnet-name and --subnet.', 'MissingArgs');
    const rule = ip ?? `${one(p, '--vnet-name') ?? 'vnet'}/${subnet}`;
    if (!m.rules.includes(rule)) m.rules.push(rule);
    if (m.publicAccess === 'Enabled') m.publicAccess = 'SelectedNetworks';
    w.emit('mlo.genai.netrule', { resource: r.name, rule });
    return { out: json({ defaultAction: 'Deny', ipRules: m.rules.filter((x) => !x.includes('/') || /^\d/.test(x)).map((value) => ({ value })), virtualNetworkRules: m.rules.filter((x) => /[a-z]/i.test(x) && x.includes('/') && !/^\d/.test(x)).map((id) => ({ id })) }) };
  },
  'cognitiveservices account network-rule list': (p, w) => {
    const r = foundryOf(w, p);
    const m = mloOf(r);
    return { out: json({ defaultAction: m.publicAccess === 'Enabled' ? 'Allow' : 'Deny', rules: m.rules }) };
  },
  'cognitiveservices account deployment show': (p, w) => {
    const r = foundryOf(w, p);
    req(p, [['--deployment-name', '']]);
    const d = F.deploymentOf(r, one(p, '--deployment-name')!);
    w.emit('mlo.genai.deployshow', { resource: r.name, name: d.name, sku: d.sku, capacity: d.capacity });
    return { out: json({ name: d.name, properties: { model: { format: 'OpenAI', name: d.model }, versionUpgradeOption: /Provisioned/.test(d.sku) ? 'NoAutoUpgrade' : 'OnceNewDefaultVersionAvailable', provisioningState: 'Succeeded' }, sku: { name: d.sku, capacity: d.capacity } }) };
  },
  'deployment group what-if': { run: (p, w) => bicep(p, w, true), when: isMine },
  'deployment group create': { run: (p, w) => bicep(p, w, false), when: isMine },
};

export function az(tokens: string[], w: World): AdminOut | null { return run(AZ, tokens, w); }

/* ------------------------------------------------------------------ */
/* python scripts                                                      */
/* ------------------------------------------------------------------ */
type Run = (argv: string[], w: World) => string;
const need = (argv: string[]) => {
  const f = argv.find((a) => !a.startsWith('-'));
  if (!f || !FILES[f]) throw new SimError(`FileNotFoundError: [Errno 2] No such file or directory: '${f ?? ''}'. Try one of: ${Object.keys(FILES).filter((x) => !x.endsWith('.bicep')).join(', ')}`, 'Python');
  return f;
};

const RUN: Record<string, Run> = {
  'genaiops_env_check.py': (argv, w) => {
    const r = anyFoundry(w, flag(argv, '--resource'));
    const projects = (r.props.projects as string[]).map((x) => x.toLowerCase());
    const lines = [`Foundry resource ${r.name} (${r.rg}, ${r.location})`, ...ENVS.map((e) => `${projects.includes(e) ? 'ok      ' : 'missing '} project ${e}`)];
    const miss = ENVS.filter((e) => !projects.includes(e));
    const m = mloOf(r);
    lines.push(`identity: ${m.identity}   key access: ${m.localAuth ? 'enabled' : 'disabled'}   deployments: ${(r.props.deployments as unknown[]).length}`);
    lines.push(miss.length ? `\n${miss.length} environment project(s) missing: dev, test and prod should be separate projects. Deploy genaiops-foundry.bicep to add them.` : '\nAll three environments have their own project. Deployments live on the resource and are shared.');
    w.emit('mlo.genai.envcheck', { resource: r.name, projects: projects.length, missing: miss.length, passed: miss.length === 0 });
    return lines.join('\n');
  },
  'genaiops_access_audit.py': (argv, w) => {
    const file = need(argv);
    if (!file.startsWith('genaiops-access')) throw new SimError(`KeyError: 'role_assignments'. ${file} is not an access design file.`, 'Python');
    const v1 = file === 'genaiops-access-v1.yaml';
    const findings = v1
      ? ['[auth] API keys are enabled: a leaked key works for anyone', '[auth] the app signs in with a key, not a managed identity', '[roles] support-app holds Owner at contoso-foundry: far more than an app needs', '[roles] support-developers hold Contributor on the whole resource group, including prod']
      : [];
    w.emit('mlo.genai.access', { file, findings: findings.length, passed: findings.length === 0 });
    return [`Reviewing ${file}`, ...findings, findings.length ? `\n${findings.length} findings. Use a managed identity, Foundry User for the app and developers, and scope developers to the dev project.` : 'No findings. Keys are off, the app uses a managed identity, and each role is the narrowest that works.'].join('\n');
  },
  'genaiops_network_check.py': (argv, w) => {
    const r = anyFoundry(w, flag(argv, '--resource'));
    const from = (flag(argv, '--from') ?? 'vnet').toLowerCase();
    if (!['vnet', 'internet'].includes(from)) throw new SimError('ValueError: --from must be vnet or internet.', 'Python');
    const m = mloOf(r);
    const host = `${r.name}.services.ai.azure.com`;
    let result: string; const lines = [`Testing ${host} from ${from === 'vnet' ? 'a VM in vnet-contoso-prod' : 'the public internet'}`];
    if (from === 'internet') {
      if (m.publicAccess === 'Disabled') { lines.push(`${host} resolves to 20.82.118.40 (public)`, 'HTTP 403: public network access is disabled for this resource'); result = 'blocked'; }
      else if (m.publicAccess === 'SelectedNetworks') { lines.push(`${host} resolves to 20.82.118.40 (public)`, `HTTP 403: caller is not in the selected networks (${m.rules.join(', ') || 'no rules yet'})`); result = 'blocked'; }
      else { lines.push(`${host} resolves to 20.82.118.40 (public)`, 'HTTP 401: reachable. Only the missing token stopped this call.'); result = 'open'; }
    } else if (m.pe) { lines.push(`${host} resolves to 10.20.4.5 (private endpoint)`, 'HTTP 401: reachable over the private network. Send a token and it works.'); result = 'private'; }
    else { lines.push(`${host} resolves to 20.82.118.40 (public)`, 'Reachable, but the traffic leaves the virtual network: there is no private endpoint.'); result = 'public'; }
    lines.push(`Public network access: ${m.publicAccess}   Private endpoint: ${m.pe ? 'pe-' + r.name + ' (Approved)' : 'none'}   DNS zones linked: ${m.pe ? DNS_ZONES.length : 0}`);
    w.emit('mlo.genai.netcheck', { resource: r.name, from, result, pe: m.pe, publicAccess: m.publicAccess });
    return lines.join('\n');
  },
  'genaiops_model_picker.py': (argv, w) => {
    const CH: Record<string, [string, string, string]> = {
      triage: ['Phi-4-mini-instruct', 'serverless API', 'narrow, high-volume labelling and routing'],
      refunds: ['o4-mini', 'serverless API', 'multistep reasoning over policy rules'],
      chat: ['gpt-4.1-mini', 'serverless API', 'general support chat at a low price per call'],
      search: ['text-embedding-3-small', 'serverless API', 'embeddings for retrieval, it does not chat'],
      private: ['Llama-3.3-70B-Instruct', 'managed compute', 'open weights you must host yourself'],
    };
    const uc = flag(argv, '--usecase')?.toLowerCase();
    const model = flag(argv, '--model');
    if (!uc) { w.emit('mlo.genai.modelpick', { usecase: 'all', fit: true }); return ['use case   model                    hosting           why', ...Object.entries(CH).map(([k, [m, h, why]]) => `${k.padEnd(10)} ${m.padEnd(24)} ${h.padEnd(17)} ${why}`)].join('\n'); }
    const c = CH[uc];
    if (!c) throw new SimError(`KeyError: '${uc}'. Use one of: ${Object.keys(CH).join(', ')}.`, 'Python');
    const fit = !model || model.toLowerCase() === c[0].toLowerCase();
    w.emit('mlo.genai.modelpick', { usecase: uc, model: model ?? c[0], fit, hosting: c[1] });
    return fit ? `${uc}: ${c[0]} on a ${c[1]}\nWhy: ${c[2]}.` : `${uc}: ${model} is a poor fit.\nBetter: ${c[0]} on a ${c[1]} (${c[2]}).`;
  },
  'genaiops_version_plan.py': (argv, w) => {
    const file = need(argv);
    if (!file.startsWith('genaiops-deployments')) throw new SimError(`KeyError: 'deployments'. ${file} is not a deployments file.`, 'Python');
    const v1 = file === 'genaiops-deployments-v1.yaml';
    const findings = v1
      ? ['[policy] support-chat auto-updates to the default version in production', '[staging] no test deployment to try a new version before customers do', '[retirement] support-chat retires 2026-12-31 with no migration plan']
      : [];
    w.emit('mlo.genai.versionplan', { file, findings: findings.length, passed: findings.length === 0 });
    return [`Reviewing ${file}`, ...findings, findings.length ? `\n${findings.length} findings. Pin the version, add a test deployment and plan the move before the retirement date.` : 'No findings. Prod is pinned, a test deployment goes first, and a provisioned deployment carries the base load.'].join('\n');
  },
  'genaiops_ptu_calc.py': (argv, w) => {
    const tpm = Number(flag(argv, '--tpm'));
    if (!Number.isFinite(tpm) || tpm <= 0) throw new SimError('ValueError: pass --tpm <tokens per minute>, for example --tpm 150000.', 'Python');
    const ptus = Math.ceil(tpm / 3000);
    const base = Math.ceil((ptus * 0.7) / 5) * 5;
    w.emit('mlo.genai.ptu', { tpm, ptus, base });
    return [`peak load: ${tpm.toLocaleString('en-US')} tokens per minute`, `rough estimate: ${ptus} PTUs to cover the peak`, `suggestion: reserve about ${base} PTUs for the steady base load and let a standard deployment absorb spikes`, '(illustrative ratio: size real capacity with the capacity calculator in Foundry, then watch provisioned-managed utilization)'].join('\n');
  },
  'genaiops_prompt_lint.py': (argv, w) => {
    const file = need(argv);
    if (!file.endsWith('.prompty')) throw new SimError(`ValueError: ${file} is not a prompt file. Try genaiops-prompt-a.prompty.`, 'Python');
    const t = FILES[file].toLowerCase();
    const miss: string[] = [];
    if (!t.includes('you are')) miss.push('role');
    if (!t.includes('rules')) miss.push('rules');
    if (!t.includes('format')) miss.push('output format');
    if (!t.includes('{{policy_text}}')) miss.push('grounding context slot');
    w.emit('mlo.genai.promptlint', { file, findings: miss.length, passed: miss.length === 0 });
    return [`Linting ${file}`, ...miss.map((m) => `missing ${m}`), miss.length ? `\n${miss.length} of 4 parts missing.` : 'All four parts present: role, rules, output format and a grounding context slot.'].join('\n');
  },
  'genaiops_prompt_compare.py': (argv, w) => {
    const S: Record<string, [number, number, number]> = { a: [3.1, 3.6, 210], b: [4.4, 4.3, 240], c: [4.3, 4.4, 420] };
    const vs = (flag(argv, '--variants') ?? 'a,b,c').toLowerCase().split(',').map((x) => x.trim());
    const bad = vs.find((v) => !S[v]);
    if (bad || vs.length < 2) throw new SimError(`ValueError: --variants needs two or more of a, b, c${bad ? ` (got '${bad}')` : ''}.`, 'Python');
    const q = (v: string) => (S[v][0] + S[v][1]) / 2;
    const top = Math.max(...vs.map(q));
    const winner = vs.filter((v) => q(v) >= top - 0.1).sort((a, b) => S[a][2] - S[b][2])[0];
    w.emit('mlo.genai.promptcompare', { variants: vs, winner });
    return ['variant  groundedness  relevance  avg tokens', ...vs.map((v) => `${v.padEnd(8)} ${String(S[v][0]).padEnd(13)} ${String(S[v][1]).padEnd(10)} ${S[v][2]}`), `\nwinner: ${winner} (best quality, and among near-equal scores the fewest tokens)`].join('\n');
  },
};

/* ------------------------------------------------------------------ */
/* git on the prompt repo                                              */
/* ------------------------------------------------------------------ */
const FILE = 'genaiops-support.prompty';
const P0 = ['---', 'name: support-assistant', 'model: support-chat', '---', 'system:', 'You are a support assistant for Contoso Retail.', 'Answer in four sentences.'];
const P1 = ['---', 'name: support-assistant', 'model: support-chat', '---', 'system:', 'You are a support assistant for Contoso Retail.', 'Answer only from the Context.', 'Refunds above ₹5,000 need a manager. Never promise a refund.', 'Answer in four sentences.', 'Cite the policy name at the end.'];
const P2 = ['---', 'name: support-assistant', 'model: support-chat', '---', 'system:', 'You are a support assistant for Contoso Retail.', 'Refunds above ₹5,000 need a manager. Never promise a refund.', 'Be brief.'];
interface Commit { h: string; msg: string; text: string[]; parent: number; tags: string[]; branch: string }
interface Repo { commits: Commit[]; heads: Record<string, number>; cur: string }
const repoOf = (w: World): Repo => {
  const a = adm(w);
  return (a.mloGit ??= {
    commits: [
      { h: '90c2e17', msg: 'First support prompt', text: P0, parent: -1, tags: ['v1.0'], branch: 'main' },
      { h: '1f5d6c8', msg: 'Add refund limit and grounding rules', text: P1, parent: 0, tags: ['v1.1'], branch: 'main' },
      { h: '7be03aa', msg: 'Shorten answers', text: P2, parent: 1, tags: ['v1.2'], branch: 'main' },
    ],
    heads: { main: 2 }, cur: 'main',
  } as Repo);
};
function resolve(r: Repo, ref: string): number {
  if (ref === 'HEAD') return r.heads[r.cur];
  const m = ref.match(/^HEAD~(\d+)$/);
  if (m) { let i = r.heads[r.cur]; for (let k = 0; k < Number(m[1]) && i >= 0; k++) i = r.commits[i].parent; if (i < 0) throw new SimError(`fatal: ambiguous argument '${ref}': unknown revision`, 'Git'); return i; }
  if (ref in r.heads) return r.heads[ref];
  const i = r.commits.findIndex((c) => c.tags.includes(ref) || c.h.startsWith(ref));
  if (i < 0) throw new SimError(`fatal: ambiguous argument '${ref}': unknown revision or path not in the working tree.`, 'Git');
  return i;
}
function lineDiff(a: string[], b: string[]): string[] {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: string[] = []; let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] === b[j]) { out.push(' ' + a[i]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) out.push('-' + a[i++]); else out.push('+' + b[j++]); }
  while (i < n) out.push('-' + a[i++]);
  while (j < m) out.push('+' + b[j++]);
  return out;
}
const decor = (r: Repo, i: number) => {
  const c = r.commits[i];
  const heads = Object.entries(r.heads).filter(([, v]) => v === i).map(([k]) => (k === r.cur ? `HEAD -> ${k}` : k));
  const d = [...c.tags.map((t) => `tag: ${t}`), ...heads];
  return d.length ? ` (${d.join(', ')})` : '';
};

function git(args: string[], w: World): AdminOut {
  const r = repoOf(w);
  const [sub, ...rest] = args;
  try {
    if (sub === 'log') {
      const lines: string[] = []; let i = r.heads[r.cur];
      while (i >= 0) { lines.push(`${r.commits[i].h}${decor(r, i)} ${r.commits[i].msg}`); i = r.commits[i].parent; }
      w.emit('mlo.genai.git', { op: 'log', branch: r.cur });
      return { out: lines.join('\n') };
    }
    if (sub === 'status') { w.emit('mlo.genai.git', { op: 'status', branch: r.cur }); return { out: `On branch ${r.cur}\nnothing to commit, working tree clean` }; }
    if (sub === 'diff') {
      const refs = rest.filter((x) => !x.startsWith('-'));
      if (refs.length !== 2) throw new SimError('usage: git -C support-prompts diff <older> <newer>   (for example v1.1 v1.2)', 'Git');
      const a = resolve(r, refs[0]), b = resolve(r, refs[1]);
      const d = lineDiff(r.commits[a].text, r.commits[b].text);
      const changed = d.filter((x) => x[0] !== ' ').length;
      w.emit('mlo.genai.git', { op: 'diff', from: refs[0], to: refs[1], changed });
      return { out: [`diff --git a/${FILE} b/${FILE}`, `--- a/${FILE}`, `+++ b/${FILE}`, ...(changed ? d : ['(no differences)'])].join('\n') };
    }
    if (sub === 'checkout' && rest[0] === '-b') {
      const name = rest[1];
      if (!name) throw new SimError('fatal: option -b requires a branch name', 'Git');
      if (name in r.heads) throw new SimError(`fatal: a branch named '${name}' already exists`, 'Git');
      r.heads[name] = r.heads[r.cur]; r.cur = name;
      w.emit('mlo.genai.git', { op: 'branch', branch: name });
      return { out: `Switched to a new branch '${name}'` };
    }
    if (sub === 'tag') {
      const names: string[] = [];
      for (let k = 0; k < rest.length; k++) { if (rest[k] === '-m') k++; else if (!rest[k].startsWith('-')) names.push(rest[k]); }
      if (!names.length) { w.emit('mlo.genai.git', { op: 'tag-list' }); return { out: r.commits.flatMap((c) => c.tags).sort().join('\n') }; }
      const t = names[0];
      if (r.commits.some((c) => c.tags.includes(t))) throw new SimError(`fatal: tag '${t}' already exists`, 'Git');
      const head = r.commits[r.heads[r.cur]];
      head.tags.push(t);
      w.emit('mlo.genai.git', { op: 'tag', tag: t, commit: head.h, branch: r.cur });
      return { out: '' };
    }
    if (sub === 'revert') {
      const ref = rest.find((x) => !x.startsWith('-'));
      if (!ref) throw new SimError('usage: git -C support-prompts revert <commit or tag>', 'Git');
      const i = resolve(r, ref);
      const c = r.commits[i];
      if (c.parent < 0) throw new SimError('error: cannot revert the first commit', 'Git');
      const h = uuid().slice(0, 7);
      r.commits.push({ h, msg: `Revert "${c.msg}"`, text: r.commits[c.parent].text, parent: r.heads[r.cur], tags: [], branch: r.cur });
      r.heads[r.cur] = r.commits.length - 1;
      w.emit('mlo.genai.git', { op: 'revert', reverted: ref, branch: r.cur });
      return { out: `[${r.cur} ${h}] Revert "${c.msg}"\n 1 file changed, ${Math.abs(c.text.length - r.commits[c.parent].text.length) || 1} line(s) changed` };
    }
  } catch (e) {
    if (e instanceof SimError) return { error: e.message };
    throw e;
  }
  return { error: `git: '${sub ?? ''}' is not handled in this practice repo. Try: log, status, diff <a> <b>, checkout -b <branch>, tag <name>, revert <ref>.` };
}

/* ------------------------------------------------------------------ */
/* shell: cat, python and git                                          */
/* ------------------------------------------------------------------ */
export function shell(tokens: string[], w: World): AdminOut | null {
  const c = tokens[0]?.toLowerCase();
  const rest = tokens.slice(1);
  if (c === 'git' && rest[0] === '-C' && rest[1]?.replace(/\/$/, '') === 'support-prompts') return git(rest.slice(2), w);
  if (c === 'cat' && rest[0]) {
    const f = rest[0].replace(/^\.\//, '');
    if (SCRIPTS[f] || FILES[f]) { w.emit('py.view', { file: f }); return { out: SCRIPTS[f] ?? FILES[f] }; }
    if (f === `support-prompts/${FILE}`) { const r = repoOf(w); w.emit('py.view', { file: FILE }); return { out: r.commits[r.heads[r.cur]].text.join('\n') }; }
  }
  if ((c === 'python' || c === 'python3') && rest[0] && SCRIPTS[rest[0]]) {
    const file = rest[0];
    const emit = (ok: boolean, extra: Record<string, any> = {}) => w.emit('py.run', { file, ok, args: rest.slice(1), ...extra });
    try { const out = RUN[file](rest.slice(1), w); emit(true); return { out }; }
    catch (e) {
      if (e instanceof SimError) { emit(false, { error: e.message.split('\n')[0] }); return { error: `Traceback (most recent call last):\n  File "/home/learner/${file}", line 9, in <module>\n${e.message}` }; }
      throw e;
    }
  }
  return null;
}

export const COMPLETIONS: string[] = [
  'az cognitiveservices account identity assign', 'az cognitiveservices account identity show', 'az cognitiveservices account network-rule add', 'az cognitiveservices account network-rule list', 'az cognitiveservices account deployment show',
  'az deployment group what-if', 'az deployment group create',
  'git -C support-prompts log --oneline', 'git -C support-prompts diff', 'git -C support-prompts tag', 'git -C support-prompts revert',
  ...Object.keys(SCRIPTS).map((s) => `python ${s}`), ...Object.keys(SCRIPTS).map((s) => `cat ${s}`), ...Object.keys(FILES).map((s) => `cat ${s}`),
];
