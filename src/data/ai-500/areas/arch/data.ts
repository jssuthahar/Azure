/**
 * AI-500 arch area: problem cards, exam-format items, games, comparisons and
 * service cards. Every item is ORIGINAL, written from the official skills
 * outline; none are real or recalled exam questions. Prices ($) are
 * illustrative and shown in the learner's currency.
 */
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });

export const PROBLEMS: Record<string, ProblemSolution> = {
  'decompose-goals-into-agents-and-workflows': ps('One agent has eleven tools and a page of instructions. It picks the wrong tool and nobody can tell why.', 'Break the goal into steps, give each step to a narrow agent, and let a workflow set the order, the loop limits and the human steps.', 'Workflows, agents and subagents', [['🧰', 'Too many tools in one agent', 'One agent per job with two or three tools'], ['🔁', 'A loop that never ends', 'A control loop with a maximum number of rounds'], ['🙋', 'Money moves with no person involved', 'A human-in-the-loop step in the workflow']]),
  'agent-personas-scopes-and-autonomy': ps('The agent was helpful about everything, including legal advice nobody wanted it to give.', 'Write the persona, scope, boundaries and autonomy level into the instructions and enforce them with tool settings.', 'Persona, scope and autonomy design', [['🎭', '"Helpful assistant" says nothing', 'A named persona with a clear scope'], ['🚧', 'It answers anything', 'Written boundaries and tests for them'], ['🎚️', 'Full autonomy everywhere', 'Read alone, propose or approve for writes']]),
  'tool-permissions-and-agent-protocols': ps('A tool key in an app setting was copied into a test script, and every agent calls tools its own way.', 'Give each tool a scope and Entra authentication, and pick MCP, A2A or framework messages for each hop.', 'Tool scopes, managed identity, MCP and A2A', [['🔑', 'Shared keys', 'Managed identity with Microsoft Entra ID'], ['🔎', 'Agent can call every tool', 'Allowed tools and scopes per agent'], ['📞', 'Private ad-hoc calls', 'MCP for tools, A2A across teams']]),
  'human-ai-experience-and-responsible-design': ps('The agent changed a customer\'s address without telling them, and there was no way to undo it.', 'Add controls: disclose the AI, explain answers, confirm risky actions, allow undo and escalate to a person.', 'HAX guidelines and responsible AI controls', [['💡', 'Users can\'t tell why', 'Sources and confidence on each answer'], ['✋', 'Silent actions', 'Confirm before consequential steps'], ['🙋', 'No way to reach a person', 'Escalation with context']]),
  'memory-architecture-and-model-fit': ps('The agent forgets customers between chats, and a large reasoning model labels every ticket at huge cost.', 'Design memory tiers with scope and retention, then match each task to a model family.', 'Memory tiers and model families', [['⏱️', 'Pasting full history each turn', 'Short-term thread with a summary'], ['🧠', 'Forgets across sessions', 'Scoped long-term memory with a retention rule'], ['🏷️', 'Big model for easy jobs', 'A small language model for narrow work']]),
  'integration-and-zero-trust-components': ps('One stolen agent could call every system because all agents shared one identity.', 'Give each agent its own identity and roles, route calls through a gateway and keep secrets in Key Vault.', 'Per-agent identity, API Management and Key Vault', [['🪪', 'One shared identity', 'One managed identity per agent'], ['🚪', 'No single control point', 'A gateway that authenticates, limits and logs'], ['🗝️', 'Secrets in code', 'Key Vault read with the agent\'s identity']]),
  'state-persistence-and-compute-components': ps('A restart wiped the team\'s shared state, and one customer\'s query returned another customer\'s case.', 'Use a durable store partitioned by tenant for team state, a cache for sessions, and a host that scales.', 'Cosmos DB, a cache, a search index and Container Apps', [['⚡', 'Slow session lookups', 'A cache with a time to live'], ['🔒', 'Cross-tenant reads', 'A tenant id partition key on every query'], ['📦', 'Cold starts for the orchestrator', 'A minimum replica count']]),
  'observability-and-monitoring-components': ps('The answer was wrong, five services were involved and nobody could find which step went off.', 'Correlate traces across services, log the reasoning path, capture runs for replay and monitor for drift.', 'Application Insights, OpenTelemetry and drift monitors', [['🧵', 'Logs that can\'t be joined', 'One correlation ID across services'], ['📝', '"Why did it do that?"', 'Structured logs of decisions'], ['📉', 'Quality slid for a week', 'A drift alert with automated rollback']]),
  'agent-developer-environment-and-sdlc': ps('A new developer needed two days to get the agents running, and a package upgrade changed behaviour overnight.', 'Put a dev container, pinned dependencies and an AI instructions file in the repo.', 'Dev containers, VS Code extensions and lock files', [['📦', '"Works on my machine"', 'A dev container'], ['📌', 'Surprise upgrades', 'A lock file and planned upgrades'], ['📝', 'Assistants ignore team rules', 'AGENTS.md or copilot-instructions.md']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'mas-xa-yn-decompose', domain: 1, objective: '1.1.2', statements: [
    { text: 'A control loop in a multi-agent workflow should have a maximum number of rounds.', answer: true },
    { text: 'Splitting a goal across several agents always lowers the number of model calls compared with one agent.', answer: false },
    { text: 'Independent subtasks can be given to subagents that run in parallel, with an orchestrator merging their results.', answer: true },
  ], explanation: 'Every loop needs an exit, so set a **maximum number of rounds**. Several agents usually mean **more** model calls, which is the price for narrower jobs and clearer tests. **Independent** work is a good fit for parallel subagents with an orchestrator that merges results.' },
  { kind: 'match', id: 'mas-xa-match-autonomy', domain: 1, objective: '1.1.3', question: 'Match each tool to the autonomy level that best fits it.', itemsLabel: 'Autonomy levels', items: ['Act alone', 'Propose, then wait for approval', 'Not attached to the agent'], targets: [
    { text: 'A tool that looks up the status of a claim', answer: 0 },
    { text: 'A tool that issues a payment of any amount', answer: 1 },
    { text: 'A tool that deletes a customer record, for an agent whose scope is claim intake', answer: 2 },
  ], explanation: 'A **read-only** lookup is low risk, so the agent can act alone. A **payment** moves money, so it needs approval. A destructive tool outside the agent\'s scope should not be attached at all: the safest permission is the one that isn\'t granted.' },
  { kind: 'dropdown', id: 'mas-xa-dd-protocols', domain: 1, objective: '1.1.5', question: 'Complete the statements about communication protocols in a multi-agent solution.', parts: [
    'An agent that must call a company\'s order system through a standard tool interface should use ',
    { options: ['MCP', 'A2A', 'SMTP', 'a shared database table'], answer: 0 },
    '. An agent that must delegate a task to an agent owned by a partner company should use ',
    { options: ['A2A', 'MCP', 'a hard-coded REST client', 'a shared API key'], answer: 0 },
    '.',
  ], explanation: '**MCP** standardises how an agent reaches **tools and data**. **A2A** standardises how **agents** discover and delegate to each other across teams or vendors, with each side keeping its own tools and identity.' },
  { kind: 'yesno', id: 'mas-xa-yn-hax', domain: 1, objective: '1.1.6', statements: [
    { text: 'Showing sources and a confidence level with an answer supports the human-AI experience goal of helping people judge the result.', answer: true },
    { text: 'An agent that completes a consequential action without telling the user meets responsible AI practice if the action was correct.', answer: false },
    { text: 'Escalating to a person when confidence is low is a design control, not a sign that the agent failed.', answer: true },
  ], explanation: 'Explanations help people calibrate trust. Acting **silently** removes the user\'s control even when the result is right. **Escalation** with context is a planned part of a safe design.' },
  { kind: 'order', id: 'mas-xa-order-memory', domain: 1, objective: '1.1.7', question: 'You are adding long-term memory to a support agent that serves several tenants. Which four actions should you perform in order?', actions: ['Decide what is worth remembering and what must be masked', 'Scope the memory store to the tenant and user', 'Set a retention period for stored items', 'Test recall with two tenants and confirm neither sees the other\'s items', 'Store every full transcript to be safe'], answer: [0, 1, 2, 3], explanation: 'Decide **what to keep**, **scope** it, give it a **lifecycle**, then **test isolation**. Storing every full transcript is the opposite of minimising data.' },
  { kind: 'match', id: 'mas-xa-match-zerotrust', domain: 1, objective: '1.2.2', question: 'Match each risk to the control that reduces it.', itemsLabel: 'Controls', items: ['One managed identity per agent', 'A gateway in front of tools', 'Key Vault', 'Deny-by-default roles'], targets: [
    { text: 'A compromised agent uses permissions that belong to another agent', answer: 0 },
    { text: 'Tool calls from many agents must be authenticated, rate limited and logged in one place', answer: 1 },
    { text: 'A connection string must not appear in code or in a prompt', answer: 2 },
    { text: 'A new agent should start with no access to anything', answer: 3 },
  ], explanation: 'Separate identities stop **lateral movement**. A **gateway** is a single control point. **Key Vault** holds secrets read at run time. **Deny by default** gives new agents zero access until a role is granted.' },
  { kind: 'dropdown', id: 'mas-xa-dd-state', domain: 1, objective: '1.2.3', question: 'Complete the statements about state persistence for a multi-tenant agent team.', parts: [
    'To keep one tenant\'s shared team state from appearing in another tenant\'s queries in Azure Cosmos DB, choose a ',
    { options: ['partition key that includes the tenant id', 'higher request units', 'longer time to live', 'stronger consistency level'], answer: 0 },
    '. To make old case data disappear automatically after it is no longer needed, set a ',
    { options: ['time to live (TTL)', 'second region', 'private endpoint', 'bigger container'], answer: 0 },
    '.',
  ], explanation: 'The **partition key** is how queries are scoped to one tenant. A **TTL** is the lifecycle control that expires old items. Throughput, consistency and networking don\'t isolate tenants.' },
  { kind: 'yesno', id: 'mas-xa-yn-compute', domain: 1, objective: '1.2.4', statements: [
    { text: 'A long-running orchestrator that must answer the first request quickly should avoid scaling to zero.', answer: true },
    { text: 'Azure Functions is a good fit for a short, event-driven tool that an agent calls occasionally.', answer: true },
    { text: 'Compute choice has no effect on the security or cost requirements of an agent solution.', answer: false },
  ], explanation: 'A minimum replica avoids cold starts for the orchestrator. **Functions** suits short event-driven tools and bills per run. Compute choice affects **scale, reliability, security and cost** together, so each has to be weighed.' },
  { kind: 'match', id: 'mas-xa-match-observe', domain: 1, objective: '1.2.5', question: 'Match each need to the component that meets it.', itemsLabel: 'Components', items: ['Trace correlation', 'Structured reasoning-path log', 'Replay capture', 'Drift monitor'], targets: [
    { text: 'See one request across the orchestrator, a Functions tool and a payments API in one view', answer: 0 },
    { text: 'Explain why an agent picked the refund tool for a case', answer: 1 },
    { text: 'Re-run a failing case against a new prompt version', answer: 2 },
    { text: 'Be alerted when task success falls for three days after a release', answer: 3 },
  ], explanation: '**Correlation** joins services under one id. A **reasoning-path log** records decisions. **Replay** needs the inputs and tool results captured. A **drift monitor** watches trends over time and can trigger remediation.' },
  { kind: 'order', id: 'mas-xa-order-dev', domain: 1, objective: '1.2.7', question: 'You are making an agent repository easy for new developers to start. Which four actions should you perform in order?', actions: ['Add a dev container definition', 'Pin dependencies in a lock file', 'Add an AI instructions file with the team rules', 'Open the repository in a new clone and confirm it builds and passes its tests', 'Ask each developer to install tools by hand'], answer: [0, 1, 2, 3], explanation: 'Define the **environment**, **pin** what goes into it, tell assistants the **rules**, then **prove** a fresh clone works. Manual installs are what the other steps replace.' },
];

export const SORT: SortSet[] = [
  {
    id: 'mas-arch-which-design-control', title: 'Which design control fixes it?', icon: '🧭', intro: 'Pick the architecture control for each multi-agent problem.', topic: 'agent-personas-scopes-and-autonomy',
    buckets: ['Workflow and scope', 'Tools and protocols', 'Human-AI experience', 'Identity and trust'],
    items: [
      { text: 'A loop between two agents runs forever', bucket: 0, why: 'Add a maximum number of rounds to the control loop.' },
      { text: 'The agent gives legal advice nobody planned for', bucket: 0, why: 'State the scope and boundaries in the persona.' },
      { text: 'An agent can call all eleven tools of the MCP server', bucket: 1, why: 'Limit it to the allowed tools it needs.' },
      { text: 'A partner company\'s agent must take a task from ours', bucket: 1, why: 'Use A2A across the team boundary.' },
      { text: 'The user can\'t tell where an answer came from', bucket: 2, why: 'Show sources and confidence.' },
      { text: 'The agent changed an address and there was no way back', bucket: 2, why: 'Add confirmation and undo.' },
      { text: 'A stolen agent could call payments', bucket: 3, why: 'Give each agent its own identity and roles.' },
      { text: 'A connection string sits in the prompt', bucket: 3, why: 'Keep secrets in Key Vault and read them with the agent\'s identity.' },
    ],
  },
  {
    id: 'mas-arch-which-component', title: 'Which component does the job?', icon: '🧱', intro: 'Pick the component for each state, compute or visibility need.', topic: 'state-persistence-and-compute-components',
    buckets: ['Session cache', 'Durable team state', 'Compute host', 'Observability'],
    items: [
      { text: 'Restore the current conversation in milliseconds, then expire it', bucket: 0, why: 'A cache with a time to live.' },
      { text: 'Hold the next message\'s context for 30 idle minutes', bucket: 0, why: 'Session state is hot and short-lived.' },
      { text: 'Let billing read what intake wrote, even after a restart', bucket: 1, why: 'Durable shared state, such as Cosmos DB.' },
      { text: 'Keep each tenant\'s cases apart', bucket: 1, why: 'Use the tenant id as the partition key.' },
      { text: 'Run the orchestrator all day and scale out on load', bucket: 2, why: 'Container Apps with a minimum replica.' },
      { text: 'Run a short MCP tool when a message arrives', bucket: 2, why: 'Azure Functions, event-driven.' },
      { text: 'Follow one request across three services', bucket: 3, why: 'Trace correlation with one operation id.' },
      { text: 'Alert when quality falls after a release', bucket: 3, why: 'A drift monitor with an action.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Control loop', topic: 'decompose-goals-into-agents-and-workflows', clues: ['I let an agent try again when the first attempt isn\'t good enough.', 'Without a limit on me, I could run all night.', 'A maximum number of rounds keeps me safe.'] },
  { answer: 'Lateral movement', topic: 'integration-and-zero-trust-components', clues: ['I start with one stolen agent.', 'I get worse when all agents share one identity.', 'Per-agent identities and least privilege stop me.'] },
  { answer: 'Behavioral drift', topic: 'observability-and-monitoring-components', clues: ['Nothing broke, but answers slowly got worse.', 'I often follow a prompt or model change.', 'A monitor that watches scores over time can catch me.'] },
  { answer: 'Dev container', topic: 'agent-developer-environment-and-sdlc', clues: ['I put the same Python and tools on every laptop.', 'I live in a folder called .devcontainer.', 'I end "works on my machine".'] },
  { answer: 'Autonomy level', topic: 'agent-personas-scopes-and-autonomy', clues: ['I say how much an agent may do without asking.', 'A lookup may run at my high end, a payment at my low end.', 'I belong in the design, not just in a prompt.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'single-agent-vs-workflow-vs-multi-agent',
    title: 'Single Agent vs Workflow vs Multi-Agent Design',
    seoTitle: 'Single Agent vs Workflow vs Multi-Agent | AI-500',
    description: 'When one agent is enough, when a fixed workflow fits and when a multi-agent team earns its extra cost: control, predictability, testing and model calls.',
    answer: 'Use a **single agent** when a few tools cover the job. Use a **workflow** when the steps are known in advance and you want predictable order, loops and approvals. Use a **multi-agent** design when different parts of the job need different tools, rules, models or owners. More agents mean more model calls, so split only when the pain of one big agent is real.',
    cols: ['Single agent', 'Workflow of steps', 'Multi-agent team'],
    rows: [
      ['Who decides the next step', 'The model', 'Your code, in advance', 'An orchestrator or the agents themselves'],
      ['Predictability', 'Medium', 'High', 'Lower, needs traces and limits'],
      ['Model calls per task', 'Fewest', 'Few, one per step', 'Most'],
      ['Testing', 'One agent to test', 'Test each step', 'Test each agent and the whole flow'],
      ['Tool sprawl', 'Grows with the job', 'Per step', 'A few tools per agent'],
      ['Typical use', 'FAQ bot with two tools', 'Claim intake, then check, then approve', 'Claims, fraud and payments by different owners'],
    ],
    pick: [['Single agent', 'a handful of tools do the whole job'], ['Workflow', 'you can write the steps down and want fixed order and approvals'], ['Multi-agent team', 'parts need different tools, models, rules or teams']],
    examTip: '"Steps known in advance, needs approvals and loop limits" points to a **workflow**. "Different specialists, tools and owners" points to **multiple agents**. "A few tools cover it" points to **one agent**.',
    sim: { mode: 'masarch', start: 0, tour: 'mas-arch-decompose', intro: 'Give one agent 11 tools, then split the goal.' },
    lessons: ['decompose-goals-into-agents-and-workflows', 'agent-personas-scopes-and-autonomy'],
    faq: [['Is more agents always better?', 'No. Each agent adds model calls, latency and something to test. Start with one agent and split when instructions or tools start to collide.'], ['Can a workflow contain agents?', 'Yes. A workflow can call agents as steps, which gives you fixed order around flexible reasoning.']],
  },
  {
    slug: 'agent-memory-tiers-compared',
    title: 'Agent State Tiers: Session, Team State and Long-Term Memory',
    seoTitle: 'Agent Memory and State Tiers Compared | AI-500',
    description: 'Session state, shared team state and long-term semantic memory for multi-agent systems: what each holds, where it lives, how long it lasts and how tenants stay apart.',
    answer: '**Session state** is the live conversation, kept in a fast cache with a short time to live. **Shared team state** is what agents hand to each other during a case, kept in a durable store partitioned by tenant. **Long-term semantic memory** is searched by meaning across sessions, scoped per tenant and user, and given a retention rule.',
    cols: ['Session state', 'Shared team state', 'Long-term semantic memory'],
    rows: [
      ['Holds', 'The current thread and tool results', 'Case facts agents pass along', 'Preferences and past outcomes'],
      ['Typical store', 'A cache such as Azure Managed Redis', 'Azure Cosmos DB', 'Azure AI Search or a memory store'],
      ['Lives for', 'Minutes to hours', 'The case, then a TTL', 'Months, then retention ends'],
      ['Access', 'By session id', 'By tenant id and case id', 'By meaning (vector search)'],
      ['Isolation', 'Per session', 'Partition key or tenant filter', 'Per tenant and user'],
      ['Risk if wrong', 'Lost context', 'Lost work or cross-tenant reads', 'Stale or leaked personal data'],
    ],
    pick: [['Session state', 'the next message needs the context in milliseconds'], ['Shared team state', 'another agent must pick up the work after a restart'], ['Long-term memory', 'the agent should recall something from last month']],
    examTip: '"Multi-tenant isolation" in a state store points to a **tenant-based partition key** or filter. "Forget after a set time" points to **TTL or retention**. "Recall by meaning" points to a **vector or semantic** index.',
    sim: { mode: 'masarch', start: 6, tour: 'mas-arch-state-compute', intro: 'Send a query without a tenant key.' },
    lessons: ['memory-architecture-and-model-fit', 'state-persistence-and-compute-components'],
    faq: [['Is chat history the same as memory?', 'No. History is short-term context. Memory keeps selected facts so a later session can use them.'], ['Why not keep everything in one store?', 'The tiers have different speed, lifetime and privacy needs. One store usually fits none of them well.']],
  },
  {
    slug: 'agent-compute-hosts-compared',
    title: 'Where to Host Agents: Container Apps, Functions, Foundry Agent Service and AKS',
    seoTitle: 'Agent Hosting Options Compared | AI-500',
    description: 'Compare Azure Container Apps, Azure Functions, Foundry Agent Service and AKS for hosting multi-agent solutions by scale, reliability, security, operations and cost.',
    answer: 'Use **Container Apps** for long-running orchestrators and custom agents that scale on load. Use **Azure Functions** for short, event-driven tools, including MCP tools. Use **Foundry Agent Service** when you want managed hosting with identity and tracing built in. Use **AKS** only when you need Kubernetes-level control.',
    cols: ['Container Apps', 'Azure Functions', 'Foundry Agent Service', 'AKS'],
    rows: [
      ['Best for', 'Orchestrators, custom agents, APIs', 'Event-driven tools and glue', 'Managed prompt and hosted agents', 'Custom platforms'],
      ['Scale to zero', 'Yes, or keep a minimum', 'Yes (Consumption)', 'Managed for you', 'With extra setup'],
      ['Operations effort', 'Low', 'Very low', 'Lowest', 'Highest'],
      ['Control', 'Containers, revisions, ingress', 'Code and triggers', 'Agent definition', 'Everything'],
      ['Cost shape', 'Per use, or always-on for a minimum', 'Per execution', 'Per model use, plus tools', 'Nodes you run'],
      ['Identity', 'Managed identity', 'Managed identity', 'Project and agent identity', 'Workload identity'],
    ],
    pick: [['Container Apps', 'the orchestrator runs all day and scales on load'], ['Azure Functions', 'the tool runs briefly when an event arrives'], ['Foundry Agent Service', 'you want the platform to host and trace the agent'], ['AKS', 'you already run Kubernetes and need its control']],
    examTip: '"Always-on orchestrator that scales on load" points to **Container Apps**. "Short event-driven tool" points to **Functions**. "Least operational effort for agents" points to **Foundry Agent Service**.',
    sim: { mode: 'masarch', start: 6, tour: 'mas-arch-state-compute', intro: 'Quadruple the traffic and watch the host scale.' },
    lessons: ['state-persistence-and-compute-components'],
    faq: [['Can I mix hosts?', 'Yes, and most designs do: an orchestrator on Container Apps, tools on Functions and some agents on Foundry Agent Service.'], ['Does scale to zero always help?', 'It saves money for rarely used tools. A latency-sensitive orchestrator usually keeps a minimum replica to avoid cold starts.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'azure-api-management', name: 'Azure API Management', cat: 'Integration', icon: '🚪', model: 'API gateway', what: 'A managed gateway that sits in front of APIs, including MCP servers, to authenticate callers, apply rate limits and policies, and log every call in one place.', use: ['One control point for agent-to-tool traffic', 'Rate limits and quotas per agent or team', 'Publishing and securing MCP servers'], avoid: ['A single internal tool with one caller (a gateway adds cost for little gain)'], feel: 3, price: 'Tiered by capacity; developer tiers for testing and production tiers billed per unit per hour (illustrative)', sim: { mode: 'masarch', start: 5, tour: 'mas-arch-zero-trust', intro: 'Send a call through the gateway.' }, similar: ['azure-functions', 'microsoft-entra-id'], aws: 'Amazon API Gateway', lesson: 'integration-and-zero-trust-components' },
  { slug: 'managed-identities', name: 'Managed identities for Azure resources', cat: 'Identity & Security', icon: '🪪', model: 'Keyless identity', what: 'Identities in Microsoft Entra ID that Azure creates and manages for a resource. User-assigned identities can be created per agent and given exactly the roles that agent needs, with no secret to store or rotate.', use: ['One identity per agent or service', 'Reaching Key Vault, Cosmos DB and Foundry without keys', 'Least-privilege role assignments'], avoid: ['Callers outside Azure that can\'t use a managed identity (use workload identity federation)'], feel: 1, price: 'Free; you pay for the resources that use them', sim: { mode: 'masarch', start: 5, tour: 'mas-arch-zero-trust', intro: 'Compromise an agent with and without its own identity.' }, similar: ['microsoft-entra-id', 'key-vault', 'azure-rbac'], aws: 'IAM roles', lesson: 'integration-and-zero-trust-components' },
  { slug: 'microsoft-entra-agent-id', name: 'Microsoft Entra Agent ID', cat: 'Identity & Security', icon: '🤖', model: 'Identity for AI agents', what: 'Microsoft Entra capabilities that give AI agents their own identities so they can be governed like other workloads: authenticated, authorised with least privilege and audited. Foundry publishes agents with an agent identity. Parts of Entra Agent ID are in preview, so check the current status on Microsoft Learn.', use: ['Separate, auditable identities for agents', 'Access policies per agent', 'Tracing which agent called which tool'], avoid: ['Treating it as a replacement for scoped tools and approvals'], feel: 2, price: 'Check Microsoft Learn for current licensing (preview features may change)', sim: { mode: 'masarch', start: 5, tour: 'mas-arch-zero-trust', intro: 'Give each agent its own identity.' }, similar: ['microsoft-entra-id', 'managed-identities'], aws: 'Amazon Bedrock AgentCore Identity', lesson: 'integration-and-zero-trust-components' },
];
