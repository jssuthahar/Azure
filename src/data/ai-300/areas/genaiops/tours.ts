/**
 * AI-300 genaiops area: guided walkthroughs of the new Azure portal (the
 * Foundry resource blades), the Foundry portal (ai.azure.com) and a Git
 * pull request. Tour ids start mlo-genaiops-. Screens are simplified and the
 * names are the Contoso support-assistant team's. Education only.
 */
import { find, wizard, done, proj, resOf, form, note, code, tbl, sel, txt, ro, pane, type Tour, type Step, type Screen, type Body, type Menu } from '../../tour-kit';

const GRG = 'rg-genaiops-prod';

/* ---------------- the Foundry resource in the Azure portal ---------------- */
const FR_MENU: Menu = ['Overview', 'Access control (IAM)', ['Resource Management', ['Keys and Endpoint', 'Identity', 'Networking', 'Model deployments', 'Projects']], ['Monitoring', ['Metrics', 'Alerts']]];
const fr = resOf({ title: 'contoso-foundry', type: 'Microsoft Foundry', i: 'foundry', menu: FR_MENU, crumbs: [GRG], ess: [['Resource group', GRG], ['Kind', 'AIServices'], ['Location', 'Central India'], ['Pricing tier', 'Standard (S0)']], cmds: ['Go to Foundry portal'] });
const FRC = ['Basics', 'Network', 'Identity', 'Tags', 'Review + create'];

/* ---------------- the Foundry portal ---------------- */
const FMENU: Menu = ['Overview', ['Discover', ['Model catalog']], ['Build', ['Agents', 'Models + endpoints', 'Playgrounds', 'Evaluations']], ['Operate', ['Monitoring', 'Tracing']], ['Management center', ['Admin']]];
const fp = (name: string) => (active: string, body?: Body[], cmds?: string[]): Screen => ({ s: 'res', title: name, type: 'Foundry project · contoso-foundry', i: 'foundry', menu: FMENU, active, body, cmds, crumbs: ['contoso-foundry'] });
const prod = fp('support-prod');
const dev = fp('support-dev');
const F = (sc: Screen, t: string, say: string, extra: Partial<Step> = {}): Step => ({ sc, t, say, chrome: 'foundry', ...extra });

