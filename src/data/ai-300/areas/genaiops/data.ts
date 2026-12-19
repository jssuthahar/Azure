/**
 * AI-300 genaiops area: problem cards, exam-format items, games, comparisons and
 * service cards. Every item is ORIGINAL, written from the official skills
 * outline; none are real or recalled exam questions. Prices are illustrative
 * and shown in the learner's currency.
 */
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });

export const PROBLEMS: Record<string, ProblemSolution> = {
  'foundry-resources-and-project-environments': ps('A prompt experiment ran in the same project as the live support assistant, and customers saw a broken answer.', 'Create one Foundry resource and a separate project for dev, test and prod, and promote changes in that order.', 'Foundry resource and projects', [['🧪', 'Experiments next to customers', 'A dev project for experiments'], ['🧫', 'Changes go straight to prod', 'A test project that gates promotion'], ['🏢', 'Three copies of every model setting', 'One resource that holds shared deployments']]),
  'foundry-managed-identity-and-rbac': ps('The support app\'s API key was committed to a repository, and the app had the Owner role "to make it work".', 'Let the app sign in with a managed identity and grant it the narrowest role at the right scope.', 'Managed identities and Azure RBAC', [['🔑', 'A key that leaks', 'Microsoft Entra ID and a managed identity'], ['👑', 'An app with Owner', 'Foundry User for calling models'], ['🧑‍💻', 'Developers can touch prod', 'Roles scoped to the dev project']]),
  'foundry-private-networking': ps('The security team found the model endpoint answering requests from anywhere on the internet.', 'Disable public network access, add a private endpoint and link the private DNS zones.', 'Private endpoints and private DNS', [['🌍', 'Open to the internet', 'Public network access disabled'], ['🔒', 'Traffic leaves the network', 'A private endpoint in the virtual network'], ['🧭', 'The name still resolves to a public IP', 'Private DNS zones linked to the network']]),
  'deploy-foundry-with-bicep-and-cli': ps('Dev and prod were built by hand, drifted apart, and nobody could rebuild prod after an incident.', 'Describe the environment in a Bicep file, preview it with what-if and deploy it from a pipeline.', 'Bicep and az deployment group', [['🖱️', 'Click-built environments drift', 'One Bicep file for every environment'], ['🔍', 'Surprises on deployment day', 'what-if before create'], ['♻️', 'Fear of running it twice', 'Idempotent deployments']]),
  'foundation-model-deployment-options': ps('A weekend demo ran on two GPU virtual machines that nobody switched off, and the bill said so.', 'Match the model to the use case, and choose serverless unless you truly need to host the model.', 'Serverless API and managed compute', [['💸', 'Paying for idle VMs', 'Serverless API, pay per token'], ['🧠', 'A big model for a labelling job', 'A small model for narrow work'], ['🧱', 'Open weights you must host', 'Managed compute with quota planned']]),
  'foundation-model-versioning-and-ptu': ps('A new default model version rolled out overnight and answers changed before anyone had tested them.', 'Pin the version in production, test the next one first and reserve PTUs for the steady base load.', 'Model version policy and provisioned throughput', [['🔁', 'Surprise upgrades', 'No auto upgrade in prod, test first'], ['⏱️', 'Latency jumps at peak', 'Provisioned throughput units'], ['📈', 'Paying for reserved capacity all day', 'PTUs for base load, standard for spikes']]),
  'prompt-design-and-variants': ps('Two people kept editing the support prompt and argued about which version was better.', 'Give the prompt a role, rules, a format and context, then compare variants on one test set.', 'Structured prompts and variant comparison', [['📝', 'A vague one-line prompt', 'Role, rules, format and context'], ['🤷', 'Opinions about which is better', 'The same test set for every variant'], ['💰', 'Examples that triple token use', 'Compare quality and tokens together']]),
  'prompt-version-control-with-git': ps('Someone shortened the prompt in the portal, answers got worse, and nobody knew what the old text was.', 'Keep prompts in Git: branch, review the diff with evaluation scores, tag releases and revert to roll back.', 'Git repositories for prompts', [['🕳️', 'No history of prompt edits', 'Commits and diffs'], ['👀', 'No review before prod', 'A pull request with an evaluation run'], ['↩️', 'Rollback by memory', 'A revert commit and a pinned tag']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'mlo-gen-yn-projects', domain: 3, objective: '3.1.1', statements: [
    { text: 'A model deployment created on a Foundry resource can be used by every project in that resource.', answer: true },
    { text: 'Separate dev, test and prod projects require three separate Foundry resources.', answer: false },
    { text: 'Each project has its own endpoint that an app calls with a Microsoft Entra ID token.', answer: true },
  ], explanation: 'Deployments, networking and billing sit on the **resource**, so all its projects share them. Projects are the working areas, so one resource can hold dev, test and prod projects. Each project has its own endpoint.' },
  { kind: 'match', id: 'mlo-gen-match-roles', domain: 3, objective: '3.1.2', question: 'Match each requirement to the best access design.', itemsLabel: 'Access designs', items: ['A system-assigned or user-assigned managed identity', 'The Foundry User role at resource scope', 'The Contributor role on the resource group', 'An API key stored in Key Vault'], targets: [
    { text: 'An app running in Azure must call a model without storing a secret', answer: 0 },
    { text: 'That app only needs to send inference requests to the resource', answer: 1 },
    { text: 'A platform engineer must create and delete Foundry resources', answer: 2 },
  ], explanation: 'A **managed identity** removes the secret. **Foundry User** is the narrow role for calling models. **Contributor** at the resource group is for the people who manage resources. A key in Key Vault is still a key, so it is not the best answer when an identity works.' },
  { kind: 'dropdown', id: 'mlo-gen-dd-network', domain: 3, objective: '3.1.3', question: 'Complete the statements about securing a Foundry resource.', parts: [
    'To stop callers on the internet from reaching the endpoint at all, set public network access to ',
    { options: ['Disabled', 'Enabled', 'Selected networks with no rules', 'Optional'], answer: 0 },
    '. For an app in a virtual network to reach the resource by its normal name over a private IP, the private endpoint needs ',
    { options: ['linked private DNS zones', 'a public IP address', 'a second Foundry resource', 'a service principal secret'], answer: 0 },
    '.',
  ], explanation: '**Disabled** blocks all public callers. The private endpoint gives the resource a private IP, and **private DNS zones** linked to the virtual network make the name resolve to it. Without them the name still resolves to the public address.' },
  { kind: 'order', id: 'mlo-gen-order-bicep', domain: 3, objective: '3.1.4', question: 'You are deploying a Foundry environment from a Bicep file through a pipeline. Which four actions should you perform in order?', actions: ['Write the Bicep file with parameters for the name and environment', 'Run az deployment group what-if and read the planned changes', 'Run az deployment group create with the same parameters', 'Run the environment check and confirm the three projects exist', 'Edit the resource in the portal to fix any drift'], answer: [0, 1, 2, 3], explanation: 'Describe it, **preview** it, **deploy** it, then **verify** it. Editing the result by hand in the portal brings back the drift that infrastructure as code removes.' },
  { kind: 'yesno', id: 'mlo-gen-yn-hosting', domain: 3, objective: '3.2.1', statements: [
    { text: 'A serverless API deployment is billed per token and has no virtual machines for you to size.', answer: true },
    { text: 'Managed compute for a model continues to bill for its virtual machines while no requests arrive.', answer: true },
    { text: 'Managed compute is the cheapest way to run a short demo of a hosted model.', answer: false },
  ], explanation: 'Serverless means **pay per token**. Managed compute bills the **VM hours** whether or not anyone calls it, and it needs quota. For a short demo, serverless is almost always cheaper.' },
  { kind: 'match', id: 'mlo-gen-match-models', domain: 3, objective: '3.2.2', question: 'Match each use case to the model family that fits it best.', itemsLabel: 'Model families', items: ['A small language model', 'A reasoning model', 'An embedding model', 'A general chat model'], targets: [
    { text: 'Label 10,000 support tickets a day at a very low cost per call', answer: 0 },
    { text: 'Decide a refund request by working through several policy rules', answer: 1 },
    { text: 'Turn policy documents into vectors for retrieval', answer: 2 },
    { text: 'Answer customer questions in a friendly conversation', answer: 3 },
  ], explanation: 'Narrow, high-volume work suits a **small model**. Multistep decisions suit a **reasoning model**. **Embedding** models make vectors, and they don\'t chat. A **chat** model handles conversation.' },
  { kind: 'yesno', id: 'mlo-gen-yn-versions', domain: 3, objective: '3.2.3', statements: [
    { text: 'In production, a deployment set to auto-update to the default version can change behaviour without a release you planned.', answer: true },
    { text: 'Trying a new model version in a test deployment before moving production is a sound deployment strategy.', answer: true },
    { text: 'A pinned model version is available forever, so no migration is ever needed.', answer: false },
  ], explanation: 'Auto-update follows the **default** version, which can change answers. A **test deployment** lets you compare first. Model versions are **retired** on a published schedule, so even a pinned version needs a migration plan.' },
  { kind: 'dropdown', id: 'mlo-gen-dd-ptu', domain: 3, objective: '3.2.4', question: 'Complete the statements about provisioned throughput units.', parts: [
    'A workload with steady, high request volume and a need for predictable latency should use ',
    { options: ['provisioned throughput units', 'a standard deployment only', 'a larger prompt', 'a lower temperature'], answer: 0 },
    '. To cover occasional spikes above the reserved capacity without buying more PTUs, add ',
    { options: ['a standard deployment for overflow', 'a second reserved region only', 'a longer timeout', 'more projects'], answer: 0 },
    '.',
  ], explanation: '**PTUs** reserve capacity and give steady latency, and they are billed whether used or not. A **standard** deployment takes the spikes and bills only for tokens used.' },
  { kind: 'order', id: 'mlo-gen-order-prompt', domain: 3, objective: '3.3.2', question: 'You are choosing between two versions of a support prompt. Which four actions should you perform in order?', actions: ['Write the variants with the same inputs and settings', 'Build a test set of real questions with expected sources', 'Run every variant over the same test set', 'Compare quality scores and token cost, then pick one', 'Pick the variant that reads best'], answer: [0, 1, 2, 3], explanation: 'Variants only compare fairly on the **same test set** with the same settings. Choose on measured scores and cost, not on which text sounds nicest.' },
  { kind: 'match', id: 'mlo-gen-match-git', domain: 3, objective: '3.3.3', question: 'Match each Git feature to the prompt-management problem it solves.', itemsLabel: 'Git features', items: ['A branch', 'A pull request with a CI evaluation', 'A tag', 'A revert commit'], targets: [
    { text: 'A prompt change must not touch production while it is being tried', answer: 0 },
    { text: 'A reviewer wants to see the diff and the quality scores before approving', answer: 1 },
    { text: 'The app must load one exact, named prompt version', answer: 2 },
    { text: 'The latest prompt made answers worse and needs to be undone in one step', answer: 3 },
  ], explanation: 'A **branch** isolates the change. A **pull request** with evaluation results supports review. A **tag** names a release the app can pin. A **revert** is a clean rollback that keeps history.' },
];

export const SORT: SortSet[] = [
  {
    id: 'mlo-genaiops-which-control', title: 'Which Foundry control fixes it?', icon: '🏗️', intro: 'Pick the platform control for each GenAIOps infrastructure problem.', topic: 'foundry-managed-identity-and-rbac',
    buckets: ['Environments', 'Identity and access', 'Network', 'Infrastructure as code'],
    items: [
      { text: 'A test prompt ran against real customers', bucket: 0, why: 'Use a separate project for each environment.' },
      { text: 'Three teams need the same model deployment', bucket: 0, why: 'Deploy once on the Foundry resource and share it across projects.' },
      { text: 'An API key was pasted into a repository', bucket: 1, why: 'Use a managed identity and turn keys off.' },
      { text: 'An app holds Owner on the resource', bucket: 1, why: 'Give it Foundry User at the narrowest scope.' },
      { text: 'The endpoint answers requests from the internet', bucket: 2, why: 'Disable public network access and use a private endpoint.' },
      { text: 'The name resolves to a public IP inside the network', bucket: 2, why: 'Link the private DNS zones to the virtual network.' },
      { text: 'Prod can\'t be rebuilt after a failure', bucket: 3, why: 'Describe it in a Bicep file and deploy it from a pipeline.' },
      { text: 'You want to see what a deployment will change first', bucket: 3, why: 'Run what-if before create.' },
    ],
  },
  {
    id: 'mlo-genaiops-which-deployment', title: 'Which deployment option fits?', icon: '🧱', intro: 'Pick the hosting or capacity option for each workload.', topic: 'foundation-model-versioning-and-ptu',
    buckets: ['Serverless API (standard)', 'Managed compute', 'Provisioned throughput', 'Test deployment first'],
    items: [
      { text: 'A weekend demo of a chat model', bucket: 0, why: 'Pay per token, nothing to switch off.' },
      { text: 'Traffic that spikes a few times a week', bucket: 0, why: 'Standard deployments bill only for tokens used.' },
      { text: 'An open-weight model that must run on your own VMs', bucket: 1, why: 'Managed compute hosts it, and you pay for VM hours.' },
      { text: 'A model you want to host with GPU quota you already hold', bucket: 1, why: 'Managed compute uses your quota.' },
      { text: 'Forty thousand requests an hour, all day, with strict latency', bucket: 2, why: 'Reserve PTUs for the steady base load.' },
      { text: 'A finance team needs a predictable capacity commitment', bucket: 2, why: 'Provisioned deployments reserve a fixed number of PTUs.' },
      { text: 'A new default model version was announced', bucket: 3, why: 'Compare it in a test deployment before moving prod.' },
      { text: 'Prod must not change answers without a release', bucket: 3, why: 'Pin the version and set no auto upgrade.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Managed identity', topic: 'foundry-managed-identity-and-rbac', clues: ['I am an identity that Azure creates and looks after.', 'An app can use me to get a token with no password in its settings.', 'A role assignment decides what I am allowed to do.'] },
  { answer: 'Private endpoint', topic: 'foundry-private-networking', clues: ['I give a resource an IP address inside your virtual network.', 'Without the right DNS zones, names still point outside.', 'With me, public network access can be turned off.'] },
  { answer: 'Provisioned throughput unit', topic: 'foundation-model-versioning-and-ptu', clues: ['You buy me in numbers to reserve model capacity.', 'I keep latency steady for busy, predictable traffic.', 'You pay for me even in the hours nobody calls.'] },
  { answer: 'What-if', topic: 'deploy-foundry-with-bicep-and-cli', clues: ['I show what a deployment would do.', 'I create nothing and delete nothing.', 'Run me before az deployment group create.'] },
  { answer: 'Git tag', topic: 'prompt-version-control-with-git', clues: ['I give one commit a readable name such as v1.3.', 'An app can load me instead of "latest".', 'I make a release easy to find and easy to go back to.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'serverless-api-vs-managed-compute-for-foundry-models',
    title: 'Serverless API vs Managed Compute for Foundry Models',
    seoTitle: 'Serverless API vs Managed Compute for Models | AI-300',
    description: 'Host a Foundry foundation model on a serverless API billed per token, or on managed compute VMs billed per hour. Cost, control and quota compared.',
    answer: 'Use a **serverless** option (a standard deployment in a Foundry resource, or a serverless API endpoint) when you want to call a model and pay per token, with nothing to size or switch off. Use **managed compute** when the model is not offered serverlessly or you must host it yourself, and accept that you pay for the virtual machines by the hour and need quota for them.',
    cols: ['Serverless API', 'Managed compute'],
    rows: [
      ['Billing', 'Per token used', 'Per VM hour while it runs'],
      ['Capacity to plan', 'A rate limit, no VMs', 'VM size, count and quota'],
      ['Idle cost', 'None', 'Full VM cost'],
      ['Model choice', 'Models offered as serverless', 'Many open-weight models you host'],
      ['Scaling', 'Handled for you', 'Set instance count yourself'],
      ['Typical use', 'Support chat, labelling, demos', 'A private open-weight model with steady use'],
    ],
    pick: [['Serverless API', 'you want the lowest effort and pay-for-use billing'], ['Managed compute', 'you must host a specific open-weight model on your own VMs']],
    examTip: '"Pay per token, no infrastructure to manage" points to a **serverless API**. "Host the model on virtual machines, quota needed" points to **managed compute**. "Steady high volume with reserved capacity" points to **provisioned throughput**, which is a deployment type, not a hosting model.',
    sim: { mode: 'mlogenai', start: 4, tour: 'mlo-genaiops-models', intro: 'Leave managed compute on all weekend and see why serverless wins for demos.' },
    lessons: ['foundation-model-deployment-options', 'foundation-model-versioning-and-ptu'],
    faq: [['Is serverless always cheaper?', 'For spiky or low traffic, yes. For very high, steady traffic, reserved capacity such as provisioned throughput can give steadier latency and a predictable cost.'], ['Do both need a Foundry project?', 'You deploy and call models through a Foundry resource and its projects either way. The difference is who hosts the model and how it is billed.']],
  },
  {
    slug: 'foundry-resource-per-environment-vs-projects',
    title: 'One Foundry Resource with Projects vs a Resource per Environment',
    seoTitle: 'Foundry Resource and Projects for Dev, Test and Prod | AI-300',
    description: 'Should dev, test and prod share one Foundry resource with separate projects, or each get its own resource? Isolation, cost, access and networking compared.',
    answer: 'Use **one resource with a project per environment** when the team is small, shares networking and wants to reuse model deployments. Use **a resource per environment** when prod needs its own network rules, its own subscription or stricter access than dev. Many teams start with projects and split production out later.',
    cols: ['One resource, three projects', 'A resource per environment'],
    rows: [
      ['Model deployments', 'Shared by all projects', 'Separate in each resource'],
      ['Network rules', 'One set for the whole resource', 'Different rules per environment'],
      ['Access control', 'Role assignments per project', 'Role assignments per resource and subscription'],
      ['Blast radius', 'A resource-level mistake touches all projects', 'Contained to one environment'],
      ['Cost and quota', 'One quota pool', 'Quota planned per resource'],
      ['Setup effort', 'Lowest', 'Higher, best done with Bicep'],
    ],
    pick: [['One resource, three projects', 'a small team that shares networking and models'], ['A resource per environment', 'prod needs its own private network, subscription or strict separation']],
    examTip: '"Separate working areas that share model deployments" points to **projects in one resource**. "Different network or compliance rules for prod" points to **a separate resource**.',
    sim: { mode: 'mlogenai', start: 0, tour: 'mlo-genaiops-environments', intro: 'Run an experiment in dev, then try one in prod.' },
    lessons: ['foundry-resources-and-project-environments', 'deploy-foundry-with-bicep-and-cli'],
    faq: [['Can I move a project to another resource later?', 'Plan for rebuilding it rather than moving it. Keeping the setup in Bicep makes that easy.'], ['Do projects share keys?', 'Avoid keys. Give each project, app and person a role, so access can be different in dev and in prod.']],
  },
  {
    slug: 'model-version-upgrade-policies-compared',
    title: 'Model Version Upgrade Policies Compared',
    seoTitle: 'Model Version Upgrade Policies in Foundry | AI-300',
    description: 'Auto-update to default, upgrade when expired and no auto upgrade for Foundry model deployments: what each does, the risk to production and when to choose it.',
    answer: 'Use **auto-update to default** in dev when you want the newest model. Use **upgrade when expired** when you accept an automatic move only at retirement. Use **no auto upgrade** in production when you test every change first. Whatever you pick, plan the migration before the version retires.',
    cols: ['Auto-update to default', 'Upgrade when expired', 'No auto upgrade'],
    rows: [
      ['What happens', 'Follows each new default version', 'Stays put until the version retires, then moves', 'Stays put, and the deployment fails to serve after retirement'],
      ['Surprise risk', 'High', 'Medium, at one known date', 'Lowest until retirement'],
      ['Testing time', 'Little', 'Until the retirement date', 'As long as you need, within the schedule'],
      ['Best for', 'Dev and experiments', 'Low-risk apps', 'Production with an evaluation gate'],
      ['Your job', 'Watch for changed answers', 'Test before the date', 'Move the version on purpose'],
    ],
    pick: [['Auto-update to default', 'an experiment where the newest model is the goal'], ['Upgrade when expired', 'you want a safety net but little effort'], ['No auto upgrade', 'production changes only after your evaluation passes']],
    examTip: '"Production must not change without testing" points to **no auto upgrade** plus a test deployment. "Follow the latest automatically" points to **auto-update to default**.',
    sim: { mode: 'mlogenai', start: 5, tour: 'mlo-genaiops-versions-ptu', intro: 'Let prod auto-upgrade and see answers change before tests run.' },
    lessons: ['foundation-model-versioning-and-ptu'],
    faq: [['What if a version retires and I did not move?', 'Calls to a retired version stop working. Track retirement dates and move earlier, after testing.'], ['Does a provisioned deployment follow the same policy?', 'Version and upgrade behaviour is set per deployment. Check the options shown for the deployment type you choose.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'foundry-projects', name: 'Foundry projects', cat: 'AI platform', icon: '🗂️', model: 'Working area in a Foundry resource', what: 'The working areas inside a Microsoft Foundry resource. Each project has its own endpoint, connections, files and access list, and uses the model deployments and networking of its resource.', use: ['One project per environment: dev, test and prod', 'Separating teams that share a resource', 'Giving developers access to dev but not prod'], avoid: ['Hard isolation of network or billing (use a separate resource or subscription)'], feel: 2, price: 'Projects themselves have no separate charge; you pay for the models and tools used inside them.', sim: { mode: 'mlogenai', start: 0, tour: 'mlo-genaiops-environments', intro: 'Run an experiment in dev, then in prod.' }, similar: ['microsoft-foundry', 'azure-rbac'], aws: 'Bedrock projects and accounts', lesson: 'foundry-resources-and-project-environments' },
  { slug: 'foundry-managed-compute-deployments', name: 'Managed compute for models', cat: 'AI platform', icon: '🖥️', model: 'Model hosted on your VMs', what: 'A way to deploy a model from the Foundry catalog onto virtual machines that Foundry manages for you. You choose the VM size and count, use your quota and pay per VM hour.', use: ['Open-weight models not offered as serverless APIs', 'Models you must host under your own capacity', 'Steady use that justifies dedicated VMs'], avoid: ['Demos and spiky traffic (serverless bills only for use)'], feel: 3, price: 'Billed per virtual machine hour while the deployment runs, plus storage (illustrative).', sim: { mode: 'mlogenai', start: 4, tour: 'mlo-genaiops-models', intro: 'Leave managed compute on all weekend.' }, similar: ['foundry-models', 'microsoft-foundry'], aws: 'SageMaker real-time endpoints', lesson: 'foundation-model-deployment-options', compare: 'serverless-api-vs-managed-compute-for-foundry-models' },
  { slug: 'prompty-prompt-files', name: 'Prompty prompt files', cat: 'AI tools', icon: '📝', model: 'Prompt as a file', what: 'A file format (.prompty) that keeps a prompt, its model settings and its inputs together in one text file, so it can be reviewed, versioned in Git and loaded by an app.', use: ['Keeping prompts next to the code', 'Reviewing prompt changes as diffs', 'Running the same prompt in tests and in the app'], avoid: ['Prompts that only live in a portal text box with no history'], feel: 1, price: 'Free format; you pay for the model calls that use the prompt.', sim: { mode: 'mlogenai', start: 7, tour: 'mlo-genaiops-git', intro: 'Branch, review and tag a prompt change.' }, similar: ['microsoft-foundry', 'foundry-models'], aws: 'Bedrock Prompt Management', lesson: 'prompt-version-control-with-git' },
];
