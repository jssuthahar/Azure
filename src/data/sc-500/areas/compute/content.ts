/**
 * SC-500 "compute" area content (module secure-compute). Re-exported by index.ts.
 * Exam items are ORIGINAL, written from the skills outline; none are real or
 * recalled exam questions.
 */
import type { LessonSims } from '../../../az-900/lesson-sims';
import type { Tour } from '../../../../lib/portal-tour';
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';
import { TOURS as COMPUTE_TOURS } from './tours';

/** Lesson slug → 3D step + portal walkthrough. */
export const SIMS: Record<string, LessonSims> = {
  'ai-data-oversharing-and-dspm': { d3: { mode: 'governance', start: 4, intro: 'See how RBAC decides who reaches what, the same question an AI assistant raises for shared content.' }, tour: { id: 'sec-dspm-oversharing', intro: 'Read a data risk assessment and see the fixes it recommends.' } },
  'copilot-studio-agent-protection': { d3: { mode: 'massecure', start: 4, intro: 'Send a jailbreak and a poisoned web page at an agent and watch each intervention point.' }, tour: { id: 'sec-copilot-studio-protection', intro: 'Add a blocking real-time protection rule for secret exfiltration.' } },
  'entra-agent-id': { d3: { mode: 'massecure', start: 0, intro: 'Give each agent its own identity, role and network path.' }, tour: { id: 'sec-entra-agent-ca', intro: 'Target agent identities with a Conditional Access policy.' } },
  'ai-gateway-api-management': { d3: { mode: 'massecure', start: 1, intro: 'Follow a token from the user, through the gateway, to the model.' }, tour: { id: 'sec-ai-gateway', intro: 'Add token limits, content safety and a managed identity to the gateway policy.' } },
  'defender-for-ai-services': { d3: { mode: 'secposture', start: 1, intro: 'Switch on the plans, AI services included, and see threat protection arrive.' }, tour: { id: 'sec-defender-ai-services', intro: 'Switch on the AI services plan and its three components.' } },
  'foundry-agent-guardrails': { d3: { mode: 'massecure', start: 4, intro: 'Try four attacks, one at each guardrail intervention point.' }, tour: { id: 'sec-foundry-guardrails', intro: 'Build a guardrail with controls at user input and tool response.' } },
  'vm-disk-encryption-and-trusted-launch': { d3: { mode: 'admincompute', start: 4, intro: 'Encrypt the temp disk and caches with encryption at host.' }, tour: { id: 'sec-vm-trusted-launch', intro: 'Check Secure Boot, vTPM and integrity monitoring on a VM.' } },
  'bastion-and-just-in-time-access': { d3: { mode: 'adminnet', start: 4, intro: 'Reach a VM through Bastion, then try RDP straight to the VM.' }, tour: { id: 'sec-jit-vm-access', intro: 'Enable just-in-time access for port 3389 and request a window.' } },
  'defender-for-servers': { d3: { mode: 'secposture', start: 2, intro: 'Scan the estate and see the vulnerabilities and open management ports on the VMs.' }, tour: { id: 'sec-defender-for-servers-onboard', intro: 'Turn on Plan 2 with agentless scanning and file integrity monitoring.' } },
  'azure-machine-configuration': { d3: { mode: 'governance', start: 3, intro: 'See how a policy assignment evaluates resources, then think about what runs inside the OS.' }, tour: { id: 'sec-machine-config-policy', intro: 'Assign a baseline at ApplyAndAutoCorrect and create the remediation task.' } },
  'container-security': { d3: { mode: 'adminapps', start: 0, intro: 'Push an image to a registry and run it, then see why the registry tier matters.' }, tour: { id: 'sec-container-security', intro: 'Turn off the admin user and anonymous pull on a registry.' } },
  'app-service-functions-logic-apps-security': { d3: { mode: 'adminapps', start: 7, intro: 'Separate inbound from outbound: access restrictions against VNet integration.' }, tour: { id: 'sec-app-service-lockdown', intro: 'Restrict inbound access, add outbound integration and require TLS 1.2.' } },
  'waf-and-api-management-security': { d3: { mode: 'adminnet', start: 3, intro: 'Filter traffic with rules, the same way a WAF policy evaluates requests.' }, tour: { id: 'sec-waf-policy', intro: 'Move a WAF policy from Detection to Prevention and add a rate limit.' } },
};

