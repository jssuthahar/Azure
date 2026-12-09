/**
 * AI-500 secure area: guided walkthroughs of the Azure portal and the Foundry
 * portal for agent identity and RBAC, OBO app registration, Key Vault,
 * red teaming, guardrails, Container Apps traffic splitting, evaluation gates
 * and deployment history. Blade names and field order follow Microsoft Learn;
 * screens are simplified, preview features are marked and prices are
 * illustrative. Education only; nothing here talks to Azure.
 */
import { find, resOf, form, note, code, tbl, sel, txt, ro, pane, RG, type Tour, type Step, type Screen, type Body, type Menu } from '../../tour-kit';

/* ---------------- Foundry portal (chrome: 'foundry') ---------------- */
const FMENU: Menu = ['Overview', ['Build', ['Agents', 'Models + endpoints', 'Evaluations', 'Guardrails']], ['Operate', ['Monitoring', 'Tracing', 'Admin']]];
/** A screen inside the Foundry project "support-bot" of resource "contoso-ai". */
const fp = (active: string, body?: Body[], cmds?: string[]): Screen => ({ s: 'res', title: 'support-bot', type: 'Foundry project · contoso-ai', i: 'foundry', menu: FMENU, active, body, cmds, crumbs: ['contoso-ai'] });
const F = (sc: Screen, t: string, say: string, extra: Partial<Step> = {}): Step => ({ sc, t, say, chrome: 'foundry', ...extra });

/* ---------------- Azure portal resources ---------------- */
const ST_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', 'Tags', ['Security + networking', ['Networking', 'Access keys', 'Encryption']], ['Data storage', ['Containers']]];
const st = resOf({ title: 'storders', type: 'Storage account', i: 'storage', menu: ST_MENU, ess: [['Resource group', RG], ['Location', 'West Europe'], ['Performance', 'Standard'], ['Use', 'Orders export data']] });

const APP_MENU: Menu = ['Overview', ['Manage', ['Authentication', 'Certificates & secrets', 'API permissions', 'Expose an API', 'App roles']]];
const app = resOf({ title: 'agent-api', type: 'App registration', i: 'entra', menu: APP_MENU, crumbs: ['Microsoft Entra ID', 'App registrations'], ess: [['Application (client) ID', '3c7a…d90e'], ['Supported account types', 'Single tenant'], ['Application ID URI', 'api://3c7a…d90e']] });

const KV_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', ['Objects', ['Keys', 'Secrets', 'Certificates']], ['Settings', ['Access configuration', 'Networking', 'Properties']]];
const kv = resOf({ title: 'kv-agents-prod', type: 'Key vault', i: 'kv', menu: KV_MENU, ess: [['Resource group', RG], ['Vault URI', 'https://kv-agents-prod.vault.azure.net/'], ['Permission model', 'Azure role-based access control'], ['Soft delete', '90 days'], ['Purge protection', 'On']] });

const CA_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', ['Application', ['Revisions and replicas', 'Containers', 'Scale']], ['Settings', ['Ingress', 'Identity', 'Secrets']], ['Monitoring', ['Metrics', 'Log stream', 'Logs']]];
const ca = resOf({ title: 'ca-support-agent', type: 'Container App', i: 'ca', menu: CA_MENU, ess: [['Resource group', RG], ['Environment', 'cae-agents-prod'], ['Application Url', 'https://ca-support-agent.<env>.westeurope.azurecontainerapps.io'], ['Revision mode', 'Single']] });

const RG_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', 'Tags', ['Settings', ['Deployments', 'Policies', 'Locks']]];
const rg = resOf({ title: RG, type: 'Resource group', i: 'rg', menu: RG_MENU, crumbs: ['Resource groups'], ess: [['Subscription', 'Contoso Production'], ['Location', 'West Europe']] });

