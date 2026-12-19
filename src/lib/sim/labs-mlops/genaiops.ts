/**
 * AI-300 "genaiops" practice labs. Ids start mlo-genaiops-. Every task is checked from
 * simulator events, and every `cli` hint completes its task when run as
 * written, in order, in a fresh simulator (scripts/qa/lab-check.ts). The
 * commands live in src/lib/sim/mlops/genaiops.ts. The Foundry resource and
 * model deployment commands come from the base CLI (src/lib/sim/cli.ts).
 */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const viewed = (s: Sim, file: string) => ev(s, 'py.view', (d) => d.file === file);
const RG = 'rg-genaiops-prod';
const mkRg = `az group create -n ${RG} -l centralindia`;
const mkFoundry = `az cognitiveservices account create -n contoso-foundry -g ${RG} -l centralindia --kind AIServices --sku S0`;
const BICEP = `--template-file genaiops-foundry.bicep --parameters foundryName=contoso-foundry`;
const deployed = (s: Sim, pred: (d: Record<string, any>) => boolean) => ev(s, 'ai.deploy', pred);

export const LABS: Lab[] = [
  /* ------------------------------------------------ environments + Bicep */
  {
    id: 'mlo-genaiops-environments', title: 'Build dev, test and prod projects with Bicep', icon: '🏗️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'The Contoso support-assistant team needs one Foundry resource with a project for each environment. Create the resource by hand, see what is missing, then let a Bicep file close the gap: preview it with what-if, deploy it and check again.',
    learn: ['A Foundry resource holds projects, models and networking', 'One project per environment', 'Previewing a change with what-if', 'Why a deployment is safe to run twice'],
    topics: ['foundry-resources-and-project-environments', 'deploy-foundry-with-bicep-and-cli'],
    tasks: [
      { text: `Create the resource group **${RG}** in Central India.`, cli: mkRg, check: (s) => !!s.rg(RG) },
      { text: 'Create a **Foundry resource** named **contoso-foundry** (kind AIServices).', cli: mkFoundry, check: (s) => s.res.some((r) => r.type === 'foundry' && r.name === 'contoso-foundry') },
      { text: 'Check the environments. The resource has no dev, test or prod project yet.', cli: 'python genaiops_env_check.py', check: (s) => ev(s, 'mlo.genai.envcheck', (d) => d.missing === 3) },
      { text: 'Read the Bicep file **genaiops-foundry.bicep**.', cli: 'cat genaiops-foundry.bicep', check: (s) => viewed(s, 'genaiops-foundry.bicep') },
      { text: 'Preview the deployment with **what-if**. Nothing changes yet.', cli: `az deployment group what-if -g ${RG} ${BICEP}`, check: (s) => ev(s, 'mlo.genai.bicep', (d) => d.whatIf && d.projects === 3) && !s.res.some((r) => r.type === 'foundry' && r.props.projects.length > 0) },
      { text: 'Deploy the file with **az deployment group create**.', cli: `az deployment group create -g ${RG} ${BICEP}`, check: (s) => ev(s, 'mlo.genai.bicep', (d) => !d.whatIf && d.projects === 3) },
      { text: 'Run the environment check again. All three projects exist.', cli: 'python genaiops_env_check.py', check: (s) => ev(s, 'mlo.genai.envcheck', (d) => d.passed) },
      { text: 'Deploy the same file a second time and see that it changes nothing.', cli: `az deployment group what-if -g ${RG} ${BICEP}`, check: (s) => ev(s, 'mlo.genai.bicep', (d) => d.whatIf && d.created === 0) },
    ],
    wrap: 'One Foundry resource holds the model deployments, networking and billing, and projects inside it separate dev, test and prod. A Bicep file describes that setup as code, what-if previews a change, and a deployment is idempotent: running it again leaves a matching environment alone.',
  },

  /* ------------------------------------------------ identity and network */
  {
    id: 'mlo-genaiops-identity-network', title: 'Remove keys and close the public endpoint', icon: '🔒', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'The support app calls contoso-foundry with an API key, and the endpoint is open to the internet. Give the resource a managed identity, review two access designs, then close the public endpoint with a private endpoint and prove the result from inside and outside the network.',
    learn: ['Managed identities and the least role that works', 'Why keys and Owner roles are a problem', 'Selected networks and private endpoints', 'Checking name resolution and access'],
    topics: ['foundry-managed-identity-and-rbac', 'foundry-private-networking'],
    setup: [mkRg, mkFoundry],
    tasks: [
      { text: 'Turn on the **system-assigned managed identity** for contoso-foundry.', cli: `az cognitiveservices account identity assign -n contoso-foundry -g ${RG} --system-assigned`, check: (s) => ev(s, 'mlo.genai.identity') },
      { text: 'Read the current access design and audit it. There are four findings.', cli: 'cat genaiops-access-v1.yaml && python genaiops_access_audit.py genaiops-access-v1.yaml', check: (s) => viewed(s, 'genaiops-access-v1.yaml') && ev(s, 'mlo.genai.access', (d) => d.file === 'genaiops-access-v1.yaml' && d.findings === 4) },
      { text: 'Audit the reviewed design, **genaiops-access-v2.yaml**.', cli: 'python genaiops_access_audit.py genaiops-access-v2.yaml', check: (s) => ev(s, 'mlo.genai.access', (d) => d.file === 'genaiops-access-v2.yaml' && d.passed) },
      { text: 'Test the endpoint **from the internet**. It answers, so it is open.', cli: 'python genaiops_network_check.py --from internet', check: (s) => ev(s, 'mlo.genai.netcheck', (d) => d.from === 'internet' && d.result === 'open') },
      { text: 'Add a network rule that allows only the office range **203.0.113.0/24**.', cli: `az cognitiveservices account network-rule add -n contoso-foundry -g ${RG} --ip-address 203.0.113.0/24`, check: (s) => ev(s, 'mlo.genai.netrule') },
      { text: 'Read **genaiops-network.bicep**, then deploy it with its private endpoint and DNS zones.', cli: `cat genaiops-network.bicep && az deployment group create -g ${RG} --template-file genaiops-network.bicep --parameters foundryName=contoso-foundry`, check: (s) => viewed(s, 'genaiops-network.bicep') && ev(s, 'mlo.genai.bicep', (d) => d.file === 'genaiops-network.bicep' && !d.whatIf) },
      { text: 'Test again from **inside the virtual network**. The name now resolves to a private IP.', cli: 'python genaiops_network_check.py --from vnet', check: (s) => ev(s, 'mlo.genai.netcheck', (d) => d.from === 'vnet' && d.result === 'private') },
      { text: 'Test from the **internet**. It is now blocked.', cli: 'python genaiops_network_check.py --from internet', check: (s) => ev(s, 'mlo.genai.netcheck', (d) => d.from === 'internet' && d.result === 'blocked') },
    ],
    wrap: 'A managed identity plus the narrowest role (Foundry User for the app, scoped developer access) replaces keys and Owner. Selected networks limit who can reach the endpoint, and a private endpoint with linked private DNS zones moves the resource onto your virtual network and lets you disable public access entirely.',
  },

  /* ------------------------------------------------ models, versions, PTUs */
  {
    id: 'mlo-genaiops-models-ptu', title: 'Pick, pin and size a model deployment', icon: '🧠', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'The support assistant needs a chat model, a safe upgrade plan and reserved capacity for steady traffic. Match use cases to models and hosting, deploy a standard chat model, review a version plan, estimate PTUs and deploy a provisioned deployment.',
    learn: ['Serverless API or managed compute', 'Matching a use case to a model', 'Pinned versions and upgrade policies', 'Sizing provisioned throughput units'],
    topics: ['foundation-model-deployment-options', 'foundation-model-versioning-and-ptu'],
    setup: [mkRg, mkFoundry],
    tasks: [
      { text: 'List the recommended model and hosting for each use case.', cli: 'python genaiops_model_picker.py', check: (s) => ev(s, 'mlo.genai.modelpick', (d) => d.usecase === 'all') },
      { text: 'Try the wrong model for **search**: a chat model, **gpt-4.1**. Read why it does not fit.', cli: 'python genaiops_model_picker.py --usecase search --model gpt-4.1', check: (s) => ev(s, 'mlo.genai.modelpick', (d) => d.usecase === 'search' && !d.fit) },
      { text: 'Deploy **gpt-4.1-mini** as **support-chat** with the **GlobalStandard** type (pay per token).', cli: `az cognitiveservices account deployment create -n contoso-foundry -g ${RG} --deployment-name support-chat --model-name gpt-4.1-mini --sku-name GlobalStandard --sku-capacity 50`, check: (s) => deployed(s, (d) => d.name === 'support-chat' && d.model === 'gpt-4.1-mini' && d.sku === 'GlobalStandard') },
      { text: 'Read the draft deployment plan and review it. There are three findings.', cli: 'cat genaiops-deployments-v1.yaml && python genaiops_version_plan.py genaiops-deployments-v1.yaml', check: (s) => viewed(s, 'genaiops-deployments-v1.yaml') && ev(s, 'mlo.genai.versionplan', (d) => d.file === 'genaiops-deployments-v1.yaml' && d.findings === 3) },
      { text: 'Review the fixed plan, **genaiops-deployments-v2.yaml**.', cli: 'python genaiops_version_plan.py genaiops-deployments-v2.yaml', check: (s) => ev(s, 'mlo.genai.versionplan', (d) => d.file === 'genaiops-deployments-v2.yaml' && d.passed) },
      { text: 'Estimate PTUs for a peak of **150,000 tokens per minute**.', cli: 'python genaiops_ptu_calc.py --tpm 150000', check: (s) => ev(s, 'mlo.genai.ptu', (d) => d.tpm === 150000 && d.base === 35) },
      { text: 'Deploy **gpt-4.1** as **support-chat-ptu** on **GlobalProvisionedManaged** with the suggested **35** PTUs.', cli: `az cognitiveservices account deployment create -n contoso-foundry -g ${RG} --deployment-name support-chat-ptu --model-name gpt-4.1 --sku-name GlobalProvisionedManaged --sku-capacity 35`, check: (s) => deployed(s, (d) => d.name === 'support-chat-ptu' && d.sku === 'GlobalProvisionedManaged' && d.capacity === 35) },
      { text: 'Show the provisioned deployment to confirm its type and capacity.', cli: `az cognitiveservices account deployment show -n contoso-foundry -g ${RG} --deployment-name support-chat-ptu`, check: (s) => ev(s, 'mlo.genai.deployshow', (d) => d.name === 'support-chat-ptu' && d.capacity === 35) },
    ],
    wrap: 'Choose the model from the use case, then the hosting: serverless API bills per token and needs no sizing, managed compute bills VM hours. In production, pin the model version, use a safe upgrade policy and try new versions in a test deployment first. Provisioned throughput units reserve capacity for steady, high volume, so size them for the base load and let a standard deployment take the spikes.',
  },

  /* ------------------------------------------------ prompts and Git */
  {
    id: 'mlo-genaiops-prompts-git', title: 'Compare prompt variants and roll back with Git', icon: '📝', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'The support prompt got worse after a "shorten the answers" change. Lint three prompt variants, compare them on one test set, then use the support-prompts repository to see what changed, revert it on a branch and tag the fixed prompt.',
    learn: ['Role, rules, format and context in a prompt', 'Comparing variants on one test set', 'Reading a prompt diff', 'Branch, revert and tag for rollback'],
    topics: ['prompt-design-and-variants', 'prompt-version-control-with-git'],
    tasks: [
      { text: 'Read the vague prompt A and lint it. Four parts are missing.', cli: 'cat genaiops-prompt-a.prompty && python genaiops_prompt_lint.py genaiops-prompt-a.prompty', check: (s) => viewed(s, 'genaiops-prompt-a.prompty') && ev(s, 'mlo.genai.promptlint', (d) => d.file === 'genaiops-prompt-a.prompty' && d.findings === 4) },
      { text: 'Lint the structured prompt B.', cli: 'python genaiops_prompt_lint.py genaiops-prompt-b.prompty', check: (s) => ev(s, 'mlo.genai.promptlint', (d) => d.file === 'genaiops-prompt-b.prompty' && d.passed) },
      { text: 'Compare **a, b and c** on the same test set.', cli: 'python genaiops_prompt_compare.py --variants a,b,c', check: (s) => ev(s, 'mlo.genai.promptcompare', (d) => d.variants.length === 3 && d.winner === 'b') },
      { text: 'Compare only **b and c**. The scores are close, so the cheaper prompt wins.', cli: 'python genaiops_prompt_compare.py --variants b,c', check: (s) => ev(s, 'mlo.genai.promptcompare', (d) => d.variants.length === 2 && d.winner === 'b') },
      { text: 'Read the history of the **support-prompts** repository.', cli: 'git -C support-prompts log --oneline', check: (s) => ev(s, 'mlo.genai.git', (d) => d.op === 'log') },
      { text: 'See exactly what changed between **v1.1** and **v1.2**.', cli: 'git -C support-prompts diff v1.1 v1.2', check: (s) => ev(s, 'mlo.genai.git', (d) => d.op === 'diff' && d.from === 'v1.1' && d.to === 'v1.2' && d.changed > 0) },
      { text: 'Start a branch named **prompt/restore-grounding**.', cli: 'git -C support-prompts checkout -b prompt/restore-grounding', check: (s) => ev(s, 'mlo.genai.git', (d) => d.op === 'branch' && d.branch === 'prompt/restore-grounding') },
      { text: 'Revert **v1.2** on the branch.', cli: 'git -C support-prompts revert v1.2', check: (s) => ev(s, 'mlo.genai.git', (d) => d.op === 'revert' && d.reverted === 'v1.2') },
      { text: 'Tag the fixed prompt **v1.3**.', cli: 'git -C support-prompts tag -a v1.3 -m "Restore grounding rules"', check: (s) => ev(s, 'mlo.genai.git', (d) => d.op === 'tag' && d.tag === 'v1.3') },
    ],
    wrap: 'A good prompt has a role, rules, an output format and a slot for grounding context. Compare variants on the same test set and pick on quality first, then cost. Keep prompts as files in Git: a diff shows what changed, a branch keeps the experiment safe, a revert is the rollback and a tag names the exact version the app should load.',
  },
];