/** Portal walkthroughs for this area. Ids start sec-. */
export const TOURS: Record<string, Tour> = COMPUTE_TOURS;

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });
export const PROBLEMS: Record<string, ProblemSolution> = {
  'ai-data-oversharing-and-dspm': ps('An AI assistant summarises a finance file that was shared with everyone years ago.', 'Find the oversharing first, then label and restrict it.', 'DSPM, sensitivity labels and Restricted Access Control', [['👀', 'Nobody knows what is overshared', 'Data risk assessments'], ['🏷️', 'Sensitive files are unlabeled', 'Sensitivity labels'], ['🚪', 'Whole site reachable by all', 'Restricted Access Control']]),
  'copilot-studio-agent-protection': ps('A custom agent leaked a secret after reading a poisoned web page.', 'Block the risky tool call as it happens and control which agents can run.', 'Defender real-time protection', [['🪤', 'Hidden instructions in content', 'Detect malicious content propagation'], ['🔑', 'Secrets sent out by a tool', 'Custom rule set to Block'], ['🚫', 'Unapproved agents running', 'Block in the admin center']]),
  'entra-agent-id': ps('Ten agents all run with one shared service account.', 'Give each agent its own identity and govern it like any other.', 'Microsoft Entra Agent ID', [['🪪', 'Shared credentials', 'One agent identity each'], ['🚥', 'No policy for agents', 'Conditional Access for agents'], ['🔥', 'Unknown blast radius', 'Risky agents and Defender maps']]),
  'ai-gateway-api-management': ps('One team\'s test script ate the whole month\'s model quota.', 'Put a gateway in front of the models and meter every call.', 'AI gateway in API Management', [['💸', 'Runaway token use', 'llm-token-limit'], ['☣️', 'Unsafe prompts reach the model', 'llm-content-safety'], ['🗝️', 'Keys in app code', 'Managed identity to the back end']]),
  'defender-for-ai-services': ps('Prompt-injection attempts against a chat app went unnoticed for a week.', 'Turn on threat protection and keep the prompt as evidence.', 'Defender for AI services', [['🕵️', 'Attacks invisible', 'AI threat protection alerts'], ['🧾', 'No evidence in alerts', 'Suspicious prompt evidence'], ['🗺️', 'No overview of AI risk', 'Data and AI security dashboard']]),
  'foundry-agent-guardrails': ps('An agent followed instructions hidden in a tool response.', 'Check content at each point where it enters or leaves the agent.', 'Microsoft Foundry guardrails', [['⌨️', 'Jailbreak in user input', 'Control on user input'], ['🔧', 'Poisoned tool response', 'Control on tool response'], ['📤', 'Unsafe output', 'Control on output']]),
  'vm-disk-encryption-and-trusted-launch': ps('Auditors ask whether temp disks, caches and the boot chain are protected.', 'Add encryption at host and trusted launch.', 'Encryption at host and trusted launch', [['💽', 'Temp disk not encrypted', 'Encryption at host'], ['🧬', 'Boot tampering', 'Secure Boot and vTPM'], ['🔑', 'Need your own keys', 'Customer-managed keys']]),
  'bastion-and-just-in-time-access': ps('RDP is open to the internet and brute-force attempts fill the log.', 'Remove the open port with Bastion, or open it only on request.', 'Azure Bastion and JIT access', [['🌐', 'Public RDP port', 'Bastion, no public IP'], ['⏳', 'Port open all day', 'JIT time-limited rule'], ['📼', 'No session record', 'Bastion Premium recording']]),
  'defender-for-servers': ps('Servers in three places had three different protection tools.', 'Bring them under one plan with Azure Arc.', 'Defender for Servers and Azure Arc', [['🧭', 'Servers outside Azure', 'Azure Arc onboarding'], ['🛡️', 'No EDR', 'Defender for Endpoint'], ['🔍', 'Hidden vulnerabilities', 'Agentless scanning']]),
  'azure-machine-configuration': ps('Hardening is a checklist and drift goes unnoticed.', 'Audit and enforce OS settings from Azure Policy.', 'Azure Machine Configuration', [['📋', 'Manual checklist', 'Policy assignment'], ['↩️', 'Settings drift back', 'ApplyAndAutoCorrect'], ['🧰', 'Old machines unchanged', 'Remediation task']]),
  'container-security': ps('A vulnerable base image reached forty pods.', 'Scan at the registry and at runtime, and lock down access.', 'Defender for Containers', [['🔎', 'Vulnerable images', 'Agentless assessment'], ['🔐', 'Shared registry password', 'Managed identity and AcrPull'], ['🕳️', 'Public API server', 'Private AKS cluster']]),
  'app-service-functions-logic-apps-security': ps('A web app is open to the world and keeps a database password in settings.', 'Restrict inbound, integrate outbound and remove the secret.', 'App Service security features', [['🚪', 'Open to everyone', 'Access restrictions or private endpoint'], ['🔌', 'Needs private database', 'VNet integration'], ['🗝️', 'Password in settings', 'Key Vault reference']]),
  'waf-and-api-management-security': ps('Bots and injection probes hit the site on launch day.', 'Filter at the edge and enforce rules at the API gateway.', 'WAF and API Management', [['🧱', 'Injection probes', 'Managed rules, DRS 2.2'], ['🤖', 'Bot floods', 'Rate limit and bot protection'], ['🎫', 'Unauthenticated API calls', 'validate-jwt policy']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'sec-cp-yn-bastion-jit', domain: 3, objective: '3.2.2', statements: [
    { text: 'An Azure Bastion host must be deployed into a subnet named AzureBastionSubnet.', answer: true },
    { text: 'A virtual machine that is managed through Azure Bastion requires a public IP address.', answer: false },
    { text: 'Recording of remote sessions is available in the Basic SKU of Azure Bastion.', answer: false },
  ], explanation: 'Bastion requires a dedicated subnet named **AzureBastionSubnet**. The target VM connects over its **private IP**, so no public IP is needed. **Session recording** belongs to the **Premium** SKU.' },
  { kind: 'order', id: 'sec-cp-order-jit', domain: 3, objective: '3.2.3', question: 'You must allow administrators to reach TCP port 22 on an Azure VM only when they ask for it. Which four actions should you perform in sequence?', actions: ['Enable Defender for Servers Plan 2 on the subscription', 'Make sure a network security group is associated with the VM', 'Configure a just-in-time access policy for port 22 on the VM', 'Request access from the VM and specify the source IP address and duration', 'Create an inbound NSG rule that allows port 22 from any source'], answer: [0, 1, 2, 3], explanation: 'JIT requires **Defender for Servers Plan 2** and an NSG (or Azure Firewall classic rules) to manage. After the policy exists, an authorised user requests a time-limited window. A permanent allow rule defeats the purpose.' },
  { kind: 'dropdown', id: 'sec-cp-dd-waf', domain: 3, objective: '3.3.8', question: 'Complete the statements about web application firewall configuration.', parts: [
    'A new WAF policy should first run in ',
    { options: ['Detection', 'Prevention', 'Bypass', 'Audit-only prevention'], answer: 0 },
    ' mode so that the logs can be reviewed. On Azure Front Door, managed rules require the ',
    { options: ['Standard', 'Premium', 'Basic', 'Developer'], answer: 1 },
    ' tier.',
  ], explanation: '**Detection** mode logs without blocking, so you can tune before **Prevention**. Managed rules and bot protection on Front Door need **Premium**; Standard supports custom rules only.' },
  { kind: 'dropdown', id: 'sec-cp-dd-apim-policy', domain: 3, objective: '3.3.9', question: 'Select the API Management policy for each requirement.', parts: [
    'Reject a request that does not carry a valid Microsoft Entra token: ',
    { options: ['validate-jwt', 'rate-limit-by-key', 'set-header', 'cache-lookup'], answer: 0 },
    '. Limit each client IP address to 100 calls per minute: ',
    { options: ['validate-jwt', 'rate-limit-by-key', 'rewrite-uri', 'forward-request'], answer: 1 },
    '.',
  ], explanation: '**validate-jwt** verifies the token and claims. **rate-limit-by-key** throttles on a key such as the caller IP address.' },
  { kind: 'order', id: 'sec-cp-order-machine-config', domain: 3, objective: '3.2.9', question: 'You must enforce a Windows security baseline on 80 existing Azure VMs and keep correcting any drift. Which four actions should you perform in sequence?', actions: ['Assign the initiative that deploys the guest configuration prerequisites', 'Assign the baseline Machine Configuration policy with the ApplyAndAutoCorrect assignment type', 'Create a remediation task for the existing non-compliant machines', 'Review the compliance results in Azure Policy', 'Install the Log Analytics agent on each VM'], answer: [0, 1, 2, 3], explanation: 'The prerequisites add the extension and managed identity. The policy uses DeployIfNotExists, so **existing machines need a remediation task**. **ApplyAndAutoCorrect** keeps correcting drift afterwards.' },
  { kind: 'yesno', id: 'sec-cp-yn-defender-servers', domain: 3, objective: '3.2.5', statements: [
    { text: 'Agentless scanning of virtual machines for malware is a Defender for Servers Plan 2 capability.', answer: true },
    { text: 'A server in an on-premises datacenter must be Azure Arc-enabled before Defender for Servers can protect it.', answer: true },
    { text: 'File integrity monitoring is enabled by default when Defender for Servers Plan 2 is turned on.', answer: false },
  ], explanation: '**Plan 2** adds agentless scanning, JIT and file integrity monitoring. Non-Azure machines are brought in through **Azure Arc**. FIM must be switched on and given a data collection rule.' },
  { kind: 'yesno', id: 'sec-cp-yn-appservice', domain: 3, objective: '3.3.5', statements: [
    { text: 'VNet integration restricts which clients can send inbound requests to an App Service app.', answer: false },
    { text: 'An access restriction can allow inbound traffic from a specific subnet or IP range.', answer: true },
    { text: 'A Key Vault reference in an app setting is resolved by using the app\'s managed identity.', answer: true },
  ], explanation: '**VNet integration** is for **outbound** traffic. **Access restrictions** and **private endpoints** control inbound traffic. Key Vault references use the app\'s **managed identity**.' },
  { kind: 'dropdown', id: 'sec-cp-dd-acr', domain: 3, objective: '3.3.3', question: 'Complete the statements about securing Azure Container Registry.', parts: [
    'To connect a registry to a virtual network by using a private endpoint, the registry must use the ',
    { options: ['Basic', 'Standard', 'Premium', 'Free'], answer: 2 },
    ' SKU. To let an AKS cluster pull images without a password, assign its managed identity the ',
    { options: ['AcrPull', 'Owner', 'Contributor', 'AcrDelete'], answer: 0 },
    ' role.',
  ], explanation: '**Private Link** for ACR needs **Premium**. **AcrPull** gives the least privilege needed to pull images.' },
  { kind: 'yesno', id: 'sec-cp-yn-disk-encryption', domain: 3, objective: '3.2.1', statements: [
    { text: 'Encryption at host encrypts the temporary disk and the disk caches of a virtual machine.', answer: true },
    { text: 'Encryption at host and Azure Disk Encryption can be enabled together on the same virtual machine.', answer: false },
    { text: 'Server-side encryption with platform-managed keys is applied to managed disks by default.', answer: true },
  ], explanation: '**Encryption at host** covers temp disks and caches end to end. It can\'t be combined with **Azure Disk Encryption**. Managed disks always have **server-side encryption**.' },
  { kind: 'yesno', id: 'sec-cp-yn-agent-guardrails', domain: 3, objective: '3.1.9', statements: [
    { text: 'A Microsoft Foundry guardrail control pairs a risk with an intervention point and an action.', answer: true },
    { text: 'For agents, guardrail controls can be set to annotate only, without blocking.', answer: false },
    { text: 'A tool response is one of the intervention points a guardrail can check.', answer: true },
  ], explanation: 'A control is **risk + intervention point + action**. Agents support **annotate and block** only. User input, tool call, tool response and output are the four points (two are in preview).' },
];

export const SORT: SortSet[] = [
  {
    id: 'sec-cp-bastion-or-jit', title: 'Bastion or just-in-time?', icon: '🚪', topic: 'bastion-and-just-in-time-access',
    intro: 'Both remove standing exposure to RDP and SSH, in different ways. Sort each fact.',
    buckets: ['Azure Bastion', 'Just-in-time VM access'],
    items: [
      { text: 'The VM needs no public IP address', bucket: 0, why: 'Bastion connects to the VM\'s private IP.' },
      { text: 'Needs a subnet named AzureBastionSubnet', bucket: 0, why: 'That name and a /26 or larger subnet are required.' },
      { text: 'Premium SKU can record sessions', bucket: 0, why: 'Session recording is a Premium feature.' },
      { text: 'Can be reached by native client with Standard SKU', bucket: 0, why: 'Native client support starts at Standard.' },
      { text: 'Needs Defender for Servers Plan 2', bucket: 1, why: 'JIT is a Plan 2 capability.' },
      { text: 'Adds a temporary allow rule to the NSG', bucket: 1, why: 'The rule is removed when the time ends.' },
      { text: 'Default maximum request time is 3 hours', bucket: 1, why: 'The portal default is 3 hours.' },
      { text: 'Keeps the public IP and port closed until requested', bucket: 1, why: 'The port is denied by default and opened per request.' },
    ],
  },
  {
    id: 'sec-cp-inbound-or-outbound', title: 'Inbound or outbound?', icon: '↔️', topic: 'app-service-functions-logic-apps-security',
    intro: 'App Service controls work on one direction only. Sort them.',
    buckets: ['Controls inbound traffic', 'Controls outbound traffic'],
    items: [
      { text: 'Access restriction rules', bucket: 0, why: 'They decide who may call the app.' },
      { text: 'Private endpoint', bucket: 0, why: 'It gives the app a private inbound address.' },
      { text: 'Easy Auth sign-in', bucket: 0, why: 'It authenticates callers before your code runs.' },
      { text: 'VNet integration', bucket: 1, why: 'It lets the app reach resources in a virtual network.' },
      { text: 'Calling a private SQL endpoint', bucket: 1, why: 'The app is the client, so it is outbound.' },
      { text: 'Routing outbound traffic through a firewall', bucket: 1, why: 'It affects traffic leaving the app.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Azure Bastion', topic: 'bastion-and-just-in-time-access', clues: ['I live in a subnet with a fixed name.', 'Admins reach VMs through me over TLS.', 'The VMs behind me need no public IP.'] },
  { answer: 'Just-in-time access', topic: 'bastion-and-just-in-time-access', clues: ['I keep a port closed most of the time.', 'I open it for one person, for a limited time.', 'I need Defender for Servers Plan 2.'] },
  { answer: 'Azure Arc', topic: 'defender-for-servers', clues: ['I put outside machines into Azure.', 'AWS and on-premises servers can use me.', 'Defender for Servers needs me to see them.'] },
  { answer: 'ApplyAndAutoCorrect', topic: 'azure-machine-configuration', clues: ['I am an assignment type.', 'I apply a setting inside the OS.', 'If it drifts, I put it right again.'] },
  { answer: 'Workload identity', topic: 'container-security', clues: ['I live in Kubernetes.', 'I swap a pod token for a Microsoft Entra token.', 'No secret is stored in the cluster.'] },
  { answer: 'Detection mode', topic: 'waf-and-api-management-security', clues: ['A new WAF policy starts with me.', 'I log what I would have blocked.', 'You switch away from me after tuning.'] },
  { answer: 'Encryption at host', topic: 'vm-disk-encryption-and-trusted-launch', clues: ['I cover the temp disk and caches.', 'I cannot be combined with Azure Disk Encryption.', 'The feature must be registered first.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'azure-bastion-vs-just-in-time-vm-access',
    title: 'Azure Bastion vs Just-in-Time VM Access',
    seoTitle: 'Azure Bastion vs Just-in-Time VM Access | SC-500',
    description: 'Azure Bastion and just-in-time VM access compared for SC-500: public IP, licensing, subnet needs, time limits, session recording and when to choose each.',
    answer: '**Azure Bastion** removes the need for a public IP: admins connect to the private IP through a managed host. **Just-in-time (JIT) access** keeps the public IP but holds the management port closed and opens it for one requester for a limited time. JIT needs **Defender for Servers Plan 2**. Bastion needs a **/26 AzureBastionSubnet**.',
    cols: ['Azure Bastion', 'Just-in-time access'],
    rows: [
      ['Public IP on VM', 'Not needed', 'Kept, port closed by default'],
      ['Needs', 'AzureBastionSubnet, Standard public IP', 'Defender for Servers Plan 2 and an NSG'],
      ['Time limit', 'Per session, no rule changes', 'Default 3 hours, rules removed after'],
      ['Audit', 'Premium records sessions', 'Request log in Defender for Cloud'],
      ['Best for', 'New designs, hub and spoke', 'Existing public VMs'],
    ],
    pick: [['Bastion', 'the VM does not need a public IP'], ['JIT', 'the VM must keep a public IP but the port should not stay open']],
    examTip: '"No public IP, browser or native client" is **Bastion**. "Open port 22 only on request" is **JIT**. "Record sessions" is **Bastion Premium**.',
    sim: { mode: 'adminnet', start: 4, tour: 'sec-jit-vm-access', intro: 'Reach a VM through Bastion, then enable JIT on port 3389.' },
    lessons: ['bastion-and-just-in-time-access'],
    faq: [['Can I use both?', 'Yes. Use Bastion for VMs without public IPs and JIT for the few that must keep one.'], ['Does JIT work with Firewall Manager policies?', 'No. It supports Azure Firewall classic rules only.']],
  },
  {
    slug: 'ade-vs-encryption-at-host-vs-sse',
    title: 'Azure Disk Encryption vs Encryption at Host vs Server-Side Encryption',
    seoTitle: 'ADE vs Encryption at Host vs SSE for VMs | SC-500',
    description: 'Server-side encryption, encryption at host and Azure Disk Encryption compared for SC-500: what each covers, key options and which to choose for new VMs.',
    answer: '**Server-side encryption (SSE)** is always on for managed disks. **Encryption at host** also covers the **temp disk and caches** and is the usual choice for new VMs. **Azure Disk Encryption (ADE)** encrypts inside the guest OS with BitLocker or DM-Crypt and **retires on 15 September 2028**. You can\'t combine ADE and encryption at host on one VM.',
    cols: ['SSE', 'Encryption at host', 'Azure Disk Encryption'],
    rows: [
      ['Where it happens', 'Storage service', 'VM host', 'Inside the guest OS'],
      ['Temp disk and caches', 'No', 'Yes', 'Yes'],
      ['Default', 'On for managed disks', 'Opt in', 'Opt in'],
      ['Needs feature or agent', 'No', 'Register EncryptionAtHost', 'VM extension'],
      ['Status', 'Current', 'Recommended for new VMs', 'Retires 15 Sep 2028'],
    ],
    pick: [['SSE alone', 'the baseline is enough and you accept temp disk exposure'], ['Encryption at host', 'you need end to end encryption on a new VM'], ['ADE', 'existing VMs already use it, and plan migration']],
    examTip: '"Temp disk and caches" is **encryption at host**. "BitLocker inside the guest" is **ADE**. They can\'t be enabled together.',
    sim: { mode: 'admincompute', start: 4, tour: 'sec-vm-trusted-launch', intro: 'Turn on encryption at host, then check trusted launch.' },
    lessons: ['vm-disk-encryption-and-trusted-launch'],
    faq: [['Can I convert ADE to encryption at host in place?', 'No. Plan a migration by disabling ADE and enabling encryption at host, or by rebuilding the VM.'], ['Do I need customer-managed keys?', 'Only if policy requires your own keys. SSE with platform-managed keys is the default.']],
  },
  {
    slug: 'front-door-waf-vs-application-gateway-waf',
    title: 'Front Door WAF vs Application Gateway WAF',
    seoTitle: 'Front Door WAF vs Application Gateway WAF | SC-500',
    description: 'Azure Front Door WAF and Application Gateway WAF compared for SC-500: scope, rule sets, bot protection, tiers, Private Link and how to choose between them.',
    answer: '**Front Door WAF** filters at the **global edge**. **Application Gateway WAF** (v2) filters in a **region**, in front of apps in your virtual network. Both use Default Rule Set 2.2 and custom rules. On Front Door, managed rules and bot protection need **Premium**.',
    cols: ['Front Door WAF', 'Application Gateway WAF'],
    rows: [
      ['Scope', 'Global edge', 'Regional'],
      ['Managed rules', 'DRS 2.2, 2.1, 2.0 (Premium)', 'DRS 2.2, 2.1, CRS 3.2 (WAF v2)'],
      ['Custom rules', 'Standard and Premium', 'Yes'],
      ['Rate limiting', 'Yes, 1 or 5 minute window', 'Yes'],
      ['Origins', 'Private Link to origins (Premium)', 'Back ends in the VNet'],
    ],
    pick: [['Front Door WAF', 'users are worldwide and you want edge filtering and caching'], ['Application Gateway WAF', 'the app is regional and lives in your virtual network']],
    examTip: '"Global" and "edge" point to **Front Door**. "Regional" and "virtual network" point to **Application Gateway**.',
    sim: { mode: 'adminnet', start: 3, tour: 'sec-waf-policy', intro: 'Move a policy from Detection to Prevention.' },
    lessons: ['waf-and-api-management-security'],
    faq: [['Can I use both?', 'Yes. Front Door at the edge and Application Gateway in the region is a common layered design.'], ['Which mode should a new policy use?', 'Detection first, then Prevention after tuning.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'azure-bastion', name: 'Azure Bastion', cat: 'Networking', icon: '🏰', model: 'Managed PaaS', what: 'A managed host in your virtual network that gives RDP and SSH to VMs over TLS, so the VMs need no public IP. SKUs: Developer, Basic, Standard and Premium.', use: ['Admin access without public IPs', 'Hub-and-spoke access to peered networks', 'Recorded sessions for audit (Premium)'], avoid: ['A throwaway single test VM', 'Bulk file shares that need a VPN'], feel: 2, price: 'Billed per hour by SKU and scale unit, plus outbound data. Check the pricing page for your region.', sim: { mode: 'adminnet', start: 4, tour: 'sec-jit-vm-access', intro: 'Reach a VM through Bastion.' }, similar: ['sec-defender-for-servers'], aws: 'AWS Systems Manager Session Manager', lesson: 'bastion-and-just-in-time-access', compare: 'azure-bastion-vs-just-in-time-vm-access' },
  { slug: 'machine-configuration', name: 'Azure Machine Configuration', cat: 'Management & Governance', icon: '📋', model: 'Policy capability', what: 'Azure Policy audits or enforces settings inside the OS of Azure VMs and Arc servers. Assignment types are Audit, ApplyAndMonitor and ApplyAndAutoCorrect.', use: ['Security baselines on servers', 'Proving OS settings to auditors', 'Correcting drift'], avoid: ['Checking Azure resource properties (use plain Azure Policy)'], feel: 3, price: 'No separate charge for Azure VMs. Arc-enabled servers have their own pricing.', sim: { mode: 'governance', start: 3, tour: 'sec-machine-config-policy', intro: 'Assign a baseline with remediation.' }, similar: ['sec-defender-for-servers'], aws: 'AWS Systems Manager State Manager', lesson: 'azure-machine-configuration' },
  { slug: 'defender-for-containers', name: 'Microsoft Defender for Containers', cat: 'Containers', icon: '🐳', model: 'Per-vCore plan', what: 'Posture management, agentless vulnerability assessment of images, runtime threat protection on nodes and supply chain controls for AKS, registries and Kubernetes elsewhere.', use: ['Scanning images in ACR', 'Detecting attacks on cluster nodes', 'Blocking risky deployments'], avoid: ['VM-only estates with no containers'], feel: 3, price: 'Billed per vCore per hour for protected clusters. See the Defender for Cloud pricing page.', sim: { mode: 'adminapps', start: 0, tour: 'sec-container-security', intro: 'Harden a registry.' }, similar: ['sec-defender-for-servers'], aws: 'Amazon ECR scanning and GuardDuty EKS', lesson: 'container-security' },
  { slug: 'web-application-firewall', name: 'Azure Web Application Firewall', cat: 'Networking', icon: '🧱', model: 'Policy on Front Door or Application Gateway', what: 'Blocks common web attacks using managed rules (Default Rule Set 2.2), custom rules, rate limiting and bot protection. Runs on Front Door at the edge or Application Gateway in a region.', use: ['Public web apps and APIs', 'Meeting a standard that expects web attack filtering', 'Bot and rate control at the edge'], avoid: ['Non-HTTP traffic (use Azure Firewall)'], feel: 3, price: 'Billed through the host service (Front Door or Application Gateway) plus policy and request charges.', sim: { mode: 'adminnet', start: 3, tour: 'sec-waf-policy', intro: 'Switch to Prevention.' }, similar: ['azure-bastion'], aws: 'AWS WAF', lesson: 'waf-and-api-management-security', compare: 'front-door-waf-vs-application-gateway-waf' },
];