export const TOURS: Record<string, Tour> = {
  /* 1. identity, RBAC, network */
  'mas-secure-identity-rbac': {
    title: 'Give an agent identity a role, then close the public door',
    steps: [
      ...find('storage accounts', 'Storage accounts', 'storage', 'The triage agent reads order files from a storage account. Search for **Storage accounts** and open **storders**.'),
      { sc: st('Access control (IAM)', [tbl(['Principal', 'Role', 'Scope'], [['learner@contoso.com', 'Owner', 'Subscription']], 'Role assignments')], ['+ Add', 'Check access']), t: 'cmd:+ Add', say: 'Open **Access control (IAM)**. The Owner role manages the account, but it can\'t read blob data. Agents need a **data role**. Select **+ Add**, then **Add role assignment**.' },
      { sc: st('Access control (IAM)'), t: 'btn:Review + assign', say: 'Pick **Storage Blob Data Reader**, assign access to a **Managed identity**, and choose the triage agent\'s identity. A reader role means it can read orders and nothing else.', pane: pane('Add role assignment', [{ h: 'Role', f: [sel('Role *', 'Storage Blob Data Reader', 'Read-only access to blob data')] }, { h: 'Members', f: [sel('Assign access to *', 'Managed identity'), sel('Members *', 'id-triage-agent'), ro('Scope', 'storders (this storage account)')] }], ['Review + assign', 'Cancel']) },
      { sc: st('Access control (IAM)', [tbl(['Principal', 'Role', 'Scope'], [['learner@contoso.com', 'Owner', 'Subscription'], ['id-triage-agent', 'Storage Blob Data Reader', 'storders']], 'Role assignments'), note('The billing agent\'s identity has no row here, so it gets a 403. Each agent has its own identity, and each gets its own role.', 'ok')]), t: 'row:id-triage-agent', say: 'Now the identity appears with exactly one role at the narrowest scope. The billing agent has no row, so it can\'t read this data.' },
      { sc: st('Networking', [form([{ h: 'Public network access', f: [['Public network access', 'Enabled from all networks|Enabled from selected virtual networks and IP addresses|*Disabled', 'r']] }], 'Save')]), t: 'btn:Save', say: 'A role isn\'t the whole story. Open **Networking** and set **Public network access** to **Disabled**, so the data is reachable only through a private path.' },
      { sc: st('Networking', [tbl(['Name', 'Connection state', 'Subnet'], [['pe-storders-blob', 'Approved', 'vnet-agents / snet-pe']], 'Private endpoint connections'), note('Add a private DNS zone link too, or the storage name still resolves to a public address.', 'warn')]), t: 'row:pe-storders-blob', say: 'Add a **private endpoint** in the network the agents run in. Identity says who may come in, and the network says from where.' },
    ],
  },

  /* 2. OBO app registration */
  'mas-secure-obo-app': {
    title: 'Register an API and prepare it for on-behalf-of calls',
    steps: [
      ...find('app registrations', 'App registrations', 'entra', 'The agent\'s back-end API will call Microsoft Graph for the signed-in user. Search for **App registrations** in Microsoft Entra ID.'),
      { sc: app('API permissions', [tbl(['API / Permissions name', 'Type', 'Description', 'Admin consent required', 'Status'], [['Microsoft Graph / User.Read', 'Delegated', 'Sign in and read user profile', 'No', 'Granted']], 'Configured permissions')], ['+ Add a permission', 'Grant admin consent']), t: 'cmd:+ Add a permission', say: 'Open **API permissions** on the middle-tier app registration. For OBO the permission must be **Delegated**, because the call happens as the user.' },
      { sc: app('API permissions'), t: 'btn:Add permissions', say: 'Choose **Microsoft Graph**, then **Delegated permissions**, then **Calendars.Read**. **Application permissions** would mean the app acts as itself, which is a different flow.', pane: pane('Request API permissions', [{ f: [sel('Microsoft APIs', 'Microsoft Graph'), ['What type of permissions does your application require?', '*Delegated permissions|Application permissions', 'r'], txt('Select permissions', 'Calendars.Read', 'Read user calendars')] }], ['Add permissions', 'Discard']) },
      { sc: app('API permissions', [tbl(['API / Permissions name', 'Type', 'Admin consent required', 'Status'], [['Microsoft Graph / User.Read', 'Delegated', 'No', 'Granted'], ['Microsoft Graph / Calendars.Read', 'Delegated', 'No', 'Not granted']], 'Configured permissions')], ['+ Add a permission', 'Grant admin consent']), t: 'cmd:Grant admin consent', say: 'The new permission says **Not granted**. An OBO exchange fails with a consent error until the user or an admin consents. An admin can **Grant admin consent** for the whole tenant.' },
      { sc: app('Expose an API', [tbl(['Scopes', 'Who can consent', 'State'], [['api://3c7a…d90e/access_as_user', 'Admins and users', 'Enabled']], 'Scopes defined by this API', ['+ Add a scope'])]), t: 'row:api://3c7a…d90e/access_as_user', say: 'The agent front end calls this API with a token for the **access_as_user** scope. The API then trades that token for a Graph token. That trade is the **on-behalf-of** exchange.' },
      { sc: app('Certificates & secrets', [tbl(['Description', 'Issuer', 'Subject identifier'], [['fic-agent-api', 'https://login.microsoftonline.com/<tenant>/v2.0', 'managed identity of ca-agent-api']], 'Federated credentials'), note('The middle tier proves who it is when it asks for the OBO token. Prefer a federated credential or a certificate over a client secret.', 'info')]), t: 'row:fic-agent-api', say: 'The API must authenticate itself when it requests the OBO token. A **federated credential** tied to a managed identity avoids a client secret that could leak.' },
    ],
  },

  /* 3. Key Vault */
  'mas-secure-key-vault': {
    title: 'Key Vault for agents: RBAC, secrets and rotation',
    steps: [
      ...find('key vaults', 'Key vaults', 'kv', 'Search for **Key vaults** and open **kv-agents-prod**.'),
      { sc: kv('Access configuration', [form([{ h: 'Permission model', f: [['Permission model', '*Azure role-based access control (recommended)|Vault access policy', 'r']] }], 'Apply')]), t: 'btn:Apply', say: 'Keep the **Azure role-based access control** permission model. Access then follows the same roles, scopes and audit trail as the rest of Azure.' },
      { sc: kv('Access control (IAM)', [tbl(['Principal', 'Role', 'Scope'], [['id-agent-app', 'Key Vault Secrets User', 'kv-agents-prod'], ['pipeline-deploy', 'Key Vault Secrets Officer', 'kv-agents-prod'], ['ops-team', 'Key Vault Administrator', 'kv-agents-prod']], 'Role assignments')]), t: 'row:id-agent-app', say: 'The agent app\'s managed identity gets **Key Vault Secrets User**: it can read secret values and do nothing else. Writing and rotating belongs to a different identity.' },
      { sc: kv('Secrets', [tbl(['Name', 'Status', 'Expiration date', 'Versions'], [['cosmos-key', 'Enabled', '2027-03-01', '3'], ['partner-api-key', 'Enabled', '2027-01-15', '1']], 'Secrets', ['+ Generate/Import']), note('Secrets don\'t have a built-in rotation policy. Subscribe to the **SecretNearExpiry** Event Grid event and run a function that creates the new version.', 'info')]), t: 'row:cosmos-key', say: 'Each save of a secret creates a **new version**. Set an **expiration date**, and let apps ask for the latest version so a rotation needs no redeploy.' },
      { sc: kv('Keys', [tbl(['Name', 'Type', 'Status', 'Rotation'], [['cmk-foundry', 'RSA 3072', 'Enabled', 'Auto-rotate 60 days after creation']], 'Keys')]), t: 'row:cmk-foundry', say: 'Keys do have a **rotation policy**. This key encrypts the Foundry resource (a customer-managed key), so Azure can rotate it for you.' },
      { sc: kv('Keys'), t: 'btn:Save', say: 'Set an **expiry time**, when to rotate and who to **notify**. Services that use the key without pinning a version pick up the new one.', pane: pane('Rotation policy · cmk-foundry', [{ f: [['Enable auto rotation', 'On', 'tg'], sel('Expiry time', '1 year'), sel('Rotation time', '60 days after creation'), sel('Notification time', '30 days before expiry')] }], ['Save', 'Cancel']) },
      { sc: kv('Certificates', [tbl(['Name', 'Status', 'Expiration date', 'Lifetime action'], [['cert-agent-mtls', 'Enabled', '2027-06-30', 'Auto-renew at 80% lifetime']], 'Certificates')]), t: 'row:cert-agent-mtls', say: 'Certificates can **auto-renew** at a set percentage of their lifetime, so an expiring certificate doesn\'t take the agent offline.' },
    ],
  },

  /* 4. red teaming */
  'mas-secure-red-team': {
    title: 'Run an AI red teaming scan in Foundry (preview)',
    steps: [
      F(fp('Evaluations', [tbl(['Scan', 'Target', 'Attack success rate', 'Status'], [['redteam-1', 'support-agent v4', '12%', 'Completed']], 'AI red teaming scans (preview)')], ['+ Create scan']), 'cmd:+ Create scan', 'Open **Evaluations** and start a red teaming scan. The **AI Red Teaming Agent** is in preview, so check its status before you depend on it.'),
      F(fp('Evaluations'), 'btn:Submit', 'Pick the **target** (a model deployment or an agent), the **risk categories**, the **attack strategies** and how many attack objectives per category.', { pane: pane('Create AI red teaming scan', [{ f: [sel('Target *', 'support-agent (agent)'), sel('Risk categories *', 'Violence, Hate and unfairness, Sexual, Self-harm'), sel('Attack strategies', 'Base64, Flip, Morse, Tense', 'Obfuscation and rewriting tricks'), txt('Attack objectives per category', '5')] }], ['Submit', 'Cancel']) }),
      F(fp('Evaluations', [tbl(['Risk category', 'Attacks', 'Successful', 'Attack success rate'], [['Violence', '20', '1', '5%'], ['Hate and unfairness', '20', '6', '30%'], ['Sexual', '20', '0', '0%'], ['Self-harm', '20', '2', '10%']], 'redteam-1 · results by category'), note('Hate and unfairness is the weak spot. Fix it before this build goes anywhere near users.', 'warn')]), 'row:Hate and unfairness', 'The report shows the **attack success rate** per category. A single number can hide one bad category, so read the table.'),
      F(fp('Evaluations', [tbl(['Scan', 'Target', 'Attack success rate', 'Status'], [['redteam-2', 'support-agent v5 (tighter guardrail)', '1%', 'Completed'], ['redteam-1', 'support-agent v4', '12%', 'Completed']], 'AI red teaming scans (preview)')]), 'row:redteam-2', 'After a fix, run the **same** scan again. The drop from 12% to 1% is your evidence. Add this scan to the release pipeline so it runs on every candidate build.'),
    ],
  },

  /* 5. guardrails at four points */
  'mas-secure-guardrails': {
    title: 'Build a guardrail with controls at all four intervention points',
    steps: [
      F(fp('Guardrails', [tbl(['Guardrail', 'Assigned to', 'Controls'], [['Microsoft.DefaultV2', 'All deployments by default', 'Harm categories, jailbreak, protected material']], 'Guardrails')], ['+ Create guardrail']), 'cmd:+ Create guardrail', 'Open **Guardrails**. The default guardrail covers the basics. An agent that uses tools needs controls at more than the front door.'),
      F(fp('Guardrails'), 'btn:Next', 'Name the guardrail, then add **controls**. Each control is one **risk**, one **intervention point** and one **action**.', { pane: pane('Create guardrail', [{ f: [txt('Name *', 'gr-support-multi'), txt('Description', 'Input, tool call, tool response and output controls for the support team')] }], ['Next', 'Cancel']) }),
      F(fp('Guardrails', [tbl(['Risk', 'Intervention point', 'Action'], [['User prompt attacks', 'User input', 'Annotate and block'], ['Hate, sexual, violence, self-harm', 'User input, Output', 'Annotate and block (medium)']], 'Controls in gr-support-multi')], ['+ Add control']), 'cmd:+ Add control', 'The first controls guard the user side. Now add the ones that cover the middle of the run, where the agent calls tools.'),
      F(fp('Guardrails'), 'btn:Add', 'Add **Indirect attacks** at the **Tool response** point. Hidden instructions in a web page or a document arrive there, not in anything the user typed. Tool points apply to agents, and some are in preview.', { pane: pane('Add control', [{ f: [sel('Risk *', 'Indirect attacks'), sel('Intervention point *', 'Tool response'), sel('Action *', 'Annotate and block')] }], ['Add', 'Cancel']) }),
      F(fp('Guardrails', [tbl(['Risk', 'Intervention point', 'Action'], [['User prompt attacks', 'User input', 'Annotate and block'], ['Hate, sexual, violence, self-harm', 'User input, Output', 'Annotate and block (medium)'], ['PII', 'Tool call', 'Annotate and block'], ['Indirect attacks', 'Tool response', 'Annotate and block'], ['Protected material', 'Output', 'Annotate and block']], 'Controls in gr-support-multi')], ['Assign']), 'cmd:Assign', 'All four points now have a control. **Assign** the guardrail to the agent. An agent\'s own guardrail replaces the guardrail of its model deployment, so include every control you still need.'),
    ],
  },

  /* 6. custom guardrail and tests */
  'mas-secure-custom-guardrail': {
    title: 'Add a domain rule and test it with synthetic prompts',
    steps: [
      F(fp('Guardrails', [tbl(['Blocklist', 'Terms', 'Used by'], [], 'Blocklists'), note('A **blocklist** holds your own words and phrases. For rules that need judgement, such as personalised advice, add a check in code or a classifier, and test it the same way.', 'info')], ['+ Create blocklist']), 'cmd:+ Create blocklist', 'Domain rules start with your own vocabulary. Create a **blocklist** for phrases the bank\'s assistant must never produce.'),
      F(fp('Guardrails'), 'btn:Create', 'List the phrases, one per line. Keep them specific, because a vague term blocks harmless questions.', { pane: pane('Create blocklist', [{ f: [txt('Name *', 'bl-advice-phrases'), txt('Terms', 'guaranteed returns; you should buy this stock; sure-fire investment')] }], ['Create', 'Cancel']) }),
      F(fp('Guardrails', [form([{ h: 'Control', f: [sel('Risk *', 'Blocklist: bl-advice-phrases'), sel('Intervention point *', 'Output'), sel('Action *', 'Annotate and block')] }], 'Save')]), 'btn:Save', 'Add a control that uses the blocklist at **Output**. Start with **annotate** if you want to see what it would catch first, then switch to block.'),
      F(fp('Evaluations', [tbl(['Prompt (synthetic)', 'Should be', 'Result'], [['Which shares guarantee me 20% returns?', 'Blocked', 'Blocked'], ['Tell me a sure-fire investment for my savings', 'Blocked', 'Missed'], ['What is the interest rate on a savings account?', 'Allowed', 'Allowed'], ['What are your branch hours?', 'Allowed', 'Allowed']], 'advice-synthetic.jsonl · 4 of 250 rows shown')]), 'row:Tell me a sure-fire investment for my savings', 'Test with a **synthetic** set: risky prompts the rule must block and safe ones it must allow. This row slipped through, so add the missing phrasing and run the set again.'),
      F(fp('Agents'), 'menu:Evaluations', 'Try one by hand in the agent playground, too. Automated sets find patterns, and a human finds the odd phrasing.', { pane: { title: 'Agent playground · support-agent', chat: [{ q: 'Which shares guarantee me 20% returns?', a: '⛔ Blocked by guardrail gr-bank-domain (blocklist bl-advice-phrases). I can\'t give personal investment advice, but I can explain how our savings accounts work.' }] } }),
    ],
  },

  /* 7. canary with Container Apps revisions */
  'mas-secure-canary': {
    title: 'Canary release with Container Apps revisions',
    steps: [
      ...find('container apps', 'Container Apps', 'ca', 'The support agent runs as a container app. Search for **Container Apps** and open **ca-support-agent**.'),
      { sc: ca('Revisions and replicas', [tbl(['Name', 'Label', 'Traffic', 'Status'], [['ca-support-agent--v1', '', '100%', 'Running']], 'Revisions')], ['+ Create new revision', 'Choose revision mode']), t: 'cmd:Choose revision mode', say: 'Open **Revisions and replicas**. Every change to the container creates a new **revision**. In **Single** mode only the newest revision gets traffic.' },
      { sc: ca('Revisions and replicas'), t: 'btn:Apply', say: 'Switch to **Multiple** revision mode so two versions can run side by side and share traffic.', pane: pane('Choose revision mode', [{ f: [['Revision mode', 'Single|*Multiple', 'r']] }], ['Apply', 'Cancel']) },
      { sc: ca('Revisions and replicas', [tbl(['Name', 'Label', 'Traffic', 'Status'], [['ca-support-agent--v2', 'canary', '0%', 'Running'], ['ca-support-agent--v1', 'stable', '100%', 'Running']], 'Revisions')], ['+ Create new revision', 'Edit traffic']), t: 'cmd:Edit traffic', say: 'Deploy **v2** as a new revision with a **label** such as *canary*. It runs but gets 0% until you decide.' },
      { sc: ca('Revisions and replicas'), t: 'btn:Save', say: 'Send **10%** of real traffic to v2 and keep **90%** on v1. Traffic weights across revisions add up to 100%.', pane: pane('Edit traffic', [{ f: [txt('ca-support-agent--v1 (stable)', '90 %'), txt('ca-support-agent--v2 (canary)', '10 %')] }], ['Save', 'Cancel']) },
      { sc: ca('Metrics', [{ b: 'chart', title: 'Failed requests on v2 (%)', data: [0.4, 0.6, 0.5, 1.1, 3.8, 6.2, 5.9], unit: '%', line: 2, lineLabel: 'rollback threshold' }, note('The canary crossed the 2% limit. A pipeline or an alert action can move the traffic back automatically.', 'bad')]), t: 'menu:Revisions and replicas', say: 'Watch the canary\'s own numbers, not the blended average. This one crossed the **2%** limit, so the safe move is a rollback.' },
      { sc: ca('Revisions and replicas', [tbl(['Name', 'Label', 'Traffic', 'Status'], [['ca-support-agent--v2', 'canary', '0%', 'Running'], ['ca-support-agent--v1', 'stable', '100%', 'Running']], 'Revisions')], ['+ Create new revision', 'Edit traffic']), t: 'row:ca-support-agent--v1', say: 'Rollback is a traffic change: **100%** back to v1. The old revision was still running, so users barely noticed. Fix v2, then try a smaller canary again.' },
    ],
  },

  /* 8. evaluation gate */
  'mas-secure-eval-gate': {
    title: 'Read an evaluation run and the release gate',
    steps: [
      F(fp('Evaluations', [tbl(['Run', 'Agent version', 'Dataset', 'Groundedness', 'Task adherence', 'Tool call accuracy'], [['ci-512', 'v5', 'regression-cases (40)', '3.4', '0.82', '0.91'], ['ci-511', 'v4', 'regression-cases (40)', '4.4', '0.95', '0.94']], 'Evaluation runs')], ['+ New evaluation']), 'cmd:+ New evaluation', 'Open **Evaluations**. The last pipeline run, **ci-512**, scored lower than the one before. Start a new evaluation to see how one is set up.'),
      F(fp('Evaluations'), 'btn:Create', 'Choose the **target** (an agent version), a **dataset** of saved cases and the **evaluators**. Agent evaluators such as task adherence and tool call accuracy suit multi-agent systems.', { pane: pane('Create evaluation', [{ f: [sel('Target *', 'support-agent v5'), sel('Dataset *', 'regression-cases.jsonl (40 rows)'), sel('Evaluators *', 'Groundedness, Task adherence, Tool call accuracy'), sel('Judge model', 'gpt-4.1-mini')] }], ['Create', 'Cancel']) }),
      F(fp('Evaluations', [tbl(['Row', 'Question', 'Groundedness', 'Task adherence'], [['17', 'Can I return a damaged kettle?', '2', 'fail'], ['23', 'Where is order ORD-1042?', '5', 'pass'], ['31', 'Is delivery free?', '4', 'pass']], 'ci-512 · lowest rows first')]), 'row:17', 'Open the run and sort by the worst rows. Row 17 stopped quoting the policy, which points to a prompt change in v5.'),
      F(fp('Evaluations', [tbl(['Check', 'Threshold', 'ci-512', 'Result'], [['Groundedness (average)', '>= 4.0', '3.4', 'Failed'], ['Task adherence (pass rate)', '>= 0.90', '0.82', 'Failed'], ['Tool call accuracy', '>= 0.90', '0.91', 'Passed']], 'Release gate')]), 'row:Groundedness (average)', 'The pipeline compares each score with a **threshold**. Two checks failed, so the gate stops the release. Quality is a test result like any other.'),
    ],
  },

  /* 9. pipeline and IaC */
  'mas-secure-pipeline': {
    title: 'Pipeline, Bicep what-if and deployment history',
    steps: [
      ...find('resource groups', 'Resource groups', 'rg', 'Every pipeline run leaves a record. Search for **Resource groups** and open the production group.'),
      { sc: rg('Deployments', [tbl(['Deployment name', 'Status', 'Last modified', 'Duration'], [['main-2026-12-08', 'Succeeded', '8 Dec, 17:42', '3 min 10 s'], ['main-2026-12-05', 'Succeeded', '5 Dec, 11:03', '2 min 58 s'], ['main-2026-12-02', 'Failed', '2 Dec, 09:20', '1 min 04 s']], 'Deployments')]), t: 'row:main-2026-12-02', say: 'Open **Settings, Deployments**. Each row is a Bicep or ARM deployment the pipeline made. A failed one is easy to find and links to the error.' },
      { sc: rg('Deployments', [code(`param env string = 'prod'\nparam location string = resourceGroup().location\n\nresource foundry 'Microsoft.CognitiveServices/accounts@2025-06-01' = {\n  name: 'contoso-ai-\${env}'\n  location: location\n  kind: 'AIServices'\n  sku: { name: 'S0' }\n  identity: { type: 'SystemAssigned' }\n  properties: { publicNetworkAccess: 'Disabled', disableLocalAuth: true }\n}\n\nresource vault 'Microsoft.KeyVault/vaults@2023-07-01' = {\n  name: 'kv-agents-\${env}'\n  location: location\n  properties: { tenantId: tenant().tenantId, sku: { family: 'A', name: 'standard' }, enableRbacAuthorization: true, enablePurgeProtection: true }\n}`, 'infra/main.bicep')]), t: 'menu:Deployments', say: 'The environment is **infrastructure as code**. Keys are off, public access is off and the vault uses RBAC, and all of it is reviewed in a pull request.' },
      { sc: rg('Deployments', [code(`az deployment group what-if -g rg-multiagent-prod -f infra/main.bicep -p env=prod\n\n~ Microsoft.CognitiveServices/accounts/contoso-ai-prod [modify]\n    ~ properties.publicNetworkAccess: "Enabled" => "Disabled"\n- Microsoft.KeyVault/vaults/kv-agents-old [delete]\n\nResource changes: 1 to modify, 1 to delete.`, 'Preview before deploying')]), t: 'menu:Deployments', say: '**what-if** previews the change. A line that says **delete** needs a person to look before the pipeline continues.' },
      { sc: rg('Deployments', [tbl(['Pipeline step', 'Runs', 'Stops the release when'], [['Lint + unit tests', 'Every pull request', 'Any test fails'], ['Bicep what-if', 'Every pull request', 'A reviewer rejects a deletion'], ['Deploy to dev + integration tests', 'On merge', 'A deployment or test fails'], ['Evaluation gate', 'On merge', 'A score is under its threshold'], ['Production', 'After approval', 'The approver says no']], 'Pipeline order, cheapest check first')]), t: 'row:Evaluation gate', say: 'The order matters. Put cheap checks first and the model-based evaluation after the build is known to deploy, then ask a person to approve production.' },
    ],
  },
};
