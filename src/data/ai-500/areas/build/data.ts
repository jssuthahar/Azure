/**
 * AI-500 build area: problem cards, exam-format items, games, comparisons and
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
  'advanced-prompt-engineering-for-agents': ps('The refund agent answers in free text, so the next agent can\'t parse it, and one customer message talked it into ignoring its rules.', 'Treat the prompt as a versioned template with examples, a schema, run-time context and defensive rules.', 'Prompt templates and prompt lifecycle management', [['🧩', 'Output shape changes every run', 'Examples and a strict output schema'], ['💉', 'Stale or missing facts', 'Placeholders filled with dynamic context'], ['🛡️', '"Ignore your rules" in a message', 'A defensive guideline: outside text is data']]),
  'context-aware-agents-and-fine-tuning': ps('Every customer gets the same reply, and the team wants to fine-tune before trying anything else.', 'Pass signals so the agent adapts, and fine-tune only when cheaper levers fail.', 'Context signals and a fine-tuning strategy', [['📡', 'Same reply on voice and chat', 'Channel and tier signals'], ['🧪', 'Tuning on 20 messy examples', 'A few hundred curated, reviewed examples'], ['🔁', 'Retraining on a fixed date', 'Retrain when evaluation scores drop']]),
  'context-management-and-compaction': ps('After thirty turns the agent forgets the order number and the window is nearly full.', 'Compact old turns, pin the entities that matter and retrieve the rest on demand.', 'Context management with compaction', [['✂️', 'Sliding window forgets early facts', 'Summarise and pin entities'], ['📈', 'Window fills with tool output', 'Trim or store large results'], ['🔎', 'Everything injected every turn', 'Retrieve only what is relevant']]),
  'multi-agent-memory-strategies': ps('The agent forgets the customer every visit, and nobody can say who is allowed to read what it remembers.', 'Use memory tiers scoped by tenant and user, with retention and deletion.', 'Session, long-term and team memory', [['⏱️', 'Forgets between visits', 'Long-term memory per user'], ['🤝', 'Agents can\'t share case facts', 'Shared team state'], ['🔒', 'Cross-tenant reads, no deletion', 'Scope, retention and delete-on-request']]),
  'multi-agent-rag-architecture': ps('Three agents share one index, and answers are sometimes right and sometimes a fragment of the wrong policy.', 'Tune chunking, check the embedding model, and add hybrid search and reranking.', 'Multi-agent RAG on Azure AI Search', [['✂️', 'Tiny or huge chunks', '300 to 800 tokens with a small overlap'], ['🎯', 'Right page, wrong chunk', 'Hybrid search plus reranking'], ['📏', 'No way to know it works', 'Measure retrieval precision on test questions']]),
  'knowledge-integration-for-agent-teams': ps('The sales agent quotes last night\'s stock, can\'t find a part number and invents a travel policy.', 'Give every question type a source: search, exact match, a live MCP tool, or an honest "I don\'t know".', 'Knowledge integration for agent teams', [['🔎', 'Paraphrased policy questions', 'Semantic search'], ['🏷️', 'Part numbers and ids', 'Exact-match fields in hybrid search'], ['🔌', 'Live stock and prices', 'An MCP tool, not an index']]),
  'multi-agent-orchestration-patterns': ps('The refund team works in a demo and falls apart when checks should overlap, or when two agents start looping.', 'Choose the pattern by who decides the next step and set limits.', 'Orchestration patterns in Microsoft Agent Framework', [['➡️', 'Fixed steps in order', 'Sequential'], ['🔀', 'Independent checks', 'Parallel'], ['🧭', 'Open-ended tasks with helpers', 'Orchestrator-subagent with a depth limit']]),
  'human-in-the-loop-approvals-and-overrides': ps('An agent refunded ₹45,000 from a vague message, and a pending approval sat for two days.', 'Require approval for writes, escalate on timeout and hard-limit in code.', 'Approval workflows', [['⏸️', 'Money moves unchecked', 'Approval required on the tool'], ['⏰', 'Nobody answers', 'Escalate, never auto-approve'], ['🧱', 'Amounts nobody should approve', 'A hard limit in code']]),
  'prompt-semantic-and-response-caching': ps('The bot answers the same twenty questions all day and pays for a full model call each time.', 'Add the right cache at each layer and keep live data out of it.', 'Prompt, semantic and response caching', [['📌', 'Long fixed instructions every call', 'Prompt caching of the prefix'], ['🧠', 'Same question, new wording', 'A semantic cache with a tuned threshold'], ['💲', 'A cached price goes stale', 'Short expiry or bypass for live data']]),
  'agent-spawning-batching-and-concurrency': ps('Forty agents started at once, the rate limit hit, and the job finished later than a small team would have.', 'Cap concurrency near quota, batch what can wait and limit spawn depth.', 'Concurrency limits and batching', [['💥', '429 errors from too many agents', 'A concurrency cap'], ['🌙', 'Work nobody is waiting for', 'A batch deployment'], ['🛑', 'Workers that spawn workers', 'A maximum depth and total']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'mas-xb-yn-prompts', domain: 2, objective: '2.1.1', statements: [
    { text: 'A defensive guideline can instruct an agent to treat text found in user messages and tool results as data rather than as new instructions.', answer: true },
    { text: 'Few-shot examples in a prompt make the output format less consistent across agents.', answer: false },
    { text: 'Keeping prompt versions and a fixed test set lets a team roll back a change that lowers quality.', answer: true },
  ], explanation: 'A defensive rule limits prompt injection, examples pin the format, and **versions plus a test set** make rollback safe.' },
  { kind: 'dropdown', id: 'mas-xb-dd-tune', domain: 2, objective: '2.1.3', question: 'Complete each statement about fine-tuning an agent\'s model.', parts: [
    'Before fine-tuning, a team should first try ',
    { options: ['a clearer prompt, examples and retrieval', 'a larger deployment quota', 'a second region', 'caching'], answer: 0 },
    '. Fine-tuning data should be ',
    { options: ['curated and reviewed', 'copied from raw logs without review', 'as large as possible regardless of quality', 'only the failures'], answer: 0 },
    '.',
  ], explanation: 'Cheaper levers come first. Quality of the examples matters more than quantity, and fresh facts belong in retrieval.' },
  { kind: 'match', id: 'mas-xb-match-context', domain: 2, objective: '2.2.1', question: 'Match each context-management technique to the problem it addresses.', itemsLabel: 'Techniques', items: ['Compaction with pinned entities', 'Retrieval and injection', 'Sliding window'], targets: [
    { text: 'Older turns must shrink, but the order number must stay exact', answer: 0 },
    { text: 'A large history exists, but each turn needs only a few relevant notes', answer: 1 },
    { text: 'Only the most recent turns matter and losing older detail is acceptable', answer: 2 },
  ], explanation: '**Compaction** shrinks while pinning key facts, **retrieval** injects just what matches, and a **sliding window** simply keeps the latest turns.' },
  { kind: 'yesno', id: 'mas-xb-yn-memory', domain: 2, objective: '2.2.2', statements: [
    { text: 'Long-term memory entries should be scoped by tenant and user so one tenant\'s agent can\'t read another\'s.', answer: true },
    { text: 'Agent memory needs no retention period when its content is only preferences.', answer: false },
    { text: 'A deletion request from a user should also remove that user\'s long-term memory.', answer: true },
  ], explanation: 'Scope, **retention** and **deletion** are part of the memory design, even for preferences.' },
  { kind: 'order', id: 'mas-xb-order-rag', domain: 2, objective: '2.2.3', question: 'You are building a shared index for several agents. Which four actions should you perform in sequence?', actions: ['Split the documents into chunks with a small overlap', 'Embed each chunk with an embedding model', 'Upload the chunks and vectors to the index', 'Measure retrieval precision on test questions', 'Fine-tune the chat model on the index'], answer: [0, 1, 2, 3], explanation: 'Chunk, embed, index, then **measure**. Fine-tuning the chat model isn\'t part of building the index.' },
  { kind: 'match', id: 'mas-xb-match-knowledge', domain: 2, objective: '2.2.4', question: 'Match each question to the knowledge source that suits it best.', itemsLabel: 'Sources', items: ['Semantic search over an index', 'Exact-match field', 'MCP tool for live data'], targets: [
    { text: 'Which rule covers opened skincare products?', answer: 0 },
    { text: 'Show the specification for part number MX-750-SS', answer: 1 },
    { text: 'How many units are in stock in Pune right now?', answer: 2 },
  ], explanation: 'Meaning matches suit **semantic search**, identifiers suit **exact match**, and data that changes by the minute should come from a **live tool**.' },
  { kind: 'match', id: 'mas-xb-match-patterns', domain: 2, objective: '2.4.1', question: 'Match each requirement to the orchestration pattern.', itemsLabel: 'Patterns', items: ['Sequential', 'Parallel', 'Hub-and-spoke', 'Peer-to-peer', 'Orchestrator-subagent'], targets: [
    { text: 'Policy and fraud checks are independent and must finish as fast as possible', answer: 1 },
    { text: 'One central agent must call every specialist and see every result', answer: 2 },
    { text: 'A lead agent plans the work and starts helper agents for each subtask', answer: 4 },
    { text: 'Two specialist agents negotiate directly with each other, with no coordinator', answer: 3 },
    { text: 'Each step needs the previous step\'s output, in a fixed order', answer: 0 },
  ], explanation: 'Match by **who decides the next step**: a fixed line, a fan-out, a central hub, direct peers, or a lead agent that spawns subagents.' },
  { kind: 'yesno', id: 'mas-xb-yn-hitl', domain: 2, objective: '2.4.2', statements: [
    { text: 'When nobody answers an approval request, the safe default is to escalate or expire the request.', answer: true },
    { text: 'A hard limit enforced in code removes the need to consider any approval step for amounts below the limit.', answer: false },
    { text: 'A rejection that includes a reason lets the agent give the customer an accurate explanation.', answer: true },
  ], explanation: 'Never **auto-approve** on silence. A hard limit covers only the extreme case, so smaller write actions still need approval. A **reason** makes the follow-up honest.' },
  { kind: 'dropdown', id: 'mas-xb-dd-cache', domain: 2, objective: '2.4.3', question: 'Complete each statement about caching in a multi-agent solution.', parts: [
    'To benefit from prompt caching, place the ',
    { options: ['fixed instructions at the start of the prompt', 'user question at the start of the prompt', 'tool results at the start of the prompt', 'timestamp at the start of the prompt'], answer: 0 },
    '. A cache that returns a saved answer for a reworded question is a ',
    { options: ['semantic cache', 'response cache keyed on the exact request', 'prompt cache', 'CDN cache'], answer: 0 },
    '.',
  ], explanation: 'Prompt caching works on an **identical prefix**, so fixed text goes first. A **semantic cache** compares meaning.' },
  { kind: 'order', id: 'mas-xb-order-spawn', domain: 2, objective: '2.4.4', question: 'A nightly job reviews 5,000 documents with an orchestrator and worker agents. Which four actions should you perform in sequence to scale it safely?', actions: ['Check the deployment quota and rate limits', 'Set a concurrency cap and a maximum spawn depth', 'Send the job as a batch because nobody is waiting for results', 'Monitor retries and completion time and adjust the cap', 'Remove all limits so that agents start immediately'], answer: [0, 1, 2, 3], explanation: 'Know the **limits**, set a **cap and depth**, use **batch** for work that can wait, then **measure** and tune. Removing limits causes throttling.' },
];

export const SORT: SortSet[] = [
  {
    id: 'mas-build-which-cache', title: 'Which cache or lever fits?', icon: '⚡', intro: 'Pick the technique for each requirement.', topic: 'prompt-semantic-and-response-caching',
    buckets: ['Prompt caching', 'Semantic cache', 'Response cache', 'No cache'],
    items: [
      { text: 'A 2,000-token policy block sits at the start of every call', bucket: 0, why: 'An identical prefix is what prompt caching reuses.' },
      { text: 'Put fixed instructions first and the user question last', bucket: 0, why: 'Prefix matching needs the unchanging part first.' },
      { text: '"How do I send back a kettle?" should reuse the answer to "How do I return a kettle?"', bucket: 1, why: 'Same meaning, different words.' },
      { text: 'Serve a saved answer when a new question is close enough in meaning', bucket: 1, why: 'A similarity threshold decides the hit.' },
      { text: 'The exact same request arrives from a script every hour', bucket: 2, why: 'An exact key returns the stored response.' },
      { text: 'Store store-hours answers keyed by the identical question text', bucket: 2, why: 'Exact repeats of stable answers.' },
      { text: 'Today\'s price of a product that changes hourly', bucket: 3, why: 'Live facts shouldn\'t sit in a long-lived cache.' },
      { text: 'A refund decision that depends on the customer\'s current balance', bucket: 3, why: 'The answer depends on live, per-customer state.' },
    ],
  },
  {
    id: 'mas-build-which-pattern', title: 'Which orchestration pattern?', icon: '🧭', intro: 'Match each design to the pattern that describes it.', topic: 'multi-agent-orchestration-patterns',
    buckets: ['Sequential', 'Parallel', 'Hub-and-spoke', 'Peer-to-peer', 'Orchestrator-subagent'],
    items: [
      { text: 'Draft, then review, then publish, in that order', bucket: 0, why: 'Each step uses the previous output.' },
      { text: 'Policy and fraud checks run together and are merged', bucket: 1, why: 'Independent work fans out.' },
      { text: 'A central agent calls three specialists one at a time and keeps the full picture', bucket: 2, why: 'Everything goes through the hub.' },
      { text: 'Two agents message each other directly until they agree, with a round limit', bucket: 3, why: 'No coordinator between peers.' },
      { text: 'A lead agent plans three subtasks and starts a subagent for each', bucket: 4, why: 'The lead spawns and merges.' },
      { text: 'A subagent starts its own helper, so a maximum depth is needed', bucket: 4, why: 'Spawning can nest.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Compaction', topic: 'context-management-and-compaction', clues: ['I shrink old conversation into a summary.', 'Done carelessly, I let the order number drift away.', 'Pin the entities that must stay exact, and I\'m safe to run when the window is 75% full.'] },
  { answer: 'Semantic cache', topic: 'prompt-semantic-and-response-caching', clues: ['I save answers.', 'I compare meaning, not spelling.', 'My threshold decides whether a reworded question counts as a hit.'] },
  { answer: 'Hub-and-spoke', topic: 'multi-agent-orchestration-patterns', clues: ['One agent sits in the middle.', 'The specialists around it never talk to each other.', 'Easy to govern, but I can be a bottleneck.'] },
  { answer: 'Reranker', topic: 'multi-agent-rag-architecture', clues: ['I run after the first search.', 'I reorder twenty candidates so the best three go to the agents.', 'Retrieval precision goes up and prompt tokens go down.'] },
  { answer: 'Maximum spawn depth', topic: 'agent-spawning-batching-and-concurrency', clues: ['I stop a worker from starting workers forever.', 'Without me, one confused agent can start a chain.', 'I sit beside a concurrency cap and a total agent cap.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'prompt-caching-vs-semantic-caching-vs-response-caching',
    title: 'Prompt vs Semantic vs Response Caching for Agents',
    seoTitle: 'Prompt vs Semantic vs Response Caching for Agents | AI-500',
    description: 'Compare prompt caching, semantic caching and response caching in a multi-agent solution: what each reuses, what it saves, what can go wrong and when to pick it.',
    answer: '**Prompt caching** reuses an identical prompt prefix, and the model still runs. A **semantic cache** returns a saved answer when a new question means the same thing. A **response cache** returns a stored answer for an exact repeat. Keep live data such as prices out of long-lived caches.',
    cols: ['Prompt caching', 'Semantic cache', 'Response cache'],
    rows: [
      ['What is reused', 'The identical start of the prompt', 'A saved answer for a similar question', 'A stored answer for an identical request'],
      ['Skips the model call?', 'No', 'Yes, on a hit', 'Yes, on a hit'],
      ['How a hit is decided', 'Exact prefix match', 'Similarity above a threshold', 'Exact key match'],
      ['Main risk', 'Variable text early in the prompt breaks the match', 'A wrong hit if the threshold is too low', 'Stale answers if the data changes'],
      ['Where it lives', 'The model service', 'A gateway or your code, with embeddings', 'A gateway, app or cache store'],
    ],
    pick: [['Prompt caching', 'every call starts with the same long instructions or policy'], ['Semantic cache', 'users ask the same thing in many wordings'], ['Response cache', 'the same request repeats exactly and the answer is stable']],
    examTip: '"Reword the question and still get the saved answer" = **semantic cache**. "Put the fixed text first" = **prompt caching**. "Identical request, stored response" = **response cache**.',
    sim: { mode: 'masbuild', start: 8, tour: 'mas-build-caching', intro: 'Hit each cache, then cache a price and see it go stale.' },
    lessons: ['prompt-semantic-and-response-caching'],
    faq: [['Can I use all three together?', 'Yes. A response cache and a semantic cache can sit in front, and prompt caching still helps the calls that reach the model.'], ['Where does a semantic cache fit in Azure?', 'API Management has semantic caching policies for model APIs, and you can also build one with embeddings and a vector store such as Azure Managed Redis.']],
  },
  {
    slug: 'sliding-window-vs-summarization-vs-retrieval-for-context',
    title: 'Sliding Window vs Summarisation vs Retrieval for Agent Context',
    seoTitle: 'Sliding Window vs Summarisation vs Retrieval for Context | AI-500',
    description: 'Three ways to keep an agent\'s context window under budget: a sliding window, summarisation with pinned facts, and retrieval. What each keeps, loses and costs.',
    answer: 'A **sliding window** keeps the latest turns and forgets the rest. **Summarisation** (compaction) shrinks old turns and, with **pinned entities**, keeps key facts exact. **Retrieval** stores old material and injects only what matches the current turn. Real systems often combine them.',
    cols: ['Sliding window', 'Summarisation with pins', 'Retrieval and injection'],
    rows: [
      ['What it keeps', 'The most recent turns', 'A summary plus pinned facts', 'Whatever matches this turn'],
      ['What it loses', 'Everything older', 'Detail that isn\'t pinned (summary drift)', 'Anything the search doesn\'t find'],
      ['Extra cost', 'None', 'A model call to summarise', 'A store and a search per turn'],
      ['Best for', 'Short chats', 'Long chats with a few key facts', 'Large histories or knowledge'],
      ['Typical failure', 'Amnesia about early facts', 'Summary drift', 'Vector-only recall misses exact ids'],
    ],
    pick: [['Sliding window', 'conversations are short and old detail doesn\'t matter'], ['Summarisation with pins', 'a few entities must survive a long session'], ['Retrieval', 'the history is large and each turn needs a small part']],
    examTip: '"Agent forgot the order number after many turns" points to a **sliding window**. "The summary says the wrong amount" is **summary drift**; pin the entities.',
    sim: { mode: 'masbuild', start: 2, tour: 'mas-build-context', intro: 'Drop the oldest turns, then compact and pin the order number.' },
    lessons: ['context-management-and-compaction'],
    faq: [['What should I pin?', 'Identifiers and values the task depends on, such as order id, amount, customer name and any open decision.'], ['When should compaction run?', 'Before the window is full, for example at about 75% of the budget, so there is room for the next tool result.']],
  },
  {
    slug: 'hub-and-spoke-vs-peer-to-peer-vs-orchestrator-subagent',
    title: 'Hub-and-Spoke vs Peer-to-Peer vs Orchestrator-Subagent',
    seoTitle: 'Hub-and-Spoke vs Peer-to-Peer vs Orchestrator-Subagent | AI-500',
    description: 'Three multi-agent orchestration patterns compared: who talks to whom, how control and cost behave, and which limits you need for each.',
    answer: 'In **hub-and-spoke** one central agent talks to every specialist and the specialists never talk to each other. In **peer-to-peer** agents message each other directly with no coordinator. In **orchestrator-subagent** a lead agent plans and spawns subagents, which can spawn their own. Each needs a different limit: hub capacity, round limits, or spawn depth.',
    cols: ['Hub-and-spoke', 'Peer-to-peer', 'Orchestrator-subagent'],
    rows: [
      ['Who decides the next step', 'The hub', 'The agents themselves', 'The orchestrator, then each subagent'],
      ['Specialists talk to each other?', 'No', 'Yes, directly', 'Only to their parent'],
      ['Strength', 'Easy to govern and log', 'Flexible, no single bottleneck', 'Handles open-ended, multi-step work'],
      ['Main risk', 'The hub is a bottleneck', 'Loops and hard-to-follow traces', 'Runaway spawning and cost'],
      ['Limit to set', 'Hub timeout and capacity', 'Maximum rounds', 'Maximum depth and total agents'],
    ],
    pick: [['Hub-and-spoke', 'you need one place to enforce rules and see everything'], ['Peer-to-peer', 'a few specialists must negotiate and a coordinator would add little'], ['Orchestrator-subagent', 'the subtasks aren\'t known until the lead plans them']],
    examTip: '"No central coordinator, agents message each other" = **peer-to-peer**. "A central agent calls each specialist" = **hub-and-spoke**. "A lead agent spawns subagents and merges" = **orchestrator-subagent**.',
    sim: { mode: 'masbuild', start: 6, tour: 'mas-build-patterns', intro: 'Run all five patterns on the same refund and compare the times.' },
    lessons: ['multi-agent-orchestration-patterns'],
    faq: [['Is sequential or parallel better?', 'Neither. Sequential suits dependent steps, parallel suits independent ones. Parallel is about as slow as its slowest branch.'], ['Which Microsoft Agent Framework builders exist?', 'The framework ships orchestration builders for sequential, concurrent, handoff, group chat and Magentic patterns, which cover several of these designs. Check Microsoft Learn for the current list.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'foundry-global-batch', name: 'Foundry Global Batch', cat: 'AI platform', icon: '📦', model: 'Offline deployment type', what: 'A deployment type for large offline jobs. You submit a file of requests, it runs against a separate batch quota at a lower price, and results come back within about 24 hours.', use: ['Overnight document review by worker agents', 'Bulk classification or summarisation', 'Evaluation runs on large datasets'], avoid: ['Anything a user is waiting for', 'Agents that need an answer inside a conversation'], feel: 2, price: 'Discounted per-token pricing compared with the same model on a live deployment (illustrative, about $1 per million tokens for a small model)', sim: { mode: 'masbuild', start: 9, tour: 'mas-build-spawning', intro: 'Send the same job as a batch.' }, similar: ['foundry-agent-service'], aws: 'Amazon Bedrock batch inference', lesson: 'agent-spawning-batching-and-concurrency' },
  { slug: 'api-management-semantic-cache', name: 'API Management semantic caching', cat: 'Integration', icon: '🧠', model: 'Gateway policy', what: 'Policies on an Azure API Management gateway that look up and store model responses by meaning, so a reworded question can return a saved answer without calling the model.', use: ['Many agents asking similar questions through one gateway', 'Cutting model calls for FAQ-style traffic', 'A single place to tune the similarity threshold'], avoid: ['Answers that depend on live data or on the individual user', 'Very low similarity thresholds that return wrong answers'], feel: 3, price: 'Depends on the gateway tier and the embeddings and cache store behind it (illustrative, from about $50 a month for a small gateway)', sim: { mode: 'masbuild', start: 8, tour: 'mas-build-caching', intro: 'Add the semantic cache policy and read the results.' }, similar: ['foundry-global-batch'], aws: 'Amazon API Gateway caching with a vector store', lesson: 'prompt-semantic-and-response-caching', compare: 'prompt-caching-vs-semantic-caching-vs-response-caching' },
  { slug: 'azure-ai-search-semantic-ranker', name: 'Azure AI Search semantic ranker', cat: 'AI platform', icon: '🏅', model: 'Search feature', what: 'A reranking step in Azure AI Search that rescores the top keyword or hybrid results by meaning, so the best chunks reach your agents first.', use: ['Raising retrieval precision for a shared agent index', 'Sending fewer, better chunks into the prompt', 'Hybrid search on policy and product content'], avoid: ['Exact identifier lookups where keyword match is enough', 'Very latency-sensitive paths with trivial queries'], feel: 2, price: 'Billed by the number of semantic queries after a monthly free allowance (illustrative, about $1 per 1,000 queries)', sim: { mode: 'masbuild', start: 4, tour: 'mas-build-rag', intro: 'Try tiny, huge and sensible chunks, then rerank.' }, similar: ['azure-ai-search-foundry-iq'], aws: 'Amazon Kendra ranking', lesson: 'multi-agent-rag-architecture' },
];
