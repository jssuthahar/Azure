/**
 * AI-500 "arch" practice labs. Ids start mas-. Every task is checked from
 * simulator events, and every `cli` hint completes its task when run as
 * written, in order, in a fresh simulator (scripts/qa/lab-check.ts). The
 * commands live in src/lib/sim/multiagent/arch.ts.
 */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const viewed = (s: Sim, file: string) => ev(s, 'py.view', (d) => d.file === file);
const review = (s: Sim, file: string, section: string, pred: (d: Record<string, any>) => boolean = () => true) => ev(s, 'mas.arch.review', (d) => d.file === file && d.section === section && pred(d));
const idCmd = (rg: string, n: string) => `az identity create -g ${rg} -n ${n} -l westeurope`;

export const LABS: Lab[] = [
  /* ------------------------------------------------ decompose + personas */
  {
    id: 'mas-arch-design-review', title: 'Review a claims agent team design', icon: '🧭', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Contoso Insurance drafted a design for a team of claims agents. Run the design checker on the draft, read what it flags about the workflow and the agents\' scope and autonomy, then confirm that the reviewed version passes.',
    learn: ['Why one agent with many tools is a design smell', 'A workflow with a round limit and a human step', 'Persona, scope, boundaries and autonomy per agent', 'Reading a design review finding by finding'],
    topics: ['decompose-goals-into-agents-and-workflows', 'agent-personas-scopes-and-autonomy'],
    tasks: [
      { text: 'Read the first draft, **claims-team.yaml**.', cli: 'cat claims-team.yaml', check: (s) => viewed(s, 'claims-team.yaml') },
      { text: 'Run the full review on the draft and count the findings.', cli: 'python design_review.py claims-team.yaml', check: (s) => review(s, 'claims-team.yaml', 'all', (d) => d.findings >= 8) },
      { text: 'Look at the **workflow** section only. There is no orchestrator, no round limit and no human step.', cli: 'python design_review.py claims-team.yaml --section workflow', check: (s) => review(s, 'claims-team.yaml', 'workflow', (d) => d.findings === 2) },
      { text: 'Look at the **autonomy** section. Which agents act with full autonomy, and what is wrong with the persona?', cli: 'python design_review.py claims-team.yaml --section autonomy', check: (s) => review(s, 'claims-team.yaml', 'autonomy', (d) => d.findings === 2) },
      { text: 'Read **claims-team-v2.yaml**, then run the full review on it.', cli: 'cat claims-team-v2.yaml && python design_review.py claims-team-v2.yaml', check: (s) => viewed(s, 'claims-team-v2.yaml') && review(s, 'claims-team-v2.yaml', 'all', (d) => d.passed) },
    ],
    wrap: 'Start from the goal and give each step to an agent with a narrow job and a few tools. A workflow decides the order, limits any loop to a maximum number of rounds and puts a person at the steps that move money. Each agent then needs a persona, a scope, boundaries and an autonomy level: reads can run alone, writes propose or wait for approval.',
  },

  /* ------------------------------------------------ tools, protocols, HAX */
  {
    id: 'mas-arch-tools-and-hax', title: 'Check tool permissions, protocols and HAX controls', icon: '🔐', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'The same claims team draft has problems beyond its structure. Check how its tools authenticate and which need approval, which protocol each hop uses, and which human-AI experience controls are missing. Then check the reviewed design.',
    learn: ['Tool scopes, permission boundaries and authentication', 'MCP for tools, A2A and workflow messages for agents', 'Disclosure, explanation, undo and escalation', 'Why approval belongs on write tools'],
    topics: ['tool-permissions-and-agent-protocols', 'human-ai-experience-and-responsible-design'],
    tasks: [
      { text: 'Review the draft\'s **tools** section: count, authentication and approvals.', cli: 'python design_review.py claims-team.yaml --section tools', check: (s) => review(s, 'claims-team.yaml', 'tools', (d) => d.findings === 3) },
      { text: 'Review the draft\'s **protocols** section.', cli: 'python design_review.py claims-team.yaml --section protocols', check: (s) => review(s, 'claims-team.yaml', 'protocols', (d) => d.findings === 1) },
      { text: 'Review the draft\'s **hax** section. Which controls are missing?', cli: 'python design_review.py claims-team.yaml --section hax', check: (s) => review(s, 'claims-team.yaml', 'hax', (d) => d.findings === 1) },
      { text: 'Check the reviewed design on **tools**, **protocols** and **hax**. All three should pass.', cli: 'python design_review.py claims-team-v2.yaml --section tools && python design_review.py claims-team-v2.yaml --section protocols && python design_review.py claims-team-v2.yaml --section hax', check: (s) => ['tools', 'protocols', 'hax'].every((x) => review(s, 'claims-team-v2.yaml', x, (d) => d.passed)) },
    ],
    wrap: 'A tool gets a scope, a permission boundary and an authentication method, and the best method is a managed identity with Microsoft Entra ID rather than a key in a setting. Write tools that touch money or data need approval. MCP is the protocol between an agent and its tools, and A2A is for agents across teams or vendors. Human-AI experience means people can see what the agent did, confirm, undo and reach a person.',
  },

  /* ------------------------------------------------ memory and model fit */
  {
    id: 'mas-arch-memory-and-models', title: 'Design memory tiers and match tasks to model families', icon: '🧠', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'The claims team forgets customers between chats, and one agent runs a large model for every job. Review a memory design with three tiers, fix its gaps, then match four tasks to model families and see what a mismatch looks like.',
    learn: ['Short-term, shared team and long-term memory', 'Tenant isolation, retention and masking', 'Reasoning, small, multimodal and embedding models', 'What a task-to-model mismatch costs'],
    topics: ['memory-architecture-and-model-fit'],
    tasks: [
      { text: 'Read **team-memory.yaml** and review it. There are six gaps.', cli: 'cat team-memory.yaml && python memory_planner.py team-memory.yaml', check: (s) => viewed(s, 'team-memory.yaml') && ev(s, 'mas.arch.memory', (d) => d.file === 'team-memory.yaml' && d.findings === 6) },
      { text: 'Review the fixed design, **team-memory-v2.yaml**.', cli: 'python memory_planner.py team-memory-v2.yaml', check: (s) => ev(s, 'mas.arch.memory', (d) => d.file === 'team-memory-v2.yaml' && d.passed) },
      { text: 'List the best model family for each of the four tasks.', cli: 'python model_fit.py', check: (s) => ['triage', 'plan', 'photo', 'search'].every((t) => ev(s, 'mas.arch.modelfit', (d) => d.task === t && d.all && d.fit)) },
      { text: 'Give the **plan** task to a **small** model and read the mismatch.', cli: 'python model_fit.py --task plan --family small', check: (s) => ev(s, 'mas.arch.modelfit', (d) => d.task === 'plan' && d.family === 'small' && !d.fit) },
      { text: 'Give the **plan** task to a **reasoning** model.', cli: 'python model_fit.py --task plan --family reasoning', check: (s) => ev(s, 'mas.arch.modelfit', (d) => d.task === 'plan' && d.family === 'reasoning' && d.fit) },
    ],
    wrap: 'Short-term memory is the thread. Shared team state lets agents hand work over and needs a durable store with a tenant key. Long-term memory is searched by meaning across sessions, scoped per tenant and user, masked for personal data and given a retention rule. For models, send multistep planning to a reasoning model, narrow high-volume work to a small model, photos to a multimodal model and similarity search to an embedding model, then test on your own data.',
  },

  /* ------------------------------------------------ Zero Trust identities */
  {
    id: 'mas-arch-zero-trust', title: 'Give each agent its own identity and test a compromise', icon: '🪪', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'An attacker has taken over the claims intake agent. Create one managed identity per agent, then compare what the attacker can reach when the team shares one identity and when every agent has its own. Finish by reading the integration components and the control mapping.',
    learn: ['User-assigned managed identities per agent', 'Lateral movement and blast radius', 'A gateway, Service Bus and Key Vault in the design', 'Mapping controls to compliance needs'],
    topics: ['integration-and-zero-trust-components'],
    tasks: [
      { text: 'Create the resource group **rg-mas-arch** in West Europe.', cli: 'az group create -n rg-mas-arch -l westeurope', check: (s) => !!s.rg('rg-mas-arch') },
      { text: 'Create three managed identities: **id-agent-intake**, **id-agent-adjuster** and **id-agent-payout**.', cli: `${idCmd('rg-mas-arch', 'id-agent-intake')} && ${idCmd('rg-mas-arch', 'id-agent-adjuster')} && ${idCmd('rg-mas-arch', 'id-agent-payout')}`, check: (s) => ['id-agent-intake', 'id-agent-adjuster', 'id-agent-payout'].every((n) => ev(s, 'mas.arch.identity', (d) => d.name === n)) },
      { text: 'Compromise the **intake** agent while the team uses **one shared identity**.', cli: 'python blast_radius.py --identity shared --compromise intake', check: (s) => ev(s, 'mas.arch.zt', (d) => d.identity === 'shared' && d.reachedPayments) },
      { text: 'Run the same attack with **per-agent** identities.', cli: 'python blast_radius.py --identity per-agent --compromise intake', check: (s) => ev(s, 'mas.arch.zt', (d) => d.identity === 'per-agent' && !d.reachedPayments) },
      { text: 'Show the **integration components** and the **control mapping**.', cli: 'python blast_radius.py --routes && python blast_radius.py --controls', check: (s) => ev(s, 'mas.arch.routes') && ev(s, 'mas.arch.controls') },
    ],
    wrap: 'Zero Trust for agents means verify every call and give each agent only the access its job needs. With one shared identity, a single stolen agent holds every permission and can move sideways to payments. With one identity per agent, the same attack stops at the roles that agent has. Put a gateway in front of tools, keep secrets in Key Vault and map each control to the compliance requirement it supports.',
  },

  /* ------------------------------------------------ state and compute */
  {
    id: 'mas-arch-state-and-compute', title: 'Partition shared state by tenant and host the orchestrator', icon: '🗃️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'The claims team needs durable shared state for several customers and a host for its orchestrator. Create a Cosmos DB container partitioned by tenant, test a scoped and an unscoped query, then create a container app that keeps one replica warm.',
    learn: ['Session, team and long-term state tiers', 'Tenant isolation through the partition key', 'Container Apps minimum and maximum replicas', 'Picking a host per workload'],
    topics: ['state-persistence-and-compute-components'],
    tasks: [
      { text: 'Create the resource group **rg-mas-state** in West Europe.', cli: 'az group create -n rg-mas-state -l westeurope', check: (s) => !!s.rg('rg-mas-state') },
      { text: 'Create a Cosmos DB account **cosmos-agent-state**, the database **agents** and a container **team-state** with partition key **/tenantId**.', cli: 'az cosmosdb create -g rg-mas-state -n cosmos-agent-state && az cosmosdb sql database create -a cosmos-agent-state -g rg-mas-state -n agents && az cosmosdb sql container create -a cosmos-agent-state -g rg-mas-state -d agents -n team-state -p /tenantId --ttl 2592000', check: (s) => s.res.some((r) => r.type === 'cosmos' && r.props.dbs?.agents?.containers?.['team-state']?.pk === '/tenantId') },
      { text: 'Run a query with **no tenant key**, then a query for tenant **contoso-a**.', cli: 'python state_tiers.py --query && python state_tiers.py --tenant contoso-a', check: (s) => ev(s, 'mas.arch.state', (d) => d.tenantKey && d.query === 'unscoped') && ev(s, 'mas.arch.state', (d) => d.tenantKey && d.query === 'scoped') },
      { text: 'Create a container app environment **cae-agents** and an app **ca-orchestrator** with **1** minimum and **10** maximum replicas.', cli: 'az containerapp env create -g rg-mas-state -n cae-agents -l westeurope && az containerapp create -g rg-mas-state -n ca-orchestrator --environment cae-agents --image mcr.microsoft.com/k8se/quickstart:latest --min-replicas 1 --max-replicas 10', check: (s) => s.res.some((r) => r.type === 'containerapp' && r.name === 'ca-orchestrator' && Number(r.props.min) === 1 && Number(r.props.max) === 10) },
      { text: 'Check the host choice for each workload.', cli: 'python compute_picker.py', check: (s) => ev(s, 'mas.arch.compute', (d) => d.found && d.ok) },
    ],
    wrap: 'Use a tier for each job: session state in a fast cache that expires, shared team state in a durable store, and long-term semantic memory in a search index with a retention rule. Choose the Cosmos DB partition key so every query carries the tenant. For compute, a long-running orchestrator suits Container Apps with at least one replica, event-driven tools suit Functions, and a managed option such as Foundry Agent Service removes hosting work.',
  },

  /* ------------------------------------------------ observability and drift */
  {
    id: 'mas-arch-trace-and-drift', title: 'Correlate a trace, read the reasoning path and catch drift', icon: '🧵', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'A claim went wrong somewhere between three services. See why uncorrelated logs are useless, join them with one operation id, read the reasoning-path log and replay the run. Then watch a quality score slide and let a remediation roll the agent back.',
    learn: ['Cross-service trace correlation', 'Structured logs of decisions', 'Replay capture', 'Drift detection and automated remediation'],
    topics: ['observability-and-monitoring-components'],
    tasks: [
      { text: 'Run the trace story **without correlation** and see three different ids.', cli: 'python trace_story.py --no-correlation', check: (s) => ev(s, 'mas.arch.trace', (d) => !d.correlated) },
      { text: 'Run it with correlation, and add the reasoning-path log with **--why**.', cli: 'python trace_story.py --why', check: (s) => ev(s, 'mas.arch.trace', (d) => d.correlated && d.why) },
      { text: 'Replay the captured run against a new prompt with **--replay**.', cli: 'python trace_story.py --replay', check: (s) => ev(s, 'mas.arch.trace', (d) => d.correlated && d.replay) },
      { text: 'Watch the quality score with **drift_watch.py**. Nothing fixes it yet.', cli: 'python drift_watch.py', check: (s) => ev(s, 'mas.arch.drift', (d) => d.drift && !d.remediated) },
      { text: 'Run it again with **--remediate** so the endpoint rolls back.', cli: 'python drift_watch.py --remediate', check: (s) => ev(s, 'mas.arch.drift', (d) => d.drift && d.remediated) },
    ],
    wrap: 'Observability lets you see inside one run: a single correlation id across every agent and service, structured logs of the decisions and replay capture so you can re-run it. Monitoring watches trends over time, such as coordination between agents, behavioral drift and quality regression, and can start a remediation like a rollback. Mind the retention and personal data in anything you capture.',
  },

  /* ------------------------------------------------ developer environment */
  {
    id: 'mas-arch-dev-environment', title: 'Audit a repo for a repeatable agent development setup', icon: '🧰', level: 'Beginner', minutes: 8, start: 'shell',
    intro: 'Every new developer on the claims agent team spends a day getting their machine to work. Audit the repo, read the dev container and the AI instructions file that fix it, and audit again.',
    learn: ['Dev containers and editor extensions', 'Pinned dependencies and a lock file', 'An AI instructions file', 'Why the repo is the source of truth'],
    topics: ['agent-developer-environment-and-sdlc'],
    tasks: [
      { text: 'Audit the **before** repo. Four things are missing.', cli: 'python repo_audit.py --repo before', check: (s) => ev(s, 'mas.arch.repo', (d) => d.repo === 'before' && d.missing === 4) },
      { text: 'Read the dev container and the AI instructions file.', cli: 'cat .devcontainer/devcontainer.json && cat AGENTS.md', check: (s) => viewed(s, '.devcontainer/devcontainer.json') && viewed(s, 'AGENTS.md') },
      { text: 'Audit the **after** repo.', cli: 'python repo_audit.py --repo after', check: (s) => ev(s, 'mas.arch.repo', (d) => d.repo === 'after' && d.passed) },
    ],
    wrap: 'A dev container fixes the language version, the CLI tools and the editor extensions for everyone. A lock file pins dependency versions so an SDK upgrade is a decision, not a surprise. An AI instructions file such as AGENTS.md or .github/copilot-instructions.md tells coding assistants the team rules. Check all of it into the repo so setup is one step.',
  },
];
