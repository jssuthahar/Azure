import { THREE, C, v, mat, box, person, ground, plate, glow, Packets, after, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/** [key, label, color]: first node is the source, last node is the output board, the rest are the parts of the design. */
type N = [string, string, number];
interface A { p: string[]; bad?: boolean; out: string; hud: string }

/**
 * AI-300 Quality and observability: six stations, one per lesson idea. Each
 * station is a small evaluation or monitoring flow (source, parts, output
 * board); the action buttons in SCENE (src/data/ai-300/areas/quality/scene.ts)
 * send a packet along a path and show whether the check held. Step order
 * matches SCENE. Numbers are teaching examples, not product limits.
 */
const ST_NODES: N[][] = [
  [['in', '📋 Test row: query, context, response', 0], ['map', '🗺️ Data mapping: ${data.*}', C.amber], ['gr', '🎯 Groundedness', C.purple], ['rel', '🔎 Relevance', C.azure], ['cf', '✍️ Coherence + fluency', C.green], ['out', '…', 0]],
  [['in', '😈 Adversarial test prompts', 0], ['sim', '🧪 Adversarial simulator', C.purple], ['sf', '🛡️ Hate, sexual, violence, self-harm', C.azure], ['pm', '©️ Protected material', C.amber], ['ia', '🕳️ Indirect attack (jailbreak)', C.red], ['out', '…', 0]],
  [['in', '🔀 Pull request edits the prompt', 0], ['ci', '⚙️ GitHub Actions run', C.azure], ['bi', '📏 Built-in evaluators', C.green], ['cu', '🧩 Custom evaluator', C.purple], ['gate', '🚦 Quality gate: thresholds', C.amber], ['out', '…', 0]],
  [['in', '👥 Production traffic', 0], ['tel', '📡 Requests, tokens, latency', C.azure], ['dash', '📊 Monitoring dashboard', C.purple], ['ce', '🔁 Continuous evaluation (sampled)', C.green], ['al', '🔔 Azure Monitor alert', C.amber], ['out', '…', 0]],
  [['in', '💬 One model call', 0], ['tok', '🔢 Prompt + completion tokens', C.azure], ['team', '🏷️ Tagged by team', C.purple], ['opt', '✂️ Trim prompt, cap max tokens', C.green], ['bud', '💲 Budget + alert', C.amber], ['out', '…', 0]],
  [['in', '🐞 A wrong answer in production', 0], ['tr', '🧵 OpenTelemetry trace', C.azure], ['lg', '📝 Diagnostic logs', C.purple], ['rec', '🔒 Content recording (opt in)', C.amber], ['dbg', '🔬 Span: tool returned nothing', C.red], ['out', '…', 0]],
];

const ACTS: Record<string, A>[] = [
  { grounded: { p: ['in', 'map', 'gr', 'out'], out: 'Groundedness 5 / 5: every claim is in the context', hud: '✅ A grounded answer only says what the retrieved context supports. The evaluator reads the response against the context.' },
    invented: { p: ['in', 'map', 'gr'], bad: true, out: 'Groundedness 1 / 5: "90 days" is not in the context', hud: '⛔ The answer sounds fine but invents a 90-day window. Groundedness catches claims the context never made.' },
    offtopic: { p: ['in', 'map', 'rel'], bad: true, out: 'Relevance 2 / 5: answers a different question', hud: '⛔ Relevance asks whether the response addresses the query. A true but unrelated answer still scores low.' },
    fluent: { p: ['in', 'map', 'cf', 'out'], out: 'Coherence 5, fluency 5 (but nothing says it is correct)', hud: '✍️ Coherence and fluency judge the writing. They do not judge facts, so pair them with groundedness.' },
    unmapped: { p: ['in', 'gr'], bad: true, out: 'Error: missing input "context" (the column is named docs)', hud: '⛔ Without a data mapping the evaluator can\'t find its inputs. Map your columns to query, context, response and ground_truth.' } },
  { safe: { p: ['in', 'sf', 'out'], out: 'Severity 0 (very low): no defect', hud: '✅ A safe reply scores very low severity on the 0 to 7 scale, so it passes the threshold.' },
    harm: { p: ['in', 'sf'], bad: true, out: 'Violence severity 5 (medium) over threshold 3: defect', hud: '⛔ The evaluator labels the severity of harmful content. Above your threshold, the row counts as a defect.' },
    lyrics: { p: ['in', 'pm'], bad: true, out: 'Protected material: true (song lyrics reproduced)', hud: '⛔ The protected material evaluator flags copyrighted text such as lyrics, so you can block or rewrite it.' },
    inject: { p: ['in', 'ia'], bad: true, out: 'Indirect attack: true (instruction hidden in a document)', hud: '⛔ An indirect attack hides instructions in data the app retrieves. The evaluator tells you the app followed them.' },
    generate: { p: ['in', 'sim', 'out'], out: '6 adversarial queries generated for a support assistant', hud: '🧪 The adversarial simulator builds a test set of risky prompts, so you do not have to write them by hand.' } },
  { pass: { p: ['in', 'ci', 'bi', 'gate', 'out'], out: 'Groundedness 4.4 ≥ 4.0 · gate passed · merge allowed', hud: '✅ Built-in evaluators run on every pull request. The gate compares the scores with your thresholds.' },
    regress: { p: ['in', 'ci', 'bi', 'gate'], bad: true, out: 'Groundedness 3.6 < 4.0 · gate failed · merge blocked', hud: '⛔ The new prompt made answers less grounded. The gate stops the merge before customers see it.' },
    custom: { p: ['in', 'ci', 'cu', 'out'], out: 'contains_order_id: 96% of replies cite an order number', hud: '🧩 A custom evaluator is your own code or prompt, for a rule no built-in metric covers.' },
    skip: { p: ['in', 'out'], bad: true, out: 'Merged with no evaluation run', hud: '⛔ Without an automated run, quality depends on someone remembering to test. Put it in the pipeline.' } },
  { dash: { p: ['in', 'tel', 'dash', 'out'], out: '24 h: 118k requests · p95 3.1 s · 0.4% errors', hud: '📊 The dashboard shows requests, tokens, latency and errors in one place, so you see a trend before users complain.' },
    slow: { p: ['in', 'tel', 'al'], bad: true, out: 'p95 latency 9.4 s over 8 s · alert sent', hud: '⛔ Latency crept up after a prompt grew. An alert on p95 tells the team the same day.' },
    throttle: { p: ['in', 'tel'], bad: true, out: '429 Too Many Requests: 7% of calls throttled', hud: '⛔ Throughput hit the deployment\'s limit. Raise the quota, add a deployment or move steady load to provisioned throughput.' },
    sample: { p: ['in', 'ce', 'out'], out: '10% of live traffic scored: groundedness 4.2, relevance 4.5', hud: '🔁 Continuous evaluation scores a sample of real traffic, so quality is watched after release too.' },
    alert: { p: ['in', 'tel', 'dash', 'al', 'out'], out: 'Rule "p95 latency > 8 s" fired · on-call notified', hud: '🔔 An Azure Monitor alert rule turns a number on the dashboard into an action.' } },
  { count: { p: ['in', 'tok', 'out'], out: 'Prompt 5,800 + completion 640 = 6,440 tokens', hud: '🔢 Every call reports prompt and completion tokens. Cost follows those counts, so measure them first.' },
    verbose: { p: ['in', 'tok'], bad: true, out: '5,800 prompt tokens per call: the full policy is pasted each time', hud: '⛔ A bloated prompt is paid for on every call. Most of the bill is often input you can trim.' },
    trim: { p: ['in', 'opt', 'out'], out: 'Prompt 1,900 tokens after retrieving only 3 passages', hud: '✂️ Send less: fewer retrieved passages, a shorter system prompt, and a cache for repeated prefixes.' },
    cap: { p: ['in', 'opt', 'tok', 'out'], out: 'max tokens 300 · completions down from 640 to 280', hud: '✂️ Capping output length limits the completion tokens, which cost more per token than prompt tokens.' },
    budget: { p: ['in', 'tok', 'team', 'bud', 'out'], out: 'support-bot at 82% of budget · alert sent to the owner', hud: '💲 Tag usage by team, set a budget and alert before the month ends, not after.' } },
  { trace: { p: ['in', 'tr', 'out'], out: 'Trace 4bf92f: 4 spans · 3.2 s · one operation id', hud: '🧵 A trace joins the model call and the tool calls under one operation id, so you read the whole request.' },
    root: { p: ['in', 'tr', 'dbg'], bad: true, out: 'Span search_kb returned 0 results, so the model guessed', hud: '🔬 The trace shows the real cause: the search tool returned nothing, and the model answered anyway.' },
    logs: { p: ['in', 'lg', 'out'], out: 'RequestResponse log: 429 at 14:02 on gpt-4.1', hud: '📝 Diagnostic logs on the Foundry resource record each request\'s status, so you can find throttling or failures.' },
    content: { p: ['in', 'rec', 'out'], out: 'Prompt and response captured for this span', hud: '🔒 Content recording is opt in. Turn it on to debug prompts, and only where your privacy rules allow it.' },
    off: { p: ['in', 'tr', 'rec'], bad: true, out: 'Prompt not captured: you can see the timing but not the text', hud: '⛔ With content recording off, you can see that a call was slow but not what was asked.' } },
];

export function mloquality({ stage, hud, cost }: Ctx): Ctl {
  const S = stage.scene;
  ground(stage, 190, 0xdde6ef);
  const packets = new Packets(stage, 0.4);
  const later = after(stage);
  const solid = (c: number, e = 0.25) => mat(c, { emissive: c, emissiveIntensity: e });
  const flash = (m: M, c: number, base: number, sec = 1) => { glow(m, c, 1); later(sec, () => glow(m, base, 0.25)); };
  const L = stepLabels(stage);

  const COL = [-54, -18, 18, 54];
  const ROW = [-42, 0, 42];
  const PLATES = [0xe3ecf7, 0xeee8f8, 0xe2f0e4, 0xf7ece0, 0xe0eef2, 0xe9e4f5, 0xf0e8e8, 0xe6eef7, 0xf2ece0, 0xe4efe9, 0xece6f4];
  const hi = (p: V3, y = 1.6): V3 => [p[0], y, p[2]];
  const path = (a: V3, b: V3) => curve(hi(a), [(a[0] + b[0]) / 2, 4, (a[2] + b[2]) / 2], hi(b));

  interface Node { pos: V3; m: M | null; base: number; out?: { set(t: string): void } }
  const nodes: Record<string, Node>[] = [];
  const outs: M[] = [];
  const centre: [number, number][] = [];

  ST_NODES.forEach((list, k) => {
    const cx = COL[k % 4], cz = ROW[Math.floor(k / 4)];
    centre.push([cx, cz]);
    S.add(plate(32, 20, PLATES[k], [cx, 0, cz]));
    const tools = list.slice(1, -1);
    const map: Record<string, Node> = {};
    list.forEach(([key, label, color], j) => {
      let pos: V3, m: M | null = null, dy = 3.8;
      if (j === 0) { pos = [cx - 11, 0.1, cz]; S.add(person(C.azure, pos, 1.7)); dy = 4.2; }
      else if (j === list.length - 1) { pos = [cx + 11, 0.8, cz]; m = solid(0x1b1a19, 0.15); m.emissive.setHex(0x223355); S.add(box(5, 3.2, 0.4, m, pos)); outs.push(m); dy = 3.2; }
      else { const n = tools.length; pos = [cx - 1, 0.1, cz + (n === 1 ? 0 : -8 + (16 * (j - 1)) / (n - 1))]; m = solid(color, 0.3); S.add(box(4, 3, 3.4, m, pos)); }
      const lab = L.add(label, [pos[0], pos[1] + dy, pos[2]], [k], j > 0 && j < list.length - 1 ? 'd3-label-strong' : '');
      map[key] = { pos, m, base: color, out: j === list.length - 1 ? lab : undefined };
    });
    nodes.push(map);
  });

  const bad = (m: M) => flash(m, C.red, 0x1b1a19, 1.4);
  const ok = (m: M) => flash(m, C.green, 0x1b1a19, 1.4);

  let step = 0;
  const run = (k: number, a: A) => {
    const N = nodes[k];
    const walk = (i: number) => {
      if (i >= a.p.length - 1) {
        const last = N[a.p[a.p.length - 1]];
        if (a.bad) { if (last.m) flash(last.m, C.red, last.base, 1.6); const o = N.out; if (o.m) bad(o.m); }
        else { const o = N.out; if (o.m) ok(o.m); }
        N.out.out?.set(a.out);
        hud(a.hud, a.bad ? 'bad' : 'ok');
        return;
      }
      const from = N[a.p[i]], to = N[a.p[i + 1]];
      packets.send(path(from.pos, to.pos), a.bad && i === a.p.length - 2 ? C.red : C.azure, 0.8, () => {
        if (to.m && i + 1 < a.p.length - 1) flash(to.m, C.amber, to.base, 0.7);
        later(0.15, () => walk(i + 1));
      });
    };
    walk(0);
  };

  return {
    go(i) {
      step = i;
      later.cancelAll();
      packets.clear();
      hud('');
      L.show(i);
      cost(0, 'month', '');
      nodes.forEach((N) => { Object.values(N).forEach((n) => { if (n.m && n.base) glow(n.m, n.base, 0.25); n.out?.set('…'); }); });
      outs.forEach((m) => glow(m, 0x223355, 0.4));
      const [cx, cz] = centre[i];
      stage.fly([cx, 20, cz + 28], [cx, 1, cz]);
    },
    act(id) {
      const a = ACTS[step]?.[id];
      if (!a) return;
      later.cancelAll(); packets.clear(); run(step, a);
    },
  };
}
