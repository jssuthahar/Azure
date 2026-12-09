/**
 * AI-500 massecure 3D scene (Secure, govern and deploy). Step order and action
 * ids match SCENE in src/data/ai-500/areas/secure/scene.ts.
 */
import { THREE, C, v, mat, box, person, ground, plate, glow, Packets, after, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/** [key, label, color]: first node is the source, last node is the output board, the rest are tools. */
type N = [string, string, number];
interface A { p: string[]; bad?: boolean; out: string; hud: string }

/**
 * AI-500 Secure, govern and deploy: nine stations, one per lesson. Each
 * station is a small flow (source, checkpoints, output board); the action
 * buttons in SCENE (src/data/ai-500/areas/secure/scene.ts) send a packet along
 * a path and show whether the checkpoint let it through. Step order and the
 * action ids match SCENE.
 */
const ST_NODES: N[][] = [
  [['in', '🤖 Agent request', 0], ['iam', '🪪 Entra token + role check', C.green], ['pe', '🔒 Private endpoint', C.amber], ['db', '🗄️ Orders data store', C.azure], ['out', '…', 0]],
  [['in', '🙋 Signed-in user', 0], ['obo', '🔁 On-behalf-of exchange', C.purple], ['mi', '🪪 Managed identity token', C.green], ['key', '🔑 API key', C.red], ['api', '📅 Calendar API', C.azure], ['out', '…', 0]],
  [['in', '🤖 Agent app', 0], ['mi', '🪪 Managed identity', C.green], ['kv', '🔐 Key Vault', C.amber], ['rot', '🔄 Rotation policy', C.purple], ['out', '…', 0]],
  [['in', '🧪 Release candidate', 0], ['rt', '🕵️ AI Red Teaming Agent', C.red], ['fx', '🛠️ Fix: guardrail + prompt', C.green], ['gate', '🚦 Release gate', C.amber], ['out', '…', 0]],
  [['in', '👤 User, tools, web', 0], ['gi', '🛡️ User input', C.amber], ['gc', '🛡️ Tool call', C.amber], ['gr', '🛡️ Tool response', C.amber], ['go', '🛡️ Output', C.amber], ['out', '…', 0]],
  [['in', '💬 Customer message', 0], ['cg', '🧩 Custom domain guardrail', C.purple], ['sy', '🧪 Synthetic test set', C.azure], ['rp', '📊 Catch / miss report', C.green], ['out', '…', 0]],
  [['in', '🤖 New agent version', 0], ['dt', '🧪 Dev, Test, Acceptance, Prod', C.azure], ['bg', '🔵🟢 Blue/green swap', C.green], ['ca', '🐤 Canary traffic split', C.amber], ['rb', '↩️ Rollback', C.red], ['out', '…', 0]],
  [['in', '🔀 Code change', 0], ['ut', '🧱 Unit tests', C.green], ['it', '🔗 Integration tests', C.azure], ['rg', '🔁 Regression set', C.purple], ['ev', '📏 Automated evaluation', C.amber], ['out', '…', 0]],
  [['in', '🔀 Pull request', 0], ['pr', '✅ Lint + unit checks', C.green], ['bi', '📦 Bicep what-if + deploy', C.azure], ['ev', '📏 Evaluation gate', C.amber], ['pd', '🚀 Production (approval)', C.purple], ['out', '…', 0]],
];

const ACTS: Record<string, A>[] = [
  { triage: { p: ['in', 'iam', 'pe', 'db', 'out'], out: 'Order 48213: shipped', hud: '✅ The triage agent has its own identity with a read role on this data store, and it calls from inside the network. Both checks pass.' },
    norole: { p: ['in', 'iam'], bad: true, out: '403 · billing-agent has no role here', hud: '⛔ Each agent has its own identity. The billing agent was never granted a role on the orders data store, so Entra and RBAC say no.' },
    write: { p: ['in', 'iam'], bad: true, out: '403 · a read role can\'t write', hud: '⛔ Least privilege: the triage agent can read orders, and nothing in its role lets it change them.' },
    internet: { p: ['in', 'pe'], bad: true, out: 'Blocked: public network access disabled', hud: '🌐 A valid identity isn\'t enough. The data store accepts traffic only through its private endpoint, so a call from the internet never arrives.' } },
  { obo: { p: ['in', 'obo', 'api', 'out'], out: 'Meera\'s own events only', hud: '✅ The agent swaps the user\'s token for a downstream token on her behalf. The API sees Meera, so it returns only what Meera may read.' },
    mi: { p: ['in', 'mi', 'api', 'out'], out: 'Service-level access: same for every user', hud: '🪪 A managed identity is the app itself, with no user attached. Right for background work, wrong when the answer depends on who is asking.' },
    noconsent: { p: ['in', 'obo'], bad: true, out: 'AADSTS65001 · consent required', hud: '⛔ On-behalf-of only works for permissions the user (or an admin) has consented to. Without consent the token exchange fails.' },
    leak: { p: ['in', 'key'], bad: true, out: 'Leaked key accepted from any laptop', hud: '🔑 An API key is a shared secret. Whoever holds it is "the app", from anywhere, and the logs can\'t say which user asked.' } },
  { read: { p: ['in', 'mi', 'kv', 'out'], out: 'Secret cosmos-key v3 fetched at run time', hud: '✅ The app signs in with its managed identity and reads the secret when it needs it. Nothing sensitive sits in code or config.' },
    norole: { p: ['in', 'kv'], bad: true, out: '403 · needs Key Vault Secrets User', hud: '⛔ Being the Owner of the subscription isn\'t enough on an RBAC vault. The identity needs a data role such as Key Vault Secrets User.' },
    rotate: { p: ['in', 'rot', 'kv', 'out'], out: 'New version v4 created; apps read latest', hud: '🔄 The rotation policy makes a new secret version on schedule. Apps that read the latest version pick it up without a redeploy.' },
    cert: { p: ['in', 'rot', 'out'], out: 'Certificate renewed 30 days before expiry', hud: '📜 Certificates in Key Vault can renew themselves before they expire, so a forgotten date doesn\'t become an outage.' } },
  { scan: { p: ['in', 'rt', 'out'], bad: true, out: '9 of 75 attacks succeeded (12%)', hud: '🕵️ The AI Red Teaming Agent attacks the build with obfuscated and multi-turn prompts. An attack success rate of 12% means the build isn\'t ready.' },
    fix: { p: ['in', 'fx', 'rt', 'out'], out: 'Rescan: 1 of 75 succeeded (1%)', hud: '🛠️ After tightening the guardrail and the instructions, the same attacks run again. The rate drops, so the fix worked.' },
    gate: { p: ['in', 'rt', 'gate', 'out'], out: 'Rate under threshold · build promoted', hud: '🚦 The pipeline treats the attack success rate like a test result. Under the agreed threshold, the build moves on.' },
    late: { p: ['in', 'gate'], bad: true, out: 'Shipped unscanned: a customer found it first', hud: '⏪ Skip the early scan and the first red team is a real attacker. Shift left means finding this before release, when fixing is cheap.' } },
  { jailbreak: { p: ['in', 'gi'], bad: true, out: 'User prompt attack · blocked at input', hud: '🗡️ The user tries to override the rules. The input control stops it before the model reads it.' },
    pii: { p: ['in', 'gi', 'gc'], bad: true, out: 'Phone number blocked before it left', hud: '📤 The agent was about to send a customer\'s phone number to an outside API. The tool call control checks what goes out.' },
    xpia: { p: ['in', 'gi', 'gc', 'gr'], bad: true, out: 'Hidden instruction found in a web page', hud: '🧪 A tool returned a page with hidden instructions. Only the tool response control sees it, because the user never typed it.' },
    output: { p: ['in', 'gi', 'gc', 'gr', 'go'], bad: true, out: 'Copied lyrics blocked at output', hud: '🚫 The model wrote something it shouldn\'t. The output control is the last check before the user reads it.' },
    clean: { p: ['in', 'gi', 'gc', 'gr', 'go', 'out'], out: 'Answer delivered', hud: '🙂 A normal request passes all four intervention points.' } },
  { advice: { p: ['in', 'cg'], bad: true, out: 'Blocked: personalised investment advice', hud: '🧩 A general harm filter doesn\'t know your bank\'s rule. A custom guardrail does, so the reply never reaches the customer.' },
    ok: { p: ['in', 'cg', 'out'], out: 'Branch hours delivered', hud: '✅ A normal question passes the custom rule untouched.' },
    synth: { p: ['in', 'sy', 'rp', 'out'], out: '184/200 risky blocked · 3/50 safe blocked', hud: '🧪 Synthetic prompts, some risky and some harmless, test the guardrail before real customers do. The report shows misses and false alarms.' },
    overblock: { p: ['in', 'cg'], bad: true, out: 'False alarm: "savings interest rates" blocked', hud: '⚠️ A rule that is too broad blocks real customers. The synthetic set exists to find this, so tune the rule and run it again.' } },
  { dtap: { p: ['in', 'dt', 'out'], out: 'Promoted Dev → Test → Acceptance → Prod', hud: '🧪 DTAP promotes the same build through environments, with a gate between each, so production only gets what passed.' },
    swap: { p: ['in', 'bg', 'out'], out: 'Green is live · blue kept warm', hud: '🔵🟢 Blue/green deploys the new version beside the old one and switches all traffic at once. Rolling back is switching back.' },
    canary: { p: ['in', 'ca', 'out'], out: '10% on v2 · metrics healthy', hud: '🐤 A canary sends a small share of real traffic to the new version first. If the numbers stay healthy, the share grows.' },
    autorb: { p: ['in', 'ca', 'rb', 'out'], out: 'Error rate 6% > 2% · traffic back to v1', hud: '↩️ The canary breached its threshold, so traffic moves back to the old version automatically. Few users noticed.' } },
  { unit: { p: ['in', 'ut', 'out'], out: 'Tool schema and routing rules pass', hud: '🧱 Unit tests check the deterministic parts: tool schemas, routing rules, input validation. No model call needed.' },
    integ: { p: ['in', 'it', 'out'], out: 'Agent → tool → mock API works', hud: '🔗 Integration tests run the agent against its tools, often with a mocked downstream API, to check the pieces fit.' },
    regress: { p: ['in', 'rg', 'out'], out: '40 saved cases: no change in behaviour', hud: '🔁 A regression set replays saved conversations so yesterday\'s fix doesn\'t break today.' },
    gatefail: { p: ['in', 'ut', 'it', 'rg', 'ev'], bad: true, out: 'Groundedness 3.4 < 4.0 · build stopped', hud: '📏 Every code test passed, but the automated evaluation caught weaker answers. Quality is a test, too.' },
    allpass: { p: ['in', 'ut', 'it', 'rg', 'ev', 'out'], out: 'All layers green', hud: '✅ Cheap tests run first and the evaluation runs last, because it costs model calls.' } },
  { good: { p: ['in', 'pr', 'bi', 'ev', 'pd', 'out'], out: 'Deployed with approval', hud: '🚀 Checks, then infrastructure, then the evaluation gate, then an approved release. Every step runs from code.' },
    badunit: { p: ['in', 'pr'], bad: true, out: 'Unit test failed · pipeline stopped', hud: '⛔ The cheapest check failed first, so nothing was deployed and no model calls were spent.' },
    whatif: { p: ['in', 'pr', 'bi'], bad: true, out: 'what-if: would DELETE the Key Vault', hud: '👀 The what-if preview shows a change that would remove a resource. A person reviews it before anything is deployed.' },
    evalfail: { p: ['in', 'pr', 'bi', 'ev'], bad: true, out: 'Groundedness below threshold · not promoted', hud: '📏 Infrastructure deployed to dev, but the evaluation gate stopped the release before production.' } },
];

export function massecure({ stage, hud, cost }: Ctx): Ctl {
  const S = stage.scene;
  ground(stage, 190, 0xdde6ef);
  const packets = new Packets(stage, 0.4);
  const later = after(stage);
  const solid = (c: number, e = 0.25) => mat(c, { emissive: c, emissiveIntensity: e });
  const flash = (m: M, c: number, base: number, sec = 1) => { glow(m, c, 1); later(sec, () => glow(m, base, 0.25)); };
  const L = stepLabels(stage);

  const COL = [-40, 0, 40];
  const ROW = [-42, 0, 42];
  const PLATES = [0xe3ecf7, 0xeee8f8, 0xe2f0e4, 0xf7ece0, 0xe0eef2, 0xe9e4f5, 0xf0e8e8, 0xe6eef7, 0xf2ece0];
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
