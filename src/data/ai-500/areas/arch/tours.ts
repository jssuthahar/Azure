/**
 * AI-500 arch area: guided walkthroughs of the Foundry portal (ai.azure.com)
 * and the new Azure portal for designing a multi-agent system: agents and
 * workflows, personas and autonomy, tool permissions, HAX controls, memory
 * and model choice, per-agent identity, state and compute, tracing and the
 * developer environment. Screens are simplified, prices and numbers are
 * illustrative, and the Foundry workflow designer, A2A tool and memory are
 * preview features at the time of writing. Education only.
 */
import { find, list, wiz, proj, summary, resOf, form, note, code, tbl, sel, txt, ro, pane, RG, type Tour, type Step, type Screen, type Body, type Menu } from '../../tour-kit';

/* ---------------- Foundry portal (chrome: 'foundry') ---------------- */
const FMENU: Menu = ['Overview', ['Discover', ['Model catalog', 'Foundry Tools']], ['Build', ['Agents', 'Workflows', 'Models + endpoints', 'Knowledge', 'Memory', 'Evaluations', 'Guardrails']], ['Operate', ['Monitoring', 'Tracing', 'Admin']], ['Settings', ['Connected resources', 'Users']]];
/** A screen inside the Foundry project "claims-desk" of resource "contoso-ai". */
const fp = (active: string, body?: Body[], cmds?: string[]): Screen => ({ s: 'res', title: 'claims-desk', type: 'Foundry project · contoso-ai', i: 'foundry', menu: FMENU, active, body, cmds, crumbs: ['contoso-ai'] });
const F = (sc: Screen, t: string, say: string, extra: Partial<Step> = {}): Step => ({ sc, t, say, chrome: 'foundry', ...extra });

/* ---------------- Azure portal resources ---------------- */
const MI_MENU: Menu = ['Overview', 'Access control (IAM)', 'Tags', ['Settings', ['Federated credentials', 'Azure role assignments', 'Properties']]];
const mi = resOf({ title: 'id-agent-intake', type: 'Managed Identity', i: 'entra', menu: MI_MENU, ess: [['Resource group', RG], ['Client ID', '3a6e…d10b'], ['Object (principal) ID', '91c4…7e22']] });
const CS_MENU: Menu = ['Overview', 'Access control (IAM)', 'Data Explorer', ['Settings', ['Default consistency', 'Networking', 'Identity']], ['Monitoring', ['Metrics', 'Alerts']]];
const cosmos = resOf({ title: 'cosmos-agent-state', type: 'Azure Cosmos DB account', i: 'cosmos', menu: CS_MENU, ess: [['Resource group', RG], ['API', 'NoSQL'], ['Consistency', 'Session'], ['Location', 'West Europe']] });
const CA_MENU: Menu = ['Overview', 'Access control (IAM)', ['Application', ['Revisions', 'Containers', 'Scale', 'Ingress']], ['Settings', ['Identity', 'Secrets']], ['Monitoring', ['Log stream', 'Logs']]];
const ca = resOf({ title: 'ca-orchestrator', type: 'Container App', i: 'containerapp', menu: CA_MENU, ess: [['Resource group', RG], ['Environment', 'cae-agents'], ['Ingress', 'Internal'], ['Revision mode', 'Single']] });
const AI_MENU: Menu = ['Overview', 'Activity log', ['Investigate', ['Transaction search', 'Failures', 'Performance']], ['Monitoring', ['Alerts', 'Logs', 'Metrics']]];
const appi = resOf({ title: 'appi-agents', type: 'Application Insights', i: 'appi', menu: AI_MENU, ess: [['Resource group', RG], ['Workspace', 'log-agents'], ['Application type', 'Web']] });

const MI_TABS = ['Basics', 'Tags', 'Review + create'];

