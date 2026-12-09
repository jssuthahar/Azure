/**
 * AI-500 evaluate area: problem cards, exam-format items, games, comparisons and
 * service cards. Every item is ORIGINAL, written from the official skills
 * outline; none are real or recalled exam questions. Prices ($) are
 * illustrative and shown in the learner's currency. Facts checked on
 * Microsoft Learn, 9 Dec 2026.
 */
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });

export const PROBLEMS: Record<string, ProblemSolution> = {
  'human-review-of-agents-in-foundry': ps('The refund agent scored well on every automated check, yet a customer was promised ₹4,000 when the cap is ₹2,500.', 'Sample real conversations for people to score against one rubric, and keep what they flag as test cases.', 'Human review in a Foundry evaluation workflow', [['🧑', 'Policy breaks the averages hide', 'Reviewers read sampled and flagged runs'], ['📋', 'Two reviewers, two opinions', 'One written rubric and an agreement check'], ['🗂️', 'The same mistake returns', 'Flagged rows join the test dataset']]),
  'evaluate-memory-knowledge-tools-and-prompts': ps('Answers got worse after a release and the team argued for a week about whether it was the prompt, the search or the tools.', 'Give each component its own evaluator so a failing score names the part to fix.', 'Foundry evaluators per component', [['📚', 'Faithful answer, wrong chunk', 'Retrieval next to groundedness'], ['🔧', 'Right tool, invented argument', 'Tool call accuracy and tool selection'], ['📝', 'Instructions ignored', 'Task adherence and intent resolution']]),
  'task-duration-parallelism-and-rate-limits': ps('A five-step job takes 20 seconds, and the “fix” of running everything at once started returning 429 errors.', 'Parallelise only independent work, cap the concurrency and back off on 429.', 'Parallel agent runs with rate-limit handling', [['⏱', 'Everything runs in a line', 'Fan out independent sub-tasks'], ['🚦', 'HTTP 429 under load', 'Concurrency cap, backoff and Retry-After'], ['📉', 'Too many tokens per call', 'Trim prompts and tool results']]),
  'diagnose-context-window-issues': ps('After forty turns the assistant forgets the delivery address, then confidently invents a different one.', 'Name the failure, then combine memory strategies that cover each other’s blind spots.', 'Context window diagnosis and memory design', [['🪟', 'Old turns vanish', 'Sliding-window amnesia: add durable memory'], ['📝', 'A detail changed in the summary', 'Summary drift: keep exact values as facts'], ['🔎', 'Old or wrong chunk recalled', 'Vector-only recall: add entity facts and recency']]),
  'llm-as-a-judge-and-continuous-improvement': ps('Prompt changes are judged by whoever tried them last, and nobody knows if version 2 is really better.', 'Score every version with a calibrated LLM judge on the same data and feed failures back in.', 'LLM-as-a-judge evaluators and feedback loops', [['⚖️', 'Opinions instead of scores', 'A rubric-based judge'], ['🧑', 'A judge that likes long answers', 'Calibrate against human labels'], ['🗂️', 'Too few test cases', 'Synthetic data plus user feedback']]),
  'reliability-monitoring-drift-and-remediation': ps('Nothing crashed, but customers say the agent has gotten worse since the catalog changed.', 'Monitor quality as well as errors, alert on both and decide the remediation in advance.', 'Foundry agent Monitor tab and evaluation alerts', [['❤️', 'Failing runs', 'Run success rate with an alert'], ['🌊', 'Quality drift with no errors', 'Recurring evaluations on sampled traffic'], ['🛠️', 'A scramble when it breaks', 'A runbook: roll back, fall back or re-index']]),
  'availability-performance-and-sla-monitoring': ps('The service was “up” all month, yet users complained, and nobody can say whether the 99.9% promise was kept.', 'Probe availability on a schedule, watch percentile latency and compute the real percentage.', 'Application Insights availability tests and Azure Monitor alerts', [['🌐', 'You hear about outages from users', 'Availability tests from several locations'], ['🐢', 'Up but slow', 'p95 and p99 latency alerts'], ['📐', 'Parts are 99.9%, the whole isn’t', 'Composite SLA and redundancy']]),
  'token-usage-limits-and-loop-controls': ps('One looping agent burned 50,000 tokens on a search that never returns anything.', 'Limit iterations and tokens per run, cap output and keep tool results small.', 'Token budgets, loop limits and gateway token policies', [['🔁', 'The same call, forever', 'A maximum number of iterations'], ['📦', 'A tool returns the whole table', 'Return only needed fields and rows'], ['🚪', 'One caller drains the shared model', 'llm-token-limit at the gateway']]),
  'cost-quotas-allocations-and-chargebacks': ps('Finance sees one big AI bill, and ₹9,000 of it belongs to nobody.', 'Tag every resource, split cost by team, set budgets and give teams their own quota.', 'Cost Management tags, budgets and per-team allocations', [['🏷️', 'No owner on the bill', 'A required team tag enforced by policy'], ['💲', 'A surprise at month end', 'Budget alerts on actual and forecast'], ['📏', 'One team starves another', 'A quota allocation per team']]),
  'tracing-multi-agent-runs-in-foundry': ps('A customer says the team was slow, and the logs of three agents don’t join up.', 'Trace every hop with one trace context and a conversation ID in Application Insights.', 'Foundry tracing with OpenTelemetry', [['🔗', 'Three agents, three unrelated logs', 'Propagate the W3C trace context'], ['🐢', 'Which step was slow?', 'Spans: invoke_agent, plan, execute_tool'], ['🔎', 'Finding one customer’s run', 'Search by conversation ID']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'mas-xe-yn-review', domain: 3, objective: '3.1.1', statements: [
    { text: 'Two reviewers who frequently give very different scores to the same response indicate that the rubric may be ambiguous.', answer: true },
    { text: 'A response that passes every automated evaluator no longer needs to be included in any human review sample.', answer: false },
    { text: 'Responses that reviewers flag as policy violations should be added to the evaluation dataset for later releases.', answer: true },
  ], explanation: 'Low agreement usually points at the **rubric**, not the people. Automated scores can miss policy breaks, so people still read a sample. Flagged rows become **permanent test cases**.' },
  { kind: 'match', id: 'mas-xe-match-evaluators', domain: 3, objective: '3.1.2', question: 'Match each symptom to the evaluator that is most likely to expose it.', itemsLabel: 'Evaluators', items: ['Retrieval', 'Tool call accuracy', 'Task adherence', 'Groundedness'], targets: [
    { text: 'The answer is faithful to the supplied context, but the context was the wrong document', answer: 0 },
    { text: 'The agent called the correct tool with an order number the user never provided', answer: 1 },
    { text: 'The agent ignored an instruction in its system message to ask before cancelling', answer: 2 },
    { text: 'The answer states a delivery date that appears nowhere in the retrieved text', answer: 3 },
  ], explanation: '**Retrieval** judges the retrieved context. **Tool call accuracy** judges arguments and calls. **Task adherence** checks the agent followed its instructions. **Groundedness** checks the response against its context.' },
  { kind: 'dropdown', id: 'mas-xe-dd-ratelimit', domain: 3, objective: '3.2.1', question: 'Complete each statement about running agents in parallel.', parts: [
    'Sub-tasks should be run concurrently only when they are ',
    { options: ['independent of each other', 'listed in alphabetical order', 'handled by the same agent', 'using the largest model'], answer: 0 },
    '. When a deployment returns HTTP 429 with a Retry-After header, the client should ',
    { options: ['wait and retry with backoff', 'retry immediately in a tight loop', 'switch to a larger model', 'increase max output tokens'], answer: 0 },
    '.',
  ], explanation: 'Only independent work benefits from parallelism. A **429** means the rate limit was exceeded, so honour **Retry-After** and use **exponential backoff** instead of hammering the endpoint.' },
  { kind: 'match', id: 'mas-xe-match-context', domain: 3, objective: '3.2.2', question: 'Match each observed failure to the context window issue that causes it.', itemsLabel: 'Issues', items: ['Sliding-window amnesia', 'Summary drift', 'Vector-only recall failure', 'Entity continuity failure'], targets: [
    { text: 'An address given in turn 3 is unknown at turn 40 because only the last 10 turns are sent', answer: 0 },
    { text: 'A rolling summary of earlier turns records “Flat 4A” instead of “Flat 4B”', answer: 1 },
    { text: 'A search for “my phone number” returns an outdated number that sounds similar to the question', answer: 2 },
    { text: 'The assistant treats “the customer” in turn 30 as a different person from “Priya” in turn 2', answer: 3 },
  ], explanation: 'A **window** forgets what falls outside it. A **summary** can alter details. **Vector** search ranks by similarity, not by recency or reference. **Entity** problems are about keeping one identity or fact consistent across the conversation.' },
  { kind: 'yesno', id: 'mas-xe-yn-judge', domain: 3, objective: '3.2.3', statements: [
    { text: 'An LLM judge should be validated against human-labelled examples before its scores are used to approve a release.', answer: true },
    { text: 'Synthetic test data can fully replace real conversations when evaluating an agent.', answer: false },
    { text: 'User thumbs-down feedback can be converted into rows of an evaluation dataset.', answer: true },
  ], explanation: 'Judges have biases, so **calibrate** them against human labels. Synthetic data **supplements** real data and should be sampled by a person. Feedback is a source of new test cases.' },
  { kind: 'order', id: 'mas-xe-order-remediate', domain: 3, objective: '3.3.1', question: 'Evaluation scores for a production agent drift downward while the run success rate stays normal. Which four actions should you perform in sequence?', actions: ['Receive the alert from the recurring evaluation', 'Open sampled traces for the low-scoring runs', 'Identify the cause, such as a stale search index', 'Apply the planned remediation and re-run the evaluation', 'Increase the model temperature'], answer: [0, 1, 2, 3], explanation: 'Alert, **investigate the traces**, find the **root cause**, then **remediate and verify** with the same evaluation. Raising the temperature does not address stale data.' },
  { kind: 'dropdown', id: 'mas-xe-dd-sla', domain: 3, objective: '3.3.2', question: 'Complete each statement about availability monitoring.', parts: [
    'An application depends on three services in series, each with a 99.9% SLA. The composite availability is ',
    { options: ['lower than 99.9%', 'exactly 99.9%', 'higher than 99.9%', 'the average of the three'], answer: 0 },
    '. To detect that the agent API is unreachable from several regions, configure an ',
    { options: ['availability test', 'budget', 'resource lock', 'policy initiative'], answer: 0 },
    '.',
  ], explanation: 'Availabilities of dependent services in series **multiply**, so the result is lower than any single one. An **availability test** probes an endpoint on a schedule from several locations.' },
  { kind: 'yesno', id: 'mas-xe-yn-tokens', domain: 3, objective: '3.3.3', statements: [
    { text: 'A maximum iteration count prevents an agent from repeating a failing tool call without end.', answer: true },
    { text: 'Returning the full tool response to the model does not affect token consumption on later turns.', answer: false },
    { text: 'The llm-token-limit policy in Azure API Management can enforce a tokens-per-minute limit for each subscription.', answer: true },
  ], explanation: 'Loop limits stop runaways. Tool results stay in the context and are **billed again on every later turn**, so keep them small. **llm-token-limit** enforces a token rate per counter key such as the subscription.' },
  { kind: 'match', id: 'mas-xe-match-cost', domain: 3, objective: '3.3.4', question: 'Match each requirement to the capability that satisfies it.', itemsLabel: 'Capabilities', items: ['A resource tag with a policy that requires it', 'A budget with alert thresholds', 'A separate model deployment per team', 'Cost analysis grouped by tag'], targets: [
    { text: 'Every cost line must identify the team that owns it', answer: 0 },
    { text: 'The finance lead must be emailed when forecast spend reaches 100% of the monthly amount', answer: 1 },
    { text: 'A traffic burst from one team must not cause HTTP 429 errors for other teams', answer: 2 },
    { text: 'A monthly chargeback report must show spend for each team', answer: 3 },
  ], explanation: 'A **required tag** gives ownership. A **budget** warns at thresholds. **Per-team deployments** isolate quota. **Cost analysis grouped by tag** produces the chargeback view.' },
  { kind: 'order', id: 'mas-xe-order-trace', domain: 3, objective: '3.3.5', question: 'You need to follow one request across an orchestrator agent and two specialist agents. Which four actions should you perform in sequence?', actions: ['Connect an Application Insights resource to the Foundry project', 'Instrument the agents with OpenTelemetry GenAI tracing', 'Pass the trace context from the orchestrator to each agent call', 'Search the traces by the conversation ID', 'Disable span attributes to reduce telemetry'], answer: [0, 1, 2, 3], explanation: 'Connect storage, **instrument**, **propagate the trace context** so spans join one trace, then **search by conversation ID**. Disabling span attributes would remove the detail you need.' },
];

export const SORT: SortSet[] = [
  {
    id: 'mas-eval-which-evaluator', title: 'Which component is at fault?', icon: '🔍', intro: 'Pick the component whose evaluator would expose each symptom.', topic: 'evaluate-memory-knowledge-tools-and-prompts',
    buckets: ['Memory', 'Knowledge', 'Tools', 'Prompt'],
    items: [
      { text: 'The agent forgets a stored delivery preference in a later session', bucket: 0, why: 'A recall check on stored facts finds memory failures.' },
      { text: 'A fact saved in one session never appears in the next', bucket: 0, why: 'Memory write or scope problem.' },
      { text: 'The right policy page exists but was never retrieved', bucket: 1, why: 'A retrieval score is low while groundedness stays high.' },
      { text: 'The answer states something not in the retrieved text', bucket: 1, why: 'Low groundedness.' },
      { text: 'The agent called cancel_order with an order id nobody gave', bucket: 2, why: 'Tool call accuracy.' },
      { text: 'The agent called a search tool when a lookup tool was needed', bucket: 2, why: 'Tool selection.' },
      { text: 'The agent ignored “always ask before cancelling”', bucket: 3, why: 'Task adherence measures following the instructions.' },
      { text: 'The agent answered a billing question as if it were about delivery', bucket: 3, why: 'Intent resolution.' },
    ],
  },
  {
    id: 'mas-eval-which-signal', title: 'Which monitoring signal catches it?', icon: '📡', intro: 'Choose the signal or control that fits each production problem.', topic: 'reliability-monitoring-drift-and-remediation',
    buckets: ['Health alert', 'Quality drift alert', 'Availability test', 'Token or cost control'],
    items: [
      { text: 'Run success rate fell to 91%', bucket: 0, why: 'Health signals: investigate below about 95%.' },
      { text: 'Tool timeouts are failing workflow runs', bucket: 0, why: 'A failure-rate alert on runs.' },
      { text: 'Groundedness slid from 4.6 to 3.9 with no errors', bucket: 1, why: 'Only a sampled evaluation score shows quality drift.' },
      { text: 'Answers got worse after the product catalog changed', bucket: 1, why: 'Recurring evaluations catch this.' },
      { text: 'Nobody noticed the API was unreachable overnight', bucket: 2, why: 'A scheduled probe from several locations.' },
      { text: 'Check whether the month met the 99.95% target', bucket: 2, why: 'Availability and SLA reporting.' },
      { text: 'One loop used 50,000 tokens', bucket: 3, why: 'A maximum iteration count and a token budget per run.' },
      { text: 'One team’s spend has reached 80% of its monthly amount', bucket: 3, why: 'A budget alert filtered by the team tag.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Rubric', topic: 'human-review-of-agents-in-foundry', clues: ['Two reviewers can only agree if they share me.', 'I describe what a 5 and a 2 look like.', 'An LLM judge needs me too.'] },
  { answer: 'Retry-After', topic: 'task-duration-parallelism-and-rate-limits', clues: ['I arrive with an HTTP 429.', 'I tell the caller how long to wait.', 'Hammering the endpoint instead of obeying me makes things worse.'] },
  { answer: 'Quality drift', topic: 'reliability-monitoring-drift-and-remediation', clues: ['Nothing crashes and every run succeeds.', 'Evaluation scores creep down over weeks.', 'A stale search index is a common cause.'] },
  { answer: 'Correlation ID', topic: 'tracing-multi-agent-runs-in-foundry', clues: ['I stay the same as a request moves between agents.', 'Put me in a support ticket and one query finds the run.', 'Without me, three agents leave three unrelated traces.'] },
  { answer: 'Chargeback', topic: 'cost-quotas-allocations-and-chargebacks', clues: ['I bill each team for what it used.', 'I need a tag on every cost line.', 'Untagged spend breaks me.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'human-review-vs-llm-judge-vs-code-evaluators',
    title: 'Human Review vs LLM Judge vs Code-Based Evaluators for Agents',
    seoTitle: 'Human Review vs LLM Judge vs Code Evaluators | AI-500',
    description: 'Compare human reviewers, LLM-as-a-judge and code-based evaluators for multi-agent solutions: cost, speed, consistency and when each one is the right check.',
    answer: 'Use **code-based evaluators** for anything a rule can decide, an **LLM judge** for scoring language quality at scale, and **human review** for policy, nuance and for calibrating the judge. Mature solutions use all three, because each one catches what the others miss.',
    cols: ['Human review', 'LLM judge', 'Code-based evaluator'],
    rows: [
      ['Best at', 'Policy breaks, nuance, tone', 'Relevance, helpfulness, groundedness at volume', 'Exact checks: format, limits, required fields'],
      ['Speed', 'Slow', 'Fast', 'Instant'],
      ['Cost per row (illustrative)', 'Highest, about $0.50 a row', 'Model tokens, about $0.01 a row', 'Almost free'],
      ['Consistency', 'Varies between people without a rubric', 'Consistent, but has biases such as liking long answers', 'Perfectly consistent'],
      ['Needs', 'A written rubric and an agreement check', 'A rubric prompt and calibration against humans', 'Clear, testable rules'],
      ['Typical sample', 'A small sample plus every flagged run', 'Every row or a large sample', 'Every row'],
    ],
    pick: [['Human review', 'the risk is a policy or safety break, or you must calibrate a judge.'], ['An LLM judge', 'you need language quality scores on thousands of rows.'], ['A code-based evaluator', 'a rule such as “refund at most ₹2,500” can be checked exactly.']],
    examTip: 'If the question says **exact rule or limit**, choose a code check. **Scale and language quality** means an LLM judge. **Nuance, policy and calibration** means people.',
    sim: { mode: 'maseval', start: 4, intro: 'Score two prompt versions with a judge, then check the judge against humans.' },
    lessons: ['human-review-of-agents-in-foundry', 'llm-as-a-judge-and-continuous-improvement', 'evaluate-memory-knowledge-tools-and-prompts'],
    faq: [['Can an LLM judge replace human review?', 'No. It scales scoring, but it has biases and needs calibration against human labels. People still review samples and every flagged run.'], ['Why use a code check if a judge can score anything?', 'A rule is exact, free and instant, and a judge can be wrong or inconsistent on a hard limit such as a refund cap.']],
  },
  {
    slug: 'window-vs-summary-vs-vector-vs-entity-memory',
    title: 'Sliding Window vs Summary vs Vector Recall vs Entity Memory',
    seoTitle: 'Context Window Strategies Compared | AI-500',
    description: 'Sliding window, rolling summary, vector recall and entity memory compared by failure mode, strengths and cost, so you can diagnose and fix context window problems.',
    answer: 'Each strategy fails in its own way. A **sliding window** forgets old turns, a **summary** drifts, **vector recall** finds similar text rather than the latest or the referenced fact, and an **entity store** misses casual details. Combine them so each covers another’s blind spot.',
    cols: ['Sliding window', 'Rolling summary', 'Vector recall', 'Entity memory'],
    rows: [
      ['How it works', 'Send only the last N turns', 'Replace old turns with a short summary', 'Retrieve the most similar past turns', 'Store named facts with a latest value'],
      ['Failure mode', 'Amnesia', 'Drift: details lost or changed', 'Old or similar but wrong text; loses references', 'Misses details that are not entities'],
      ['Handles “the latest value”', 'Only if recent', 'Sometimes', 'Poorly', 'Yes'],
      ['Handles “the second one I rejected”', 'Only if recent', 'Poorly', 'Poorly', 'Yes if stored with order'],
      ['Token cost', 'Low and flat', 'Low', 'Low to medium', 'Low'],
      ['Best for', 'Short chats', 'Narrative continuity', 'Long-tail facts and documents', 'Names, addresses, preferences, decisions'],
    ],
    pick: [['A sliding window', 'conversations are short or each turn stands alone.'], ['A rolling summary', 'you need the gist, with exact values kept elsewhere.'], ['Vector recall', 'the answer is somewhere in a large history or document set.'], ['Entity memory', 'exact, current values such as an address or an order number must never be lost.']],
    examTip: 'Match the **symptom** to the issue: forgot old turns is **amnesia**, a changed detail is **summary drift**, similar-but-wrong text is **vector-only recall**, a person treated as two people is an **entity continuity** problem.',
    sim: { mode: 'maseval', start: 3, intro: 'Ask about turn 3 with each memory strategy.' },
    lessons: ['diagnose-context-window-issues', 'evaluate-memory-knowledge-tools-and-prompts'],
    faq: [['What is sliding-window amnesia?', 'The agent can’t see turns outside the window, so it behaves as if they never happened.'], ['Why not just use a bigger context window?', 'It costs more on every turn, slows replies and doesn’t remove drift or retrieval problems.']],
  },
  {
    slug: 'shared-vs-per-team-model-deployments',
    title: 'One Shared Model Deployment vs a Deployment per Team',
    seoTitle: 'Shared vs Per-Team Model Deployments | AI-500',
    description: 'Compare a single shared Foundry model deployment with one deployment per team: quota isolation, chargeback, management effort and how 429 errors spread.',
    answer: 'A **shared deployment** is simple and cheap to manage but one team’s burst can cause **HTTP 429** for everyone, and cost is hard to split. A **deployment per team** isolates quota and makes chargeback easy, at the price of more deployments to manage and unused capacity in some of them.',
    cols: ['Shared deployment', 'Deployment per team'],
    rows: [
      ['Quota (tokens per minute)', 'One pool for everyone', 'An allocation for each team'],
      ['A burst from one team', 'Throttles every team', 'Throttles that team only'],
      ['Chargeback', 'Needs gateway metrics or tags on callers', 'Cost follows the deployment and its tags'],
      ['Management effort', 'Low', 'Higher: several deployments to size and monitor'],
      ['Capacity use', 'Efficient, idle capacity is shared', 'Some teams leave quota unused'],
      ['Good fit', 'Small organisations and similar workloads', 'Teams with different priorities and budgets'],
    ],
    pick: [['A shared deployment', 'workloads are similar, spikes are rare and simplicity matters most.'], ['A deployment per team', 'teams need isolation, their own budgets and a clean chargeback.']],
    examTip: 'If one team starving another is the problem, the answer is a **separate allocation** (deployment or quota) per team. If the problem is only **visibility of who spent what**, tags and gateway token metrics may be enough.',
    sim: { mode: 'maseval', start: 8, intro: 'Split the bill by tag, then exhaust one team’s quota.' },
    lessons: ['cost-quotas-allocations-and-chargebacks', 'task-duration-parallelism-and-rate-limits', 'token-usage-limits-and-loop-controls'],
    faq: [['Does a budget stop spending?', 'No. A budget alerts at the thresholds you choose. To act on an alert you attach an action group or automation.'], ['What is a chargeback?', 'Billing each team for the cost of the resources it used, which needs every cost line to have an owner such as a tag.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'foundry-agent-evaluators', name: 'Foundry agent evaluators', cat: 'AI tools', icon: '📏', model: 'Built-in and custom scorers', what: 'Built-in evaluators score agent runs and RAG answers, including Task Adherence, Intent Resolution, Tool Call Accuracy, Tool Selection, Tool Input Accuracy, Groundedness, Retrieval and Relevance. Some are preview. Custom evaluators let you score your own rules or use a prompt-based judge.', use: ['Proving a prompt or tool change helped', 'Finding which component caused a regression', 'Gating a release in CI/CD'], avoid: ['Replacing human review of policy and safety', 'Judging a judge model with itself, without calibration'], feel: 2, price: 'Evaluators that use a judge model cost tokens; a 100-row run is a few cents (illustrative, $0.05).', sim: { mode: 'maseval', start: 1, tour: 'mas-eval-components', intro: 'Run each evaluator and see which component is at fault.' }, similar: ['foundry-agent-monitoring-dashboard'], aws: 'Bedrock model evaluation', lesson: 'evaluate-memory-knowledge-tools-and-prompts', compare: 'human-review-vs-llm-judge-vs-code-evaluators' },
  { slug: 'foundry-agent-monitoring-dashboard', name: 'Foundry Agent Monitoring Dashboard', cat: 'AI tools', icon: '📈', model: 'Operational and quality monitoring', what: 'The Monitor tab for an agent shows token usage, latency, run success rate and evaluation scores on sampled production traffic. You can add recurring evaluations, scheduled red teaming (preview) and evaluation alerts (preview). Data lives in the connected Application Insights resource.', use: ['Watching a production agent’s health and quality', 'Catching quality drift with continuous evaluation', 'Alerting on latency, tokens or scores'], avoid: ['Deep debugging of one run (use traces)', 'Agents with no Application Insights connection'], feel: 2, price: 'No separate fee; you pay for Application Insights data and the evaluation tokens (illustrative, $2.30 per GB of ingestion).', sim: { mode: 'maseval', start: 5, tour: 'mas-eval-monitor', intro: 'Make runs fail, then make quality drift, then remediate.' }, similar: ['foundry-agent-tracing', 'foundry-agent-evaluators'], aws: 'CloudWatch GenAI observability', lesson: 'reliability-monitoring-drift-and-remediation' },
  { slug: 'foundry-agent-tracing', name: 'Foundry agent tracing', cat: 'AI tools', icon: '🔭', model: 'OpenTelemetry traces in Application Insights', what: 'Captures each agent run as a trace of spans (invoke_agent, plan, execute_tool, model calls) with inputs, outputs, tokens and timings. Server-side tracing is automatic for Foundry agents once Application Insights is connected; for your own code you add OpenTelemetry and pass the trace context between agents.', use: ['Finding the slow or failing step in a multi-agent run', 'Joining a run by correlation or conversation ID', 'Feeding alerts and evaluations'], avoid: ['Recording prompts that contain personal data without redaction', 'Using traces as the only quality signal (add evaluations)'], feel: 2, price: 'Application Insights ingestion applies (illustrative, $2.30 per GB).', sim: { mode: 'maseval', start: 9, tour: 'mas-eval-tracing', intro: 'Trace a run, drop the context, then search by conversation ID.' }, similar: ['foundry-agent-monitoring-dashboard'], aws: 'X-Ray with CloudWatch', lesson: 'tracing-multi-agent-runs-in-foundry' },
  { slug: 'api-management-llm-token-policies', name: 'API Management LLM token policies', cat: 'Integration', icon: '🚪', model: 'Gateway policies', what: 'In the Azure API Management AI gateway, the llm-token-limit policy enforces a tokens-per-minute limit per counter key (for example per subscription) and llm-emit-token-metric sends token counts to Azure Monitor with your own dimensions. Both let one gateway control and measure many agents.', use: ['Per-team token limits in front of shared models', 'Token usage charts for chargeback', 'Protecting a shared deployment from a runaway caller'], avoid: ['Limiting a single run’s loop (use agent code limits)', 'A single app with one caller and no sharing'], feel: 3, price: 'Included in the API Management tier you run; the tier sets the monthly cost (illustrative, from about $50 a month).', sim: { mode: 'maseval', start: 7, tour: 'mas-eval-tokens', intro: 'Run a loop with no result, then trim a huge tool result.' }, similar: ['foundry-agent-monitoring-dashboard'], aws: 'API Gateway usage plans', lesson: 'token-usage-limits-and-loop-controls', compare: 'shared-vs-per-team-model-deployments' },
];
