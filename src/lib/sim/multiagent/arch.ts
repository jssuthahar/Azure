/**
 * AI-500 "arch" Cloud Shell commands (EDUCATION ONLY). cli.ts asks these
 * modules before every other exam's. Return null for anything this area
 * doesn't own, and claim shared az paths only with a guard, so other exams'
 * labs keep working (run scripts/qa/lab-check.ts over ALL labs).
 *
 * What it adds:
 * - az identity create | list | show   (user-assigned managed identities)
 * - python <script> for the design-review apps below: a design checker that
 *   flags too many tools, a missing approval and a shared identity, a memory
 *   planner, a model-family fit table, a Zero Trust blast-radius demo, a
 *   state-tier and a compute check (they read the simulated Cosmos DB and
 *   Container Apps), trace correlation and drift demos, and a repo audit
 * - cat for those scripts and the design files they read
 *
 * Nothing calls Azure or a model. Findings are fixed per design file so the
 * labs can check what the learner did. Every state change emits one
 * `mas.arch.*` event. The thresholds in the scripts (for example "more than
 * five tools") are teaching rules of thumb, not Azure limits.
 */
import type { World } from '../world';
import { SimError, run, one, req, json, uuid, adm, type AdminOut, type Parsed, type Handler, type Cmd } from '../admin/kit';

/* ------------------------------------------------------------------ */
/* design files the scripts read                                       */
/* ------------------------------------------------------------------ */
const FILES: Record<string, string> = {
  'claims-team.yaml': `# claims-team.yaml: first draft of the claims agent team (v1)
goal: settle a motor insurance claim
workflow:
  orchestration: none               # agents call each other directly
  max_rounds: unlimited
  human_in_loop: none
agents:
  - name: claims-helper
    persona: "helpful assistant"
    scope: "anything about claims"
    identity: id-claims-team        # shared by every agent
    autonomy: full
    tools: [get_claim, list_claims, search_policy, estimate_repair, get_photos,
            update_claim, delete_claim, propose_payout, issue_payment, send_email, call_partner_api]
  - name: payout-helper
    persona: "helpful assistant"
    scope: "payments"
    identity: id-claims-team
    autonomy: full
    tools: [issue_payment]
tools:
  auth: api_key                     # key stored in an app setting
  approval: none
protocols:
  agent_to_agent: "private HTTP calls between our services"
  agent_to_tool: "custom REST wrappers"
hax:
  disclosure: none
  explain: none
  undo: none
  escalation: none`,
  'claims-team-v2.yaml': `# claims-team-v2.yaml: the reviewed design (v2)
goal: settle a motor insurance claim
workflow:
  orchestration: claim-settlement workflow (Microsoft Agent Framework)
  steps: [intake, adjust, approve, pay]
  max_rounds: 3
  human_in_loop: "approve (payout over 20000)"
agents:
  - name: intake-agent
    persona: "Asha, a calm claims intake assistant"
    scope: "collect claim facts only"
    boundaries: "never estimate or promise a payout"
    identity: id-agent-intake
    autonomy: "reads: act alone, writes: propose"
    tools: [get_policy, save_claim_facts]
  - name: adjuster-agent
    persona: "Ravi, a careful adjuster"
    scope: "estimate repair cost"
    boundaries: "no legal advice, no payout promises"
    identity: id-agent-adjuster
    autonomy: "reads: act alone, payout: propose"
    tools: [get_claim, estimate_repair, propose_payout]
  - name: payout-agent
    persona: "Payments clerk, precise and brief"
    scope: "issue an approved payment"
    boundaries: "only after an approval id exists"
    identity: id-agent-payout
    autonomy: "approval required"
    tools: [issue_payment]
tools:
  auth: "managed identity (Microsoft Entra ID)"
  approval: [issue_payment, update_claim]
  scopes: ["read:claims", "write:payments"]
protocols:
  agent_to_tool: "MCP (claims-mcp)"
  agent_to_agent: "workflow messages inside the app; A2A for the partner appraiser"
hax:
  disclosure: "AI notice at the start"
  explain: "sources and confidence on every answer"
  undo: "24 hours on address changes"
  escalation: "to a person when confidence is low"`,
  'team-memory.yaml': `# team-memory.yaml: memory design for the claims team (v1)
short_term:
  where: "the prompt (whole history pasted every turn)"
  limit: none
shared_team_state:
  where: "an in-memory dictionary in the orchestrator"
  durable: no
  tenant_key: none
long_term:
  where: "a vector index"
  stores: "full transcripts including card numbers"
  retention: forever
  scope: "all tenants in one index"
  readers: "every agent"`,
  'team-memory-v2.yaml': `# team-memory-v2.yaml: the reviewed memory design (v2)
short_term:
  where: "the thread, with older turns summarised"
  limit: "last 12 turns plus a running summary"
shared_team_state:
  where: "Azure Cosmos DB, container team-state"
  durable: yes
  tenant_key: "/tenantId (partition key)"
  ttl: "30 days after the case closes"
long_term:
  where: "Azure AI Search (semantic memory)"
  stores: "preferences and case outcomes, card numbers masked"
  retention: "180 days"
  scope: "per tenant and user"
  readers: "only agents that need it"`,
  '.devcontainer/devcontainer.json': `{
  "name": "claims-agents",
  "image": "mcr.microsoft.com/devcontainers/python:3.12",
  "features": { "ghcr.io/devcontainers/features/azure-cli:1": {} },
  "postCreateCommand": "pip install -r requirements.lock",
  "customizations": { "vscode": { "extensions": ["ms-python.python", "ms-toolsai.jupyter"] } }
}`,
  'AGENTS.md': `# AGENTS.md: rules for coding assistants in this repo
- Python 3.12, type hints everywhere.
- Authenticate with DefaultAzureCredential. Never put a key in code, a prompt or a log.
- Every tool has a scope and a unit test.
- A prompt change needs an evaluation run in the pull request.`,
};

