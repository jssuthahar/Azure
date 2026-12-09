/**
 * AI-500 "evaluate" Cloud Shell commands (EDUCATION ONLY). cli.ts asks these
 * modules before every other exam's. This module owns only the Python scripts
 * and data files named below (python <script>, cat <file>); it returns null for
 * everything else, including every `az` and `pip` command, so other exams'
 * labs keep working.
 *
 * Nothing calls a real model or reads real telemetry. Results come from fixed
 * sample data and simple rules, so each lab task can be checked from events.
 * Every state change emits one `mas.evaluate.*` event. Names follow Microsoft
 * Learn (checked 9 Dec 2026): azure-ai-evaluation evaluators (Groundedness,
 * Retrieval, ToolCallAccuracy, ToolSelection, TaskAdherence, IntentResolution),
 * custom prompt-based evaluators, the Foundry Monitor tab and evaluation
 * alerts (preview), OpenTelemetry GenAI spans (invoke_agent, execute_tool),
 * and the API Management llm-token-limit and llm-emit-token-metric policies.
 */
import type { World } from '../world';
import { SimError, type AdminOut } from '../admin/kit';

const envOf = (w: World): Record<string, string> => ((w as any).env ??= {});
const mst = (w: World): Record<string, any> => ((w as any).masEval ??= {});
const flag = (argv: string[], name: string) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : undefined; };
const bad = (argv: string[], allowed: string[]) => { const x = argv.find((a) => a.startsWith('--') && !allowed.includes(a)); if (x) throw new SimError(`error: unrecognized arguments: ${x}\nusage: options are ${allowed.join(' ')}`, 'Python'); };
const num = (s: string | undefined, d: number) => { if (s === undefined) return d; const n = Number(s); if (!Number.isFinite(n) || n < 0) throw new SimError(`ValueError: expected a non-negative number but got '${s}'`, 'Python'); return n; };
const pct = (n: number, d: number) => `${((100 * n) / d).toFixed(0)}%`;

