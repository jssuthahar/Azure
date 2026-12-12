import type { SceneSpec } from '@msdevbuild/config/scenes';

/**
 * AI-500: one stick-figure scene per lesson, shown under "Explain it like I'm
 * 10". These use the shared templates (scenes/templates.js in
 * @msdevbuild/config) filled with each lesson's own words, so no new scene
 * file is needed. Keep labels to 1–4 words.
 */
const AR = 'ai-500/architect-multi-agent-solutions/';
const DV = 'ai-500/develop-multi-agent-solutions/';
const EV = 'ai-500/evaluate-optimize-and-monitor/';
const SE = 'ai-500/secure-govern-and-deploy/';

export const AI500_SCENES: Record<string, SceneSpec> = {
  /* ---------------------------------------------------------- architect */
  [`${AR}decompose-goals-into-agents-and-workflows`]: { template: 'stack', data: { title: 'Refund goal', layers: ['Workflow', 'Agents', 'Subagents', 'Tools'] }, caption: 'A big goal is built from small parts: a workflow, the agents in it, their helpers, and the tools they hold.' },
  [`${AR}agent-personas-scopes-and-autonomy`]: { template: 'lever', data: { machine: 'Autonomy', from: 'Suggest only', to: 'Act alone' }, caption: 'Each agent gets a job card and an autonomy dial. Turn it up only when mistakes are cheap.' },
  [`${AR}tool-permissions-and-agent-protocols`]: { template: 'router', data: { hub: 'Orchestrator', targets: ['MCP tools', 'A2A agent', 'REST API'], tags: ['tool call', 'task', 'request'] }, caption: 'Agents talk to tools over MCP, to other agents over A2A, and each wire has its own permission.' },
  [`${AR}human-ai-experience-and-responsible-design`]: { template: 'checklist', data: { title: 'Good HAX', items: ['Say it’s AI', 'Show sources', 'Easy undo', 'Ask a person'] }, caption: 'People trust agents that say what they are, show their work, and let a human step in.' },
  [`${AR}memory-architecture-and-model-fit`]: { template: 'compare', data: { a: { title: 'Short-term', note: 'this chat' }, b: { title: 'Long-term', note: 'next week' }, pick: 'both', verdict: 'Use both tiers' }, caption: 'A sticky note for this conversation, a notebook for what to remember next week.' },
  [`${AR}integration-and-zero-trust-components`]: { template: 'gate', data: { gate: 'Per-agent ID', good: 'Refund agent', bad: 'Stolen token', target: 'Payments' }, caption: 'Zero Trust: every agent shows its own badge at every door, so one broken agent can’t wander everywhere.' },
  [`${AR}state-persistence-and-compute-components`]: { template: 'stack', data: { title: 'State tiers', layers: ['Session', 'Team state', 'Long-term memory'] }, caption: 'Keep this chat, the team’s shared notes and long-term memory in separate stores, each with its own clean-up rule.' },
  [`${AR}observability-and-monitoring-components`]: { template: 'flow', data: { steps: ['Planner', 'Researcher', 'Writer', 'Trace'], item: 'trace ID' }, caption: 'One trace ID travels with the job, so you can replay exactly what every agent did.' },
  [`${AR}agent-developer-environment-and-sdlc`]: { template: 'checklist', data: { title: 'Dev setup', items: ['Dev container', 'VS Code tools', 'Pinned packages', 'AI instructions'] }, caption: 'Every developer starts from the same box of tools, so “works on my machine” stops happening.' },

  /* ------------------------------------------------------------ develop */
  [`${DV}advanced-prompt-engineering-for-agents`]: { template: 'stack', data: { title: 'System prompt', layers: ['Role', 'Rules', 'Examples', 'Live context'] }, caption: 'A strong prompt is layered: who you are, what you must never do, worked examples, then today’s facts.' },
  [`${DV}context-aware-agents-and-fine-tuning`]: { template: 'compare', data: { a: { title: 'Better prompt', note: 'fast, cheap' }, b: { title: 'Fine-tune', note: 'data, retrain' }, pick: 'a', verdict: 'Prompt first, tune later' }, caption: 'Try better instructions and context first. Fine-tune only when lots of examples show the same gap.' },
  [`${DV}context-management-and-compaction`]: { template: 'belt', data: { items: ['turn 1', 'turn 2', 'turn 3'], code: 'compact(turn)', var: 'turn', out: 'summary of {x}' }, caption: 'Old turns get squeezed into short summaries, so the window has room for what matters now.' },
  [`${DV}multi-agent-memory-strategies`]: { template: 'store', data: { box: 'Memory store', item: 'User prefers Tamil', op: 'both' }, caption: 'Save a fact once, scoped to the right user, and any agent on the team can read it back later.' },
  [`${DV}multi-agent-rag-architecture`]: { template: 'flow', data: { steps: ['Chunk', 'Embed', 'Search', 'Rerank'], item: 'policy.pdf' }, caption: 'Cut documents into good pieces, turn them into vectors, search, then keep only the best matches.' },
  [`${DV}knowledge-integration-for-agent-teams`]: { template: 'router', data: { hub: 'Knowledge', targets: ['AI Search', 'MCP source', 'SharePoint'], tags: ['policy', 'stock', 'contract'] }, caption: 'One knowledge layer sends each question to the right source and gives every agent the same answer.' },
  [`${DV}multi-agent-orchestration-patterns`]: { template: 'flow', data: { steps: ['Triage', 'Policy', 'Refunds'], item: 'order 1042' }, caption: 'Sequential is a relay race: each agent finishes, then passes the baton to the next.' },
  [`${DV}human-in-the-loop-approvals-and-overrides`]: { template: 'gate', data: { gate: 'Manager OK', good: 'Refund $40', bad: 'Refund $9,000', target: 'Payment' }, caption: 'Small refunds go straight through. Big ones wait at the gate until a person says yes.' },
  [`${DV}prompt-semantic-and-response-caching`]: { template: 'store', data: { box: 'Cache', item: 'Return policy answer', op: 'both' }, caption: 'Asked the same thing again? Answer from the cache instead of paying the model twice.' },
  [`${DV}agent-spawning-batching-and-concurrency`]: { template: 'lever', data: { machine: 'Max workers', from: '50 agents', to: '5 agents' }, caption: 'Spawning helpers is easy. A limit stops a runaway loop from starting fifty of them at once.' },
  [`${DV}function-calling-and-dynamic-tool-use`]: { template: 'router', data: { hub: 'Agent', targets: ['get_order', 'refund', 'search'], tags: ['order?', 'money', 'facts'] }, caption: 'The model picks a tool by its description and fills in the arguments. Your code runs it.' },
  [`${DV}build-mcp-servers-and-clients`]: { template: 'router', data: { hub: 'MCP client', targets: ['Functions', 'Logic Apps', 'API Mgmt'], tags: ['code', 'workflow', 'API'] }, caption: 'One plug, many sockets: an MCP client can use tools from any MCP server, wherever it’s hosted.' },
  [`${DV}tool-errors-fallbacks-and-validation`]: { template: 'gate', data: { gate: 'Validator', good: 'Valid JSON', bad: 'Empty result', target: 'Agent' }, caption: 'Check what a tool sends back before the agent trusts it. If it failed, retry or use the backup.' },
  [`${DV}agent2agent-and-mcp-integration`]: { template: 'compare', data: { a: { title: 'MCP', note: 'agent to tool' }, b: { title: 'A2A', note: 'agent to agent' }, pick: 'both', verdict: 'Different jobs' }, caption: 'MCP hands an agent a tool. A2A lets it ask another team’s whole agent for help.' },
  [`${DV}agent-framework-langchain-and-langgraph`]: { template: 'flow', data: { steps: ['Start', 'Plan', 'Act', 'Check'], item: 'state' }, caption: 'A framework turns the team into a graph: boxes do the work, arrows say who goes next.' },
  [`${DV}hugging-face-transformers-for-agents`]: { template: 'router', data: { hub: 'Orchestrator', targets: ['Big LLM', 'HF classifier', 'HF NER'], tags: ['reason', 'label', 'names'] }, caption: 'Small open models from Hugging Face can do one narrow job fast, next to the big model.' },
  [`${DV}agent-middleware-logging-auth-and-errors`]: { template: 'flow', data: { steps: ['Log', 'Authorize', 'Run tool', 'Catch errors'], item: 'tool call' }, caption: 'Middleware wraps every call the same way: write it down, check permission, run, catch problems.' },

  /* ------------------------------------------------ evaluate and monitor */
  [`${EV}human-review-of-agents-in-foundry`]: { template: 'checklist', data: { title: 'Reviewer', items: ['Correct?', 'Grounded?', 'Safe?', 'Helpful?'] }, caption: 'People score a sample of answers against the same rubric, so the team agrees what “good” means.' },
  [`${EV}evaluate-memory-knowledge-tools-and-prompts`]: { template: 'checklist', data: { title: 'Evaluate', items: ['Memory', 'Knowledge', 'Tool calls', 'Prompts'] }, caption: 'Test each part on its own. A good final answer can hide a wrong tool call.' },
  [`${EV}task-duration-parallelism-and-rate-limits`]: { template: 'compare', data: { a: { title: 'One by one', note: '9 s' }, b: { title: 'In parallel', note: '4 s' }, pick: 'b', verdict: 'Parallel, under the limit' }, caption: 'Run independent steps at the same time, but stay under the rate limit or you’ll wait for 429s.' },
  [`${EV}diagnose-context-window-issues`]: { template: 'belt', data: { items: ['name', 'order', 'address'], code: 'window.drop(oldest)', var: 'fact', out: 'forgot {x}' }, caption: 'When the window slides, the oldest facts fall off the end. That’s why the agent “forgets”.' },
  [`${EV}llm-as-a-judge-and-continuous-improvement`]: { template: 'flow', data: { steps: ['Answer', 'Judge', 'Fix prompt', 'Retest'], item: 'answer' }, caption: 'A judge model scores answers, you fix what scored low, and test again. Round and round.' },
  [`${EV}reliability-monitoring-drift-and-remediation`]: { template: 'gate', data: { gate: 'Drift alert', good: 'Score 4.6', bad: 'Score 3.1', target: 'Production' }, caption: 'When quality slips below the line, an alert fires and the fix starts before users notice.' },
  [`${EV}availability-performance-and-sla-monitoring`]: { template: 'checklist', data: { title: 'SLA board', items: ['Up 99.9%', 'p95 < 3 s', 'Errors < 1%'] }, caption: 'The promise to customers is a few numbers. Watch them all the time.' },
  [`${EV}token-usage-limits-and-loop-controls`]: { template: 'lever', data: { machine: 'Max turns', from: 'Unlimited', to: '8 turns' }, caption: 'Two agents can argue forever. A turn limit and a token cap stop the loop and the bill.' },
  [`${EV}cost-quotas-allocations-and-chargebacks`]: { template: 'router', data: { hub: 'Token bill', targets: ['Sales team', 'Support', 'HR'], tags: ['$', '$', '$'] }, caption: 'Tag every call with its team, then send each team its own share of the bill.' },
  [`${EV}tracing-multi-agent-runs-in-foundry`]: { template: 'flow', data: { steps: ['User', 'Planner', 'Tool', 'Writer'], item: 'trace ID' }, caption: 'Every step stamps the same trace ID, so Foundry can line them up and show the slow one.' },

  /* --------------------------------------------- secure, govern, deploy */
  [`${SE}agent-identity-network-and-rbac`]: { template: 'gate', data: { gate: 'RBAC role', good: 'Reader agent', bad: 'Delete request', target: 'Database' }, caption: 'Each agent has its own identity and only the role it needs. Nothing more.' },
  [`${SE}authentication-flows-obo-and-oauth`]: { template: 'compare', data: { a: { title: 'On-behalf-of', note: 'as the user' }, b: { title: 'Managed identity', note: 'as the app' }, pick: 'both', verdict: 'Depends whose data' }, caption: 'Reading the user’s own mail? Act on their behalf. Reading shared settings? Use the app’s identity.' },
  [`${SE}key-vault-secrets-for-agents`]: { template: 'store', data: { box: 'Key Vault', item: 'Partner API key', op: 'both' }, caption: 'Secrets live in the vault, not in code. Agents fetch them with their identity, and keys rotate.' },
  [`${SE}shift-left-security-and-ai-red-teaming`]: { template: 'gate', data: { gate: 'Red team', good: 'Safe build', bad: 'Jailbreak found', target: 'Release' }, caption: 'Attack your own agents before launch. Whatever breaks gets fixed before customers see it.' },
  [`${SE}multi-intervention-guardrails`]: { template: 'flow', data: { steps: ['User input', 'Tool call', 'Tool reply', 'Output'], item: 'message' }, caption: 'Guards stand at four doors: what comes in, what goes to tools, what tools send back, what goes out.' },
  [`${SE}custom-guardrails-and-guardrail-testing`]: { template: 'gate', data: { gate: 'Custom rule', good: 'General advice', bad: 'Stock tip', target: 'Customer' }, caption: 'Your own rule for your own business, tested with made-up tricky questions before it goes live.' },
  [`${SE}release-strategies-dtap-blue-green-canary`]: { template: 'lever', data: { machine: 'Canary', from: '5% traffic', to: '100% traffic' }, caption: 'Send a few users to the new version first. If scores hold, turn it up. If not, roll back.' },
  [`${SE}testing-strategy-for-agent-systems`]: { template: 'stack', data: { title: 'Test pyramid', layers: ['Evaluations', 'Integration', 'Regression', 'Unit'] }, caption: 'Lots of quick unit tests at the bottom, fewer slow ones above, and evaluations at the top.' },
  [`${SE}cicd-and-infrastructure-as-code-for-agents`]: { template: 'flow', data: { steps: ['Commit', 'Test', 'Eval gate', 'Deploy Bicep'], item: 'agent v3' }, caption: 'Every change rides the same belt: test it, score it, then deploy the agent and its infrastructure together.' },
};