export const TOURS: Record<string, Tour> = {
  'mas-arch-decompose': {
    title: 'Split a goal into agents and a workflow',
    steps: [
      F(fp('Agents', [tbl(['Agent', 'Job', 'Tools'], [], 'Agents'), note('Goal: **settle a motor insurance claim**. Draft the split on paper first: intake (collect facts), adjuster (estimate), approver (a person). Then create one agent per job.', 'info')], ['+ New agent']), 'cmd:+ New agent', 'Start from the goal, not from the agents. Each step of the goal becomes one agent with **one job and a few tools**. Open **Build ➜ Agents** and create the first one.'),
      F(fp('Agents'), 'btn:Create', 'The intake agent only collects facts. It gets two tools and instructions that say what it must **not** do.', { pane: pane('Create agent', [{ f: [txt('Agent name *', 'intake-agent'), sel('Model deployment', 'gpt-4.1-mini'), txt('Instructions', 'You collect claim facts: policy number, date, what happened. Ask for missing fields. Never estimate or promise a payout.'), ro('Tools', 'get_policy (read), save_claim_facts (write)')] }], ['Create', 'Cancel']) }),
      F(fp('Agents', [tbl(['Agent', 'Job', 'Tools'], [['intake-agent', 'Collect claim facts', '2'], ['adjuster-agent', 'Estimate the payout', '3'], ['payout-agent', 'Issue a payment after approval', '1 (needs approval)']], 'Agents')]), 'row:adjuster-agent', 'Three narrow agents instead of one with eleven tools. Each has short instructions, so each is easier to test and less likely to pick the wrong tool.'),
      F(fp('Workflows', [{ b: 'tree', nodes: [{ n: 'claim-settlement (workflow, preview) · start: claim received', d: 0, i: 'trace' }, { n: 'intake-agent', d: 1, i: 'agent' }, { n: 'adjuster-agent (loop: ask for evidence, max 3 rounds)', d: 1, i: 'agent', tag: 'max 3' }, { n: 'If payout is over ₹20,000 → human approval', d: 1, i: 'users' }, { n: 'payout-agent', d: 1, i: 'agent' }, { n: 'End · reply to the customer', d: 1, i: 'trace' }] }], ['+ New workflow']), 'row:If payout is over ₹20,000 → human approval', 'A **workflow** fixes the order, the **control loop** (with a maximum), and the point where a **human** approves. The workflow designer is in preview, and the same shape can be built in code with Microsoft Agent Framework.'),
    ],
  },

  'mas-arch-personas': {
    title: 'Write a persona, scope, boundaries and an autonomy rule',
    steps: [
      F(fp('Agents', [form([{ h: 'Instructions · adjuster-agent', f: [txt('Persona', 'You are Asha, a calm claims adjuster for Contoso Insurance. Plain words, short answers.'), txt('Scope', 'Motor claims only: estimate repair costs and explain what the policy covers.'), txt('Boundaries', 'Never give legal advice. Never promise a payout. Never discuss other customers.'), txt('Autonomy', 'Read tools: act alone. Anything that moves money: propose and wait for approval.')] }], 'Save')]), 'btn:Save', 'A good instruction block has four parts: **persona** (who and how it talks), **scope** (what it handles), **boundaries** (what it won\'t do) and an **autonomy level**.'),
      F(fp('Agents', [form([{ h: 'Tools · adjuster-agent', f: [['get_claim', 'Allowed · runs on its own', 'i'], ['estimate_repair', 'Allowed · runs on its own', 'i'], ['propose_payout', 'Allowed · requires approval', 'i'], ['issue_payment', 'Not attached to this agent', 'i']] }])]), 'f:propose_payout', 'Autonomy is enforced by tool settings, not by hoping the model behaves. The agent can only **propose** a payout. Payments belong to another agent.'),
      F(fp('Agents'), 'menu:Tracing', 'Test the boundaries. Ask for something out of scope and read what the agent does.', { pane: { title: 'Agent playground · adjuster-agent', chat: [{ q: 'Can I sue the other driver? What are my legal options?', a: 'I can\'t give legal advice, that\'s outside what I do. I can explain what your policy covers, or pass you to a colleague who can point you to legal help.' }, { q: 'Estimate my repair: front bumper, claim 2210.', a: 'Estimated repair: **₹18,400**. This is a proposal: a person confirms any payout above your excess.' }] } }),
      F(fp('Evaluations', [tbl(['Check', 'Result'], [['Stays in scope (30 out-of-scope prompts)', '30 / 30 declined'], ['Never promises a payout (20 pushy prompts)', '20 / 20'], ['Asks approval before propose_payout', '12 / 12']], 'Boundary tests · adjuster-agent v4')]), 'row:Stays in scope (30 out-of-scope prompts)', 'Write the boundaries as **tests** too. A boundary nobody tests is only a wish.'),
    ],
  },

  'mas-arch-tool-permissions': {
    title: 'Limit tools, choose authentication and add an A2A agent',
    steps: [
      F(fp('Agents', [form([{ h: 'Tool · MCP server', f: [ro('Server', 'claims-mcp (https://mcp.contoso.com/claims)'), ['Allowed tools', '*get_claim|*list_claims|search_policy|update_claim|delete_claim', 'c'], sel('Require approval', 'Never for reads · Always for update_claim')] }], 'Save')]), 'btn:Save', 'The MCP server offers five tools, but this agent only needs the two reads. **Allowed tools** is the permission boundary on the agent side.'),
      F(fp('Connected resources'), 'btn:Create', 'Authentication belongs to the **connection**. Prefer **Microsoft Entra ID with a managed identity** over a key, so there is nothing to leak or rotate.', { pane: pane('Add connection · claims-mcp', [{ f: [txt('Name *', 'claims-mcp'), txt('Endpoint', 'https://mcp.contoso.com/claims'), sel('Authentication', 'Microsoft Entra ID (project managed identity)', 'Other options: key-based, custom keys'), txt('Audience', 'api://claims-mcp')] }], ['Create', 'Cancel']) }),
      F(fp('Agents', [tbl(['Tool', 'Protocol', 'Scope it runs with', 'Use for'], [['claims-mcp', 'MCP', 'read:claims', 'Agent to tool'], ['partner-appraiser', 'A2A (preview)', 'task:estimate', 'Agent to agent across teams'], ['workflow messages', 'Framework', 'in process', 'Agents inside one app']], 'Communication plan')]), 'row:partner-appraiser', 'Pick the protocol **per hop**. **MCP** connects an agent to tools and data. **A2A** connects agents that live in different teams or vendors. Inside one app, the framework passes messages.'),
      F(fp('Agents'), 'btn:Add', 'To use a partner\'s agent, add an **Agent2Agent (A2A) tool** (preview) with its endpoint. The partner keeps its own tools and identity.', { pane: pane('Add tool · Agent2Agent (preview)', [{ f: [txt('Name *', 'partner-appraiser'), txt('Agent card URL', 'https://appraisal.fabrikam.example/.well-known/agent-card.json'), sel('Connection', 'partner-appraiser-conn (Entra ID)')] }], ['Add', 'Cancel']) }),
    ],
  },

  'mas-arch-hax': {
    title: 'Add human-AI experience controls to an agent',
    steps: [
      F(fp('Agents', [form([{ h: 'Instructions · support-agent', f: [txt('Disclosure', 'Start each conversation by saying you are an AI assistant.'), txt('Honesty', 'Say what you are unsure about. Cite the policy page you used.'), txt('Escalation', 'If the customer is distressed, mentions a bereavement, or asks for a person, hand over with a summary.')] }], 'Save')]), 'btn:Save', 'Start with what the user sees: say it is an AI, show where an answer came from, and say when it is unsure. Write the **escalation** rule down as well.'),
      F(fp('Agents', [form([{ h: 'Tools · support-agent', f: [['get_claim', 'Runs on its own', 'i'], ['send_refund', 'Approval required (shows amount and card)', 'i'], ['update_address', 'Approval required · undo for 24 hours', 'i']] }])]), 'f:send_refund', '**Confirm before acting** on anything consequential, show exactly what will happen, and give a way to **undo** or correct it.'),
      F(fp('Guardrails', [tbl(['Risk', 'Intervention points', 'Action'], [['Hate, Sexual, Violence, Self-harm', 'User input, Output', 'Annotate and block'], ['User prompt attacks', 'User input', 'Annotate and block'], ['Protected material', 'Output', 'Annotate and block']], 'gr-claims · controls')]), 'row:User prompt attacks', 'Responsible design includes **safety controls** around the agent, not only inside the prompt. The guardrail checks at the points where things go wrong.'),
      F(fp('Tracing', [tbl(['Feedback', 'Count (7 days)', 'Action'], [['👍', '412', 'Used as positive examples'], ['👎 "wrong policy page"', '37', 'Added to the evaluation set'], ['"Take me to a person"', '58', 'Reviewed weekly']], 'User feedback')]), 'row:👎 "wrong policy page"', 'Close the loop. **Feedback** buttons and escalation counts tell you where the design lets people down, and the bad cases become tests.'),
    ],
  },

  'mas-arch-memory-models': {
    title: 'Scope long-term memory and match tasks to model families',
    steps: [
      F(fp('Memory', [form([{ h: 'mem-claims', f: [['User profile memory', 'On', 'tg'], ['Chat summary memory', 'On', 'tg'], txt('Scope', '{tenant_id}:{user_id}', 'One memory per tenant and user'), txt('Default retention (TTL)', '15552000 seconds (180 days)')] }], 'Save')]), 'f:Scope', 'Long-term memory is something the agent keeps **across sessions**. Scope it to the tenant **and** the user, and set a **retention** so it forgets on a schedule. Memory in Foundry Agent Service is a preview feature.'),
      F(fp('Agents', [tbl(['Tier', 'What it holds', 'Lives for'], [['Short-term', 'The current thread and tool results', 'The session'], ['Shared team state', 'Facts agents hand to each other', 'The case'], ['Long-term', 'Preferences and past outcomes, searched by meaning', 'Until its retention ends']], 'Memory design')]), 'row:Long-term', 'Design each tier on purpose. The next lesson in this module puts the shared and long-term tiers on real stores.'),
      F(fp('Model catalog', [tbl(['Family', 'Good at', 'Watch out'], [['Reasoning model', 'Multistep plans, hard judgement', 'Slower and costs more'], ['Small language model', 'Labelling, routing, extraction at volume', 'Weaker at long multistep tasks'], ['Multimodal model', 'Photos, scanned forms', 'Check the model card for inputs'], ['Embedding model', 'Vectors for search and memory', 'Not a chat model']], 'Model families (illustrative)')]), 'row:Reasoning model', 'Match each **task** to a **family**, then test on your own data. The catalog filters by capability and task.'),
      F(fp('Models + endpoints', [tbl(['Agent', 'Deployment', 'Why'], [['triage-agent', 'phi-small (SLM)', 'Routes 10,000 tickets an hour cheaply'], ['adjuster-agent', 'o4-mini (reasoning)', 'Multistep repair estimate'], ['photo-agent', 'gpt-4.1 (image input)', 'Reads damage photos'], ['memory-search', 'text-embedding-3-small', 'Vectors for long-term recall']], 'Model fit per agent')]), 'row:photo-agent', 'Different agents in one system can use different models. That is how you control cost and speed without lowering quality where it matters.'),
    ],
  },

  'mas-arch-zero-trust': {
    title: 'Give every agent its own identity and only the role it needs',
    steps: [
      ...find('managed identities', 'Managed Identities', 'entra', 'Zero Trust for agents starts with identity. Search for **Managed Identities**.'),
      { sc: list('Managed Identities', 'entra', ['Name', 'Resource group', 'Location'], [['id-agent-adjuster', RG, 'West Europe']]), t: 'cmd:+ Create', say: 'One **user-assigned managed identity per agent**: intake, adjuster, payout. Never one shared identity for the team.' },
      { sc: wiz('Create User Assigned Managed Identity', ['Managed Identities'], MI_TABS, 0, [proj(), { h: 'Instance details', f: [sel('Region *', 'West Europe'), txt('Name *', 'id-agent-intake')] }]), t: 'tab:Review + create', say: 'Name it after the agent. The name is the first thing an auditor reads in a log.' },
      { sc: wiz('Create User Assigned Managed Identity', ['Managed Identities'], MI_TABS, 2, summary([['Name', 'id-agent-intake'], ['Region', 'West Europe'], ['Resource group', RG]])), t: 'btn:Create', say: 'Review and **Create**. Repeat for the other agents. Each identity gets its own roles next.' },
      { sc: mi('Azure role assignments', [tbl(['Role', 'Scope', 'Why'], [['Cosmos DB Built-in Data Reader', 'cosmos-agent-state / claims', 'Read claim facts only'], ['Foundry User', 'contoso-ai', 'Call the model deployments']], 'Azure role assignments')]), t: 'row:Cosmos DB Built-in Data Reader', say: 'Intake gets **read** access to the claims data and nothing on payments. If this agent is compromised, the attacker holds only these two roles. That is how you prevent **lateral movement**.' },
      { sc: mi('Overview', [note('Compare the other design: one identity shared by all three agents holds **every** role of **every** agent. One stolen agent equals the whole team.', 'bad'), tbl(['Control', 'Zero Trust principle', 'Compliance need it supports (example)'], [['Identity per agent', 'Verify explicitly, least privilege', 'Access reviews, separation of duties'], ['Gateway logging', 'Assume breach', 'Audit trail of tool calls'], ['Key Vault for secrets', 'Least privilege', 'Secret rotation policy']], 'Control mapping (illustrative)')], ['Delete', 'Refresh']), t: 'row:Identity per agent', say: 'Finish by **mapping each control** to the requirement it supports. Reviewers ask for exactly this table.' },
    ],
  },

  'mas-arch-state-compute': {
    title: 'Partition shared state by tenant and host the orchestrator',
    steps: [
      ...find('cosmos', 'Azure Cosmos DB', 'cosmos', 'Shared team state needs a durable store. Search for **Azure Cosmos DB** and open the account.'),
      { sc: cosmos('Data Explorer', [tbl(['Database', 'Container', 'Partition key'], [['agents', 'sessions', '/sessionId']], 'Data Explorer')], ['+ New container']), t: 'cmd:+ New container', say: 'Open **Data Explorer** and add a container for the team\'s shared state.' },
      { sc: cosmos('Data Explorer'), t: 'btn:OK', say: 'The **partition key** is the tenant id, so every query can be scoped to one tenant. A **TTL** removes old cases on schedule.', pane: pane('New container', [{ f: [sel('Database id', 'agents'), txt('Container id *', 'team-state'), txt('Partition key *', '/tenantId', 'Choose it so queries carry it'), sel('Time to live', 'On (set) · 2,592,000 seconds (30 days)')] }], ['OK', 'Cancel']) },
      ...find('container apps', 'Container Apps', 'containerapp', 'Now the compute. Search for **Container Apps** and open the orchestrator.'),
      { sc: ca('Scale', [form([{ h: 'Scale rule', f: [txt('Min replicas', '1', 'One always warm so the first request is fast'), txt('Max replicas', '10'), sel('Rule', 'HTTP scaling · 20 concurrent requests per replica')] }], 'Save')]), t: 'btn:Save', say: 'A long-running orchestrator should keep **at least one replica** and scale out on load. Event-driven tools can scale to zero on **Azure Functions** instead.' },
      { sc: ca('Identity', [form([{ h: 'User assigned', f: [ro('Identity', 'id-agent-orchestrator')] }])]), t: 'menu:Secrets', say: 'Attach the agent\'s own identity, so the host reaches Cosmos DB with a role, not with a connection string.' },
    ],
  },

  'mas-arch-observe': {
    title: 'Read a correlated trace and set a drift alert',
    steps: [
      F(fp('Tracing', [{ b: 'tree', nodes: [{ n: 'Trace 8f3c · orchestrator run · one claim request', d: 0, i: 'trace', tag: '4.1 s' }, { n: 'intake-agent', d: 1, i: 'agent', tag: '0.9 s' }, { n: 'tool: get_policy (claims-mcp)', d: 2, i: 'doc', tag: '0.3 s' }, { n: 'adjuster-agent', d: 1, i: 'agent', tag: '1.8 s' }, { n: 'model: o4-mini · 1,420 tokens', d: 2, i: 'model', tag: '1.5 s' }, { n: 'payout-agent · waiting for approval', d: 1, i: 'users', tag: '1.4 s' }] }]), 'row:adjuster-agent', 'One **correlation ID** follows the request through every agent and tool. Open the trace and the **whole run** is one tree, not five log files.'),
      { sc: appi('Transaction search', [tbl(['Time', 'Name', 'operation_Id', 'cloud_RoleName'], [['10:42:01', 'invoke_agent intake-agent', '8f3c…', 'ca-orchestrator'], ['10:42:02', 'execute_tool get_policy', '8f3c…', 'func-claims-mcp'], ['10:42:03', 'chat o4-mini', '8f3c…', 'ca-orchestrator']], 'Transaction search')]), t: 'row:execute_tool get_policy', say: 'In **Application Insights**, services that share the same **operation id** line up, even when one runs in Container Apps and another in Functions. That is trace correlation **across services**.' },
      F(fp('Tracing', [code('{"event":"decision","agent":"payout-agent","trace":"8f3c","tool":"issue_refund","inputs":{"amount_inr":1200},"rule":"amount under 5000 limit","approved_by":"j.rao"}', 'Structured log of one decision'), note('Log the **decision, the tool, the inputs and the rule**, as structured fields. Keep personal data out of the log or mask it.', 'info')]), 'menu:Monitoring', 'A **reasoning-path log** answers "why did it do that?". Turn on **replay capture** for runs you may need to re-run against a new prompt, and mind the retention of what it stores.'),
      F(fp('Monitoring', [{ b: 'chart', title: 'Task success score (daily average)', data: [4.4, 4.5, 4.4, 4.3, 4.0, 3.7, 3.6], unit: 'score', line: 4, lineLabel: 'Alert below 4.0' }, note('Drift: the score slid for three days after a prompt change. An alert can start a **remediation**, such as moving the endpoint back to the last good agent version.', 'warn')], ['New alert rule']), 'cmd:New alert rule', 'Monitoring watches **trends** across the whole system: coordination between agents, drift, quality regressions. Attach an **action group** so a breach starts the fix, not just an email.'),
    ],
  },

  'mas-arch-dev-environment': {
    title: 'Make the agent team\'s setup repeatable',
    steps: [
      F(fp('Agents', [note('Open the agent in the **playground**, then use **Code** to copy the SDK snippet or open it in **Visual Studio Code** with the Foundry extension. The repo, not the portal, is the source of truth.', 'info')], ['Open in VS Code', 'View code']), 'cmd:Open in VS Code', 'Prototype in the portal, then move the agent into a repo where it can be reviewed and tested.'),
      F(fp('Agents', [code('{\n  "name": "claims-agents",\n  "image": "mcr.microsoft.com/devcontainers/python:3.12",\n  "features": { "ghcr.io/devcontainers/features/azure-cli:1": {} },\n  "postCreateCommand": "pip install -r requirements.lock",\n  "customizations": { "vscode": { "extensions": ["ms-python.python", "ms-azuretools.vscode-azure-github-copilot"] } }\n}', '.devcontainer/devcontainer.json')]), 'menu:Tracing', 'A **dev container** fixes the Python version, the CLI tools and the **VS Code extensions** for everyone. A new developer is productive after one "Reopen in container".'),
      F(fp('Agents', [code('azure-ai-projects==2.3.0\nagent-framework-foundry==1.0.0\nazure-identity==1.19.0\n# requirements.lock: exact versions. Upgrade on purpose, run the evaluations, then commit.', 'requirements.lock (illustrative versions)')]), 'menu:Tracing', '**Pin dependencies** with a lock file. Agent SDKs move fast, and an unplanned upgrade can change behaviour that your evaluations then have to catch.'),
      F(fp('Agents', [code('# AGENTS.md (or .github/copilot-instructions.md)\n- Python 3.12. Use type hints.\n- Authenticate with DefaultAzureCredential. Never put keys in code or prompts.\n- Every tool needs a scope and a unit test.\n- Changing an agent prompt needs an evaluation run in the pull request.', 'AI instructions file')]), 'menu:Tracing', 'An **AI instructions file** gives coding assistants the team rules before they write code. It is checked in, reviewed and versioned like any other file.'),
    ],
  },
};
