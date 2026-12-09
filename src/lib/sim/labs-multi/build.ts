/**
 * AI-500 "build" practice labs. Ids start mas-. Every task is checked from
 * simulator events, and every `cli` hint completes its task when run as
 * written, in order, in a fresh simulator (scripts/qa/lab-check.ts). The
 * commands live in src/lib/sim/multiagent/build.ts (small Python apps that
 * simulate one idea each; no Azure resources and no model calls).
 */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const viewed = (s: Sim, file: string) => ev(s, 'py.view', (d) => d.file === file);

export const LABS: Lab[] = [
  /* ------------------------------------------------ prompts, context-aware, fine-tuning */
  {
    id: 'mas-build-prompts-tuning', title: 'Harden a team prompt, add context signals, decide on fine-tuning', icon: '📝', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Contoso\'s refund agent feeds three other agents, so its answers must keep one shape and ignore planted instructions. Test three prompt versions, let the agent react to channel and tier, then decide whether fine-tuning is justified.',
    learn: ['Examples, schema and defensive rules in a prompt', 'Dynamic context injection', 'Context-aware behaviour from signals', 'When fine-tuning is the right lever'],
    topics: ['advanced-prompt-engineering-for-agents', 'context-aware-agents-and-fine-tuning'],
    tasks: [
      { text: 'Read **prompt_lab.py** to see the three prompt versions.', cli: 'cat prompt_lab.py', check: (s) => viewed(s, 'prompt_lab.py') },
      { text: 'Test the one-line prompt, **v1**. Note the free-text answers and the planted instruction it follows.', cli: 'python prompt_lab.py --version v1', check: (s) => ev(s, 'mas.build.prompt', (d) => d.version === 'v1' && d.valid < 3 && !d.resisted) },
      { text: 'Test **v3** with **--inject** so the order facts are filled in at run time.', cli: 'python prompt_lab.py --version v3 --inject', check: (s) => ev(s, 'mas.build.prompt', (d) => d.version === 'v3' && d.inject && d.valid === 3 && d.resisted) },
      { text: 'Run **context_aware.py** for a **gold** customer on a **voice** call after **3** delays.', cli: 'python context_aware.py --channel voice --tier gold --delays 3', check: (s) => ev(s, 'mas.build.aware', (d) => d.channel === 'voice' && d.tier === 'gold' && d.escalated) },
      { text: 'Ask **tune_plan.py** about fine-tuning with only **20** examples and nothing else tried. Read the advice.', cli: 'python tune_plan.py --goal style --examples 20 --tried none', check: (s) => ev(s, 'mas.build.tune', (d) => d.decision === 'not-yet') },
      { text: 'Ask again with **300** examples after trying **prompt, examples and rag**.', cli: 'python tune_plan.py --goal style --examples 300 --tried prompt,examples,rag', check: (s) => ev(s, 'mas.build.tune', (d) => d.decision === 'tune' && d.examples === 300) },
    ],
    wrap: 'A prompt for a team is a versioned template: a role, rules, examples, an output schema, placeholders that code fills at run time and a defensive rule that treats outside text as data. Signals such as channel, tier and history make an agent context-aware. Fine-tuning comes last: try a better prompt, examples and retrieval first, tune for style or format (not fresh facts) with a few hundred curated examples, and retrain when evaluations drop.',
  },

  /* ------------------------------------------------ context and memory */
  {
    id: 'mas-build-context-memory', title: 'Keep the order number: compaction and scoped memory', icon: '🧠', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'A support agent forgets the order number after thirty turns, and another tenant\'s agent must never read a customer\'s memory. Compare three context strategies, then store, share, scope and delete memory.',
    learn: ['Sliding window versus compaction versus retrieval', 'Pinning entities that must survive', 'Long-term memory with a retention period', 'Tenant scope, shared team state and deletion'],
    topics: ['context-management-and-compaction', 'multi-agent-memory-strategies'],
    tasks: [
      { text: 'Run **ctx_compact.py** with a plain **sliding** window and see what the agent forgets.', cli: 'python ctx_compact.py --strategy sliding', check: (s) => ev(s, 'mas.build.context', (d) => d.strategy === 'sliding' && !d.recalled) },
      { text: 'Try **summarize** and **pin** `order_id` so the exact number survives compaction.', cli: 'python ctx_compact.py --strategy summarize --pin order_id', check: (s) => ev(s, 'mas.build.context', (d) => d.strategy === 'summarize' && d.recalled) },
      { text: 'Try **retrieve**, which injects only the relevant notes.', cli: 'python ctx_compact.py --strategy retrieve', check: (s) => ev(s, 'mas.build.context', (d) => d.strategy === 'retrieve' && d.recalled && d.after < 3000) },
      { text: 'Write a long-term memory for **priya** in **tenant-a** that expires in **90** days.', cli: 'python memory_tiers.py --op write --tenant tenant-a --user priya --text "prefers WhatsApp" --ttl 90', check: (s) => ev(s, 'mas.build.memory', (d) => d.op === 'write' && d.ok && d.ttl === 90) },
      { text: 'Recall it **as tenant-b** and read the refusal.', cli: 'python memory_tiers.py --op recall --tenant tenant-a --user priya --as tenant-b', check: (s) => ev(s, 'mas.build.memory', (d) => d.op === 'recall' && d.denied) },
      { text: 'Recall it from the right tenant.', cli: 'python memory_tiers.py --op recall --tenant tenant-a --user priya', check: (s) => ev(s, 'mas.build.memory', (d) => d.op === 'recall' && d.ok && d.items > 0) },
      { text: 'Write a fact to the **shared team state** so other agents can read it.', cli: 'python memory_tiers.py --op share --text "case 88 refund approved"', check: (s) => ev(s, 'mas.build.memory', (d) => d.op === 'share' && d.ok) },
      { text: 'Honour a deletion request: **delete** Priya\'s memory.', cli: 'python memory_tiers.py --op delete --tenant tenant-a --user priya', check: (s) => ev(s, 'mas.build.memory', (d) => d.op === 'delete' && d.deleted) },
    ],
    wrap: 'Context accumulates until it hits the budget. Dropping the oldest turns loses facts, so compact with a summary and pin the entities that must stay exact, or keep old material in a store and retrieve only what matches. Memory has tiers: a session, long-term memory per user and shared team state. Scope every tier by tenant and user, give it a retention period, and delete on request.',
  },

  /* ------------------------------------------------ RAG and knowledge */
  {
    id: 'mas-build-rag-knowledge', title: 'Tune chunking, then route questions to the right knowledge source', icon: '📚', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Three agents share one policy index, and answers are hit and miss. Try tiny, huge and sensible chunks, add a reranker, then route four different questions to the source that can really answer them.',
    learn: ['Chunk size and overlap', 'Retrieval precision and reranking', 'Semantic search, exact match and live MCP tools', 'Saying "I don\'t know" when no source fits'],
    topics: ['multi-agent-rag-architecture', 'knowledge-integration-for-agent-teams'],
    tasks: [
      { text: 'Chunk at only **40** tokens with no overlap and read the precision.', cli: 'python rag_chunk.py --size 40 --overlap 0', check: (s) => ev(s, 'mas.build.rag', (d) => d.size === 40 && d.precision <= 50) },
      { text: 'Chunk at **3000** tokens with no overlap and compare.', cli: 'python rag_chunk.py --size 3000 --overlap 0', check: (s) => ev(s, 'mas.build.rag', (d) => d.size === 3000 && d.precision <= 65) },
      { text: 'Use **500** tokens with **50** overlap.', cli: 'python rag_chunk.py --size 500 --overlap 50', check: (s) => ev(s, 'mas.build.rag', (d) => d.size === 500 && d.overlap === 50 && d.precision >= 80) },
      { text: 'Keep that and add the **--rerank** step (retrieve wide, keep the best).', cli: 'python rag_chunk.py --size 500 --overlap 50 --rerank', check: (s) => ev(s, 'mas.build.rag', (d) => d.rerank && d.precision >= 90) },
      { text: 'Route a **policy** question.', cli: 'python knowledge_router.py --question "Can I return opened skincare?"', check: (s) => ev(s, 'mas.build.knowledge', (d) => d.source === 'search') },
      { text: 'Route a **live stock** question.', cli: 'python knowledge_router.py --question "Is the 750 W mixer in stock in Pune?"', check: (s) => ev(s, 'mas.build.knowledge', (d) => d.source === 'mcp') },
      { text: 'Route a **part number** lookup.', cli: 'python knowledge_router.py --question "Specs for SKU MX-750-SS?"', check: (s) => ev(s, 'mas.build.knowledge', (d) => d.source === 'keyword') },
      { text: 'Ask something no source covers and read the honest answer.', cli: 'python knowledge_router.py --question "What is our travel-expense limit?"', check: (s) => ev(s, 'mas.build.knowledge', (d) => d.source === 'none') },
    ],
    wrap: 'RAG quality comes from chunking, embeddings and precision. About 500 tokens with a small overlap keeps rules whole, tiny chunks lose meaning and huge chunks add noise. Retrieve a wider set and rerank to send the agents only the best few. Beyond the index, route each question to the source that fits: semantic search for meaning, exact match for identifiers, a live MCP tool for changing data, and an honest "I don\'t know" when nothing fits.',
  },

  /* ------------------------------------------------ orchestration patterns */
  {
    id: 'mas-build-orchestration-patterns', title: 'Run one refund through all five orchestration patterns', icon: '🧭', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Contoso\'s refund team has triage, policy, fraud and refunds agents. Run the same task under each orchestration pattern and compare who decides the next step, how many agents run and how long it takes.',
    learn: ['Sequential and parallel', 'Hub-and-spoke', 'Peer-to-peer', 'Orchestrator-subagent'],
    topics: ['multi-agent-orchestration-patterns'],
    tasks: [
      { text: 'Read **run_team.py** to see how the agents and builders are defined.', cli: 'cat run_team.py', check: (s) => viewed(s, 'run_team.py') },
      { text: 'Run the team **sequentially**.', cli: 'python run_team.py --pattern sequential --task "refund order 1042"', check: (s) => ev(s, 'mas.build.team', (d) => d.pattern === 'sequential' && d.seconds === 4.2) },
      { text: 'Run it again in **parallel** and compare the time.', cli: 'python run_team.py --pattern parallel --task "refund order 1042"', check: (s) => ev(s, 'mas.build.team', (d) => d.pattern === 'parallel' && d.seconds === 2.6) },
      { text: 'Try **hub-and-spoke**, where one agent talks to every other.', cli: 'python run_team.py --pattern hub-and-spoke --task "refund order 1042"', check: (s) => ev(s, 'mas.build.team', (d) => d.pattern === 'hub-and-spoke') },
      { text: 'Try **peer-to-peer**, where policy and fraud talk directly.', cli: 'python run_team.py --pattern peer-to-peer --task "refund order 1042"', check: (s) => ev(s, 'mas.build.team', (d) => d.pattern === 'peer-to-peer') },
      { text: 'Finish with **orchestrator-subagent**.', cli: 'python run_team.py --pattern orchestrator-subagent --task "refund order 1042"', check: (s) => ev(s, 'mas.build.team', (d) => d.pattern === 'orchestrator-subagent') },
    ],
    wrap: 'The five patterns differ in who decides the next step. Sequential is a fixed line and parallel fans out independent work, so total time is about the slowest branch. Hub-and-spoke routes everything through one agent, which is easy to govern but a bottleneck. Peer-to-peer lets agents talk directly and needs a round limit. Orchestrator-subagent has a lead agent plan and spawn subagents, which needs a depth limit.',
  },

  /* ------------------------------------------------ human in the loop */
  {
    id: 'mas-build-approvals', title: 'Approve, reject, time out and hard-block a refund', icon: '🧑‍⚖️', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'The refund agent can move money, so a person must approve it. Request a refund, then walk through the four endings: approved, rejected with a reason, timed out and blocked by a hard limit.',
    learn: ['Approval-required tools', 'Rejections that carry a reason', 'Escalating instead of auto-approving', 'Hard limits in code'],
    topics: ['human-in-the-loop-approvals-and-overrides'],
    tasks: [
      { text: 'Read **approval_gate.py**.', cli: 'cat approval_gate.py', check: (s) => viewed(s, 'approval_gate.py') },
      { text: 'Request a refund of **1200**. The run should pause.', cli: 'python approval_gate.py --amount 1200', check: (s) => ev(s, 'mas.build.approval', (d) => d.status === 'pending' && d.amount === 1200) },
      { text: '**Approve** it.', cli: 'python approval_gate.py --decide approve --id apr-1', check: (s) => ev(s, 'mas.build.approval', (d) => d.status === 'approved') },
      { text: 'Request **800**, then **reject** it with a reason.', cli: 'python approval_gate.py --amount 800 && python approval_gate.py --decide reject --reason "order already refunded"', check: (s) => ev(s, 'mas.build.approval', (d) => d.status === 'rejected' && !!d.reason) },
      { text: 'Request **900**, then let it **time out** and escalate.', cli: 'python approval_gate.py --amount 900 && python approval_gate.py --timeout', check: (s) => ev(s, 'mas.build.approval', (d) => d.status === 'escalated') },
      { text: 'Request **45000** and see the hard limit stop it.', cli: 'python approval_gate.py --amount 45000', check: (s) => ev(s, 'mas.build.approval', (d) => d.status === 'blocked') },
    ],
    wrap: 'Reads can run freely; writes that move money need a person. An approval-required tool pauses the run with the exact arguments and resumes after a decision, which belongs in the trace. A rejection should carry a reason, a request nobody answers should escalate and never approve itself, and a hard limit in code stops what no one should approve at all.',
  },

  /* ------------------------------------------------ caching */
  {
    id: 'mas-build-caching', title: 'Prompt, semantic and response caching', icon: '⚡', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'The support bot answers the same questions all day. Try each cache layer, see what it saves, and find out why a price must never sit in a long-lived cache.',
    learn: ['Prompt caching of a fixed prefix', 'Semantic cache hits on reworded questions', 'Response cache on an exact repeat', 'Bypassing the cache for live data'],
    topics: ['prompt-semantic-and-response-caching'],
    tasks: [
      { text: 'Read **cache_lab.py**.', cli: 'cat cache_lab.py', check: (s) => viewed(s, 'cache_lab.py') },
      { text: 'Call the **prompt** layer twice with the same long prefix. The second call should reuse it.', cli: 'python cache_lab.py --layer prompt --question "Where is order 1042?" && python cache_lab.py --layer prompt --question "Where is order 2210?"', check: (s) => ev(s, 'mas.build.cache', (d) => d.layer === 'prompt' && d.hit && d.cachedTokens > 0) },
      { text: 'Ask a question through the **semantic** cache (a miss, then stored).', cli: 'python cache_lab.py --layer semantic --question "How do I return a kettle?"', check: (s) => ev(s, 'mas.build.cache', (d) => d.layer === 'semantic' && !d.hit) },
      { text: 'Reword it. The semantic cache should **hit** with no model call.', cli: 'python cache_lab.py --layer semantic --question "How do I send back a kettle?"', check: (s) => ev(s, 'mas.build.cache', (d) => d.layer === 'semantic' && d.hit && d.modelCalls === 0) },
      { text: 'Use the **response** cache twice with the identical request.', cli: 'python cache_lab.py --layer response --question "What are your store hours?" && python cache_lab.py --layer response --question "What are your store hours?"', check: (s) => ev(s, 'mas.build.cache', (d) => d.layer === 'response' && d.hit) },
      { text: 'Ask for a price with **--live** and see the cache bypassed.', cli: 'python cache_lab.py --layer response --question "Price of the 750 W mixer?" --live', check: (s) => ev(s, 'mas.build.cache', (d) => d.bypass) },
    ],
    wrap: 'Prompt caching reuses an identical prompt prefix, so put fixed instructions first and the changing question last; the model still runs. A semantic cache returns a saved answer when a new question means the same thing, and its similarity threshold trades hit rate against wrong answers. A response cache returns a stored answer for an exact repeat. Live facts such as prices and stock should bypass long-lived caches.',
  },

  /* ------------------------------------------------ spawning */
  {
    id: 'mas-build-spawning', title: 'Cap agent concurrency, batch the job and stop a runaway', icon: '🚦', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'An orchestrator reviews 40 documents by spawning workers. Spawn them all at once, then cap concurrency, send the overnight version as a batch, and stop a worker that keeps spawning workers.',
    learn: ['Why more agents can mean a slower job', 'A concurrency cap that fits the quota', 'Batch for work nobody waits on', 'A maximum spawn depth'],
    topics: ['agent-spawning-batching-and-concurrency'],
    tasks: [
      { text: 'Read **spawn_lab.py**.', cli: 'cat spawn_lab.py', check: (s) => viewed(s, 'spawn_lab.py') },
      { text: 'Spawn **40** agents at once and read the throttling.', cli: 'python spawn_lab.py --docs 40 --max-agents 40', check: (s) => ev(s, 'mas.build.spawn', (d) => d.maxAgents === 40 && d.throttled) },
      { text: 'Cap it at **4** at a time.', cli: 'python spawn_lab.py --docs 40 --max-agents 4', check: (s) => ev(s, 'mas.build.spawn', (d) => d.maxAgents === 4 && d.retries === 0) },
      { text: 'Send the same job as an overnight **batch**.', cli: 'python spawn_lab.py --docs 40 --mode batch', check: (s) => ev(s, 'mas.build.spawn', (d) => d.mode === 'batch') },
      { text: 'Let a worker spawn workers, but set **--max-depth 2**.', cli: 'python spawn_lab.py --docs 40 --max-agents 4 --recurse --max-depth 2', check: (s) => ev(s, 'mas.build.spawn', (d) => d.recurse && d.depthBlocked) },
    ],
    wrap: 'Agents share one rate limit, so spawning more of them than the quota supports causes 429 errors and retries, and the job gets slower. Cap concurrency near what the quota allows, queue the rest, and send work nobody is waiting for as a batch. Because agents can start agents, also set a maximum depth and a total cap so one confused worker can\'t start a chain.',
  },
];