export const TOURS: Record<string, Tour> = {
  'mlo-genaiops-environments': {
    title: 'Create a Foundry resource and one project per environment',
    steps: [
      ...find('microsoft foundry', 'Microsoft Foundry', 'foundry', 'Search for **Microsoft Foundry**. One Foundry resource holds the models, the networking and the billing for a team.'),
      ...wizard('Create a Foundry resource', ['Microsoft Foundry'], FRC, [
        { tab: 0, say: 'Put the resource in a resource group made for it, and give it a **globally unique name**. The name becomes its endpoint: `contoso-foundry.services.ai.azure.com`.', groups: [proj(GRG), { h: 'Instance details', f: [txt('Name *', 'contoso-foundry'), sel('Region *', 'Central India'), sel('Default project name', 'support-prod')] }] },
        { tab: 2, say: 'On **Identity**, keep the **system-assigned managed identity** on. Later lessons give it roles instead of using keys.', t: 'btn:Review + create', groups: [{ h: 'Managed identity', f: [sel('System assigned', 'On', 'The resource can reach Key Vault and Storage as itself.')] }] },
        { tab: 4, say: 'Review the settings and **Create**. A team that runs dev, test and prod usually creates the resource once and adds projects next.', groups: [{ h: 'Summary', f: [['Name', 'contoso-foundry', 'i'], ['Resource group', GRG, 'i'], ['Default project', 'support-prod', 'i']] }] },
      ]),
      done('contoso-foundry', 'The resource exists with one default project. Open it to add more projects.', GRG),
      { sc: fr('Projects', [tbl(['Project', 'Purpose', 'Created'], [['support-prod', 'Production traffic', 'today']], 'Projects')], ['+ New project']), t: 'cmd:+ New project', say: 'Projects are the working areas inside the resource. Add one for **dev** and one for **test**, so experiments never run next to customers.' },
      { sc: fr('Projects'), t: 'btn:Create', say: 'Name it for its environment. Each project gets its own endpoint, connections, files and access list.', pane: pane('New project', [{ f: [txt('Project name *', 'support-dev'), ro('Foundry resource', 'contoso-foundry')] }], ['Create', 'Cancel']) },
      F(dev('Overview', [note('Project endpoint: `https://contoso-foundry.services.ai.azure.com/api/projects/support-dev`. Apps call this endpoint with a Microsoft Entra ID token.', 'info'), tbl(['Project', 'Environment', 'Deployments visible'], [['support-dev', 'Dev', 'gpt-4.1-mini (shared)'], ['support-test', 'Test', 'gpt-4.1-mini (shared)'], ['support-prod', 'Prod', 'gpt-4.1-mini (shared)']], 'Projects in contoso-foundry')]), 'row:support-dev', 'Open the project in the Foundry portal. Notice the model deployment is **shared** by all three projects, because it lives on the resource.'),
    ],
  },

  'mlo-genaiops-identity': {
    title: 'Give the support app a managed identity and the least role it needs',
    steps: [
      { sc: fr('Identity', [form([{ h: 'System assigned', f: [sel('Status', 'On'), ro('Object (principal) ID', '7d21…c0e9')] }], 'Save')]), t: 'btn:Save', say: 'A **managed identity** is an identity Azure creates and looks after. The resource can use it to reach other services with no password to store.' },
      { sc: fr('Access control (IAM)', [tbl(['Name', 'Role', 'Scope'], [['id-support-app', '(none yet)', 'contoso-foundry']], 'Role assignments')], ['+ Add']), t: 'cmd:+ Add', say: 'Access is granted in **Access control (IAM)**. An identity with no role gets a **403**. Having an identity is not the same as having access.' },
      { sc: fr('Access control (IAM)'), t: 'btn:Review + assign', say: 'Pick the narrowest role that does the job. **Foundry User** lets an app call the models. It can\'t change the resource. Keep **Owner** and **Contributor** for the people who manage it.', pane: pane('Add role assignment', [{ f: [sel('Role *', 'Foundry User', 'Data actions on the Foundry resource, no management rights'), sel('Assign access to', 'Managed identity'), sel('Members', 'id-support-app'), ro('Scope', '/…/rg-genaiops-prod/…/contoso-foundry')] }], ['Review + assign', 'Cancel']) },
      { sc: fr('Access control (IAM)', [tbl(['Name', 'Role', 'Scope'], [['id-support-app', 'Foundry User', 'contoso-foundry'], ['Priya (platform lead)', 'Contributor', 'rg-genaiops-prod'], ['Support developers', 'Foundry User', 'support-dev']], 'Role assignments')]), t: 'row:id-support-app', say: 'The result: the app can call models, platform admins can manage, and developers can use only the dev project. Scope narrows who gets what, where.' },
      { sc: fr('Keys and Endpoint', [note('Key access is turned off for production (`disableLocalAuth: true`, set in the Bicep file or by Azure Policy). Apps sign in with Microsoft Entra ID and `DefaultAzureCredential`.', 'ok'), tbl(['Setting', 'Value'], [['Endpoint', 'https://contoso-foundry.services.ai.azure.com/'], ['Authentication', 'Microsoft Entra ID only']], 'Keys and Endpoint')]), t: 'menu:Keys and Endpoint', say: 'Finish by removing the key path. If keys stay on, a leaked key still works for anyone.' },
    ],
  },

  'mlo-genaiops-network': {
    title: 'Close public access and add a private endpoint',
    steps: [
      { sc: fr('Networking', [form([{ h: 'Firewalls and virtual networks', p: 'Choose who can reach the resource endpoint.', f: [sel('Public network access', 'All networks, including the internet'), ro('Private endpoints', '0')] }], 'Save')]), t: 'f:Public network access', say: 'By default the endpoint answers on the public internet (a valid token is still needed). For production, change that.' },
      { sc: fr('Networking', [form([{ h: 'Firewalls and virtual networks', f: [sel('Public network access', 'Disabled'), ro('Private endpoints', '0')] }], 'Save')]), t: 'btn:Save', say: '**Disabled** blocks every public caller. **Selected networks** is the middle option: named subnets and IP ranges only. A private endpoint is the strongest.' },
      { sc: fr('Networking', [tbl(['Name', 'Connection state', 'Subnet'], [], 'Private endpoint connections', ['+ Private endpoint'])], ['+ Private endpoint']), t: 'cmd:+ Private endpoint', say: 'A **private endpoint** gives the resource a private IP inside your virtual network.' },
      ...wizard('Create a private endpoint', ['contoso-foundry', 'Networking'], ['Basics', 'Resource', 'Virtual Network', 'DNS', 'Review + create'], [
        { tab: 2, say: 'Choose the **virtual network and subnet** where the app runs. The endpoint gets an IP from this subnet.', t: 'btn:Next', groups: [{ h: 'Networking', f: [sel('Virtual network *', 'vnet-contoso-prod'), sel('Subnet *', 'snet-private-endpoints (10.20.4.0/24)')] }] },
        { tab: 3, say: 'Keep **Integrate with private DNS zone** on. Without it the name still resolves to the public address, and your app can\'t find the private endpoint.', t: 'btn:Review + create', groups: [{ h: 'Private DNS integration', f: [sel('Integrate with private DNS zone', 'Yes'), ro('Zones', 'privatelink.cognitiveservices.azure.com, privatelink.openai.azure.com, privatelink.services.ai.azure.com')] }] },
        { tab: 4, say: 'Review and **Create**. Three DNS zones are linked because a Foundry resource answers on three domain names.', groups: [{ h: 'Summary', f: [['Name', 'pe-contoso-foundry', 'i'], ['Target', 'contoso-foundry (account)', 'i'], ['Public access', 'Disabled', 'i']] }] },
      ]),
      { sc: fr('Networking', [tbl(['Name', 'Connection state', 'Private IP'], [['pe-contoso-foundry', 'Approved', '10.20.4.5']], 'Private endpoint connections'), note('From a VM in the virtual network, `contoso-foundry.services.ai.azure.com` now resolves to **10.20.4.5**. From the internet the call is refused.', 'ok')]), t: 'row:pe-contoso-foundry', say: 'Check it from inside the network: the name resolves to the private IP. If it still shows a public IP, the DNS zone isn\'t linked to the virtual network.' },
    ],
  },

  'mlo-genaiops-bicep': {
    title: 'Deploy the Foundry resource and projects from a Bicep file',
    steps: [
      { sc: { s: 'res', title: GRG, type: 'Resource group', i: 'rg', menu: ['Overview', 'Access control (IAM)', ['Settings', ['Deployments', 'Export template']]], active: 'Overview', crumbs: [], body: [note('The resource group is empty. Instead of clicking, the team keeps the setup in a file: **genaiops-foundry.bicep**.', 'info')] }, t: 'menu:Deployments', say: 'Everything you click in the portal can be written as **infrastructure as code**. Bicep is Azure\'s own language for it.' },
      { sc: { s: 'res', title: GRG, type: 'Resource group', i: 'rg', menu: ['Overview', 'Access control (IAM)', ['Settings', ['Deployments', 'Export template']]], active: 'Deployments', crumbs: [], body: [code("param foundryName string\nparam location string = resourceGroup().location\nparam projectNames array = ['support-dev', 'support-test', 'support-prod']\n\nresource foundry 'Microsoft.CognitiveServices/accounts@2025-06-01' = {\n  name: foundryName\n  location: location\n  kind: 'AIServices'\n  sku: { name: 'S0' }\n  identity: { type: 'SystemAssigned' }\n  properties: { allowProjectManagement: true, customSubDomainName: foundryName, disableLocalAuth: true }\n}\n\nresource project 'Microsoft.CognitiveServices/accounts/projects@2025-06-01' = [for p in projectNames: {\n  parent: foundry\n  name: p\n  location: location\n  identity: { type: 'SystemAssigned' }\n  properties: {}\n}]", 'genaiops-foundry.bicep')] }, t: 'menu:Export template', say: 'Read it top to bottom: **parameters** (what changes per environment), the **Foundry resource**, then a **loop** that creates one project per name.' },
      { sc: { s: 'res', title: GRG, type: 'Resource group', i: 'rg', menu: ['Overview', ['Settings', ['Deployments']]], active: 'Deployments', crumbs: [], body: [tbl(['Deployment', 'State', 'Changes'], [['foundry-whatif', 'Preview only', '+1 account, +3 projects, 0 deletes']], 'What-if result')] }, t: 'row:foundry-whatif', say: 'Run **what-if** first: `az deployment group what-if`. It lists what would be created, changed or deleted without touching anything.', shell: ['$ az deployment group what-if -g rg-genaiops-prod --template-file genaiops-foundry.bicep --parameters foundryName=contoso-foundry', '  + Microsoft.CognitiveServices/accounts/contoso-foundry', '  + Microsoft.CognitiveServices/accounts/contoso-foundry/projects/support-dev', '  + Microsoft.CognitiveServices/accounts/contoso-foundry/projects/support-test', '  + Microsoft.CognitiveServices/accounts/contoso-foundry/projects/support-prod', 'Resource changes: 4 to create.'] },
      { sc: { s: 'res', title: GRG, type: 'Resource group', i: 'rg', menu: ['Overview', ['Settings', ['Deployments']]], active: 'Deployments', crumbs: [], body: [tbl(['Deployment', 'State', 'Timestamp'], [['genaiops-foundry', 'Succeeded', 'just now']], 'Deployments')] }, t: 'row:genaiops-foundry', say: 'Then deploy for real with `az deployment group create`. The same file with the same parameters gives the same result every time.', shell: ['$ az deployment group create -g rg-genaiops-prod --template-file genaiops-foundry.bicep --parameters foundryName=contoso-foundry', '{ "name": "genaiops-foundry", "properties": { "provisioningState": "Succeeded" } }'] },
      F(prod('Models + endpoints', [tbl(['Name', 'Model', 'Deployment type', 'Capacity'], [['gpt-4.1-mini', 'gpt-4.1-mini', 'Global Standard', '50K TPM']], 'Model deployments')], ['+ Deploy model']), 'cmd:+ Deploy model', 'Models can be deployed from the same pipeline with `az cognitiveservices account deployment create`, so a rebuilt environment comes back complete.'),
    ],
  },

  'mlo-genaiops-models': {
    title: 'Pick a model and choose how to deploy it',
    steps: [
      F(prod('Model catalog', [tbl(['Model', 'Provider', 'Good for', 'Deploy as'], [['gpt-4.1-mini', 'OpenAI', 'Chat, tools, long context', 'Serverless API'], ['o4-mini', 'OpenAI', 'Multistep reasoning', 'Serverless API'], ['Phi-4-mini-instruct', 'Microsoft', 'Small, fast, low cost', 'Serverless API'], ['Llama-3.3-70B-Instruct', 'Meta', 'Open weights, self-hosted', 'Serverless API or managed compute']], 'Model catalog')]), 'row:gpt-4.1-mini', 'Start with the **use case**, not the biggest model. Support chat needs good instruction-following at a low price per call. Compare the cards before you deploy.'),
      F(prod('Models + endpoints', [tbl(['Name', 'Model', 'Deployment type'], [], 'Model deployments')], ['+ Deploy model']), 'cmd:+ Deploy model', 'Open **Models + endpoints**. This is where a model becomes something your app can call.'),
      F(prod('Models + endpoints'), 'btn:Deploy', 'A **serverless** (standard) deployment has no servers to size: you pick a **deployment type** and a rate limit, and pay per token. **Managed compute** is the other path, for models you want to host on your own VMs.', { pane: pane('Deploy gpt-4.1-mini', [{ f: [txt('Deployment name', 'support-chat'), sel('Deployment type', 'Global Standard', 'Standard, Data Zone Standard and Provisioned are other options'), sel('Model version', '2025-04-14'), txt('Tokens per minute rate limit', '50K')] }], ['Deploy', 'Cancel']) }),
      F(prod('Models + endpoints', [tbl(['Name', 'Model', 'Deployment type', 'Hosting'], [['support-chat', 'gpt-4.1-mini', 'Global Standard', 'Serverless: pay per token'], ['triage-small', 'Phi-4-mini-instruct', 'Global Standard', 'Serverless: pay per token'], ['llama-private', 'Llama-3.3-70B-Instruct', 'Managed compute', '2 × GPU VMs: pay per hour']], 'Model deployments'), note('Managed compute bills for the virtual machines for every hour they run, and needs VM quota in the region.', 'warn')]), 'row:llama-private', 'Compare the **Hosting** column. Serverless costs nothing while idle. Managed compute costs hours, so reserve it for models that need it.'),
    ],
  },

  'mlo-genaiops-versions-ptu': {
    title: 'Pin a model version and reserve provisioned throughput',
    steps: [
      F(prod('Models + endpoints', [tbl(['Name', 'Model', 'Version', 'Version update policy'], [['support-chat', 'gpt-4.1-mini', '2025-04-14', 'Upgrade when expired']], 'Model deployments')], ['+ Deploy model']), 'row:support-chat', 'Every deployment has a **model version** and an **update policy**. Open the deployment to see both.'),
      F(prod('Models + endpoints'), 'btn:Save and close', 'Three policies exist: **auto-update to default**, **upgrade when expired** and **no auto upgrade**. For production, avoid surprise upgrades. Test a newer version in the test project first, then change the pin.', { pane: pane('Edit deployment · support-chat', [{ f: [sel('Model version', '2025-04-14'), sel('Version update policy', 'Upgrade when expired', 'Other options: Auto-update to default, No auto upgrade')] }], ['Save and close', 'Cancel']) }),
      F(prod('Models + endpoints'), 'btn:Deploy', 'For steady, high volume, choose a **Provisioned** deployment type. You buy **provisioned throughput units (PTUs)**: reserved capacity with steady latency, billed by the hour whether you use it or not.', { pane: pane('Deploy gpt-4.1 (provisioned)', [{ f: [txt('Deployment name', 'support-chat-ptu'), sel('Deployment type', 'Global Provisioned Managed'), txt('Provisioned throughput units', '50'), ro('Estimated capacity', 'about 150,000 tokens per minute (illustrative)')] }], ['Deploy', 'Cancel']) }),
      F(prod('Models + endpoints', [tbl(['Name', 'Type', 'Capacity', 'Billing'], [['support-chat', 'Global Standard', '50K TPM', 'Per token'], ['support-chat-ptu', 'Global Provisioned Managed', '50 PTUs', 'Per PTU-hour, reserved']], 'Model deployments'), note('Size PTUs with the **capacity calculator** in Foundry from your real tokens per minute, then watch **Provisioned-managed utilization** and adjust.', 'info')]), 'row:support-chat-ptu', 'Use PTUs for the **predictable base load** and a standard deployment for spikes. Provisioned capacity you don\'t use is still billed.'),
    ],
  },

  'mlo-genaiops-prompts': {
    title: 'Write a structured prompt and compare two variants',
    steps: [
      F(dev('Playgrounds', [form([{ h: 'System message · variant A', f: [txt('Instructions', 'Help customers with refunds.')] }], 'Save')]), 'btn:Save', 'Variant **A** is vague: no role, no rules and no format. Run it and you\'ll get answers that sound fine and may invent policy.'),
      F(dev('Playgrounds', [form([{ h: 'System message · variant B', f: [txt('Role', 'You are Asha, a refund assistant for Contoso Retail.'), txt('Rules', 'Answer only from the Context. If it is not there, say you don\'t know. Never promise a refund.'), txt('Format', 'Two sentences, then "Source: <policy name>".'), txt('Context', '{{policy_text}}')] }], 'Save')]), 'btn:Save', 'Variant **B** has a **role**, **rules**, an **output format** and a slot for **grounding context**. The `{{policy_text}}` placeholder is filled in at run time.'),
      F(dev('Evaluations', [tbl(['Variant', 'Groundedness', 'Relevance', 'Avg tokens'], [['A: vague', '3.1', '3.6', '210'], ['B: role, rules, format', '4.4', '4.3', '240'], ['C: B + two examples', '4.3', '4.4', '420']], 'Prompt variants · 50 test questions')], ['+ New evaluation']), 'row:B: role, rules, format', 'Run all three on the **same test questions** and compare. B wins on quality and C costs far more tokens for no gain. Choose on scores and cost, not on taste.'),
    ],
  },

  'mlo-genaiops-git': {
    title: 'Review a prompt change in a pull request and tag a release',
    steps: [
      { sc: { s: 'pr', n: 14, title: 'Shorten the refund answer to two sentences', state: 'Open', tab: 'Files changed', by: 'asha', branch: 'prompt/refund-wording', items: [{ by: 'asha', t: 'Only genaiops-support.prompty changed. Evaluation run attached below.' }], diff: [{ file: 'genaiops-support.prompty', lines: ['  Answer only from the Context.', '- Answer in four sentences.', '+ Answer in two sentences, then "Source: <policy name>".', '  Never promise a refund.'] }] }, chrome: 'github', t: 'pr-tab:Checks', say: 'A prompt is a text file, so a change is a **diff** a reviewer can read. Here, one rule changed, on its own branch.' },
      { sc: { s: 'pr', n: 14, title: 'Shorten the refund answer to two sentences', state: 'Open', tab: 'Checks', by: 'asha', branch: 'prompt/refund-wording', items: [{ by: 'github-actions', bot: true, t: 'Evaluation run on 50 test questions: groundedness 4.4 (was 4.3), relevance 4.3 (was 4.3), avg tokens 240 (was 330).' }], btns: ['Merge pull request'] }, chrome: 'github', t: 'btn:Merge pull request', say: 'A CI job runs the test set and posts the scores. The reviewer approves on **evidence**, not on a feeling. Then merge.' },
      { sc: { s: 'pr', n: 14, title: 'Shorten the refund answer to two sentences', state: 'Merged', tab: 'Conversation', by: 'asha', branch: 'prompt/refund-wording', items: [{ by: 'asha', t: 'Merged into main. Tagging **v1.3** so the app can pin it.' }], btns: [] }, chrome: 'github', t: 'pr-tab:Commits', say: 'After the merge, a **tag** such as `v1.3` names the exact prompt version. The app loads the tag, so production changes only when you move it.', shell: ['$ git -C support-prompts tag -a v1.3 -m "Refund answer: two sentences"', '$ git -C support-prompts log --oneline', 'a41c9d2 (tag: v1.3, main) Shorten the refund answer', '7be03aa (tag: v1.2) Add tone rule', '1f5d6c8 (tag: v1.1) Add refund limit rule', '90c2e17 (tag: v1.0) First support prompt'] },
    ],
  },
};
