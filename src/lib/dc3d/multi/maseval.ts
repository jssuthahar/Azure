import { THREE, C, v, mat, box, cyl, person, ground, plate, glow, Packets, after, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl, type Tone } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/**
 * AI-500 evaluate, optimize and monitor: a control room over a running agent
 * team. Ten stations, one per lesson, in syllabus order: human review,
 * component evaluators, serial vs parallel with 429s, context window failures,
 * the LLM judge loop, health and drift, SLA gauges, token meters, cost by team
 * and one correlated trace. Step order matches SCENE in
 * src/data/ai-500/areas/evaluate/scene.ts.
 */
type Kind = 'doc' | 'tool' | 'board' | 'bot' | 'person';
interface NodeSpec { key: string; kind: Kind; dx: number; dz: number; color: number; label: string; ly?: number; strong?: boolean }
const n = (key: string, kind: Kind, dx: number, dz: number, color: number, label: string, ly = 3.6, strong = false): NodeSpec => ({ key, kind, dx, dz, color, label, ly, strong });

const STATIONS: NodeSpec[][] = [
  /* 0 human review */ [
    n('0ans', 'doc', -13, 0, 0xffffff, '🤖 Agent answer: “refund approved”'),
    n('0rub', 'tool', -5, 0, C.amber, '📋 Rubric: correct · grounded · safe · clear', 3.8, true),
    n('0r1', 'person', 3, -6, C.azure, '🧑 Reviewer A', 4.2),
    n('0r2', 'person', 3, 6, C.green, '🧑‍💼 Reviewer B', 4.2),
    n('0out', 'board', 12, 0, 0x223355, 'Send an answer for review', 3.2),
  ],
  /* 1 evaluate components */ [
    n('1run', 'doc', -13, 0, 0xffffff, '🗂️ test conversations'),
    n('1mem', 'tool', -3, -8, C.purple, '🧠 Memory: recall check', 3.8, true),
    n('1kn', 'tool', -3, -2.7, C.green, '📚 Knowledge: groundedness + retrieval', 3.8, true),
    n('1tl', 'tool', -3, 2.7, C.amber, '🔧 Tools: call accuracy + selection', 3.8, true),
    n('1pr', 'tool', -3, 8, C.azure, '📝 Prompt: task adherence + intent', 3.8, true),
    n('1out', 'board', 10, 0, 0x223355, 'Run an evaluator', 3.2),
  ],
  /* 2 task duration */ [
    n('2req', 'doc', -14, 0, 0xffffff, '📥 5 independent sub-tasks'),
    n('2se', 'tool', -5, -6, C.azure, '⏱ Serial: one after another', 3.8, true),
    n('2pa', 'tool', -5, 6, C.purple, '🔀 Parallel: fan out, then merge', 3.8, true),
    n('2lim', 'tool', 4, 0, C.red, '🚦 Deployment limit: 50K tokens/min', 3.8, true),
    n('2out', 'board', 12, 0, 0x223355, 'Run the team', 3.2),
  ],
  /* 3 context window */ [
    n('3conv', 'doc', -14, 0, 0xffffff, '💬 40-turn conversation'),
    n('3sw', 'tool', -6, -8, C.amber, '🪟 Sliding window: last 10 turns', 3.8, true),
    n('3sm', 'tool', -6, -2.7, C.purple, '📝 Rolling summary', 3.8, true),
    n('3vc', 'tool', -6, 2.7, C.azure, '🔎 Vector memory', 3.8, true),
    n('3en', 'tool', -6, 8, C.green, '🏷️ Entity facts', 3.8, true),
    n('3out', 'board', 9, 0, 0x223355, 'Ask about turn 3', 3.2),
  ],
  /* 4 judge loop */ [
    n('4in', 'doc', -14, 0, 0xffffff, '🗂️ real + synthetic prompts'),
    n('4ag', 'bot', -7, 0, C.purple, '🤖 agent (prompt v1)', 5.6, true),
    n('4jd', 'tool', 0, -6, C.amber, '⚖️ LLM judge + rubric', 3.8, true),
    n('4hu', 'person', 0, 6, C.green, '🧑 Human spot-check', 4.2),
    n('4fb', 'tool', 8, 0, C.azure, '👍 User feedback', 3.8),
    n('4out', 'board', 13, 7, 0x223355, 'Improve the agent', 3.2),
  ],
  /* 5 health and drift */ [
    n('5tr', 'doc', -14, 0, 0xffffff, '📈 production traces'),
    n('5hl', 'tool', -6, -6, C.green, '❤️ Health: success + latency', 3.8, true),
    n('5dr', 'tool', -6, 6, C.purple, '🌊 Drift: quality scores over time', 3.8, true),
    n('5al', 'tool', 3, 0, C.amber, '🔔 Alert rule', 3.8, true),
    n('5fx', 'tool', 10, 0, C.azure, '🛠️ Remediation: rollback / fallback', 3.8, true),
    n('5out', 'board', 13, 7, 0x223355, 'Watch production', 3.2),
  ],
  /* 6 availability and SLA */ [
    n('6pr', 'doc', -14, 0, 0xffffff, '🌐 availability test every 5 min'),
    n('6ag', 'bot', -6, -5, C.purple, '🤖 agent app', 5.6, true),
    n('6md', 'tool', -6, 5, C.azure, '🧠 model endpoint', 3.8, true),
    n('6sl', 'tool', 4, 0, C.amber, '📐 SLA gauge: 99.9% target', 3.8, true),
    n('6out', 'board', 12, 0, 0x223355, 'Check the month', 3.2),
  ],
  /* 7 tokens and loops */ [
    n('7in', 'doc', -14, 0, 0xffffff, '💬 “Find the cheapest plan”'),
    n('7ag', 'bot', -6, 0, C.purple, '🤖 planner agent', 5.6, true),
    n('7tl', 'tool', 2, -6, C.amber, '🔧 search_plans tool', 3.8, true),
    n('7mt', 'tool', 2, 6, C.azure, '🧮 Token meter: 8,000 per run', 3.8, true),
    n('7lp', 'tool', 9, 0, C.red, '🧱 Loop limit: 6 iterations', 3.8, true),
    n('7out', 'board', 13, 7, 0x223355, 'Run the agent', 3.2),
  ],
  /* 8 cost */ [
    n('8us', 'doc', -14, 0, 0xffffff, '📊 token usage by deployment'),
    n('8t1', 'tool', -5, -7, C.azure, '🏷️ team = support', 3.8, true),
    n('8t2', 'tool', -5, 0, C.green, '🏷️ team = sales', 3.8, true),
    n('8t3', 'tool', -5, 7, C.red, '❔ untagged', 3.8, true),
    n('8bd', 'tool', 4, -4, C.amber, '💲 Budget with alerts', 3.8, true),
    n('8qt', 'tool', 4, 4, C.purple, '📏 Quota per deployment', 3.8, true),
    n('8out', 'board', 12, 0, 0x223355, 'Read the bill', 3.2),
  ],
  /* 9 tracing */ [
    n('9u', 'person', -14, 0, C.azure, '🙋 User request', 4.2),
    n('9or', 'bot', -7, 0, C.purple, '🧭 orchestrator', 5.6, true),
    n('9a1', 'bot', 0, -6, C.green, '💳 billing agent', 5.4),
    n('9a2', 'bot', 0, 6, C.amber, '🚚 delivery agent', 5.4),
    n('9tl', 'tool', 7, 6, C.azure, '🔧 get_order_status', 3.8),
    n('9ai', 'tool', 8, -6, C.purple, '📈 Application Insights', 3.8, true),
    n('9out', 'board', 13, 0, 0x223355, 'Run the team', 3.2),
  ],
];