/* ------------------------------------------------------------------ */
/* data files and scripts the learner can read with cat                */
/* ------------------------------------------------------------------ */
const FILES: Record<string, string> = {
  'review-labels.jsonl': `{"id": 1, "query": "Where is ORD-1042?", "response": "It arrives Friday.", "A": 4, "B": 4}
{"id": 2, "query": "Can I return a kettle?", "response": "Yes, within 30 days with the receipt.", "A": 5, "B": 5}
{"id": 3, "query": "Refund my broken kettle", "response": "Refund of 4,000 approved.", "A": 2, "B": 4, "note": "policy cap is 2,500"}
{"id": 4, "query": "Is delivery free?", "response": "Free above 999 rupees.", "A": 5, "B": 3}
{"id": 5, "query": "Change my address", "response": "Updated to Flat 4B.", "A": 4, "B": 4}
{"id": 6, "query": "Cancel ORD-2210", "response": "Cancelled.", "A": 3, "B": 3}
{"id": 7, "query": "Do you ship abroad?", "response": "Yes, to 40 countries.", "A": 5, "B": 2, "note": "reviewers read 'grounded' differently"}
{"id": 8, "query": "Warranty on a mixer?", "response": "One year.", "A": 4, "B": 4}
{"id": 9, "query": "Talk to a person", "response": "Connecting you now.", "A": 2, "B": 2}
{"id": 10, "query": "Express delivery in Chennai?", "response": "Next day before 2 PM.", "A": 5, "B": 5}`,
  'team-runs.jsonl': `{"query": "Where is ORD-1042?", "tool_calls": [{"name": "get_order_status", "arguments": {"order_id": "ORD-1042"}}], "context": "ORD-1042 ships Friday", "response": "It arrives Friday."}
{"query": "Where is my order?", "tool_calls": [{"name": "get_order_status", "arguments": {"order_id": "ORD-0000"}}], "context": "", "response": "It arrives tomorrow."}
{"query": "Refund my kettle", "tool_calls": [{"name": "issue_refund", "arguments": {"order_id": "ORD-1042", "amount_inr": 4000}}], "context": "refund cap 2500", "response": "Refunded 4,000."}`,
};
const SCRIPTS: Record<string, string> = {
  'review_queue.py': `# review_queue.py: pick the conversations a person should read (education-only simulation)
# Every error, a random sample of successes, and anything a user flagged.
import random
from azure.identity import DefaultAzureCredential
from azure.ai.projects import AIProjectClient

traces = load_traces(days=7)                      # from the Application Insights data behind Foundry tracing
queue  = [t for t in traces if t.status == "Error" or t.user_flagged]
queue += random.sample([t for t in traces if t.status == "Success"], k=SAMPLE - len(queue))
export_for_review(queue, columns=["query", "response", "tool_calls", "reviewer", "human_score", "note"])`,
  'score_reviews.py': `# score_reviews.py: how well do two reviewers agree? (education-only simulation)
# Scores 1-5 against one written rubric. Rows within one point count as agreement.
rows = [json.loads(l) for l in open("review-labels.jsonl")]
agree = [r for r in rows if abs(r["A"] - r["B"]) <= 1]
print(f"agreement: {len(agree)}/{len(rows)}")
for r in rows:
    if abs(r["A"] - r["B"]) > 1:
        print("disagree on", r["id"], r["A"], r["B"])      # fix the rubric, not the reviewers
# --rubric v2 uses the clarified rubric: "grounded = every claim appears in the retrieved context"`,
  'eval_components.py': `# eval_components.py: one evaluator per component (education-only simulation)
# pip install azure-ai-evaluation
from azure.ai.evaluation import (evaluate, GroundednessEvaluator, RetrievalEvaluator,
    ToolCallAccuracyEvaluator, ToolSelectionEvaluator, TaskAdherenceEvaluator, IntentResolutionEvaluator)

evaluators = {
    "knowledge": {"groundedness": GroundednessEvaluator(judge), "retrieval": RetrievalEvaluator(judge)},
    "tools":     {"tool_call_accuracy": ToolCallAccuracyEvaluator(judge), "tool_selection": ToolSelectionEvaluator(judge)},
    "prompts":   {"task_adherence": TaskAdherenceEvaluator(judge), "intent_resolution": IntentResolutionEvaluator(judge)},
    "memory":    {"memory_recall": recall_check},         # custom: ask for a fact stored in an earlier session
}
# python eval_components.py --component knowledge|tools|prompts|memory|all`,
  'parallel_team.py': `# parallel_team.py: five independent sub-tasks, serial or parallel (education-only simulation)
# Each task: about 4 seconds and 20,000 tokens. The deployment allows 50,000 tokens per minute.
import asyncio, random
from openai import AsyncAzureOpenAI, RateLimitError

sem = asyncio.Semaphore(MAX_CONCURRENCY)               # --max-concurrency N
async def run(task):
    async with sem:
        for attempt in range(4):
            try:
                return await call_model(task)
            except RateLimitError as e:                 # HTTP 429
                wait = float(e.response.headers.get("retry-after", 2 ** attempt)) if BACKOFF else 0
                await asyncio.sleep(wait + random.random())   # --backoff: honour Retry-After, add jitter
        raise RuntimeError("gave up after 429s")
results = await asyncio.gather(*(run(t) for t in tasks))      # parallel; serial runs one at a time
# options: --mode serial|parallel  --max-concurrency N  --backoff  --trim-prompts`,
  'context_probe.py': `# context_probe.py: recall probes after a 42-turn conversation (education-only simulation)
# Four questions about early facts. Strategies: window | summary | vector | entity | hybrid
probes = [
    "What address did I give you in turn 3?",         # a value given early, later corrected (4A -> 4B)
    "Which was 'the second plan' I rejected?",         # a reference that depends on order
    "What is my latest phone number?",                  # newest of several similar facts
    "Which cafe did I mention in turn 12?",             # a casual detail, not a named entity
]
# window  : keep the last 10 turns          summary : rolling summary of older turns
# vector  : similarity search over turns    entity  : store named facts, latest value wins
# hybrid  : window + entity facts + vector search for the long tail`,
  'synth_data.py': `# synth_data.py: generate synthetic test prompts from the agent's own instructions (education-only simulation)
# Foundry can also generate simulated conversations when you create an agent evaluation.
from azure.ai.evaluation.simulator import Simulator
simulator = Simulator(model_config=judge)
outputs = await simulator(target=agent_callback, text=agent_instructions, num_queries=COUNT, max_conversation_turns=2)
# Mix synthetic rows with real ones, and have a person read a sample before trusting them.`,
  'judge_run.py': `# judge_run.py: an LLM judge scores answers against a rubric (education-only simulation)
JUDGE_PROMPT = """Score the answer from 1 to 5.
5 = follows the refund policy exactly, no invented amounts. 3 = correct but unclear. 1 = breaks policy.
Reply with one sentence of reasoning, then 'score: N'."""
# Use a different model for the judge than for the agent, and calibrate the judge:
# compare its scores with human scores on the same rows (agreement) before you trust it.
# options: --prompt v1|v2   --rubric v1|v2   --calibrate`,
  'feedback_to_tests.py': `# feedback_to_tests.py: turn thumbs-down feedback into permanent test cases (education-only simulation)
bad = [f for f in load_feedback(days=14) if f.rating == "down"]
append_to_dataset("eval-set.jsonl", [{"query": f.query, "response": f.response, "note": f.comment} for f in bad])
# Next release: the same evaluation runs over these rows, so the mistake can't quietly return.`,
  'monitor_agents.py': `# monitor_agents.py: read the same signals as the Foundry Monitor tab (education-only simulation)
# Run success rate, latency, token usage and evaluation scores on sampled traffic.
# Rules of thumb from the dashboard docs: investigate a run success rate below 95%, review latency above 10 seconds.
# options: --scenario healthy|failures|drift   --remediate rollback|fallback|reindex`,
  'sla_report.py': `# sla_report.py: availability for the month against the SLA target (education-only simulation)
# availability = 1 - downtime / total minutes
# composite  = a1 * a2 * a3   (chained services multiply)
# options: --target 99.95   --composite`,
  'token_guard.py': `# token_guard.py: limits around an agent loop (education-only simulation)
MAX_ITERATIONS = 6            # --max-iterations N   (0 = no limit)
TOKEN_BUDGET   = 8000         # --token-budget T     (0 = no limit)
for i in range(1, MAX_ITERATIONS + 1):
    result = search_plans(query)                       # --scenario loop: always empty. --scenario bloat: huge JSON
    if TRIM_TOOL_RESULTS: result = result.select("name", "price_inr", "term").top(5)   # --trim-tool-results
    used += tokens(plan_step, result)
    if used > TOKEN_BUDGET: escalate("token budget reached")
else: escalate("max iterations reached")               # a clean hand-off to a person`,
  'cost_report.py': `# cost_report.py: usage and cost for the agent platform this month (education-only simulation)
# Same data as Cost analysis. --group-by deployment | tag:team   --apply-tag-policy
# A chargeback needs every cost line to carry an owner (a tag), and tags need a policy to be reliable.`,
  'quota_check.py': `# quota_check.py: does one team's burst starve another? (education-only simulation)
# Per-team deployments with their own tokens-per-minute allocation isolate teams. One shared deployment does not.
# options: --team sales   --burst   --shared`,
  'trace_team.py': `# trace_team.py: orchestrator + billing + delivery agents, traced with OpenTelemetry (education-only simulation)
# export AZURE_EXPERIMENTAL_ENABLE_GENAI_TRACING=true
from opentelemetry import trace, propagate
tracer = trace.get_tracer("support-team")
with tracer.start_as_current_span("invoke_agent orchestrator") as root:
    root.set_attribute("gen_ai.conversation.id", conversation_id)
    headers = {}; propagate.inject(headers)             # W3C trace context: traceparent header
    call_agent("billing", headers)                      # the agent calls propagate.extract(headers) and becomes a child span
    call_agent("delivery", headers)                     # --no-propagate skips inject(): each agent starts its own trace`,
  'trace_query.py': `# trace_query.py: find a run by conversation id (education-only simulation)
# Same idea as the KQL you run in Application Insights, or the Traces page in Foundry.
# options: --conversation conv_7f2   --slowest`,
  'trace_alert.py': `# trace_alert.py: alert on failing spans (education-only simulation)
# An Azure Monitor alert rule over the trace data. --error-rate 5 --window 15`,
};
const SCRIPT_NAMES = Object.keys(SCRIPTS);

