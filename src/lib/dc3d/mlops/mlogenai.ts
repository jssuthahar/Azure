import { THREE, C, v, mat, box, person, ground, plate, glow, Packets, after, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/** [key, label, color]: first node is the source, last node is the output board, the rest are the parts of the design. */
type N = [string, string, number];
interface A { p: string[]; bad?: boolean; out: string; hud: string }

/**
 * AI-300 GenAIOps infrastructure: eight stations, one per lesson. Each station
 * is a small flow (source, parts, output board); the action buttons in SCENE
 * (src/data/ai-300/areas/genaiops/scene.ts) send a packet along a path and
 * show whether the design held. Step order matches SCENE. Names and numbers
 * are teaching examples (Contoso support assistant), not product limits.
 */
const ST_NODES: N[][] = [
  [['in', '👩‍💻 Developer', 0], ['dev', '🧪 Project: support-dev', C.azure], ['test', '🧫 Project: support-test', C.purple], ['prod', '🚀 Project: support-prod', C.green], ['res', '🏢 Foundry resource: contoso-foundry', C.amber], ['out', '…', 0]],
  [['in', '🤖 Support app', 0], ['key', '🔑 API key in app settings', 0x8a99a8], ['mi', '🪪 Managed identity', C.green], ['role', '🎭 Role: Foundry User', C.amber], ['own', '👑 Owner on the resource', C.red], ['out', '…', 0]],
  [['in', '🌍 Caller', 0], ['pub', '🌐 Public endpoint', C.amber], ['fw', '🛡️ Selected networks rule', C.purple], ['dns', '🧭 Private DNS zones', C.azure], ['pe', '🔒 Private endpoint', C.green], ['out', '…', 0]],
  [['in', '🧑‍💻 Pipeline', 0], ['bic', '📄 genaiops-foundry.bicep', C.azure], ['wi', '🔍 what-if', C.amber], ['dep', '🚀 az deployment group create', C.purple], ['rg', '📦 rg-genaiops-prod', C.green], ['out', '…', 0]],
  [['in', '💬 Support requests', 0], ['pick', '🧭 Model selection', C.purple], ['srv', '☁️ Serverless API (per token)', C.green], ['mc', '🖥️ Managed compute (VMs)', C.amber], ['out', '…', 0]],
  [['in', '📈 Traffic', 0], ['ver', '🏷️ Pinned model version', C.azure], ['up', '🔁 Upgrade policy', C.purple], ['ptu', '🧱 Provisioned (PTU)', C.amber], ['std', '💳 Standard (per token)', C.green], ['out', '…', 0]],
  [['in', '💬 Customer question', 0], ['v1', '📝 Prompt A: vague', 0x8a99a8], ['v2', '📝 Prompt B: role, rules, format', C.green], ['v3', '📝 Prompt C: B + examples', C.azure], ['ev', '📏 Test set (5 questions)', C.purple], ['out', '…', 0]],
  [['in', '👩‍💻 Prompt author', 0], ['br', '🌿 Branch: prompt/refund-wording', C.azure], ['pr', '🔀 Pull request + eval run', C.purple], ['tag', '🏷️ Tag v1.3', C.green], ['rb', '↩️ Revert commit', C.amber], ['out', '…', 0]],
];

const ACTS: Record<string, A>[] = [
  { dev: { p: ['in', 'dev', 'out'], out: 'Prompt test ran in support-dev: no customer data touched', hud: '✅ Experiments belong in the dev project. It has its own deployments, connections and access list.' },
    ship: { p: ['in', 'test', 'prod', 'out'], out: 'Tested in support-test, then promoted to support-prod', hud: '✅ Test and prod are separate projects, so a change reaches customers only after it passed the test project.' },
    share: { p: ['in', 'res', 'out'], out: 'One gpt-4.1-mini deployment, used by all three projects', hud: '🏢 Model deployments, networking and billing sit on the Foundry resource, so every project in it shares them.' },
    mix: { p: ['in', 'prod'], bad: true, out: 'Experiment ran in support-prod: customers saw a broken answer', hud: '⛔ One project for everything means a test can reach real users. Keep dev, test and prod apart.' } },
  { key: { p: ['in', 'key'], bad: true, out: 'Key copied into a repo: anyone can call the model', hud: '⛔ A key is a shared secret. It leaks, it must be rotated, and it says nothing about who is calling.' },
    mi: { p: ['in', 'mi', 'role', 'out'], out: 'Token for the app identity, role Foundry User: allowed', hud: '✅ The app asks Microsoft Entra ID for a token as its managed identity. The role decides what that identity may do.' },
    over: { p: ['in', 'own'], bad: true, out: 'App identity could delete deployments: far too much', hud: '⛔ Owner lets an app change or delete the resource. Give an app only the data-plane role it needs.' },
    norole: { p: ['in', 'mi'], bad: true, out: '403: identity exists but has no role on contoso-foundry', hud: '⛔ An identity is not access. Until a role is assigned at a scope, the call is refused.' } },
  { outside: { p: ['in', 'pub'], bad: true, out: '403: public network access is disabled', hud: '⛔ With public access disabled, a caller on the internet is refused even with a valid token.' },
    inside: { p: ['in', 'dns', 'pe', 'out'], out: 'contoso-foundry resolved to 10.20.4.5, call succeeded', hud: '✅ Inside the virtual network, the private DNS zone sends the name to the private endpoint IP.' },
    nodns: { p: ['in', 'pub'], bad: true, out: 'Name resolved to a public IP: the DNS zone is not linked', hud: '⛔ A private endpoint without a linked private DNS zone leaves the name pointing at the public address.' },
    rule: { p: ['in', 'fw', 'out'], out: 'Allowed: caller IP is in the selected networks rule', hud: '🛡️ Selected networks lets named IPs or subnets in while public access stays closed to everyone else. A private endpoint is stronger.' } },
  { whatif: { p: ['in', 'bic', 'wi', 'out'], out: 'What-if: 1 account, 3 projects to create, 0 deletes', hud: '🔍 What-if shows what a deployment would change before it changes anything. Run it in the pipeline first.' },
    deploy: { p: ['in', 'bic', 'dep', 'rg', 'out'], out: 'Succeeded: contoso-foundry with 3 projects', hud: '✅ The same Bicep file builds the same resource every time. Parameters carry the differences between environments.' },
    again: { p: ['in', 'dep', 'rg', 'out'], out: 'Ran again: no changes (idempotent)', hud: '♻️ Deployments are idempotent. Running the template twice leaves the resource as it was.' },
    portal: { p: ['in', 'rg'], bad: true, out: 'Hand-built in the portal: dev and prod drifted apart', hud: '⛔ Click-built environments drift. Nobody can say what prod looks like, and you can\'t rebuild it.' } },
  { tag: { p: ['in', 'pick', 'srv', 'out'], out: 'Phi-4-mini-instruct on serverless: pay only for tokens used', hud: '✅ Narrow, high-volume work fits a small model on a serverless API. No servers to size.' },
    reason: { p: ['in', 'pick', 'srv', 'out'], out: 'o4-mini, Global Standard: multistep refund reasoning', hud: '✅ A reasoning model earns its cost on multistep decisions. A standard deployment bills per token.' },
    open: { p: ['in', 'pick', 'mc', 'out'], out: 'Open-weight model on 2 GPU VMs: billed per hour, idle or not', hud: '🖥️ Managed compute gives you a model you host on VMs from your quota. You pay for the VMs while they run.' },
    weekend: { p: ['in', 'mc'], bad: true, out: 'VMs left running all weekend for a demo', hud: '⛔ Managed compute bills by the hour whether or not anyone calls it. For a demo, serverless costs far less.' } },
  { pin: { p: ['in', 'ver', 'out'], out: 'Prod pinned to a tested version; newer one tried in support-test', hud: '✅ Pin the version in production and test the next one in the test project before you move.' },
    auto: { p: ['in', 'up'], bad: true, out: 'Auto-upgrade moved prod: answers changed before tests ran', hud: '⛔ "Upgrade to the default version" is convenient in dev. In production it can change behaviour before you tested it.' },
    steady: { p: ['in', 'ptu', 'out'], out: 'Steady 40,000 requests an hour: reserved throughput, steady latency', hud: '🧱 Provisioned throughput (PTUs) reserves capacity for a predictable high volume and keeps latency steady.' },
    spike: { p: ['in', 'std', 'out'], out: 'Occasional spike: pay per token, nothing reserved', hud: '💳 For spiky or low traffic, a standard deployment is cheaper. You don\'t pay for capacity you don\'t use.' } },
  { a: { p: ['in', 'v1', 'ev', 'out'], bad: true, out: 'Prompt A: groundedness 3.1, invented a refund limit', hud: '⛔ A vague prompt gives vague, sometimes invented answers. The test set shows it with a number.' },
    b: { p: ['in', 'v2', 'ev', 'out'], out: 'Prompt B: groundedness 4.4, cites the policy', hud: '✅ A role, rules and an output format make the answer grounded and the same shape every time.' },
    c: { p: ['in', 'v3', 'ev', 'out'], out: 'Prompt C: 4.3, but 180 more tokens per call', hud: '📏 Examples can help, but they cost tokens on every call. Compare the score and the cost.' },
    cmp: { p: ['in', 'ev', 'out'], out: 'Winner: B (4.4 score, lowest tokens among the top two)', hud: '✅ Compare variants on the same test set, then pick on quality first and cost second.' } },
  { branch: { p: ['in', 'br', 'out'], out: 'Edited on a branch: main and prod untouched', hud: '🌿 A branch gives a prompt change a safe place to live until it is reviewed.' },
    review: { p: ['in', 'br', 'pr', 'out'], out: 'PR shows the diff and the evaluation scores side by side', hud: '🔀 A pull request makes a prompt change reviewable, and a CI evaluation run attaches the scores to it.' },
    release: { p: ['in', 'pr', 'tag', 'out'], out: 'Merged and tagged v1.3: the app loads the tag, not "latest"', hud: '🏷️ A tag names an exact prompt version. The app pins it, so prod changes only when you change the tag.' },
    rollback: { p: ['in', 'rb', 'out'], out: 'Reverted v1.3 in one commit: prod is back on v1.2', hud: '↩️ History makes rollback a single commit instead of a memory test.' },
    edit: { p: ['in', 'out'], bad: true, out: 'Edited the live prompt in the portal: no history, no review', hud: '⛔ A prompt edited in place has no author, no diff and no way back.' } },
];

export function mlogenai({ stage, hud, cost }: Ctx): Ctl {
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