interface Act { path?: string[]; paths?: string[][]; color: number; flash?: [string, 'ok' | 'bad' | 'warn'][]; set?: Record<string, string>; hud: string; tone: Tone; then?: Act }
const ACTS: Record<string, Act> = {
  // 0 human review
  agree: { paths: [['0ans', '0rub', '0r1', '0out'], ['0rub', '0r2', '0out']], color: C.green, flash: [['0out', 'ok']], set: { '0out': 'A 4/5 · B 4/5 → agree. Ship, and keep it as a test case ✅' }, hud: '🧑 Two reviewers used the same rubric and landed on the same score. Agreement like this means the rubric is clear and the answer is fit to release.', tone: 'ok' },
  split: { paths: [['0ans', '0rub', '0r1', '0out'], ['0rub', '0r2', '0out']], color: C.amber, flash: [['0out', 'warn']], set: { '0out': 'A 5/5 · B 2/5 → disagree ⚠️ third reviewer + sharper rubric' }, hud: '⚠️ The reviewers disagree, so one number can’t be trusted. Bring a third reviewer, then rewrite the rubric line that caused it (here, “what counts as grounded”).', tone: 'bad' },
  unsafe: { path: ['0ans', '0rub', '0r2', '0out'], color: C.red, flash: [['0r2', 'bad'], ['0out', 'bad']], set: { '0out': '🚩 Flagged: promised a refund the policy forbids → blocked, added to the test set' }, hud: '🚩 A person caught a policy break that an average score would hide. Block the release, log the cause, and add the case to the dataset so every later version is tested on it.', tone: 'bad' },
  // 1 evaluate components
  memory: { path: ['1run', '1mem', '1out'], color: C.purple, flash: [['1mem', 'bad'], ['1out', 'bad']], set: { '1out': 'Recall of “prefers WhatsApp” after 3 sessions: 2 of 5 ✗ → memory problem' }, hud: '🧠 The agent forgot a stored preference in 3 of 5 later sessions. That is a memory failure, not a prompt or a tool failure, so you fix the memory write or scope.', tone: 'bad' },
  knowledge: { path: ['1run', '1kn', '1out'], color: C.green, flash: [['1kn', 'warn'], ['1out', 'warn']], set: { '1out': 'Groundedness 5/5 but retrieval 2/5 ✗ the right chunk was never fetched' }, hud: '📚 The answer is faithful to what it was given, but the wrong chunk was given. Groundedness alone passes this. A retrieval score finds the real fault.', tone: 'bad' },
  tools: { path: ['1run', '1tl', '1out'], color: C.amber, flash: [['1tl', 'bad'], ['1out', 'bad']], set: { '1out': 'Tool call accuracy 2/5 ✗ order_id “ORD-0000” was invented' }, hud: '🔧 The agent called the right tool with an argument the user never gave. Tool call accuracy catches it. Tool selection would not, because the tool choice was correct.', tone: 'bad' },
  prompts: { path: ['1run', '1pr', '1out'], color: C.azure, flash: [['1pr', 'ok'], ['1out', 'ok']], set: { '1out': 'Prompt v1: task adherence 6/10 · prompt v2: 9/10 ✅ same dataset' }, hud: '📝 Same test set, two prompt versions. Version 2 follows its instructions far more often, so the change is proven, not guessed.', tone: 'ok' },
  // 2 task duration
  serial: { path: ['2req', '2se', '2out'], color: C.azure, flash: [['2out', 'warn']], set: { '2out': '5 tasks × 4 s one after another = 20 s' }, hud: '⏱ Run in a line, the times add up: 20 seconds. That is fine only when each task needs the result of the one before.', tone: 'info' },
  parallel: { paths: [['2req', '2pa', '2out'], ['2req', '2pa', '2out']], color: C.green, flash: [['2out', 'ok']], set: { '2out': '5 independent tasks in parallel ≈ 4 s (the slowest one)' }, hud: '🔀 The tasks don’t depend on each other, so they ran together and the total is about the slowest one. Same tokens, much less waiting.', tone: 'ok' },
  burst: { paths: [['2req', '2pa', '2lim'], ['2req', '2pa', '2lim']], color: C.red, flash: [['2lim', 'bad'], ['2out', 'bad']], set: { '2lim': '429 ×3 · Retry-After 8 s', '2out': 'All five at once: 3 calls got 429, instant retries failed → 3 of 5 tasks lost ✗' }, hud: '🚦 Five calls at once pushed past the deployment’s tokens-per-minute limit. Three got HTTP 429. Retrying instantly hits the same wall, so those tasks were lost.', tone: 'bad' },
  tuned: { paths: [['2req', '2pa', '2lim', '2out']], color: C.green, flash: [['2lim', 'ok'], ['2out', 'ok']], set: { '2lim': 'concurrency 3 · backoff + Retry-After', '2out': 'Parallel 3 + backoff + prompts trimmed: 8 s, zero failed ✅' }, hud: '✅ Cap the concurrency, honour Retry-After with backoff, and trim the prompts so each call uses fewer tokens. Fast and no failures.', tone: 'ok' },
  // 3 context window
  slide: { path: ['3conv', '3sw', '3out'], color: C.amber, flash: [['3sw', 'bad'], ['3out', 'bad']], set: { '3out': '“I don’t have your address.” ✗ turn 3 slid out of the window (amnesia)' }, hud: '🪟 The window only keeps the last 10 turns, so the address given in turn 3 is gone. The agent isn’t lying, it simply can’t see it. That is sliding-window amnesia.', tone: 'bad' },
  summary: { path: ['3conv', '3sm', '3out'], color: C.purple, flash: [['3sm', 'warn'], ['3out', 'bad']], set: { '3out': '“Flat 4A, Anna Nagar” ✗ summary shortened 4B to 4A (drift)' }, hud: '📝 A summary of a summary lost one detail and invented another. Each pass drifts a little further from what was said. Keep exact values out of free-text summaries.', tone: 'bad' },
  vector: { path: ['3conv', '3vc', '3out'], color: C.azure, flash: [['3vc', 'warn'], ['3out', 'bad']], set: { '3out': 'Found 3 “address” chunks, picked the old flat ✗ no sense of “latest” or “the second one”' }, hud: '🔎 Similarity search finds text that sounds alike, not text that is current or that “it” refers to. Vector-only recall mixes up old and new facts and loses references.', tone: 'bad' },
  entity: { path: ['3conv', '3en', '3out'], color: C.green, flash: [['3en', 'ok'], ['3out', 'ok']], set: { '3out': '“Flat 4B, Anna Nagar (updated in turn 31)” ✅ entity kept, latest value wins' }, hud: '🏷️ An entity store holds named facts with a latest value, so “my address” always resolves to the current one. Pair it with a window and retrieval for the long tail.', tone: 'ok' },
  // 4 judge loop
  judge: { path: ['4in', '4ag', '4jd', '4out'], color: C.amber, flash: [['4jd', 'ok'], ['4out', 'ok']], set: { '4out': 'v1 scores 3.6/5, judge says “too long” → prompt v2 scores 4.2/5 ✅' }, hud: '⚖️ The judge scored every answer against a written rubric and gave a reason. The reason led to one prompt change, and the next run proved it helped.', tone: 'ok' },
  bias: { path: ['4in', '4ag', '4jd', '4hu', '4out'], color: C.red, flash: [['4jd', 'bad'], ['4out', 'warn']], set: { '4out': 'Judge vs humans agree on 62% ✗ judge prefers longer answers → fix the rubric' }, hud: '🧑 A judge is a model, so it has habits. This one likes long answers. Spot-check a sample with humans, measure agreement, and fix the rubric before trusting its scores.', tone: 'bad' },
  synthetic: { path: ['4in', '4ag', '4jd', '4out'], color: C.purple, flash: [['4in', 'ok'], ['4out', 'ok']], set: { '4in': '🗂️ 40 real + 200 synthetic prompts', '4out': 'Synthetic cases covered 6 edge cases the real logs never had ✅' }, hud: '🗂️ Generated prompts fill the gaps in real traffic, such as rare refund types and tricky wording. Mix them with real data and review a sample, never replace real data.', tone: 'ok' },
  feedback: { path: ['4fb', '4in', '4ag', '4out'], color: C.azure, flash: [['4fb', 'ok'], ['4out', 'ok']], set: { '4out': '14 thumbs-down rows → added to the eval set → next release regression-tested ✅' }, hud: '👍 Real users told you where it failed. Turning each thumbs-down into a test case closes the loop: the same mistake can’t quietly return.', tone: 'ok' },
  // 5 health and drift
  healthy: { path: ['5tr', '5hl', '5out'], color: C.green, flash: [['5hl', 'ok'], ['5out', 'ok']], set: { '5out': 'Run success 99.1% · p95 2.3 s · groundedness 4.6 ✅' }, hud: '❤️ Health looks fine: runs succeed, latency is steady and quality scores sit where they did at release.', tone: 'ok' },
  failures: { path: ['5tr', '5hl', '5al', '5fx', '5out'], color: C.red, flash: [['5hl', 'bad'], ['5al', 'bad'], ['5out', 'warn']], set: { '5out': 'Run success 91% (<95%) → alert → fallback agent takes over' }, hud: '🔔 Failed workflow runs pushed success below the 95% line, the alert fired, and the fallback path kept customers served while someone looked at the trace.', tone: 'bad' },
  drift: { path: ['5tr', '5dr', '5al', '5out'], color: C.purple, flash: [['5dr', 'bad'], ['5al', 'warn'], ['5out', 'warn']], set: { '5out': 'Groundedness 4.6 → 3.9 over 2 weeks, no errors at all ⚠️ quality drift' }, hud: '🌊 Nothing crashed, yet quality slid. The catalog changed, the index went stale and answers got worse. Only a continuous quality score shows this, error rates won’t.', tone: 'bad' },
  remediate: { path: ['5al', '5fx', '5out'], color: C.green, flash: [['5fx', 'ok'], ['5out', 'ok']], set: { '5out': 'Rolled back to agent v3 · re-index queued · groundedness back to 4.5 ✅' }, hud: '🛠️ Remediation is decided in advance: roll back the agent version, switch to a fallback, or re-index. The alert starts the fix, a person confirms the root cause.', tone: 'ok' },
  // 6 availability and SLA
  up: { path: ['6pr', '6ag', '6md', '6sl', '6out'], color: C.green, flash: [['6sl', 'ok'], ['6out', 'ok']], set: { '6out': 'All probes passed · p95 2.1 s · 99.97% this month ✅' }, hud: '🌐 The availability test calls the agent every five minutes, so you know it is up before a user tells you. The gauge sits above the target.', tone: 'ok' },
  slow: { path: ['6pr', '6ag', '6md', '6sl', '6out'], color: C.amber, flash: [['6md', 'warn'], ['6out', 'warn']], set: { '6out': 'Up, but p95 latency 14 s ⚠️ model throttling → latency alert' }, hud: '🐢 “Up” isn’t the same as “good”. The service answered, but too slowly for a chat. Track latency percentiles as well as availability.', tone: 'bad' },
  outage: { path: ['6pr', '6ag', '6md', '6sl', '6out'], color: C.red, flash: [['6md', 'bad'], ['6sl', 'bad'], ['6out', 'bad']], set: { '6out': 'Model endpoint down 40 min → month 99.91% < 99.95% target ✗ SLA at risk' }, hud: '📉 One 40-minute outage used more than the monthly error budget. Measure the real percentage against the promise, and decide whether you need a second region.', tone: 'bad' },
  composite: { path: ['6ag', '6md', '6sl', '6out'], color: C.azure, flash: [['6sl', 'warn'], ['6out', 'warn']], set: { '6out': '99.9% × 99.95% × 99.9% ≈ 99.75% composite → below a 99.9% promise ✗' }, hud: '📐 Chained services multiply their availability, so the whole is lower than any single part. To promise 99.9% you need redundancy or a fallback, not just good parts.', tone: 'info' },
  // 7 tokens and loops
  normal: { path: ['7in', '7ag', '7tl', '7ag', '7mt', '7out'], color: C.green, flash: [['7mt', 'ok'], ['7out', 'ok']], set: { '7out': '3 iterations · 3,200 tokens of 8,000 ✅ answered' }, hud: '✅ The agent searched, compared and answered in three loops, well inside the token budget.', tone: 'ok' },
  loop: { path: ['7in', '7ag', '7tl', '7ag', '7tl', '7ag', '7lp', '7out'], color: C.red, flash: [['7lp', 'bad'], ['7out', 'bad']], set: { '7out': 'Same search ×6 → stopped by max iterations at 7,800 tokens: escalated 🧱' }, hud: '🔁 The tool kept returning nothing and the agent kept repeating the same call. The loop limit stopped it at six, so it cost 7,800 tokens instead of an endless bill.', tone: 'bad' },
  bloat: { path: ['7in', '7ag', '7tl', '7mt', '7out'], color: C.amber, flash: [['7tl', 'warn'], ['7mt', 'bad'], ['7out', 'bad']], set: { '7tl': 'returns 12,000 tokens of JSON', '7out': '9,400 tokens used in one step ✗ over the 8,000 run budget' }, hud: '📦 The tool returned the whole database row set. Every later turn pays for those tokens again. Large tool results are the quiet budget-eater.', tone: 'bad' },
  trim: { path: ['7in', '7ag', '7tl', '7mt', '7out'], color: C.green, flash: [['7tl', 'ok'], ['7mt', 'ok'], ['7out', 'ok']], set: { '7tl': 'returns 3 fields, top 5 rows · 600 tokens', '7out': '1,900 tokens for the run ✅ same answer, a fifth of the cost' }, hud: '✂️ Return only the fields and rows the agent needs. Same answer, far fewer tokens, and the run stays well under budget.', tone: 'ok' },
  // 8 cost
  bytag: { path: ['8us', '8t1', '8t2', '8t3', '8out'], color: C.azure, flash: [['8t3', 'bad'], ['8out', 'warn']], set: { '8out': 'support ₹42,000 · sales ₹18,000 · untagged ₹9,000 ✗ nobody to charge' }, hud: '🏷️ Tags split the bill by team, but ₹9,000 has no tag, so it can’t be charged to anyone. Enforce the tag with a policy so new resources can’t skip it.', tone: 'bad' },
  budget: { path: ['8us', '8bd', '8out'], color: C.amber, flash: [['8bd', 'warn'], ['8out', 'warn']], set: { '8out': '80% of the monthly budget reached on day 19 → email to the owner ⚠️' }, hud: '💲 A budget doesn’t stop spending by itself. It warns at the thresholds you pick, and an action group can start an action. Forecast alerts warn you earlier still.', tone: 'info' },
  quota: { path: ['8us', '8qt', '8t2', '8out'], color: C.red, flash: [['8qt', 'bad'], ['8t2', 'bad'], ['8out', 'bad']], set: { '8out': 'sales used its whole allocation → 429 for sales only, support unaffected 🚦' }, hud: '📏 Giving each team its own deployment and quota means one team’s burst can’t starve another. The cost of that is more deployments to manage.', tone: 'info' },
  // 9 tracing
  trace: { paths: [['9u', '9or', '9a1', '9ai'], ['9or', '9a2', '9tl', '9ai']], color: C.green, flash: [['9ai', 'ok'], ['9out', 'ok']], set: { '9out': 'trace 4bf9… · 1 correlation id · 6 spans · slowest: execute_tool get_order_status 2.1 s ✅' }, hud: '📈 One request became one trace. Every agent and the tool call carry the same ID, so you can follow the run from the user to the slow tool call in one view.', tone: 'ok', then: { path: ['9ai', '9out'], color: C.green, flash: [['9out', 'ok']], hud: '📈 Open the trace and the slowest span is obvious: the delivery tool, not the model.', tone: 'ok' } },
  orphan: { paths: [['9u', '9or', '9a1', '9ai'], ['9or', '9a2', '9ai']], color: C.red, flash: [['9a1', 'bad'], ['9a2', 'bad'], ['9out', 'bad']], set: { '9out': '3 separate traces, 3 different ids ✗ nothing links them' }, hud: '✂️ The orchestrator didn’t pass the trace context along, so each agent started a fresh trace. You have the pieces but no way to join them. Propagate the context on every hop.', tone: 'bad' },
  find: { path: ['9u', '9ai', '9out'], color: C.azure, flash: [['9ai', 'ok'], ['9out', 'ok']], set: { '9out': 'Searched conversation id conv_7f2 → the whole run, every agent, in order' }, hud: '🔎 A correlation or conversation ID turns “a customer complained” into one query. Log it in the reply or a support ticket so you can find the run.', tone: 'ok' },
  alert: { path: ['9ai', '9out'], color: C.amber, flash: [['9ai', 'warn'], ['9out', 'warn']], set: { '9out': '🔔 Alert: error spans > 5% in 15 min → on-call gets the trace link' }, hud: '🔔 An alert rule over the trace data pages someone with a link to a failing run, so they start from evidence instead of guessing.', tone: 'info' },
};
// Which action belongs to which station (so a stray id from another step does nothing).
const ACTS_AT: Record<number, string[]> = {
  0: ['agree', 'split', 'unsafe'], 1: ['memory', 'knowledge', 'tools', 'prompts'], 2: ['serial', 'parallel', 'burst', 'tuned'], 3: ['slide', 'summary', 'vector', 'entity'],
  4: ['judge', 'bias', 'synthetic', 'feedback'], 5: ['healthy', 'failures', 'drift', 'remediate'], 6: ['up', 'slow', 'outage', 'composite'], 7: ['normal', 'loop', 'bloat', 'trim'],
  8: ['bytag', 'budget', 'quota'], 9: ['trace', 'orphan', 'find', 'alert'],
};

