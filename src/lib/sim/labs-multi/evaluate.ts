/**
 * AI-500 "evaluate" practice labs. Ids start mas-. Every task is checked from
 * simulator events, and every `cli` hint completes its task when run as
 * written, in order, in a fresh simulator (scripts/qa/lab-check.ts). The
 * commands live in src/lib/sim/multiagent/evaluate.ts (education only: no real
 * model or telemetry is used).
 */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const viewed = (s: Sim, file: string) => ev(s, 'py.view', (d) => d.file === file);
const E = 'mas.evaluate.';

export const LABS: Lab[] = [
  {
    id: 'mas-evaluate-human-review-components', title: 'Review agent output with people, then evaluate each component', icon: '🧑‍⚖️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Contoso Retail’s refund agent team looks fine in demos. Pick conversations for human review, measure whether two reviewers agree, then run a separate evaluator for knowledge, tools and prompts so a failure points at one place.',
    learn: ['Sampling conversations for review', 'Reviewer agreement and a clearer rubric', 'One evaluator per component', 'Reading groundedness against retrieval, and tool accuracy against tool selection'],
    topics: ['human-review-of-agents-in-foundry', 'evaluate-memory-knowledge-tools-and-prompts'],
    tasks: [
      { text: 'Read **review-labels.jsonl**, then build a **review queue** of 20 conversations.', cli: 'cat review-labels.jsonl && python review_queue.py --sample 20', check: (s) => viewed(s, 'review-labels.jsonl') && ev(s, E + 'review.sample', (d) => d.sample === 20) },
      { text: 'Score the reviewer **agreement** with rubric v1. Notice where they disagree.', cli: 'python score_reviews.py', check: (s) => ev(s, E + 'review.agree', (d) => d.rubric === 'v1' && d.agreement < 80) },
      { text: 'Re-score with the clarified **rubric v2** and check agreement improved.', cli: 'python score_reviews.py --rubric v2', check: (s) => ev(s, E + 'review.agree', (d) => d.rubric === 'v2' && d.agreement >= 90) },
      { text: 'Evaluate the **knowledge** component. Compare groundedness with retrieval.', cli: 'cat eval_components.py && python eval_components.py --component knowledge', check: (s) => viewed(s, 'eval_components.py') && ev(s, E + 'component', (d) => d.component === 'knowledge' && d.failing > 0) },
      { text: 'Evaluate the **tools** component. Compare tool call accuracy with tool selection.', cli: 'python eval_components.py --component tools', check: (s) => ev(s, E + 'component', (d) => d.component === 'tools' && d.failing > 0) },
      { text: 'Evaluate the **prompts** component, then run **all** components together.', cli: 'python eval_components.py --component prompts && python eval_components.py --component all', check: (s) => ev(s, E + 'component', (d) => d.component === 'prompts') && ev(s, E + 'component', (d) => d.component === 'all') },
    ],
    wrap: 'People catch policy breaks that averages hide, but only if they score against one clear rubric, so measure agreement and fix the rubric when it is low. Then give each component its own evaluator: groundedness and retrieval for knowledge, tool call accuracy and tool selection for tools, task adherence and intent resolution for the prompt, and a custom check for memory. A failing evaluator names the part to fix.',
  },
  {
    id: 'mas-evaluate-speed-context', title: 'Speed up a team with parallelism, then diagnose context failures', icon: '⏱️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Five independent sub-tasks take 20 seconds in a line. Run them in parallel and meet the 429 rate limit, then fix it properly. After that, probe a 42-turn conversation to see how a sliding window, a summary, vector search and entity facts each fail.',
    learn: ['Serial versus parallel time', 'Concurrency caps, backoff and Retry-After', 'Smaller prompts as a rate-limit fix', 'Sliding-window amnesia, summary drift, vector-only recall and entity continuity'],
    topics: ['task-duration-parallelism-and-rate-limits', 'diagnose-context-window-issues'],
    tasks: [
      { text: 'Read **parallel_team.py**, then run the five tasks **serially**.', cli: 'cat parallel_team.py && python parallel_team.py --mode serial', check: (s) => viewed(s, 'parallel_team.py') && ev(s, E + 'team', (d) => d.mode === 'serial' && d.seconds === 20) },
      { text: 'Run them **in parallel** with no cap. Read the 429 errors.', cli: 'python parallel_team.py --mode parallel', check: (s) => ev(s, E + 'team', (d) => d.mode === 'parallel' && d.throttled > 0 && d.failed > 0) },
      { text: 'Run in parallel with **3 at a time**, **backoff** and **trimmed prompts**.', cli: 'python parallel_team.py --mode parallel --max-concurrency 3 --backoff --trim-prompts', check: (s) => ev(s, E + 'team', (d) => d.mode === 'parallel' && d.concurrency === 3 && d.backoff && d.failed === 0 && d.throttled === 0 && d.seconds < 20) },
      { text: 'Read **context_probe.py**, then probe a **sliding window** (amnesia).', cli: 'cat context_probe.py && python context_probe.py --strategy window', check: (s) => viewed(s, 'context_probe.py') && ev(s, E + 'context', (d) => d.strategy === 'window' && d.passed === 0) },
      { text: 'Probe a **rolling summary** and spot the drifted address.', cli: 'python context_probe.py --strategy summary', check: (s) => ev(s, E + 'context', (d) => d.strategy === 'summary') },
      { text: 'Probe **vector** recall and **entity** facts.', cli: 'python context_probe.py --strategy vector && python context_probe.py --strategy entity', check: (s) => ev(s, E + 'context', (d) => d.strategy === 'vector') && ev(s, E + 'context', (d) => d.strategy === 'entity') },
      { text: 'Probe the **hybrid** strategy that covers every blind spot.', cli: 'python context_probe.py --strategy hybrid', check: (s) => ev(s, E + 'context', (d) => d.strategy === 'hybrid' && d.passed === 4) },
    ],
    wrap: 'Independent sub-tasks can run in parallel and finish in about the time of the slowest one, but parallel calls share a tokens-per-minute limit. Cap the concurrency, back off and honour Retry-After, and send fewer tokens per call. For long conversations, every single strategy has a blind spot: windows forget, summaries drift, vector search ignores recency and references, entity stores miss casual details. Combine them and test with recall probes.',
  },
  {
    id: 'mas-evaluate-judge-loop', title: 'Build a judge loop: synthetic data, calibration and feedback', icon: '⚖️', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Prompt v1 of the refund agent feels wordy. Use an LLM judge to measure it, check that the judge agrees with people, prove prompt v2 is better, and turn user thumbs-down into permanent tests.',
    learn: ['A rubric-based LLM judge', 'Calibrating a judge against human scores', 'Synthetic data to fill gaps', 'Feedback as new test cases'],
    topics: ['llm-as-a-judge-and-continuous-improvement'],
    tasks: [
      { text: 'Read **judge_run.py**, then generate **50 synthetic** prompts.', cli: 'cat judge_run.py && python synth_data.py --count 50', check: (s) => viewed(s, 'judge_run.py') && ev(s, E + 'synthetic', (d) => d.count === 50) },
      { text: 'Judge **prompt v1** and **calibrate** the judge against human scores.', cli: 'python judge_run.py --prompt v1 --calibrate', check: (s) => ev(s, E + 'judge', (d) => d.prompt === 'v1' && d.calibrate && d.agreement < 70) },
      { text: 'Fix the rubric (**v2**) and calibrate again.', cli: 'python judge_run.py --prompt v1 --rubric v2 --calibrate', check: (s) => ev(s, E + 'judge', (d) => d.rubric === 'v2' && d.calibrate && d.agreement >= 80) },
      { text: 'Judge **prompt v2** with the trusted rubric and compare the scores.', cli: 'python judge_run.py --prompt v2 --rubric v2', check: (s) => ev(s, E + 'judge', (d) => d.prompt === 'v2' && d.rubric === 'v2' && d.score > 4) },
      { text: 'Turn user **thumbs-down** feedback into test cases.', cli: 'python feedback_to_tests.py', check: (s) => ev(s, E + 'feedback') },
    ],
    wrap: 'An LLM judge scores against a written rubric and explains why, so you can change a prompt and prove the result. Judges have biases, such as liking long answers, so calibrate against human scores before trusting one. Synthetic data fills gaps real traffic leaves, and user feedback becomes new test rows, so every release is checked against what went wrong before.',
  },
  {
    id: 'mas-evaluate-health-sla', title: 'Watch agent health and drift, then check the month against the SLA', icon: '📈', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'The refund agent runs in production. Read its health and quality signals in three situations, fix each cause with the right remediation, then work out whether the month met a 99.95% availability target.',
    learn: ['Run success rate, latency and sampled evaluation scores', 'Quality drift with no errors', 'Choosing a remediation that fits the cause', 'Availability, error budget and composite SLA'],
    topics: ['reliability-monitoring-drift-and-remediation', 'availability-performance-and-sla-monitoring'],
    tasks: [
      { text: 'Read **monitor_agents.py**, then check a **healthy** week.', cli: 'cat monitor_agents.py && python monitor_agents.py --scenario healthy', check: (s) => viewed(s, 'monitor_agents.py') && ev(s, E + 'monitor', (d) => d.scenario === 'healthy' && !d.alert) },
      { text: 'Check a week where **runs fail** and an alert fires.', cli: 'python monitor_agents.py --scenario failures', check: (s) => ev(s, E + 'monitor', (d) => d.scenario === 'failures' && d.alert) },
      { text: 'Check a week of **quality drift**: no errors, falling scores.', cli: 'python monitor_agents.py --scenario drift', check: (s) => ev(s, E + 'monitor', (d) => d.scenario === 'drift' && d.alert) },
      { text: 'Remediate the drift with a **re-index**.', cli: 'python monitor_agents.py --remediate reindex', check: (s) => ev(s, E + 'remediate', (d) => d.action === 'reindex' && d.cause === 'drift' && d.fit) },
      { text: 'Report the month’s **availability** against the 99.95% target.', cli: 'cat sla_report.py && python sla_report.py', check: (s) => viewed(s, 'sla_report.py') && ev(s, E + 'sla', (d) => !d.composite && d.met === false) },
      { text: 'Work out the **composite** availability of the chained services.', cli: 'python sla_report.py --composite', check: (s) => ev(s, E + 'sla', (d) => d.composite && d.availability < 99.8) },
    ],
    wrap: 'Reliability has two halves: health (success rate, latency) and quality (evaluator scores on sampled traffic). Drift is a quality slide with no errors, so only a quality score shows it. Decide the remediation in advance and match it to the cause. For SLAs, compute the real percentage from downtime, track percentile latency beside it, and remember that chained services multiply their availability.',
  },
  {
    id: 'mas-evaluate-token-controls', title: 'Stop a runaway agent loop and shrink tool results', icon: '🧮', level: 'Intermediate', minutes: 8, start: 'shell',
    intro: 'A planner agent searches for a plan that doesn’t exist and keeps trying. Run it with no limits, add an iteration limit and a token budget, then handle a tool that returns far too much data.',
    learn: ['Maximum iterations and per-run token budgets', 'Escalating cleanly instead of looping', 'Trimming tool results to cut tokens'],
    topics: ['token-usage-limits-and-loop-controls'],
    tasks: [
      { text: 'Read **token_guard.py**, then run the loop with **no limits**.', cli: 'cat token_guard.py && python token_guard.py', check: (s) => viewed(s, 'token_guard.py') && ev(s, E + 'tokens', (d) => d.scenario === 'loop' && d.stopped === 'platform_timeout') },
      { text: 'Set **6 iterations** and an **8,000-token** budget.', cli: 'python token_guard.py --max-iterations 6 --token-budget 8000', check: (s) => ev(s, E + 'tokens', (d) => d.scenario === 'loop' && d.stopped === 'max_iterations' && d.tokens <= 8000) },
      { text: 'Run the **bloat** scenario, where a tool returns a huge result, with a token budget.', cli: 'python token_guard.py --scenario bloat --token-budget 8000', check: (s) => ev(s, E + 'tokens', (d) => d.scenario === 'bloat' && d.stopped === 'token_budget') },
      { text: 'Run it again with **trimmed tool results**.', cli: 'python token_guard.py --scenario bloat --token-budget 8000 --trim-tool-results', check: (s) => ev(s, E + 'tokens', (d) => d.scenario === 'bloat' && d.trimmed && d.stopped === 'none') },
    ],
    wrap: 'Every loop, tool result and long prompt costs tokens. Limit the number of iterations and the tokens per run so a loop ends in a clean hand-off to a person, cap output tokens, and return only the fields and rows the agent needs. A gateway token limit protects the platform per caller; limits inside the agent protect each run.',
  },
  {
    id: 'mas-evaluate-cost-chargeback', title: 'Split the bill by team and protect each team’s quota', icon: '💲', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Three teams share the agent platform and finance wants a chargeback. See why a per-deployment view can’t answer it, group by tag, close the untagged gap with a policy, set a budget and compare shared and per-team quota.',
    learn: ['Grouping cost by tag for chargeback', 'Policy that requires a tag', 'Budgets with alerts', 'Per-team allocations versus one shared deployment'],
    topics: ['cost-quotas-allocations-and-chargebacks'],
    tasks: [
      { text: 'Group this month’s cost **by deployment**. Can you charge teams from it?', cli: 'cat cost_report.py && python cost_report.py --group-by deployment', check: (s) => viewed(s, 'cost_report.py') && ev(s, E + 'cost', (d) => d.groupBy === 'deployment') },
      { text: 'Group **by the team tag** and find the untagged spend.', cli: 'python cost_report.py --group-by tag:team', check: (s) => ev(s, E + 'cost', (d) => d.groupBy === 'tag:team' && d.untagged > 0) },
      { text: 'Apply the **tag policy**, then group by tag again.', cli: 'python cost_report.py --apply-tag-policy && python cost_report.py --group-by tag:team', check: (s) => ev(s, E + 'tagpolicy') && ev(s, E + 'cost', (d) => d.groupBy === 'tag:team' && d.untagged === 0) },
      { text: 'Create a monthly **budget** of 50,000 with the Azure CLI.', cli: 'az consumption budget create --budget-name bud-agents --amount 50000', check: (s) => ev(s, 'budget.create', (d) => d.name === 'bud-agents') },
      { text: 'Burst the sales team on a **shared** deployment and see who is throttled.', cli: 'cat quota_check.py && python quota_check.py --team sales --burst --shared', check: (s) => viewed(s, 'quota_check.py') && ev(s, E + 'quota', (d) => d.shared && d.burst && d.throttled.length === 2) },
      { text: 'Repeat with **per-team allocations**.', cli: 'python quota_check.py --team sales --burst', check: (s) => ev(s, E + 'quota', (d) => !d.shared && d.burst && d.throttled.length === 1 && d.throttled[0] === 'sales') },
    ],
    wrap: 'A chargeback needs every cost line to have an owner. Tags (enforced by a policy) split the shared bill by team, budgets warn at the thresholds you pick but don’t stop spending, and quota allocated per deployment stops one team’s burst from throttling everyone else, at the price of more deployments to manage.',
  },
  {
    id: 'mas-evaluate-tracing', title: 'Trace a multi-agent run end to end', icon: '🔭', level: 'Intermediate', minutes: 9, start: 'shell',
    intro: 'A customer says the support team was slow. Switch tracing on, run the orchestrator with and without trace context propagation, find the run by conversation ID and alert on failing spans.',
    learn: ['Opting in to GenAI tracing', 'One trace across orchestrator, agents and tools', 'Orphan traces when context isn’t propagated', 'Searching by conversation ID and alerting on errors'],
    topics: ['tracing-multi-agent-runs-in-foundry'],
    tasks: [
      { text: 'Switch **GenAI tracing** on and read **trace_team.py**.', cli: 'export AZURE_EXPERIMENTAL_ENABLE_GENAI_TRACING=true && cat trace_team.py', check: (s) => ev(s, 'env.set', (d) => d.name === 'AZURE_EXPERIMENTAL_ENABLE_GENAI_TRACING' && /^true$/i.test(d.value)) && viewed(s, 'trace_team.py') },
      { text: 'Run the team **without** passing the trace context. Count the traces.', cli: 'python trace_team.py --no-propagate', check: (s) => ev(s, E + 'trace', (d) => d.propagated === false && d.traces === 3) },
      { text: 'Run it again **with** context propagation. One trace, one ID.', cli: 'python trace_team.py', check: (s) => ev(s, E + 'trace', (d) => d.propagated === true && d.traces === 1) },
      { text: 'Find the run by **conversation ID** and show the slowest span.', cli: 'python trace_query.py --conversation conv_7f2 --slowest', check: (s) => ev(s, E + 'trace.query', (d) => d.conversation === 'conv_7f2' && d.joined && d.slowest) },
      { text: 'Alert when more than **5%** of spans fail in **15** minutes.', cli: 'python trace_alert.py --error-rate 5 --window 15', check: (s) => ev(s, E + 'trace.alert', (d) => d.rate === 5 && d.window === 15) },
    ],
    wrap: 'Tracing is opt-in for client-side code. A trace is one request, spans are its steps (invoke_agent, plan, execute_tool, model calls), and Application Insights stores them. Pass the W3C trace context between agents or each starts a separate trace you can’t join. Add a conversation ID to find a run from a complaint, redact sensitive content, and alert on failing spans.',
  },
];
