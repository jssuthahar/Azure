import { THREE, C, v, mat, box, person, ground, plate, glow, Packets, after, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/** [key, label, color]: first node is the source, last node is the output board, the rest are the parts of the design. */
type N = [string, string, number];
interface A { p: string[]; bad?: boolean; out: string; hud: string }

/**
 * AI-300 Optimize: seven stations, one per lesson. Each station is a small
 * flow (source, parts, output board) for the Contoso policy assistant; the
 * action buttons in SCENE (src/data/ai-300/areas/optimize/scene.ts) send a
 * packet along a path and show what the setting did. Step order matches SCENE.
 * Scores in the hud text are teaching numbers, not benchmarks.
 */
const ST_NODES: N[][] = [
  [['in', '❓ Policy question', 0], ['big', '📄 Chunks of 4,000 tokens', 0x8a99a8], ['ok', '🧩 Chunks of 512 + overlap', C.azure], ['th', '🎚️ Min score 0.5', C.green], ['k', '📚 Top-k 20, no threshold', C.amber], ['out', '…', 0]],
  [['in', '❓ "Is a locum covered?"', 0], ['old', '🕰️ Older general model', 0x8a99a8], ['lg', '🧠 text-embedding-3-large', C.azure], ['sh', '📉 …shortened to 1024 dims', C.green], ['ft', '🎯 Domain-tuned embeddings', C.purple], ['out', '…', 0]],
  [['in', '❓ Policy P-4471 / a paraphrase', 0], ['kw', '🔤 Keyword (BM25)', C.amber], ['vec', '🧭 Vector', C.azure], ['rrf', '🔀 Hybrid + RRF merge', C.purple], ['sem', '🏅 Semantic ranker', C.green], ['out', '…', 0]],
  [['in', '🧪 200 test questions', 0], ['a', '🅰️ Variant A: current', 0x8a99a8], ['b', '🅱️ Variant B: candidate', C.azure], ['m', '📏 Precision, recall, MRR, NDCG', C.purple], ['ab', '🎲 A/B: 10% of live traffic', C.green], ['out', '…', 0]],
  [['in', '🎓 Training data', 0], ['sft', '✍️ SFT: prompt and ideal answer', C.azure], ['dpo', '⚖️ DPO: better vs worse answer', C.purple], ['rft', '🏆 RFT: grader rewards reasoning', C.green], ['pr', '💬 Prompt + RAG only', 0x8a99a8], ['out', '…', 0]],
  [['in', '📑 50 policy documents', 0], ['t', '🧑‍🏫 Teacher model writes Q&A', C.purple], ['f', '🧹 Filter: dedupe, score, mask', C.green], ['r', '📋 Real examples (30%)', C.azure], ['bad', '🗑️ Raw, unfiltered output', C.amber], ['out', '…', 0]],
  [['in', '🆕 Fine-tuned model v3', 0], ['g', '🚧 Eval gate vs base model', C.amber], ['st', '🧪 Staging deployment', C.azure], ['pd', '🚀 Production canary 10%', C.green], ['mn', '📈 Monitor: drift, cost, latency', C.purple], ['out', '…', 0]],
];

const ACTS: Record<string, A>[] = [
  { big: { p: ['in', 'big'], bad: true, out: 'Right sentence buried in 4,000 tokens · recall 0.60', hud: '⛔ Huge chunks mix several topics, so the vector is blurry and the right passage ranks low. Smaller chunks with some overlap fix it.' },
    ok: { p: ['in', 'ok', 'out'], out: 'Right chunk found · recall 0.84', hud: '✅ About 512 tokens with 10 to 15 percent overlap keeps one idea per chunk and stops sentences being cut at the edge.' },
    th: { p: ['in', 'th', 'out'], out: '9 retrieved, 4 above 0.5 sent to the model', hud: '✅ A minimum score drops weak matches, so precision rises and the prompt gets smaller and cheaper.' },
    k: { p: ['in', 'k'], bad: true, out: '20 chunks sent, 14 irrelevant · cost up, answer vague', hud: '⛔ A high top-k with no threshold fills the prompt with noise. Raise top-k only if recall is still low.' } },
  { old: { p: ['in', 'old', 'out'], out: 'Recall 0.71 · "locum" not linked to "stand-in doctor"', hud: '🕰️ A general or older model works, but it misses some of your jargon.' },
    lg: { p: ['in', 'lg', 'out'], out: 'Recall 0.86 · 3072 dimensions · 24 GB index', hud: '✅ A larger model understands meaning better, but its vectors are bigger and cost more to store and search.' },
    sh: { p: ['in', 'lg', 'sh', 'out'], out: 'Recall 0.84 · 1024 dimensions · 8 GB index', hud: '📉 text-embedding-3 models can return shorter vectors. You trade a little recall for much less storage and faster queries.' },
    ft: { p: ['in', 'ft', 'out'], out: 'Recall 0.91 on Contoso policy questions', hud: '🎯 A model tuned on your own question and passage pairs learns your jargon. Re-embed every chunk after you switch.' } },
  { code: { p: ['in', 'kw', 'out'], out: 'policy-P-4471.pdf is rank 1 (exact id match)', hud: '🔤 Keyword search is great at exact terms such as policy ids and error codes.' },
    para: { p: ['in', 'vec', 'out'], out: 'medical-cover.pdf p7 found by meaning, no shared words', hud: '🧭 Vector search finds passages that mean the same thing in different words.' },
    miss: { p: ['in', 'kw'], bad: true, out: 'Paraphrased question: relevant page missing from the list', hud: '⛔ Keyword search alone misses a question that shares no words with the document.' },
    hyb: { p: ['in', 'rrf', 'out'], out: 'Both lists merged by RRF · recall@5 0.83', hud: '✅ Hybrid search runs keyword and vector together and merges the ranked lists with Reciprocal Rank Fusion. A document that ranks well in either list rises.' },
    sem: { p: ['in', 'rrf', 'sem', 'out'], out: 'Top 50 re-ordered by meaning · recall@5 0.90', hud: '🏅 The semantic ranker re-ranks the top results with a language model, so the best passage ends up first.' } },
  { off: { p: ['in', 'a', 'm', 'out'], out: 'A: precision 0.52 · recall 0.66 · MRR 0.58 · NDCG 0.61', hud: '📏 Offline metrics score a retriever on a fixed question set with known relevant chunks.' },
    off2: { p: ['in', 'b', 'm', 'out'], out: 'B: precision 0.66 · recall 0.83 · MRR 0.74 · NDCG 0.78', hud: '✅ The candidate is better on all four. That says "promising", not "proven".' },
    short: { p: ['in', 'ab'], bad: true, out: '1 day · 800 sessions on B · z = 1.67 · not significant', hud: '⛔ A short test with a small share of traffic can\'t separate a real gain from noise. Don\'t decide yet.' },
    live: { p: ['in', 'ab', 'out'], out: '7 days · 5,600 sessions on B · thumbs-up 61% → 64% · significant', hud: '✅ With enough traffic and days, the gain is larger than noise. Check latency and cost guardrails, then ramp up.' } },
  { sft: { p: ['in', 'sft', 'out'], out: 'Answers now use two sentences and cite the policy id', hud: '✍️ Supervised fine-tuning teaches tone, format and task patterns from prompt and ideal-answer pairs.' },
    dpo: { p: ['in', 'dpo', 'out'], out: 'Model now prefers the short, cited answer over the vague one', hud: '⚖️ Direct preference optimization learns from pairs of better and worse answers. It tunes style and preference.' },
    rft: { p: ['in', 'rft', 'out'], out: 'Grader score 0.46 → 0.71 on late-notice problems', hud: '🏆 Reinforcement fine-tuning on a reasoning model rewards answers a grader marks correct, so it suits tasks with a checkable result.' },
    prompt: { p: ['in', 'pr', 'out'], out: 'Fixed by a better prompt and RAG · no training needed', hud: '💬 If a prompt change or better retrieval solves it, don\'t fine-tune. Fine-tuning is for gaps that remain.' } },
  { gen: { p: ['in', 't', 'out'], out: '600 grounded Q&A pairs written from 50 documents', hud: '🧑‍🏫 A stronger teacher model writes questions and answers from your own documents, so you don\'t wait for people to label thousands of examples.' },
    raw: { p: ['in', 't', 'bad'], bad: true, out: '12% duplicates · 11% weak · 5% contain personal data', hud: '⛔ Unfiltered output teaches the student model the teacher\'s mistakes and may leak personal data.' },
    filt: { p: ['in', 't', 'f', 'out'], out: 'Kept 432 of 600 after dedupe, quality score and masking', hud: '🧹 Remove near-duplicates, score each example with a judge model and mask personal data before training.' },
    mix: { p: ['in', 't', 'f', 'r', 'out'], out: 'Final set: 70% synthetic, 30% real · real validation set kept apart', hud: '✅ Mixing in real, human-checked examples keeps the model close to how users write. Never validate on generated data alone.' } },
  { gate: { p: ['in', 'g'], bad: true, out: 'Blocked: no comparison with the base model recorded', hud: '🚧 A promotion gate needs evidence: the fine-tuned model must beat the base model on the same test set.' },
    stage: { p: ['in', 'g', 'st', 'out'], out: 'Gate passed · deployed to staging', hud: '🧪 Test the deployment in staging first, with the same monitoring you will use in production.' },
    canary: { p: ['in', 'g', 'st', 'pd', 'out'], out: '10% of production traffic on v3 · base model serves the rest', hud: '🚀 A canary sends a small share of real traffic to the new model while the old one stays ready.' },
    drift: { p: ['in', 'mn'], bad: true, out: 'Groundedness 4.5 → 3.7 · alert fired · rolled back', hud: '📉 A sustained score drop triggers an alert. Roll back, refresh the training data, then fine-tune again.' } },
];

export function mlooptimize({ stage, hud, cost }: Ctx): Ctl {
  const S = stage.scene;
  ground(stage, 190, 0xdde6ef);
  const packets = new Packets(stage, 0.4);
  const later = after(stage);
  const solid = (c: number, e = 0.25) => mat(c, { emissive: c, emissiveIntensity: e });
  const flash = (m: M, c: number, base: number, sec = 1) => { glow(m, c, 1); later(sec, () => glow(m, base, 0.25)); };
  const L = stepLabels(stage);

  const COL = [-54, -18, 18, 54];
  const ROW = [-24, 24];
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