/* ------------------------------------------------------------------ */
/* findings per design file                                            */
/* ------------------------------------------------------------------ */
interface Finding { section: string; text: string }
const f = (section: string, text: string): Finding => ({ section, text });
const REVIEW: Record<string, Finding[]> = {
  'claims-team.yaml': [
    f('workflow', 'No orchestrator or control loop: agents call each other directly and max_rounds is unlimited. Add a workflow with a round limit.'),
    f('workflow', 'No human-in-the-loop step. Add an approval before money moves.'),
    f('tools', 'claims-helper has 11 tools (this review warns above 5). Split the job so each agent has a few tools.'),
    f('tools', 'tools.auth is api_key. Prefer a managed identity with Microsoft Entra ID, so there is no key to leak.'),
    f('tools', 'issue_payment, update_claim and delete_claim have no approval. Mark write tools as approval required.'),
    f('autonomy', 'Both agents use autonomy: full. Reads can run alone, but anything that moves money should propose and wait.'),
    f('autonomy', 'Persona "helpful assistant" and scope "anything about claims" set no boundaries. Name what each agent will not do.'),
    f('identity', 'claims-helper and payout-helper share the identity id-claims-team. One compromised agent holds every permission. Give each agent its own identity.'),
    f('protocols', 'agent_to_agent is private HTTP and agent_to_tool is custom REST. Use MCP for tools and A2A or workflow messages for agents.'),
    f('hax', 'No disclosure, no explanation, no undo and no escalation path. Add controls so people can see, correct and hand over.'),
  ],
  'claims-team-v2.yaml': [],
};
const SECTIONS = ['workflow', 'tools', 'autonomy', 'identity', 'protocols', 'hax'];
const GOOD: Record<string, string> = {
  workflow: 'A workflow orders the steps, limits the loop to 3 rounds and puts a person at the approval step.',
  tools: 'Each agent has 1 to 3 tools, tools authenticate with a managed identity and the write tools need approval.',
  autonomy: 'Personas have a scope and boundaries; reads run alone and writes propose or need approval.',
  identity: 'Three agents, three identities: id-agent-intake, id-agent-adjuster and id-agent-payout.',
  protocols: 'MCP for agent-to-tool, workflow messages inside the app, A2A only for the partner agent.',
  hax: 'AI disclosure, sources and confidence, 24-hour undo and escalation to a person.',
};
const MEMORY: Record<string, Finding[]> = {
  'team-memory.yaml': [
    f('short-term', 'The whole history is pasted into every prompt with no limit. Cap the turns and summarise the older ones.'),
    f('team-state', 'Shared state is an in-memory dictionary: lost on restart and invisible to other instances. Use a durable store.'),
    f('team-state', 'No tenant key. Partition shared state by tenant so a query can only see one.'),
    f('long-term', 'Full transcripts with card numbers are stored. Store only what helps later and mask personal data.'),
    f('long-term', 'Retention is "forever". Give long-term memory a lifecycle (for example 180 days).'),
    f('long-term', 'All tenants share one index and every agent can read it. Scope memory per tenant and user, and limit the readers.'),
  ],
  'team-memory-v2.yaml': [],
};

