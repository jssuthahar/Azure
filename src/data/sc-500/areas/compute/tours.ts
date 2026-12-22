/**
 * SC-500 "compute" portal walkthroughs (education only; nothing here talks to
 * Azure). Each tour is three screens: find the blade, change the setting, see
 * the result. Ids start sec-. Shapes follow src/data/az-104/areas/compute/tours.ts.
 */
import { HOME, resOf, form, note, tbl, sel, txt, ro, type Tour, type Menu, type Step, type Body } from '../../../az-104/tour-kit';

const RG = 'rg-contoso-prod';
const base = (...extra: Menu): Menu => ['Overview', 'Activity log', 'Access control (IAM)', 'Tags', ...extra];

/** One three-screen tour on a single resource. */
function tour(
  title: string,
  res: { title: string; type: string; i: string; menu: Menu; ess: [string, string][]; cmds?: string[]; crumbs?: string[] },
  blade: string,
  s1: string,
  body: Body[],
  s2: string,
  result: Body[],
  s3: string,
  toast: string,
  save = 'Save',
): Tour {
  const r = resOf(res);
  const steps: Step[] = [
    { sc: r('Overview'), t: `menu:${blade}`, say: s1 },
    { sc: r(blade, [...body, form([], save)]), t: `btn:${save}`, say: s2 },
    { sc: r(blade, result), say: s3, toast },
  ];
  return { title, steps };
}

const vm = {
  title: 'vm-app-01', type: 'Virtual machine', i: 'vm', crumbs: [RG],
  ess: [['Resource group', RG], ['Status', 'Running'], ['Location', 'East US'], ['Size', 'Standard D2s v5'], ['Public IP address', '20.114.18.7']] as [string, string][],
  cmds: ['Connect', 'Start', 'Restart', 'Stop', 'Delete', 'Refresh'],
};
const VM_MENU: Menu = base(['Connect', ['Connect', 'Bastion']], ['Networking', ['Network settings']], ['Settings', ['Disks', 'Configuration', 'Extensions + applications', 'Operating system']], ['Security', ['Microsoft Defender for Cloud', 'Just-in-time access']]);