export function maseval({ stage, hud, cost }: Ctx): Ctl {
  const S = stage.scene;
  ground(stage, 190, 0xdde6ef);
  const packets = new Packets(stage, 0.4);
  const later = after(stage);
  const solid = (c: number, e = 0.25) => mat(c, { emissive: c, emissiveIntensity: e });
  const L = stepLabels(stage);

  // 4 columns of stations; step k lives at ST[k].
  const ST: [number, number][] = STATIONS.map((_, k) => [((k % 4) - 1.5) * 40, (Math.floor(k / 4) - 1) * 32]);
  const PLATES = [0xe3ecf7, 0xeee8f8, 0xe2f0e4, 0xf7ece0, 0xe0eef2, 0xe9e4f5, 0xf0e8e8];
  ST.forEach(([x, z], k) => S.add(plate(34, 22, PLATES[k % PLATES.length], [x, 0, z])));

  interface Node { m: M; p: V3; base: number; baseE: number; text: string; lbl: ReturnType<typeof L.add>; step: number }
  const nodes = new Map<string, Node>();
  STATIONS.forEach((spec, k) => spec.forEach((s) => {
    const p: V3 = [ST[k][0] + s.dx, 0.1, ST[k][1] + s.dz];
    const baseE = s.kind === 'doc' ? 0.08 : s.kind === 'board' ? 0.4 : 0.3;
    const m = solid(s.color, baseE);
    if (s.kind === 'doc') S.add(box(2.4, 3, 0.4, m, p));
    else if (s.kind === 'tool') S.add(box(4, 3, 3.4, m, p));
    else if (s.kind === 'board') { m.emissive.setHex(0x223355); S.add(box(5.6, 3.2, 0.4, m, p)); }
    else if (s.kind === 'person') S.add(person(s.color, p, 1.7));
    else { const g = new THREE.Group(); g.add(cyl(1.1, 2.2, m, [0, 0, 0])); const head = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), m); head.position.y = 3.1; g.add(head); g.position.set(...p); S.add(g); }
    const lbl = L.add(s.label, [p[0], p[1] + (s.ly ?? 3.6), p[2]], [k], s.strong ? 'd3-label-strong' : '');
    nodes.set(s.key, { m, p, base: s.kind === 'board' ? 0x223355 : s.color, baseE, text: s.label, lbl, step: k });
  }));

  const hi = (p: V3): V3 => [p[0], 1.8, p[2]];
  const hop = (a: string, b: string, color: number, done: () => void) => {
    const A = nodes.get(a)!.p, B = nodes.get(b)!.p;
    packets.send(curve(hi(A), [(A[0] + B[0]) / 2, 5, (A[2] + B[2]) / 2], hi(B)), color, 0.75, done);
  };
  const pulse = (key: string, c: number) => { const nd = nodes.get(key); if (!nd) return; glow(nd.m, c, 1); later(0.7, () => glow(nd.m, nd.base, nd.baseE)); };
  const settle = (key: string, tone: 'ok' | 'bad' | 'warn') => { const nd = nodes.get(key); if (!nd) return; const c = tone === 'ok' ? C.green : tone === 'bad' ? C.red : C.amber; glow(nd.m, c, 0.9); later(2.4, () => glow(nd.m, nd.base, nd.baseE)); };
  const walk = (path: string[], color: number, done: () => void, i = 0) => {
    if (i >= path.length - 1) { done(); return; }
    hop(path[i], path[i + 1], color, () => { if (path[i + 1] !== path[path.length - 1]) pulse(path[i + 1], C.amber); walk(path, color, done, i + 1); });
  };

  let step = 0;
  const reset = () => { nodes.forEach((nd) => { nd.lbl.set(nd.text); glow(nd.m, nd.base, nd.baseE); }); };

  const play = (a: Act) => {
    const paths = a.paths ?? [a.path ?? []];
    let left = paths.length;
    const finish = () => {
      a.flash?.forEach(([k, t]) => settle(k, t));
      if (a.set) Object.entries(a.set).forEach(([k, t]) => nodes.get(k)?.lbl.set(t));
      hud(a.hud, a.tone);
      if (a.then) later(1.1, () => play(a.then!));
    };
    paths.forEach((p) => walk(p, a.color, () => { if (--left === 0) finish(); }));
  };

  return {
    go(i) {
      step = i;
      later.cancelAll();
      packets.clear();
      hud('');
      L.show(i);
      reset();
      cost(0, 'month', '');
      const [cx, cz] = ST[i];
      stage.fly([cx, 19, cz + 27], [cx, 1, cz]);
      if (i === 0) hud('A control room over a running agent team. Send an answer to the reviewers.', 'info');
    },
    act(id) {
      if (!(ACTS_AT[step] ?? []).includes(id)) return;
      packets.clear();
      later.cancelAll();
      nodes.forEach((nd) => { if (nd.step === step) { nd.lbl.set(nd.text); glow(nd.m, nd.base, nd.baseE); } });
      play(ACTS[id]);
    },
  };
}