/* ------------------------------------------------------------------ */
/* scripts                                                             */
/* ------------------------------------------------------------------ */
const SCRIPTS: Record<string, string> = {
  'design_review.py': `# design_review.py: a design checker for an agent team (education only)
# Reads a design file and flags common architecture mistakes.
import sys, yaml

design = yaml.safe_load(open(sys.argv[1]))
section = sys.argv[sys.argv.index("--section") + 1] if "--section" in sys.argv else "all"
findings = []

agents = design["agents"]
for a in agents:
    if len(a["tools"]) > 5:                                   # teaching rule of thumb
        findings.append(("tools", f'{a["name"]} has {len(a["tools"])} tools'))
    if a["autonomy"] == "full":
        findings.append(("autonomy", f'{a["name"]} acts with full autonomy'))
if len({a["identity"] for a in agents}) < len(agents):
    findings.append(("identity", "agents share an identity"))
if design["tools"].get("auth") == "api_key":
    findings.append(("tools", "tools authenticate with a key"))
if design["workflow"]["orchestration"] == "none":
    findings.append(("workflow", "no orchestrator or round limit"))

for section_name, text in findings:
    if section in ("all", section_name):
        print(f"[{section_name}] {text}")`,
  'memory_planner.py': `# memory_planner.py: review the memory tiers of an agent team (education only)
import sys, yaml

plan = yaml.safe_load(open(sys.argv[1] if len(sys.argv) > 1 else "team-memory.yaml"))
if plan["shared_team_state"]["tenant_key"] == "none":
    print("shared state has no tenant key")
if plan["long_term"]["retention"] == "forever":
    print("long-term memory never expires")
if "card numbers" in plan["long_term"]["stores"] and "masked" not in plan["long_term"]["stores"]:
    print("personal data stored unmasked")`,
  'model_fit.py': `# model_fit.py: match a task to a model family (education only)
import sys

FAMILY = {"triage": "small", "plan": "reasoning", "photo": "multimodal", "search": "embedding"}
task = sys.argv[sys.argv.index("--task") + 1] if "--task" in sys.argv else None
chosen = sys.argv[sys.argv.index("--family") + 1] if "--family" in sys.argv else None
for t, fam in FAMILY.items():
    if task in (None, t):
        verdict = "ok" if chosen in (None, fam) else f"mismatch: {t} needs a {fam} model"
        print(t, "->", chosen or fam, verdict)`,
  'blast_radius.py': `# blast_radius.py: what can a compromised agent reach? (education only)
import sys

identity = sys.argv[sys.argv.index("--identity") + 1] if "--identity" in sys.argv else "shared"
compromised = sys.argv[sys.argv.index("--compromise") + 1] if "--compromise" in sys.argv else "intake"
ROLES = {"intake": {"claims:read"}, "adjuster": {"claims:read", "estimates:write"}, "payout": {"payments:write"}}
if identity == "shared":
    reach = set().union(*ROLES.values())          # one identity holds every role
else:
    reach = ROLES[compromised]                    # only this agent's own roles
print(compromised, "compromised ->", sorted(reach))`,
  'state_tiers.py': `# state_tiers.py: check the tiers of persistent state (education only)
# Reads the Cosmos DB container named team-state and runs two queries against it.
import sys
from azure.cosmos import CosmosClient

container = CosmosClient(url, credential).get_database_client("agents").get_container_client("team-state")
print("partition key:", container.read()["partitionKey"]["paths"])
if "--tenant" in sys.argv:
    tenant = sys.argv[sys.argv.index("--tenant") + 1]
    rows = container.query_items("SELECT * FROM c", partition_key=tenant)           # scoped to one tenant
else:
    rows = container.query_items("SELECT * FROM c", enable_cross_partition_query=True)   # no tenant key`,
  'compute_picker.py': `# compute_picker.py: check the host for each workload (education only)
# Reads the container app named ca-orchestrator.
import sys
from azure.mgmt.appcontainers import ContainerAppsAPIClient

app = ContainerAppsAPIClient(credential, subscription_id).container_apps.get("rg-mas-state", "ca-orchestrator")
print("min replicas:", app.template.scale.min_replicas, "max:", app.template.scale.max_replicas)`,
  'trace_story.py': `# trace_story.py: follow one request across three services (education only)
import sys

correlated = "--no-correlation" not in sys.argv
# every service logs the same operation id when correlation is on
for service in ("orchestrator", "claims-mcp (Functions)", "payments-api"):
    op_id = "8f3c" if correlated else service[:3] + "-" + str(abs(hash(service)) % 100)
    print(service, "operation_Id =", op_id)
if "--why" in sys.argv:
    print('{"event":"decision","tool":"issue_refund","rule":"amount under 5000"}')
if "--replay" in sys.argv:
    print("re-running captured inputs and tool results against prompt v5")`,
  'drift_watch.py': `# drift_watch.py: watch a quality score over time (education only)
import sys

scores = [4.4, 4.5, 4.4, 4.3, 4.0, 3.7, 3.6]      # daily average task success
THRESHOLD = 4.0
if min(scores[-3:]) < THRESHOLD:
    print("DRIFT: three days below", THRESHOLD)
    if "--remediate" in sys.argv:
        print("rolling the endpoint back to agent version v3")`,
  'repo_audit.py': `# repo_audit.py: does the repo make setup repeatable? (education only)
import os, sys

repo = sys.argv[sys.argv.index("--repo") + 1] if "--repo" in sys.argv else "after"
wanted = [".devcontainer/devcontainer.json", ".vscode/extensions.json", "requirements.lock", "AGENTS.md"]
for path in wanted:
    print(("ok      " if exists_in(repo, path) else "missing ") + path)`,
};

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
interface Ident { name: string; rg: string; location: string; clientId: string; principalId: string }
const store = (w: World): { identities: Ident[] } => { const a = adm(w); a.mas ??= { identities: [] as Ident[] }; return a.mas; };
const flag = (argv: string[], name: string) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const wanted = ['id-agent-intake', 'id-agent-adjuster', 'id-agent-payout'];