export const TOURS: Record<string, Tour> = {
  'sec-dspm-oversharing': tour(
    'Find oversharing risk with Data Security Posture Management',
    { title: 'Data Security Posture Management', type: 'Microsoft Purview', i: 'purview', menu: ['Overview', 'Discover', 'Data risk assessments', 'Activity explorer', 'AI observability'], ess: [['Scope', 'SharePoint, OneDrive'], ['Assessment cycle', 'Weekly'], ['Sites in scope', 'Top 100 by activity']], crumbs: ['Microsoft Purview'] },
    'Data risk assessments',
    'Open **Data risk assessments**. Each assessment looks at the sites that AI assistants can reach and scores how widely their content is shared.',
    [tbl(['Sites', 'Items shared with everyone', 'Unlabeled items', 'Status'], [['Default assessment', '1,284', '9,402', 'Completed'], ['Finance sites', '37', '412', 'Completed']], 'Assessments')],
    'Select **Save** to start a custom assessment for the finance sites, then open the results. Fixes come next: sensitivity labels, restricted access control and site access reviews.',
    [note('**Oversharing found**: 37 items in the finance sites are shared with *Everyone except external users*. Recommended: apply a sensitivity label and run a site access review.', 'warn')],
    'The report names the sites and the fix. In SharePoint admin center you then apply **Restricted Access Control** or **Restricted Content Discovery** to keep Copilot from surfacing the content.',
    '✅ **Assessment completed**', 'Save',
  ),
  'sec-copilot-studio-protection': tour(
    'Turn on real-time protection for Copilot Studio agents',
    { title: 'Security for AI', type: 'Microsoft Defender portal', i: 'defender', menu: ['Overview', 'Policies & rules', 'Real-time protection', 'Agents'], ess: [['Scope', 'Copilot Studio agents'], ['Default rule', 'Audit'], ['Detections', 'Malicious content, secret exfiltration']], crumbs: ['Defender portal', 'Settings'] },
    'Real-time protection',
    'In the Defender portal open **Settings, Security for AI, Policies & rules, Real-time protection**. The Default rule audits. Custom rules can block.',
    [form([{ h: 'Custom rule', f: [txt('Rule name', 'Block secret exfiltration'), sel('Detection', 'Secret exfiltration'), sel('Action', 'Block')] }])],
    'Name the rule, choose the detection and set the action to **Block**, then select **Save**.',
    [note('Rule **Block secret exfiltration** is on. Tool calls that would send a secret to an outside destination are stopped and raised as alerts.', 'ok')],
    'Check an agent\'s **Protection status** in Copilot Studio: **Protected**, **Needs review** or **Unknown**. Admins can also block an agent in the Microsoft 365 admin center.',
    '✅ **Rule saved**', 'Save',
  ),
  'sec-entra-agent-ca': tour(
    'Require a Conditional Access policy for agent identities',
    { title: 'Conditional Access policy', type: 'Microsoft Entra ID', i: 'ca', menu: ['Overview', 'Policies', 'Named locations', 'Insights and reporting'], ess: [['Target', 'Agents'], ['State', 'Report-only']], crumbs: ['Microsoft Entra ID'] },
    'Policies',
    'Open **Conditional Access, Policies, New policy**. Under **Target resources** pick **Agents**, not Users, so the policy applies to agent identities.',
    [form([{ h: 'Assignments', f: [sel('Applies to', 'Agents'), sel('Include', 'All agent identities'), sel('Agent risk', 'High')] }, { h: 'Access controls', f: [sel('Grant', 'Block access')] }])],
    'Choose **All agent identities**, set the risk level to **High**, grant **Block access**, then **Save**.',
    [note('Agents with **high risk** from ID Protection are blocked. Review **Risky agents** to confirm compromise, disable, dismiss or confirm safe.', 'ok')],
    'Agent identities, blueprints and an agent\'s user account are separate targets. Start in report-only, then enable the policy.',
    '✅ **Policy saved**', 'Save',
  ),
  'sec-ai-gateway': tour(
    'Add token limits and content safety to an AI gateway',
    { title: 'apim-ai-gateway', type: 'API Management service', i: 'agw', menu: base(['APIs', ['APIs', 'Products']], ['Security', ['Managed identities', 'Named values']]), ess: [['Resource group', RG], ['Tier', 'Standard v2'], ['Gateway URL', 'https://apim-ai-gateway.azure-api.net']] },
    'APIs',
    'Open **APIs** and the Azure OpenAI API, then **Inbound processing, Policies** to edit the policy XML.',
    [form([{ h: 'Inbound policy', f: [txt('llm-token-limit', 'tokens-per-minute="5000"'), txt('llm-content-safety', 'shield-prompt="true"'), txt('authentication-managed-identity', 'resource="https://cognitiveservices.azure.com"')] }])],
    'Add **llm-token-limit**, **llm-content-safety** and **authentication-managed-identity**, then **Save**.',
    [note('Clients now get a 429 above 5,000 tokens a minute, unsafe prompts are blocked at the gateway, and no API key is stored in the app.', 'ok')],
    'Token limit and token metric policies are not available on the Consumption tier. Foundry only reads these values, so you edit them in the policy XML.',
    '✅ **Policy saved**', 'Save',
  ),
  'sec-defender-ai-services': tour(
    'Turn on Defender for AI services',
    { title: 'Environment settings', type: 'Microsoft Defender for Cloud', i: 'defender', menu: ['Overview', 'Defender plans', 'Settings and monitoring'], ess: [['Subscription', 'Contoso Production'], ['AI services', 'Off']], crumbs: ['Defender for Cloud'] },
    'Defender plans',
    'In **Environment settings** choose the subscription and open **Defender plans**. Find the **AI services** row.',
    [form([{ h: 'AI services', f: [sel('Status', 'On'), sel('Suspicious prompt evidence', 'On'), sel('Data security for AI interactions', 'On'), sel('AI model security', 'On')] }])],
    'Switch **AI services** on and review the three components. **Data security for AI interactions** needs a paid Purview offering. Select **Save**.',
    [note('Threat protection for AI is on. Alerts show the suspicious prompt as evidence, and the **Data and AI security** dashboard starts to fill in.', 'ok')],
    'The dashboard also needs Defender CSPM with sensitive data discovery, so turn those on too.',
    '✅ **Plan saved**', 'Save',
  ),
  'sec-foundry-guardrails': {
    title: 'Create a guardrail with controls at four intervention points',
    steps: [
      { sc: HOME, t: 'search', say: 'Open the **Microsoft Foundry** portal and select **Guardrails** for your project.', chrome: 'foundry' },
      {
        sc: resOf({ title: 'Guardrails', type: 'Microsoft Foundry', i: 'shield', menu: ['Overview', 'Guardrails', 'Content filters'], crumbs: ['contoso-agents'], ess: [['Project', 'contoso-agents'], ['Default policy', 'Microsoft.DefaultV2']] })('Guardrails', [form([{ h: 'Control', f: [sel('Risk', 'Jailbreak'), sel('Intervention point', 'User input'), sel('Action', 'Annotate and block')] }, { h: 'Control', f: [sel('Risk', 'Indirect attack'), sel('Intervention point', 'Tool response (preview)'), sel('Action', 'Annotate and block')] }], 'Create')]),
        t: 'btn:Create', say: 'A guardrail is a set of **controls**: each pairs a risk with an intervention point and an action. Add one on **user input** and one on **tool response**, then **Create**.', chrome: 'foundry',
      },
      {
        sc: resOf({ title: 'Guardrails', type: 'Microsoft Foundry', i: 'shield', menu: ['Overview', 'Guardrails', 'Content filters'], crumbs: ['contoso-agents'], ess: [['Project', 'contoso-agents']] })('Guardrails', [note('Guardrail **agent-strict** is attached to the agent. Agents only use **annotate and block**. A prompt agent\'s guardrail overrides the model\'s.', 'ok')]),
        say: 'Attach it to the agent. Each intervention point adds roughly 50 to 100 ms, so keep controls to the risks that matter.', chrome: 'foundry', toast: '✅ **Guardrail created**',
      },
    ],
  },
  'sec-vm-trusted-launch': tour(
    'Check trusted launch and encryption on a VM',
    { ...vm, menu: VM_MENU },
    'Configuration',
    'Open **vm-app-01, Settings, Configuration**. The **Security type** shows whether the VM uses **Trusted launch**.',
    [form([{ h: 'Security', f: [ro('Security type', 'Trusted launch virtual machines'), sel('Secure Boot', 'Enabled'), sel('vTPM', 'Enabled'), sel('Integrity monitoring', 'Enabled')] }])],
    'Keep **Secure Boot**, **vTPM** and boot **integrity monitoring** on, then **Save**. They need a Generation 2 VM.',
    [note('Trusted launch is on. Defender for Cloud raises an alert if the boot chain changes. For disk protection, also enable **encryption at host**.', 'ok')],
    'Trusted launch protects the boot path. Encryption at host and disk encryption protect data. They solve different problems.',
    '✅ **Configuration saved**', 'Save',
  ),
  'sec-jit-vm-access': tour(
    'Enable just-in-time access and request a port',
    { ...vm, menu: VM_MENU },
    'Just-in-time access',
    'Open **vm-app-01, Security, Just-in-time access**. This needs **Defender for Servers Plan 2**.',
    [form([{ h: 'Port configuration', f: [txt('Port', '3389'), sel('Protocol', 'Any'), sel('Allowed source IPs', 'Per request'), sel('Max request time', '3 hours')] }])],
    'Set port **3389**, source **per request** and a **3 hour** maximum, then **Save**. Defender for Cloud keeps the port denied in the NSG.',
    [note('Port 3389 is **closed**. Select **Request access**, enter your IP and a duration, and a temporary allow rule is added until it expires.', 'ok')],
    'Without Plan 2 or an NSG on the VM, JIT can\'t be enabled.',
    '✅ **JIT policy saved**', 'Save',
  ),
  'sec-defender-for-servers-onboard': tour(
    'Turn on Defender for Servers Plan 2 and agentless scanning',
    { title: 'Environment settings', type: 'Microsoft Defender for Cloud', i: 'defender', menu: ['Overview', 'Defender plans', 'Settings and monitoring'], ess: [['Subscription', 'Contoso Production'], ['Servers', 'Off']], crumbs: ['Defender for Cloud'] },
    'Defender plans',
    'In **Environment settings** open the subscription, then **Defender plans**. Find **Servers**.',
    [form([{ h: 'Servers', f: [sel('Plan', 'Plan 2'), sel('Agentless scanning for machines', 'On'), sel('Vulnerability assessment', 'On'), sel('File integrity monitoring', 'On')] }])],
    'Choose **Plan 2** and switch the components on. File integrity monitoring is not on by default. Select **Save**.',
    [note('Azure VMs and **Azure Arc** servers in scope now report to Defender for Cloud. Non-Azure machines must be Arc-onboarded first.', 'ok')],
    'Plan 1 gives EDR and vulnerability scanning. Plan 2 adds the rest.',
    '✅ **Plan saved**', 'Save',
  ),
  'sec-machine-config-policy': tour(
    'Assign a Machine Configuration policy with remediation',
    { title: 'Policy', type: 'Azure Policy', i: 'policy', menu: ['Overview', 'Definitions', 'Assignments', 'Compliance', 'Remediation'], ess: [['Scope', 'Contoso Production'], ['Initiative', 'Windows security baseline']], crumbs: ['Azure Policy'] },
    'Assignments',
    'Open **Policy, Assignments, Assign policy** and choose the Windows security baseline Machine Configuration definition.',
    [form([{ h: 'Parameters', f: [sel('Assignment type', 'ApplyAndAutoCorrect'), sel('Enforcement mode', 'Enabled')] }, { h: 'Remediation', f: [['Create a remediation task', '*Yes', 'c']] }])],
    'Set the type to **ApplyAndAutoCorrect**, keep **Enforcement mode** enabled and tick **Create a remediation task** for existing machines, then **Save**.',
    [note('New VMs get the configuration automatically. The remediation task configures the existing ones, and the agent then corrects drift on its own.', 'ok')],
    'Make sure the prerequisites initiative is assigned so the extension and managed identity exist.',
    '✅ **Assignment created**', 'Save',
  ),
  'sec-container-security': tour(
    'Harden a container registry',
    { title: 'acrcontosoprod', type: 'Container registry', i: 'acr', menu: base(['Settings', ['Networking', 'Access keys', 'Properties']], ['Services', ['Repositories']]), ess: [['Resource group', RG], ['SKU', 'Premium'], ['Login server', 'acrcontosoprod.azurecr.io']] },
    'Access keys',
    'Open **acrcontosoprod, Settings, Access keys**. The **Admin user** is a shared password.',
    [form([{ h: 'Access', f: [sel('Admin user', 'Disabled'), sel('Anonymous pull', 'Disabled'), sel('Public network access', 'Disabled')] }])],
    'Disable the **Admin user** and **anonymous pull**, and turn off public network access. Premium SKU gives you a **private endpoint**. **Save**.',
    [note('Pipelines and AKS now pull with a managed identity that holds the **AcrPull** role. Defender for Containers scans each pushed image.', 'ok')],
    'Remember the plan toggles for Defender for Containers live under Environment settings.',
    '✅ **Registry updated**', 'Save',
  ),
  'sec-app-service-lockdown': tour(
    'Lock down a web app',
    { title: 'app-claims-prod', type: 'App Service', i: 'web', menu: base(['Settings', ['Configuration', 'Authentication', 'Networking', 'Identity']]), ess: [['Resource group', RG], ['URL', 'https://app-claims-prod.azurewebsites.net'], ['Plan', 'P1v3']] },
    'Networking',
    'Open **Networking**. **Inbound** (access restrictions, private endpoint) and **Outbound** (VNet integration) are separate settings.',
    [form([{ h: 'Inbound', f: [sel('Public network access', 'Enabled from selected IP addresses'), txt('Allow', '203.0.113.0/24')] }, { h: 'Outbound', f: [sel('Virtual network integration', 'vnet-prod / snet-apps')] }, { h: 'TLS', f: [sel('HTTPS Only', 'On'), sel('Minimum TLS version', '1.2')] }])],
    'Allow only your office range inbound, integrate with the **snet-apps** subnet for outbound, require **HTTPS Only** and **TLS 1.2**, then **Save**.',
    [note('The app reaches the private database through the subnet, and only your range can reach the app. Replace secrets with **Key Vault references**.', 'ok')],
    'Turn on **Authentication** to require Microsoft Entra sign-in in front of the app.',
    '✅ **Networking updated**', 'Save',
  ),
  'sec-waf-policy': tour(
    'Move a WAF policy from Detection to Prevention',
    { title: 'waf-policy-web', type: 'Web Application Firewall policy', i: 'fd', menu: base(['Settings', ['Policy settings', 'Managed rules', 'Custom rules']]), ess: [['Resource group', RG], ['Mode', 'Detection'], ['Associated with', 'afd-contoso-prod']] },
    'Policy settings',
    'Open **Policy settings**. New policies start in **Detection** so you can review the log before blocking real users.',
    [form([{ h: 'Policy settings', f: [sel('Mode', 'Prevention'), sel('Managed rule set', 'Default Rule Set 2.2'), sel('Rate limit', '100 requests per minute')] }])],
    'After the log review, switch **Mode** to **Prevention**, keep **Default Rule Set 2.2** and add the rate limit, then **Save**. Custom rules run before managed rules.',
    [note('Matching requests are now blocked at the edge. Managed rules on Front Door need the **Premium** tier.', 'ok')],
    'Keep reviewing the WAF log for false positives and add exclusions.',
    '✅ **Policy saved**', 'Save',
  ),
};
