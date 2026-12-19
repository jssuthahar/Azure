import { THREE, C, v, mat, box, person, ground, plate, glow, Packets, after, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/** [key, label, color]: first node is the source, last node is the output board, the rest are the parts of the design. */
type N = [string, string, number];
interface A { p: string[]; bad?: boolean; out: string; hud: string }

/**
 * AI-300 deploy: seven stations, one per lesson. Each station is a small flow
 * (source, parts, output board); the action buttons in SCENE
 * (src/data/ai-300/areas/deploy/scene.ts) send a packet along a path and show
 * what happened. Step order matches SCENE.steps. Numbers shown on the boards
 * are teaching examples, not Azure defaults or limits.
 */
const ST_NODES: N[][] = [
  [['in', '🏋️ Training job output', 0], ['mf', '📦 MLflow model folder', C.azure], ['fs', '🧬 feature_retrieval_spec.yaml', C.purple], ['rg', '🗂️ Registry: churn-model', C.green], ['out', '…', 0]],
  [['in', '🧑‍⚖️ Reviewer', 0], ['ea', '🔍 Error analysis', C.azure], ['fa', '⚖️ Fairness', C.amber], ['cf', '🔁 Counterfactuals', C.purple], ['ar', '🗄️ Archive a version', C.green], ['out', '…', 0]],
  [['in', '👤 Caller', 0], ['ep', '🚪 churn-ep: URL + key', C.azure], ['bl', '🔵 blue deployment', C.azure], ['bt', '🌙 churn-batch endpoint', C.purple], ['cl', '🖥️ cpu-cluster job', C.green], ['out', '…', 0]],
  [['in', '🧑‍💻 You', 0], ['lg', '📜 get-logs', C.azure], ['lo', '💻 Local endpoint', C.green], ['ep', '🚪 Endpoint', C.azure], ['mo', '🧠 Model container', C.purple], ['out', '…', 0]],
  [['in', '👥 Customers', 0], ['bl', '🔵 blue: model v1', C.azure], ['gr', '🟢 green: model v2', C.green], ['mi', '🪞 Mirror 10%', C.purple], ['out', '…', 0]],
  [['in', '🌐 Production requests', 0], ['dc', '📥 Data collector', C.azure], ['mon', '📡 Model monitor (daily)', C.purple], ['dr', '📉 Data drift signal', C.amber], ['dq', '🧹 Data quality signal', C.amber], ['out', '…', 0]],
  [['in', '📣 Threshold breached', 0], ['eg', '📨 Event Grid event', C.azure], ['cr', '⏰ Cron schedule', C.green], ['pl', '⚙️ Retrain pipeline', C.purple], ['al', '🔔 Alert to a person', C.amber], ['out', '…', 0]],
];

const ACTS: Record<string, A>[] = [
  { register: { p: ['in', 'mf', 'rg', 'out'], out: 'churn-model:1 registered (MLflow, no scoring code needed)', hud: '✅ An MLflow model folder has an MLmodel file with its flavors and signature, so registering it gives a named, versioned asset that deploys without a scoring script.' },
    spec: { p: ['in', 'fs', 'rg', 'out'], out: 'churn-model:2 registered with feature_retrieval_spec.yaml', hud: '✅ The feature retrieval spec travels inside the model folder, so training, batch inference and online scoring all look up the same features.' },
    rename: { p: ['in', 'fs'], bad: true, out: 'features.yaml is not recognised: spec ignored', hud: '⛔ The platform looks for the exact name feature_retrieval_spec.yaml. Any other name is just a stray file, and inference can\'t find the features.' },
    again: { p: ['in', 'rg'], bad: true, out: 'churn-model:1 already exists: register version 2', hud: '⛔ Registered versions are immutable. A changed model is a new version, never an overwrite.' } },
  { errors: { p: ['in', 'ea', 'out'], out: 'month-to-month, tenure < 6 months: 31% errors vs 14% overall', hud: '🔍 Error analysis finds the cohorts where the model fails most, so you fix the right data instead of the average.' },
    fair: { p: ['in', 'fa'], bad: true, out: 'Selection-rate gap by age band: 0.17 (limit 0.10)', hud: '⚖️ The fairness view compares groups on a metric you choose. A gap above your limit blocks the release until someone looks into it.' },
    what: { p: ['in', 'cf', 'out'], out: 'Customer 8841 flips to "stay" if the contract becomes one-year', hud: '🔁 A counterfactual shows the smallest change that would flip one prediction. It explains a decision and suggests an action.' },
    archive: { p: ['in', 'ar', 'out'], out: 'v1 hidden from the default list, deployments still run', hud: '🗄️ Archiving hides a version from the default list without deleting it, so anything that still references it keeps working.' } },
  { live: { p: ['in', 'ep', 'bl', 'out'], out: 'Prediction: churn · 38 ms', hud: '✅ A managed online endpoint answers each request in real time from the deployment that has traffic.' },
    empty: { p: ['in', 'ep'], bad: true, out: 'Endpoint exists but no deployment has traffic', hud: '⛔ The endpoint is only the front door. Until a deployment exists and gets traffic, nothing can answer.' },
    night: { p: ['in', 'bt', 'cl', 'out'], out: '2.1 million customers scored → predictions.csv', hud: '🌙 A batch endpoint takes a folder or data asset, runs a job on a compute cluster and writes predictions to storage. Nobody waits for it.' } },
  { crash: { p: ['in', 'ep', 'mo'], bad: true, out: 'ResourceNotReady: container crashed on start', hud: '⛔ The deployment never became ready. The error says what failed, not why. The container logs say why.' },
    logs: { p: ['in', 'lg', 'out'], out: "ModuleNotFoundError: No module named 'xgboost'", hud: '📜 get-logs reads the inference-server container. Here the conda file in the environment has no xgboost, so score.py fails at import.' },
    local: { p: ['in', 'lo', 'out'], out: 'Reproduced on your machine in two minutes', hud: '💻 A local endpoint runs the same container on your own machine, so you can debug without waiting for cloud provisioning.' },
    badreq: { p: ['in', 'ep', 'mo'], bad: true, out: '424: model returned 500: Missing columns: tenure_months', hud: '⛔ A 424 means the request reached the model and the model failed it. Check the request against the model signature before blaming the platform.' } },
  { mirror: { p: ['in', 'bl', 'mi', 'gr', 'out'], out: 'blue answered 100%. green got 10% copies, answers discarded', hud: '🪞 Mirroring (shadow testing) copies a share of live requests to green. Customers only ever see blue\'s answers, and you collect green\'s latency and errors.' },
    canary: { p: ['in', 'gr', 'out'], out: 'blue=90 green=10: green now answers 1 in 10 customers', hud: '🐤 A canary gives the new deployment a small share of real answers. Traffic always has to add up to 100.' },
    rollback: { p: ['in', 'bl', 'out'], out: 'blue=100 green=0: one command, no redeploy', hud: '↩️ Both deployments stay in place, so rolling back is only a traffic change.' },
    promote: { p: ['in', 'gr', 'out'], out: 'blue=0 green=100: green is the new production', hud: '✅ After the canary looks healthy, move all live traffic to green and delete blue later to stop paying for it.' },
    both: { p: ['in', 'mi'], bad: true, out: 'green has live traffic and mirror traffic: refused', hud: '⛔ A deployment can take live traffic or mirrored traffic, not both. Clear the mirror before the canary.' } },
  { collect: { p: ['in', 'dc', 'out'], out: 'model_inputs and model_outputs saved to Blob storage', hud: '📥 The data collector on the deployment saves production inputs and outputs. Monitoring has nothing to read until you turn it on.' },
    ok: { p: ['in', 'dc', 'mon', 'out'], out: 'All signals under their thresholds', hud: '✅ The monitor runs on its schedule, compares production data with the reference and stays quiet when everything is inside its thresholds.' },
    drift: { p: ['in', 'dc', 'mon', 'dr'], bad: true, out: 'monthly_charges: Jensen-Shannon 0.21 > 0.10', hud: '📉 Data drift compares input distributions with the reference. Prices changed, so customers no longer look like the training data.' },
    quality: { p: ['in', 'dc', 'mon', 'dq'], bad: true, out: 'tenure_months null rate 8% > 5%', hud: '🧹 Data quality watches nulls, type errors and out-of-range values. This is probably a broken upstream feed, not drift.' },
    blind: { p: ['in', 'mon'], bad: true, out: 'No production data to read: collector is off', hud: '⛔ A monitor can\'t see requests the deployment never collected.' } },
  { event: { p: ['in', 'eg', 'pl', 'out'], out: 'Pipeline ran: churn-model:3 registered because it beats v2', hud: '📨 A monitoring run that breaches a threshold raises an Event Grid event. A handler starts the retraining pipeline, and the last step registers a new version only if it improves.' },
    cron: { p: ['cr', 'pl', 'out'], out: 'Sunday 02:00: pipeline ran on schedule', hud: '⏰ A cron schedule on a pipeline job is the simple safety net. It retrains whether or not anything drifted.' },
    alert: { p: ['in', 'al', 'out'], out: 'Email and Teams message to mlops@contoso.com', hud: '🔔 Some signals should reach a person, not a pipeline: the data owner decides whether the data or the model needs fixing.' },
    noisy: { p: ['in', 'pl'], bad: true, out: 'One noisy day started a full retrain', hud: '⛔ Retraining on a single breach wastes compute and can swap in a worse model. Ask for the breach to persist across runs.' } },
];

export function mlodeploy({ stage, hud, cost }: Ctx): Ctl {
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