/* ------------------------------------------------------------------ */
/* az                                                                  */
/* ------------------------------------------------------------------ */
const idJson = (i: Ident) => ({ id: `/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/${i.rg}/providers/Microsoft.ManagedIdentity/userAssignedIdentities/${i.name}`, name: i.name, location: i.location, type: 'Microsoft.ManagedIdentity/userAssignedIdentities', clientId: i.clientId, principalId: i.principalId });
const AZ: Record<string, Cmd | Handler> = {
  'identity create': (p: Parsed, w: World) => {
    req(p, [['--resource-group', '-g'], ['--name', '-n']]);
    const rg = w.needRg(one(p, '--resource-group')!);
    const name = one(p, '--name')!;
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,127}$/.test(name)) throw new SimError(`Identity name '${name}' is invalid. Use 3-128 letters, numbers, hyphens or underscores.`, 'InvalidName');
    const s = store(w);
    let i = s.identities.find((x) => x.name === name && x.rg === rg.name);
    if (!i) {
      i = { name, rg: rg.name, location: one(p, '--location', '-l') ?? rg.location, clientId: uuid(), principalId: uuid() };
      s.identities.push(i);
      w.emit('mas.arch.identity', { name, rg: rg.name });
    }
    return { out: json(idJson(i)) };
  },
  'identity list': (p: Parsed, w: World) => {
    req(p, [['--resource-group', '-g']]);
    const rg = w.needRg(one(p, '--resource-group')!);
    return { out: json(store(w).identities.filter((x) => x.rg === rg.name).map(idJson)) };
  },
  'identity show': (p: Parsed, w: World) => {
    req(p, [['--resource-group', '-g'], ['--name', '-n']]);
    const rg = w.needRg(one(p, '--resource-group')!);
    const i = store(w).identities.find((x) => x.rg === rg.name && x.name === one(p, '--name'));
    if (!i) throw new SimError(`The Resource 'Microsoft.ManagedIdentity/userAssignedIdentities/${one(p, '--name')}' under resource group '${rg.name}' was not found.`, 'ResourceNotFound');
    return { out: json(idJson(i)) };
  },
};
export function az(tokens: string[], w: World): AdminOut | null {
  return run(AZ, tokens, w);
}

