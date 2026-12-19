import { THREE, C, v, mat, box, person, ground, plate, glow, Packets, after, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/** [key, label, color]: first node is the source, last node is the output board, the rest are the parts of the flow. */
type N = [string, string, number];
interface A { p: string[]; bad?: boolean; out: string; hud: string }

/**
 * AI-300 train: six stations, one per lesson. Each station is a small flow
 * (source, parts, output board); the action buttons in SCENE
 * (src/data/ai-300/areas/train/scene.ts) send a packet along a path and show
 * whether it worked. Step order matches SCENE.steps. Numbers are teaching
 * examples, not Azure limits.
 */
const ST_NODES: N[][] = [
  [['in', '🏃 A training run', 0], ['log', '📝 mlflow.log_metric / autolog', C.green], ['run', '🧪 Run in experiment churn-training', C.azure], ['cmp', '📊 Compare runs in the studio', C.purple], ['out', '…', 0]],
  [['in', '📓 An idea in a notebook', 0], ['nb', '📓 Notebook on a compute instance', C.azure], ['sc', '📜 train-churn.py script', C.purple], ['job', '🚀 Command job on cpu-cluster', C.green], ['out', '…', 0]],
  [['in', '🗂️ Churn MLTable', 0], ['cfg', '⚙️ Task, metric and limits', C.azure], ['tr', '🔬 Many algorithms tried', C.purple], ['best', '🏆 Best model + explanation', C.green], ['out', '…', 0]],
  [['in', '🎛️ Search space', 0], ['grid', '▦ Grid sampling', C.azure], ['rnd', '🎲 Random sampling', C.purple], ['bay', '🧠 Bayesian sampling', C.green], ['stop', '✂️ Early termination', C.amber], ['out', '…', 0]],
  [['in', '🧠 Big model, big data', 0], ['one', '🖥️ One GPU: 8 hours', C.amber], ['ddp', '🖧 2 nodes x 4 GPUs (PyTorch)', C.green], ['ck', '💾 Checkpoints in outputs', C.azure], ['out', '…', 0]],
  [['in', '📥 Raw churn data', 0], ['prep', '🧹 prep component', C.azure], ['trn', '🏋️ train component', C.purple], ['ev', '✅ evaluate component', C.green], ['out', '…', 0]],
];

const ACTS: Record<string, A>[] = [
  { auto: { p: ['in', 'log', 'run', 'out'], out: 'autolog: params, auc and the model saved to the run', hud: '✅ autolog records the parameters, common metrics and the model for you. Add log_metric for the number your team judges by.' },
    metric: { p: ['in', 'log', 'out'], out: 'log_metric("auc", 0.914) saved on run churn-gbm-004', hud: '📝 mlflow.log_metric stores a named number on the run. The same name on every run is what makes a comparison possible.' },
    compare: { p: ['in', 'run', 'cmp', 'out'], out: '4 runs compared: best auc 0.914 (churn-gbm-004)', hud: '📊 Select the jobs in the studio, or call mlflow.search_runs, and sort by a metric to find the best one.' },
    print: { p: ['in', 'run'], bad: true, out: 'Run finished. No metrics logged, nothing to compare.', hud: '⛔ A number only printed to the console is gone when the job ends. Log it with MLflow so it stays on the run.' } },
  { explore: { p: ['in', 'nb', 'out'], out: 'Quick plot in 12 s. No job, no record of the settings.', hud: '📓 A notebook on a compute instance is for exploring: fast to try ideas, but nothing about the run is recorded for repeating.' },
    submit: { p: ['in', 'sc', 'job', 'out'], out: 'Job churn-train-001 queued on cpu-cluster, tracked', hud: '🚀 A command job runs the script on a compute cluster with a recorded environment, inputs and code snapshot, so anyone can repeat it.' },
    rerun: { p: ['in', 'job', 'out'], out: 'Same job, n_estimators 300: a new tracked job', hud: '🔁 Override an input and submit again. The old job stays as it was, so the two can be compared.' },
    hand: { p: ['in', 'nb'], bad: true, out: 'Re-run by hand every Friday: no history, no handover', hud: '⛔ Work that stays in a notebook cell can\'t be scheduled, reviewed or handed to a colleague. Move it to a script and a job.' } },
  { run: { p: ['in', 'cfg', 'tr', 'best', 'out'], out: '10 models tried. Best: VotingEnsemble, AUC_weighted 0.913', hud: '🔬 AutoML tries algorithm and preprocessing pairs, scores each with your primary metric and keeps a ranked list.' },
    limits: { p: ['in', 'cfg', 'tr', 'out'], out: 'Stopped at max_trials 4. Best so far: RandomForest 0.889', hud: '⏱️ Limits (max trials, timeout, early termination) cap the time and cost of an AutoML run.' },
    explain: { p: ['in', 'cfg', 'tr', 'best', 'out'], out: 'Top features: tenure, monthly_charges, contract_type', hud: '💡 The best model comes with feature importance, so you can explain it before you trust it.' },
    nolimit: { p: ['in', 'cfg', 'tr'], bad: true, out: 'Not ready: training_data must be an MLTable', hud: '⛔ AutoML reads its training data as an MLTable and needs the target column named. A plain file input is rejected before anything runs.' } },
  { grid: { p: ['in', 'grid', 'out'], out: '12 trials: every learning rate with every depth', hud: '▦ Grid sampling tries every combination of discrete values. It is thorough and the most expensive.' },
    random: { p: ['in', 'rnd', 'out'], out: '8 trials from the 12 combinations, best auc 0.901', hud: '🎲 Random sampling picks combinations at random, and it handles continuous ranges. It is a good first pass.' },
    bayes: { p: ['in', 'bay', 'out'], out: '8 trials, each guided by earlier results, best auc 0.901', hud: '🧠 Bayesian sampling uses earlier trial results to pick the next one. It doesn\'t support an early termination policy.' },
    stop: { p: ['in', 'rnd', 'stop', 'out'], out: '2 weak trials stopped early by the Bandit policy', hud: '✂️ An early termination policy (Bandit, median stopping, truncation selection) ends trials that lag behind and saves compute.' },
    nolog: { p: ['in', 'rnd'], bad: true, out: 'Failed: primary metric "accuracy" was never logged', hud: '⛔ The objective\'s primary metric must match a metric the trial logs with MLflow, spelled the same way.' } },
  { single: { p: ['in', 'one', 'out'], out: 'One process: about 480 minutes per run', hud: '🖥️ One GPU works, but a large model and a big dataset make each run slow. That is the reason to distribute.' },
    ddp: { p: ['in', 'ddp', 'out'], out: '2 nodes x 4 processes = world size 8, about 67 minutes', hud: '🖧 In data-parallel training every process holds a copy of the model and trains on its share of the data, then they sync gradients.' },
    ckpt: { p: ['in', 'ddp', 'ck', 'out'], out: 'Node preempted at epoch 12. Resumed from the epoch 10 checkpoint', hud: '💾 Save checkpoints to the job outputs. A preempted low-priority node then resumes instead of starting over.' },
    over: { p: ['in', 'ddp'], bad: true, out: '8 processes on 4 GPUs: they fight over memory', hud: '⛔ Start one process per GPU. process_count_per_instance should match the GPUs on the node.' } },
  { run: { p: ['in', 'prep', 'trn', 'ev', 'out'], out: 'prep, train, evaluate all ran. Model registered as an output', hud: '✅ A pipeline connects components. Each step\'s output feeds the next step\'s input.' },
    reuse: { p: ['in', 'prep', 'trn', 'ev', 'out'], out: 'prep: Reused. train and evaluate ran again.', hud: '♻️ Only n_estimators changed, so prep gives the same output. Azure Machine Learning reuses it and skips the work.' },
    fail: { p: ['in', 'prep', 'trn'], bad: true, out: 'train failed, evaluate never started', hud: '⛔ If a step fails, later steps that depend on it don\'t run (unless continue_on_step_failure is on).' },
    shared: { p: ['in', 'prep', 'out'], out: 'prep component v3 reused by two pipelines', hud: '🧩 Components are versioned and shareable, so a pipeline is a list of steps instead of one long script.' } },
];

export function mlotrain({ stage, hud, cost }: Ctx): Ctl {
  const S = stage.scene;
  ground(stage, 190, 0xdde6ef);
  const packets = new Packets(stage, 0.4);
  const later = after(stage);
  const solid = (c: number, e = 0.25) => mat(c, { emissive: c, emissiveIntensity: e });
  const flash = (m: M, c: number, base: number, sec = 1) => { glow(m, c, 1); later(sec, () => glow(m, base, 0.25)); };
  const L = stepLabels(stage);

  const COL = [-40, 0, 40];
  const ROW = [-30, 30];
  const PLATES = [0xe3ecf7, 0xeee8f8, 0xe2f0e4, 0xf7ece0, 0xe0eef2, 0xe9e4f5, 0xf0e8e8, 0xe6eef7, 0xf2ece0, 0xe4efe9, 0xece6f4];
  const hi = (p: V3, y = 1.6): V3 => [p[0], y, p[2]];
  const path = (a: V3, b: V3) => curve(hi(a), [(a[0] + b[0]) / 2, 4, (a[2] + b[2]) / 2], hi(b));

  interface Node { pos: V3; m: M | null; base: number; out?: { set(t: string): void } }
  const nodes: Record<string, Node>[] = [];
  const outs: M[] = [];
  const centre: [number, number][] = [];

  ST_NODES.forEach((list, k) => {
    const cx = COL[k % 3], cz = ROW[Math.floor(k / 3)];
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