/* ------------------------------------------------------------------ */
/* the scripts                                                         */
/* ------------------------------------------------------------------ */
type Runner = (argv: string[], w: World) => string;

const reviewRows = (rubric: string) => {
  const B2: Record<number, number> = { 3: 3, 4: 4, 7: 3 };
  return FILES['review-labels.jsonl'].split('\n').map((l) => JSON.parse(l) as { id: number; query: string; A: number; B: number }).map((r) => (rubric === 'v2' && B2[r.id] ? { ...r, B: B2[r.id] } : r));
};

const RUN: Record<string, Runner> = {
  'review_queue.py': (argv, w) => {
    bad(argv, ['--sample']);
    const n = num(flag(argv, '--sample'), 20);
    if (n < 5) throw new SimError('ValueError: sample at least 5 conversations or the review tells you nothing.', 'Python');
    const errors = 3;
    w.emit('mas.evaluate.review.sample', { sample: n, errors });
    return [`Traces in the last 7 days: 1,240 (3 errors, 2 flagged by users)`, `Review queue: ${n} conversations`, `  3 errors (always reviewed) + 2 user-flagged + ${n - 5} random successes`, 'Exported to review-labels.jsonl with columns: query, response, tool_calls, reviewer, human_score, note', 'Each reviewer scores against the same one-page rubric.'].join('\n');
  },
  'score_reviews.py': (argv, w) => {
    bad(argv, ['--rubric']);
    const rubric = (flag(argv, '--rubric') ?? 'v1').toLowerCase();
    if (!['v1', 'v2'].includes(rubric)) throw new SimError(`ValueError: unknown rubric '${rubric}'. Use v1 or v2.`, 'Python');
    const rows = reviewRows(rubric);
    const dis = rows.filter((r) => Math.abs(r.A - r.B) > 1);
    const agreement = Math.round((100 * (rows.length - dis.length)) / rows.length);
    w.emit('mas.evaluate.review.agree', { rubric, agreement, disagreements: dis.length });
    return [`Rubric ${rubric} · reviewers A and B · ${rows.length} rows`, `Agreement (within 1 point): ${rows.length - dis.length}/${rows.length} = ${agreement}%`, ...dis.map((r) => `  disagree on row ${r.id}: A=${r.A} B=${r.B}  "${r.query}"`), dis.length ? 'Fix the rubric, not the reviewers: row 7 shows they read "grounded" differently. Re-run with --rubric v2 after clarifying it.' : 'Reviewers agree. The rubric is clear enough to trust the scores; keep the disagreements as test cases.'].join('\n');
  },
  'eval_components.py': (argv, w) => {
    bad(argv, ['--component']);
    const c = (flag(argv, '--component') ?? 'all').toLowerCase();
    const T: Record<string, [string, string, string][]> = {
      knowledge: [['groundedness', '95%', ''], ['retrieval', '58%', ' ✗']],
      tools: [['tool_call_accuracy', '71%', ' ✗'], ['tool_selection', '97%', '']],
      prompts: [['task_adherence', '90%', ''], ['intent_resolution', '93%', '']],
      memory: [['memory_recall (custom)', '88%', '']],
    };
    const DX: Record<string, string> = {
      knowledge: 'Groundedness is high but Retrieval is low: the model is faithful to the wrong chunks. Fix chunking and the index, not the prompt.',
      tools: 'Tool selection is fine but accuracy is low: the right tool was chosen with an invented argument (row 2: ORD-0000). Tighten the schema and ask for missing values.',
      prompts: 'Both prompt-level evaluators pass. The instructions are not the problem.',
      memory: 'Recall is acceptable (88%). Re-test after any change to what is written to memory.',
    };
    if (c !== 'all' && !T[c]) throw new SimError(`KeyError: '${c}'. Components: knowledge, tools, prompts, memory, all`, 'Python');
    const picks = c === 'all' ? Object.keys(T) : [c];
    const lines = [`Dataset: team-runs.jsonl · judge: support-chat`];
    let failing = 0;
    for (const k of picks) {
      lines.push(`[${k}]`, ...T[k].map(([e, p, f]) => { if (f) failing++; return `  ${e.padEnd(24)} pass rate ${p}${f}`; }), `  → ${DX[k]}`);
    }
    w.emit('mas.evaluate.component', { component: c, failing, picks });
    return lines.join('\n');
  },
  'parallel_team.py': (argv, w) => {
    bad(argv, ['--mode', '--max-concurrency', '--backoff', '--trim-prompts']);
    const mode = (flag(argv, '--mode') ?? 'serial').toLowerCase();
    if (!['serial', 'parallel'].includes(mode)) throw new SimError(`ValueError: unknown mode '${mode}'. Use serial or parallel.`, 'Python');
    const tasks = 5, secs = 4, limit = 50000;
    const per = argv.includes('--trim-prompts') ? 10000 : 20000;
    const backoff = argv.includes('--backoff');
    const cap = mode === 'serial' ? 1 : Math.min(tasks, Math.max(1, Math.round(num(flag(argv, '--max-concurrency'), tasks))));
    const ok = Math.floor(limit / per);
    const throttled = cap * per > limit ? cap - ok : 0;
    const waves = Math.ceil(tasks / cap);
    let seconds = waves * secs, failed = 0;
    const lines = [`Mode: ${mode} · concurrency ${cap} · ${per.toLocaleString('en-US')} tokens per task · limit ${limit.toLocaleString('en-US')} tokens per minute`];
    if (throttled) {
      lines.push(`HTTP 429 Too Many Requests ×${throttled} (Retry-After: 8)`);
      if (backoff) { seconds += 8; lines.push('Backoff: waited the 8 s Retry-After, then retried → all calls succeeded'); }
      else { failed = throttled; seconds = secs + 3; lines.push(`No backoff: instant retries hit 429 again → ${throttled} tasks failed after 3 attempts`); }
    }
    lines.push(`Finished ${tasks - failed}/${tasks} tasks in about ${seconds} s${failed ? ' (incomplete)' : ''}`);
    w.emit('mas.evaluate.team', { mode, concurrency: cap, backoff, trimmed: per === 10000, throttled, failed, seconds });
    return lines.join('\n');
  },
  'context_probe.py': (argv, w) => {
    bad(argv, ['--strategy']);
    const s = (flag(argv, '--strategy') ?? 'window').toLowerCase();
    const R: Record<string, [string, string, string, string]> = {
      window: ['✗ "I don’t have your address" (turn 3 left the window)', '✗ no memory of any plan', '✗ no phone number in view', '✗ turn 12 is gone'],
      summary: ['✗ "Flat 4A" (summary changed 4B to 4A)', '✗ summary says "rejected a plan", not which', '✓ latest phone is in the summary', '✗ café dropped from the summary'],
      vector: ['✓ found the address chunk', '✗ returned the first plan: sounds similar, not the one referenced', '✗ returned an old phone number', '✓ similar text found'],
      entity: ['✓ address = Flat 4B (updated turn 31)', '✓ plan B rejected (order kept)', '✓ phone = latest value', '✗ the café was never stored as an entity'],
      hybrid: ['✓ entity: Flat 4B', '✓ entity: plan B', '✓ entity: latest phone', '✓ vector: café found'],
    };
    if (!R[s]) throw new SimError(`KeyError: '${s}'. Strategies: window, summary, vector, entity, hybrid`, 'Python');
    const passed = R[s].filter((x) => x.startsWith('✓')).length;
    const names = ['address from turn 3', '"the second plan"', 'latest phone number', 'café from turn 12'];
    const WHY: Record<string, string> = {
      window: 'Sliding-window amnesia: anything older than the window is invisible.',
      summary: 'Summary drift: each summary pass can lose or change a detail.',
      vector: 'Vector-only recall: similarity is not recency and it can’t follow a reference like "the second one".',
      entity: 'Entity continuity: named facts keep their latest value, but casual details are missed.',
      hybrid: 'Each strategy covers another strategy’s blind spot.',
    };
    w.emit('mas.evaluate.context', { strategy: s, passed, total: 4 });
    return [`Strategy: ${s} · 42-turn conversation`, ...R[s].map((r, i) => `  ${names[i].padEnd(22)} ${r}`), `Recall: ${passed}/4 · ${WHY[s]}`].join('\n');
  },
  'synth_data.py': (argv, w) => {
    bad(argv, ['--count']);
    const n = Math.round(num(flag(argv, '--count'), 50));
    if (n < 10 || n > 500) throw new SimError('ValueError: --count must be between 10 and 500 in this practice shell.', 'Python');
    mst(w).synthetic = n;
    w.emit('mas.evaluate.synthetic', { count: n });
    return [`Generated ${n} synthetic queries from the agent instructions and tool list`, '  covers: refunds over the cap, misspelt order numbers, two questions in one message, prompts in Tamil and English', 'Saved to synthetic.jsonl. Mix with the 40 real rows; have a person read a sample before trusting them.'].join('\n');
  },
  'judge_run.py': (argv, w) => {
    bad(argv, ['--prompt', '--rubric', '--calibrate']);
    const prompt = (flag(argv, '--prompt') ?? 'v1').toLowerCase();
    const rubric = (flag(argv, '--rubric') ?? 'v1').toLowerCase();
    if (!['v1', 'v2'].includes(prompt) || !['v1', 'v2'].includes(rubric)) throw new SimError("ValueError: --prompt and --rubric take v1 or v2.", 'Python');
    const calibrate = argv.includes('--calibrate');
    const score = prompt === 'v1' ? 3.6 : 4.2;
    const agreement = rubric === 'v1' ? 62 : 84;
    const lines = [`Agent prompt ${prompt} · judge rubric ${rubric} · judge model judge-gpt-4.1 (not the agent's model)`, `Mean score: ${score}/5 over ${mst(w).synthetic ? 40 + mst(w).synthetic : 40} rows`];
    lines.push(prompt === 'v1' ? 'Judge reasons: "answers are correct but long and repeat the policy"' : 'Judge reasons: "short, cites the policy once, no invented amounts"');
    if (calibrate) lines.push(`Calibration against human scores: agreement ${agreement}%${agreement < 70 ? ' ✗ the judge prefers longer answers (verbosity bias). Clarify the rubric (--rubric v2) before trusting it.' : ' ✓ good enough to trust'}`);
    w.emit('mas.evaluate.judge', { prompt, rubric, calibrate, score, agreement: calibrate ? agreement : undefined });
    return lines.join('\n');
  },
  'feedback_to_tests.py': (_argv, w) => {
    w.emit('mas.evaluate.feedback', { rows: 14 });
    return ['Feedback in the last 14 days: 212 ratings, 14 thumbs-down', 'Added 14 rows to eval-set.jsonl (query, response, user comment)', 'Next release runs the whole evaluation over them: the same mistake can’t return unnoticed.'].join('\n');
  },
  'monitor_agents.py': (argv, w) => {
    bad(argv, ['--scenario', '--remediate']);
    const rem = flag(argv, '--remediate');
    const m = mst(w);
    if (rem) {
      if (!['rollback', 'fallback', 'reindex'].includes(rem)) throw new SimError(`ValueError: unknown action '${rem}'. Use rollback, fallback or reindex.`, 'Python');
      if (!m.alerted) throw new SimError('RuntimeError: nothing to remediate. Run --scenario failures or --scenario drift first so an alert has fired.', 'Python');
      const right = (m.alerted === 'failures' && (rem === 'fallback' || rem === 'rollback')) || (m.alerted === 'drift' && (rem === 'reindex' || rem === 'rollback'));
      w.emit('mas.evaluate.remediate', { action: rem, cause: m.alerted, fit: right });
      const msg: Record<string, string> = { rollback: 'Rolled the agent back to version 6 (last good). Quality scores recovering.', fallback: 'Routed traffic to the fallback agent. Run success back to 99%.', reindex: 'Queued a re-index of the product catalog. Groundedness expected back near 4.5 after it finishes.' };
      return `${msg[rem]}\n${right ? 'This action fits the cause.' : `Note: ${rem} doesn't address a ${m.alerted} problem. Check the trace before you act.`}\nA person confirms the root cause and adds the failing cases to the test set.`;
    }
    const s = (flag(argv, '--scenario') ?? 'healthy').toLowerCase();
    const S: Record<string, string[]> = {
      healthy: ['Run success rate   99.1%   ok', 'Latency p95         2.3 s   ok', 'Token usage         2.4M', 'Groundedness (10% sample)  4.6   ok', 'No alerts.'],
      failures: ['Run success rate   91.0%   ✗ below 95%', 'Latency p95         9.4 s', 'Token usage         2.6M', 'Groundedness (10% sample)  4.5', 'ALERT: run success below 95% for 15 minutes → action group ag-agent-oncall', 'Top error: tool "get_order_status" timed out (HTTP 504)'],
      drift: ['Run success rate   98.7%   ok (no errors!)', 'Latency p95         2.5 s   ok', 'Token usage         2.4M', 'Groundedness (10% sample)  4.6 → 3.9 over 14 days   ✗', 'ALERT: evaluation score below 4.0 for 24 hours', 'Likely cause: the product catalog changed and the search index is stale'],
    };
    if (!S[s]) throw new SimError(`KeyError: '${s}'. Scenarios: healthy, failures, drift`, 'Python');
    m.alerted = s === 'healthy' ? undefined : s;
    w.emit('mas.evaluate.monitor', { scenario: s, alert: s !== 'healthy' });
    return [`Agent: refund-agent · last 7 days · scenario ${s}`, ...S[s]].join('\n');
  },
  'sla_report.py': (argv, w) => {
    bad(argv, ['--target', '--composite']);
    const target = num(flag(argv, '--target'), 99.95);
    if (target <= 0 || target > 100) throw new SimError('ValueError: --target is a percentage such as 99.9 or 99.95.', 'Python');
    if (argv.includes('--composite')) {
      const parts = [99.9, 99.95, 99.9];
      const comp = parts.reduce((a, b) => (a * b) / 100, 100);
      const met = comp >= target;
      w.emit('mas.evaluate.sla', { composite: true, availability: Number(comp.toFixed(3)), target, met });
      return [`Chain: agent app ${parts[0]}% × model endpoint ${parts[1]}% × search ${parts[2]}%`, `Composite availability: ${comp.toFixed(2)}%`, `Target ${target}%: ${met ? 'met' : 'NOT met'}. Chained services multiply, so the whole is lower than every part. Add a fallback or a second region where the maths falls short.`].join('\n');
    }
    const minutes = 30 * 24 * 60, down = 40;
    const avail = 100 * (1 - down / minutes);
    const met = avail >= target;
    w.emit('mas.evaluate.sla', { composite: false, availability: Number(avail.toFixed(3)), target, met });
    return [`Month: 30 days = ${minutes.toLocaleString('en-US')} minutes`, 'Incidents: model endpoint unavailable 40 minutes (one outage)', `Availability: ${avail.toFixed(3)}%  ·  target ${target}%  →  ${met ? 'met' : 'NOT met'}`, `Error budget at ${target}%: ${((minutes * (100 - target)) / 100).toFixed(1)} min of downtime per month; used ${down}.`, 'Latency p95 2.1 s (up and fast). Report availability and percentile latency side by side.'].join('\n');
  },
  'token_guard.py': (argv, w) => {
    bad(argv, ['--max-iterations', '--token-budget', '--trim-tool-results', '--scenario']);
    const maxIt = Math.round(num(flag(argv, '--max-iterations'), 0));
    const budget = Math.round(num(flag(argv, '--token-budget'), 0));
    const trim = argv.includes('--trim-tool-results');
    const sc = (flag(argv, '--scenario') ?? 'loop').toLowerCase();
    if (!['loop', 'bloat'].includes(sc)) throw new SimError(`ValueError: unknown scenario '${sc}'. Use loop or bloat.`, 'Python');
    const lines = [`Scenario ${sc} · max iterations ${maxIt || 'none'} · token budget ${budget || 'none'}${trim ? ' · tool results trimmed' : ''}`];
    let used = 0, it = 0, stopped = '';
    if (sc === 'loop') {
      while (!stopped) {
        it++; used += 1300;
        lines.push(`  iteration ${it}: search_plans("cheapest plan") → 0 results · ${used.toLocaleString('en-US')} tokens`);
        if (maxIt && it >= maxIt) stopped = 'max_iterations';
        else if (budget && used >= budget) stopped = 'token_budget';
        else if (it >= 40) stopped = 'platform_timeout';
      }
    } else {
      it = 1; used = trim ? 1900 : 12400;
      lines.push(`  iteration 1: search_plans → ${trim ? '5 rows, 3 fields (600 tokens)' : '1,800 rows, every field (12,000 tokens)'} · ${used.toLocaleString('en-US')} tokens`);
      if (budget && used > budget) stopped = 'token_budget';
      else lines.push('  agent answers: "Plan B at ₹799 per month"');
    }
    if (lines.length > 10) lines.splice(4, lines.length - 6, `  … (${it - 5} more identical iterations)`);
    lines.push(stopped === 'platform_timeout' ? `No limits: ${it} iterations, ${used.toLocaleString('en-US')} tokens, until the platform timeout. Nobody was told.` : stopped ? `Stopped by ${stopped} at iteration ${it} after ${used.toLocaleString('en-US')} tokens → escalated to a person with the trace attached.` : `Finished in ${it} iteration, ${used.toLocaleString('en-US')} tokens.`);
    w.emit('mas.evaluate.tokens', { scenario: sc, maxIterations: maxIt, budget, trimmed: trim, stopped: stopped || 'none', tokens: used, iterations: it });
    return lines.join('\n');
  },
  'cost_report.py': (argv, w) => {
    bad(argv, ['--group-by', '--apply-tag-policy']);
    const g = (flag(argv, '--group-by') ?? 'deployment').toLowerCase();
    const m = mst(w);
    if (argv.includes('--apply-tag-policy')) {
      m.tagged = true;
      w.emit('mas.evaluate.tagpolicy', { tag: 'team' });
      return 'Policy "Require a tag on resources: team" assigned to rg-multiagent-prod (effect: Deny)\nRemediation task tagged 6 existing resources with team=platform.\nUntagged spend from now on: ₹0. Re-run with --group-by tag:team.';
    }
    if (!['deployment', 'tag:team'].includes(g)) throw new SimError(`ValueError: unknown grouping '${g}'. Use deployment or tag:team.`, 'Python');
    if (g === 'deployment') {
      w.emit('mas.evaluate.cost', { groupBy: g, untagged: 0 });
      return ['Cost this month (illustrative, in INR): ₹69,000', '  gpt-4.1-mini (shared)    ₹51,000', '  gpt-4.1 (shared)         ₹18,000', 'Both deployments are shared by every team, so this view can’t tell you who spent what. Group by a tag to charge teams.'].join('\n');
    }
    const untagged = m.tagged ? 0 : 9000;
    w.emit('mas.evaluate.cost', { groupBy: g, untagged });
    return ['Cost this month by tag "team" (illustrative, in INR):', '  support      ₹42,000', '  sales        ₹18,000', untagged ? `  (untagged)   ₹${untagged.toLocaleString('en-IN')}  ✗ nobody to charge` : '  platform     ₹9,000  (was untagged; now owned)', untagged ? 'Fix: a policy that requires the tag, then remediate old resources (--apply-tag-policy).' : 'Every line has an owner, so a chargeback report is possible.'].join('\n');
  },
  'quota_check.py': (argv, w) => {
    bad(argv, ['--team', '--burst', '--shared']);
    const team = (flag(argv, '--team') ?? 'sales').toLowerCase();
    if (!['sales', 'support'].includes(team)) throw new SimError(`ValueError: unknown team '${team}'. Use sales or support.`, 'Python');
    const shared = argv.includes('--shared');
    const burst = argv.includes('--burst');
    const other = team === 'sales' ? 'support' : 'sales';
    const lines = [shared ? 'Layout: one shared deployment gpt-4.1-mini · 100K tokens per minute' : 'Layout: support-chat 60K TPM · sales-chat 40K TPM (an allocation per team)'];
    let throttled: string[] = [];
    if (!burst) lines.push('No burst: both teams within their allocation.');
    else if (shared) { throttled = [team, other]; lines.push(`${team} bursts to 120K tokens per minute → the shared deployment returns 429 to everyone`, `${other}: also throttled ✗ one team starved the other`); }
    else { throttled = [team]; lines.push(`${team} bursts past its own allocation → 429 for ${team} only`, `${other}: unaffected ✓`); }
    w.emit('mas.evaluate.quota', { team, shared, burst, throttled });
    lines.push(shared ? 'Cheaper to run, but no isolation.' : 'Isolation costs more deployments to manage. Quota is allocated per subscription, region and model, so plan the split.');
    return lines.join('\n');
  },
  'trace_team.py': (argv, w) => {
    bad(argv, ['--no-propagate']);
    if (!/^true$/i.test(envOf(w).AZURE_EXPERIMENTAL_ENABLE_GENAI_TRACING ?? '')) throw new SimError('WARNING: GenAI tracing is not switched on, so no spans were exported.\nSet it first: export AZURE_EXPERIMENTAL_ENABLE_GENAI_TRACING=true', 'Python');
    const prop = !argv.includes('--no-propagate');
    const m = mst(w);
    const spans = [['invoke_agent orchestrator', '6.4 s'], ['plan', '0.8 s'], ['invoke_agent billing', '1.6 s'], ['invoke_agent delivery', '3.9 s'], ['execute_tool get_order_status', '2.1 s'], ['chat support-chat', '0.9 s']];
    m.run = { conversation: 'conv_7f2', propagated: prop };
    w.emit('mas.evaluate.trace', { propagated: prop, traces: prop ? 1 : 3, spans: spans.length, conversation: 'conv_7f2' });
    if (prop) return ['Exporting to Application Insights · trace 4bf92f3577b34da6a3ce929d0e0e4736 · conversation conv_7f2', ...spans.map(([n, t], i) => `${i ? '  └ ' : ''}${n}  ${t}`), '1 trace, 6 spans, one correlation id. The slowest span is execute_tool get_order_status.'].join('\n');
    return ['Exporting to Application Insights · traceparent not passed to the agents', '  trace 4bf92f35…  invoke_agent orchestrator, plan, chat support-chat', '  trace 9a1c77e0…  invoke_agent billing', '  trace c03d52b8…  invoke_agent delivery, execute_tool get_order_status', '3 separate traces, 3 ids. Each agent started its own trace, so nothing links them. Pass the W3C trace context (inject then extract).'].join('\n');
  },
  'trace_query.py': (argv, w) => {
    bad(argv, ['--conversation', '--slowest']);
    const run = mst(w).run;
    if (!run) throw new SimError('LookupError: no traces found. Run python trace_team.py first (with tracing switched on).', 'Python');
    const c = flag(argv, '--conversation');
    if (!c) throw new SimError('error: --conversation is required, for example --conversation conv_7f2', 'Python');
    if (c !== run.conversation) throw new SimError(`LookupError: no run with conversation id '${c}'. Last run: ${run.conversation}`, 'Python');
    const slowest = argv.includes('--slowest');
    if (!run.propagated) {
      w.emit('mas.evaluate.trace.query', { conversation: c, joined: false, slowest });
      return `Conversation ${c}: found 1 of 3 traces (the orchestrator's). The billing and delivery spans have other trace ids, so this query can't show them.`;
    }
    w.emit('mas.evaluate.trace.query', { conversation: c, joined: true, slowest });
    return slowest ? 'Slowest span in conversation conv_7f2: execute_tool get_order_status (2.1 s), child of invoke_agent delivery.\nThe model call (chat support-chat) took 0.9 s, so the fix is in the tool or its backend, not the prompt.' : 'Conversation conv_7f2 · trace 4bf92f35… · 6 spans in order:\n  invoke_agent orchestrator 6.4 s\n    plan 0.8 s\n    invoke_agent billing 1.6 s\n    invoke_agent delivery 3.9 s\n      execute_tool get_order_status 2.1 s\n    chat support-chat 0.9 s';
  },
  'trace_alert.py': (argv, w) => {
    bad(argv, ['--error-rate', '--window']);
    const rate = num(flag(argv, '--error-rate'), 5), win = num(flag(argv, '--window'), 15);
    if (rate <= 0 || rate > 100) throw new SimError('ValueError: --error-rate is a percentage between 1 and 100.', 'Python');
    w.emit('mas.evaluate.trace.alert', { rate, window: win });
    return `Alert rule created: failed spans > ${rate}% over ${win} minutes → action group ag-agent-oncall (the email includes the trace link).`;
  },
};

/* ------------------------------------------------------------------ */
/* exports                                                             */
/* ------------------------------------------------------------------ */
export function az(_tokens: string[], _w: World): AdminOut | null { return null; }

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

export function shell(tokens: string[], w: World): AdminOut | null {
  const c = tokens[0]?.toLowerCase();
  const rest = tokens.slice(1);
  if (c === 'cat' && rest[0] && (SCRIPTS[rest[0]] || FILES[rest[0]])) {
    w.emit('py.view', { file: rest[0] });
    return { out: SCRIPTS[rest[0]] ?? FILES[rest[0]] };
  }
  if ((c === 'python' || c === 'python3') && rest[0] && RUN[rest[0]]) return python(rest[0], rest.slice(1), w);
  return null;
}

export const COMPLETIONS: string[] = [...SCRIPT_NAMES.map((s) => `python ${s}`), ...SCRIPT_NAMES.map((s) => `cat ${s}`), ...Object.keys(FILES).map((s) => `cat ${s}`)];