/* ------------------------------------------------------------------ */
/* the apps                                                            */
/* ------------------------------------------------------------------ */
const line = (s: string) => s;
const reviewOut = (file: string, section: string, w: World): string => {
  const all = REVIEW[file];
  if (!all) throw new SimError(`FileNotFoundError: '${file}'. Design files here: claims-team.yaml, claims-team-v2.yaml`, 'Python');
  if (section !== 'all' && !SECTIONS.includes(section)) throw new SimError(`ValueError: unknown section '${section}'. Use ${SECTIONS.join(', ')} or all.`, 'Python');
  const shown = all.filter((x) => section === 'all' || x.section === section);
  const lines = [`Reviewing ${file} (section: ${section})`];
  if (!shown.length) {
    lines.push(...(section === 'all' ? SECTIONS : [section]).map((s) => `✅ ${s}: ${GOOD[s]}`), '✅ No findings.');
  } else {
    lines.push(...shown.map((x) => `⚠️ [${x.section}] ${x.text}`), `\n${shown.length} finding${shown.length === 1 ? '' : 's'}.`);
  }
  w.emit('mas.arch.review', { file, section, findings: shown.length, passed: shown.length === 0, categories: [...new Set(shown.map((x) => x.section))] });
  return lines.join('\n');
};

const MODEL_FIT: Record<string, [family: string, why: string]> = {
  triage: ['small', 'Routing 10,000 tickets an hour is narrow, high-volume work. A small language model is fast and cheap.'],
  plan: ['reasoning', 'A six-step repair plan with risks is multistep reasoning. Use a reasoning model.'],
  photo: ['multimodal', 'Reading damage photos needs image input. Use a multimodal model.'],
  search: ['embedding', 'Finding similar past cases by meaning needs vectors. Use an embedding model.'],
};
const FAMILIES = ['small', 'reasoning', 'multimodal', 'embedding', 'chat'];

const RUN: Record<string, (argv: string[], w: World) => string> = {
  'design_review.py': (argv, w) => {
    const file = argv.find((a) => !a.startsWith('--') && a !== flag(argv, '--section'));
    if (!file) throw new SimError('usage: python design_review.py <design-file.yaml> [--section workflow|tools|autonomy|identity|protocols|hax]', 'Python');
    return reviewOut(file, (flag(argv, '--section') ?? 'all').toLowerCase(), w);
  },
  'memory_planner.py': (argv, w) => {
    const file = argv[0] ?? 'team-memory.yaml';
    const all = MEMORY[file];
    if (!all) throw new SimError(`FileNotFoundError: '${file}'. Memory files here: team-memory.yaml, team-memory-v2.yaml`, 'Python');
    w.emit('mas.arch.memory', { file, findings: all.length, passed: all.length === 0 });
    if (!all.length) return `Reviewing ${file}\n✅ short-term: capped, with older turns summarised\n✅ team-state: durable Cosmos DB, partition key /tenantId, TTL after the case closes\n✅ long-term: scoped per tenant and user, personal data masked, 180-day retention\n✅ No findings.`;
    return [`Reviewing ${file}`, ...all.map((x) => `⚠️ [${x.section}] ${x.text}`), `\n${all.length} findings.`].join('\n');
  },
  'model_fit.py': (argv, w) => {
    const task = flag(argv, '--task');
    const family = flag(argv, '--family')?.toLowerCase();
    if (task && !MODEL_FIT[task]) throw new SimError(`ValueError: unknown task '${task}'. Tasks: ${Object.keys(MODEL_FIT).join(', ')}`, 'Python');
    if (family && !FAMILIES.includes(family)) throw new SimError(`ValueError: unknown family '${family}'. Families: ${FAMILIES.join(', ')}`, 'Python');
    const tasks = task ? [task] : Object.keys(MODEL_FIT);
    const lines: string[] = [];
    for (const t of tasks) {
      const [fam, why] = MODEL_FIT[t];
      const fit = !family || family === fam;
      lines.push(`${t.padEnd(7)} → ${(family ?? fam).padEnd(10)} ${fit ? '✅ fits' : `⚠️ mismatch: ${t} needs a ${fam} model`}  ${fit ? '' : '\n        '}${why}`);
      w.emit('mas.arch.modelfit', { task: t, family: family ?? fam, fit, all: !task });
    }
    return lines.join('\n');
  },
  'blast_radius.py': (argv, w) => {
    const identity = (flag(argv, '--identity') ?? '').toLowerCase();
    const bad = flag(argv, '--compromise') ?? 'intake';
    if (argv.includes('--routes')) {
      w.emit('mas.arch.routes', { shown: true });
      return ['Integration components for the claims team:', '  agent → tool         API Management gateway in front of the MCP servers (authenticate, rate limit, log)', '  agent → agent        workflow messages in one app; A2A across teams; Service Bus for work that can wait', '  agent → knowledge    a router that picks Azure AI Search or the policy MCP server per question', '  secrets              Key Vault, read with the agent\'s own identity'].join('\n');
    }
    if (argv.includes('--controls')) {
      w.emit('mas.arch.controls', { shown: true });
      return ['Control                      Zero Trust principle              Compliance need it supports (example)', 'Identity per agent           verify explicitly, least privilege access reviews, separation of duties', 'Deny by default roles       least privilege                   least-privilege policy', 'Gateway logging             assume breach                     audit trail of tool calls', 'Key Vault for secrets        least privilege                   secret rotation policy'].join('\n');
    }
    if (!['shared', 'per-agent'].includes(identity)) throw new SimError('usage: python blast_radius.py --identity shared|per-agent [--compromise intake|adjuster|payout]   or   --routes   or   --controls', 'Python');
    const ROLES: Record<string, string[]> = { intake: ['claims:read'], adjuster: ['claims:read', 'estimates:write'], payout: ['payments:write'] };
    if (!ROLES[bad]) throw new SimError(`ValueError: unknown agent '${bad}'. Use intake, adjuster or payout.`, 'Python');
    const made = store(w).identities.map((i) => i.name);
    if (identity === 'per-agent') {
      const missing = wanted.filter((n) => !made.includes(n));
      if (missing.length) throw new SimError(`LookupError: no managed identity for: ${missing.join(', ')}. Create them first: az identity create -g <group> -n ${missing[0]}`, 'Python');
    }
    const reach = identity === 'shared' ? [...new Set(Object.values(ROLES).flat())].sort() : ROLES[bad];
    const reachedPayments = reach.includes('payments:write');
    w.emit('mas.arch.zt', { identity, compromised: bad, reachedPayments, roles: reach.length });
    return [`Scenario: the ${bad} agent is compromised. Identity model: ${identity === 'shared' ? 'one shared identity (id-claims-team)' : 'one identity per agent'}`, `Roles the attacker holds: ${reach.join(', ')}`, reachedPayments ? (bad === 'payout' ? '⚠️ This agent is meant to reach payments, so the blast radius is its own job, and approvals still guard it.' : '☠️ The attacker can write payments through an agent that should never touch them. That is lateral movement.') : '✅ Payments are out of reach. A stolen intake agent can only read claims.'].join('\n');
  },
  'state_tiers.py': (argv, w) => {
    const acct = w.res.find((r) => r.type === 'cosmos' && (r.props.dbs?.agents?.containers?.['team-state']));
    if (!acct) throw new SimError(`azure.cosmos.exceptions.CosmosResourceNotFoundError: container 'team-state' in database 'agents' was not found. Create a Cosmos DB account, the database agents and the container team-state first.`, 'Python');
    const pk = acct.props.dbs.agents.containers['team-state'].pk as string;
    const tenant = flag(argv, '--tenant');
    const lines = [`Account ${acct.name} · database agents · container team-state`, `partition key: ${pk}`];
    if (pk !== '/tenantId') lines.push('⚠️ The partition key is not /tenantId, so queries cannot be scoped to one tenant. Recreate the container (a partition key can\'t be changed).');
    const scoped = argv.includes('--query') ? false : !!tenant;
    if (argv.includes('--query') || tenant) {
      if (tenant) lines.push(`Query for tenant ${tenant}: 14 items from one partition. ✅ Isolated by key.`);
      else lines.push('Query with no tenant key: ⛔ refused by policy. A cross-partition read could return another tenant\'s cases.');
    }
    lines.push('', 'Tiers: session state → fast cache with a short TTL · shared team state → this container · long-term semantic memory → search index with retention');
    w.emit('mas.arch.state', { account: acct.name, pk, tenantKey: pk === '/tenantId', query: argv.includes('--query') ? 'unscoped' : tenant ? 'scoped' : 'none', scoped });
    return lines.join('\n');
  },
  'compute_picker.py': (_argv, w) => {
    const app = w.res.find((r) => r.type === 'containerapp' && r.name === 'ca-orchestrator');
    const min = app ? Number(app.props.min) : -1;
    const max = app ? Number(app.props.max) : -1;
    const lines = ['Workload            Good host                       Why'];
    lines.push('orchestrator        Container Apps (min 1 replica)  long-running, keeps run state warm, scales on load', 'MCP tool (events)   Azure Functions                 short, event-driven, scales to zero, billed per run', 'hosted agent        Foundry Agent Service           managed hosting, identity and tracing built in', 'custom platform     AKS                             only when you need Kubernetes control');
    if (!app) lines.push('', '⚠️ No container app named ca-orchestrator in this subscription yet.');
    else lines.push('', `ca-orchestrator: min replicas ${min}, max ${max} ${min >= 1 ? '✅ stays warm' : '⚠️ scales to zero: the first request after idle pays a cold start'}`);
    w.emit('mas.arch.compute', { found: !!app, min, max, ok: min >= 1 && max >= min });
    return lines.join('\n');
  },
  'trace_story.py': (argv, w) => {
    const correlated = !argv.includes('--no-correlation');
    const lines = correlated
      ? ['operation_Id 8f3c  orchestrator            invoke_agent adjuster-agent   1.8 s', 'operation_Id 8f3c  claims-mcp (Functions)  execute_tool get_claim         0.3 s', 'operation_Id 8f3c  payments-api            POST /payments (approved)      0.4 s', '✅ One ID joins all three services into one trace.']
      : ['operation_Id ora-17  orchestrator            invoke_agent adjuster-agent   1.8 s', 'operation_Id cla-52  claims-mcp (Functions)  execute_tool get_claim         0.3 s', 'operation_Id pay-08  payments-api            POST /payments (approved)      0.4 s', '⚠️ Three different IDs: you can\'t tell these belong to one request.'];
    if (argv.includes('--why')) lines.push('', 'Reasoning-path log (structured):', '{"event":"decision","agent":"payout-agent","tool":"issue_refund","inputs":{"amount_inr":1200},"rule":"amount under 5000 limit","approved_by":"j.rao","trace":"8f3c"}');
    if (argv.includes('--replay')) lines.push('', 'Replay: captured inputs and tool results for trace 8f3c re-run against prompt v5. Step 3 changed: "estimate" now cites the policy page.');
    w.emit('mas.arch.trace', { correlated, why: argv.includes('--why'), replay: argv.includes('--replay') });
    return lines.join('\n');
  },
  'drift_watch.py': (argv, w) => {
    const rem = argv.includes('--remediate');
    const lines = ['day   1    2    3    4    5    6    7', 'score 4.4  4.5  4.4  4.3  4.0  3.7  3.6   (alert below 4.0)', '🔔 DRIFT: the score has been under 4.0 for 3 days, starting right after prompt v4 shipped.'];
    if (rem) lines.push('↩️ Remediation: endpoint moved back to agent version v3 and a ticket opened for the prompt owner.');
    else lines.push('No remediation ran. Add --remediate to roll back automatically.');
    w.emit('mas.arch.drift', { drift: true, remediated: rem });
    return lines.join('\n');
  },
  'repo_audit.py': (argv, w) => {
    const repo = (flag(argv, '--repo') ?? 'after').toLowerCase();
    if (!['before', 'after'].includes(repo)) throw new SimError(`ValueError: --repo must be before or after.`, 'Python');
    const after = repo === 'after';
    const paths: [string, string][] = [['.devcontainer/devcontainer.json', 'same Python, tools and extensions for everyone'], ['.vscode/extensions.json', 'recommended editor extensions'], ['requirements.lock', 'pinned dependency versions'], ['AGENTS.md', 'rules for AI coding assistants']];
    const missing = after ? 0 : paths.length;
    w.emit('mas.arch.repo', { repo, missing, passed: missing === 0 });
    return [`Auditing the ${repo} repo`, ...paths.map(([p, why]) => `${after ? 'ok     ' : 'missing'} ${p.padEnd(34)} ${why}`), missing ? `\n${missing} things missing: every new developer sets up by hand.` : '\n✅ Setup is repeatable.'].join('\n');
  },
};

/* ------------------------------------------------------------------ */
/* shell: cat and python                                               */
/* ------------------------------------------------------------------ */
export function shell(tokens: string[], w: World): AdminOut | null {
  const c = tokens[0]?.toLowerCase();
  const rest = tokens.slice(1);
  if (c === 'cat' && rest[0] && (SCRIPTS[rest[0]] || FILES[rest[0]])) {
    w.emit('py.view', { file: rest[0] });
    return { out: SCRIPTS[rest[0]] ?? FILES[rest[0]] };
  }
  if ((c === 'python' || c === 'python3') && rest[0] && SCRIPTS[rest[0]]) return python(rest[0], rest.slice(1), w);
  return null;
}

function python(file: string, argv: string[], w: World): AdminOut {
  const emit = (ok: boolean, extra: Record<string, any> = {}) => w.emit('py.run', { file, ok, args: argv, ...extra });
  try {
    const out = RUN[file](argv, w);
    emit(true);
    return { out };
  } catch (e) {
    if (e instanceof SimError) {
      emit(false, { error: e.message.split('\n')[0] });
      return { error: `Traceback (most recent call last):\n  File "/home/learner/${file}", line 12, in <module>\n${e.message}` };
    }
    throw e;
  }
}

export const COMPLETIONS: string[] = [
  'az identity create', 'az identity list', 'az identity show',
  ...Object.keys(SCRIPTS).map((s) => `python ${s}`), ...Object.keys(SCRIPTS).map((s) => `cat ${s}`), ...Object.keys(FILES).map((s) => `cat ${s}`),
];
void line;
