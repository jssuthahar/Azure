import { THREE, C, v, mat, box, person, ground, plate, glow, Packets, after, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/** [key, label, color]: first node is the source, last node is the output board, the rest are the parts of the design. */
type N = [string, string, number];
interface A { p: string[]; bad?: boolean; out: string; hud: string }

/**
 * AI-500 Architect: nine stations, one per lesson idea. Each station is a
 * small design flow (source, parts, output board); the action buttons in SCENE
 * (src/data/ai-500/areas/arch) send a packet along a path and show whether
 * the design held. Step order matches SCENE.
 */
const ST_NODES: N[][] = [
  [['in', '🎯 Goal: settle a claim', 0], ['mega', '🤖 One agent, 11 tools', 0x8a99a8], ['orch', '🧭 Workflow (orchestrator)', C.purple], ['ia', '📥 Intake agent', C.azure], ['ad', '🧮 Adjuster agent', C.azure], ['out', '…', 0]],
  [['in', '💬 Customer request', 0], ['rd', '📖 Read-only: acts freely', C.green], ['ap', '🧑‍⚖️ Writes: needs approval', C.amber], ['ob', '🚧 Out-of-scope request', C.red], ['out', '…', 0]],
  [['in', '🤖 Claims agent', 0], ['sc', '🔑 Scoped token: read:claims', C.green], ['mcp', '🧰 MCP server: claims tools', C.azure], ['a2a', '🤝 A2A: partner agent', C.purple], ['out', '…', 0]],
  [['in', '👤 User', 0], ['ex', '💡 Explain: sources, confidence', C.azure], ['cf', '✋ Confirm before acting', C.amber], ['un', '↩️ Undo and correct', C.green], ['es', '🙋 Escalate to a person', C.purple], ['out', '…', 0]],
  [['in', '💬 A conversation turn', 0], ['st', '⏱️ Short-term: the thread', C.azure], ['lt', '🧠 Long-term semantic memory', C.purple], ['rm', '🧠 Reasoning model', C.purple], ['sm', '🏷️ Small language model', C.green], ['out', '…', 0]],
  [['in', '☠️ Compromised intake agent', 0], ['gw', '🚪 API Management gateway', C.azure], ['id', '🪪 Per-agent identity', C.green], ['pay', '💳 Payments API', C.amber], ['kv', '🗝️ Key Vault', C.azure], ['out', '…', 0]],
  [['in', '🧑‍🤝‍🧑 Tenant A and B sessions', 0], ['ses', '⚡ Session cache (Redis)', C.azure], ['team', '🗃️ Team state (Cosmos DB)', C.purple], ['sem', '🔎 Semantic memory (AI Search)', C.green], ['ca', '📦 Container Apps host', C.amber], ['out', '…', 0]],
  [['in', '🧵 One user request', 0], ['tr', '🧵 Trace + correlation ID', C.azure], ['lg', '📝 Reasoning-path log', C.purple], ['rp', '🎞️ Replay capture', C.green], ['mn', '📊 Drift monitor + alert', C.amber], ['out', '…', 0]],
  [['in', '👩‍💻 New developer', 0], ['dc', '📦 Dev container', C.azure], ['dp', '📌 Pinned dependencies', C.green], ['ai', '📝 AI instructions file', C.purple], ['ex', '🧩 Editor extensions', C.amber], ['out', '…', 0]],
];

const ACTS: Record<string, A>[] = [
  { mega: { p: ['in', 'mega'], bad: true, out: 'Picked delete_claim instead of get_claim', hud: '⛔ One agent with eleven tools and a long prompt starts picking the wrong tool. Split the goal so each agent has a few tools and one job.' },
    split: { p: ['in', 'orch', 'ia', 'out'], out: 'Intake: claim 2210, motor, ₹48,000 → next step', hud: '✅ The workflow breaks the goal into steps. Intake collects the facts and passes a structured result to the next step.' },
    loop: { p: ['in', 'orch', 'ad', 'orch', 'out'], out: 'Adjuster asks for a photo, round 2 of max 3', hud: '🔁 A control loop lets the adjuster ask for more evidence, but it always has a maximum number of rounds so it can\'t spin forever.' },
    parallel: { p: ['in', 'orch', 'ia', 'ad', 'out'], out: 'Two independent checks ran, orchestrator merged them', hud: '✅ Independent subtasks can run as parallel subagents. The orchestrator merges their results.' } },
  { lookup: { p: ['in', 'rd', 'out'], out: 'Claim 2210: under review', hud: '✅ Read-only lookups are low risk, so the agent can act on its own here (high autonomy).' },
    pay: { p: ['in', 'ap', 'out'], out: 'Payout ₹48,000 waits for Ravi to approve', hud: '⏸️ A write with money attached sits at a lower autonomy level: the agent proposes, a person approves.' },
    offtopic: { p: ['in', 'ob'], bad: true, out: 'Declined: legal advice is out of scope', hud: '🚧 The persona states what the agent will not do. It declines politely and points to a person instead of improvising.' } },
  { read: { p: ['in', 'sc', 'mcp', 'out'], out: 'get_claim(2210) → status: under review', hud: '✅ The token carries only read:claims, so the claims tools it needs work and nothing more.' },
    write: { p: ['in', 'sc'], bad: true, out: '403 · scope write:payments is missing', hud: '⛔ The write call needs a scope this agent never got. Permissions belong to the tool, not to the prompt.' },
    peer: { p: ['in', 'a2a', 'out'], out: 'Task handed to the partner agent, result returned', hud: '🤝 A2A is for agent-to-agent work across teams or vendors. The partner agent keeps its own tools and identity.' },
    hack: { p: ['in', 'a2a'], bad: true, out: 'Unversioned private call: no contract, no auth, no trace', hud: '⛔ An ad-hoc private call between agents has no agreed contract and nothing to audit. Use a protocol both sides share.' } },
  { why: { p: ['in', 'ex', 'out'], out: 'Refund limit is ₹5,000 [policy.pdf p2] · confidence: medium', hud: '✅ Showing sources and confidence helps people decide how much to trust the answer.' },
    act: { p: ['in', 'cf', 'out'], out: 'Send ₹1,200 refund to card ending 4421? [Confirm] [Cancel]', hud: '✋ Consequential actions ask first and show exactly what will happen.' },
    oops: { p: ['in', 'un', 'out'], out: 'Address corrected · previous value restored', hud: '↩️ People need an easy way to correct the agent and undo a mistake.' },
    unsure: { p: ['in', 'es', 'out'], out: 'Handed to Priya with the full context', hud: '🙋 When confidence is low or the case is sensitive, the design hands over to a person with the context attached.' },
    silent: { p: ['in', 'out'], bad: true, out: 'Refund sent. The user was never told.', hud: '⛔ An agent that acts silently takes control away from the user. That breaks human-AI experience (HAX) and responsible AI practice.' } },
  { now: { p: ['in', 'st', 'out'], out: 'Remembers the last 6 turns of this thread', hud: '⏱️ Short-term memory is the thread. It is cheap and fast, and it ends when the session does.' },
    week: { p: ['in', 'lt', 'out'], out: 'Recalled: prefers WhatsApp, motor policy since 2023', hud: '✅ Long-term semantic memory survives sessions. Store only what helps later, scoped to the user and tenant, with a retention rule.' },
    plan: { p: ['in', 'rm', 'out'], out: 'Plan: 6 steps, 2 risks flagged', hud: '✅ A reasoning model earns its cost on multistep planning and hard judgement calls.' },
    label: { p: ['in', 'sm', 'out'], out: '10,000 tickets labelled, low cost', hud: '✅ A small language model is enough for narrow, high-volume work such as labelling or routing.' },
    wrong: { p: ['in', 'sm'], bad: true, out: 'Plan skipped two steps', hud: '⛔ A small model given a multistep planning job drops steps. Match the task to the model family, then test on your data.' } },
  { lateral: { p: ['in', 'pay'], bad: true, out: '403 · intake identity has no role on Payments', hud: '⛔ Each agent has its own identity with its own roles, so a compromised intake agent can\'t walk sideways into payments.' },
    shared: { p: ['in', 'pay'], bad: true, out: 'Attacker reached Payments through the shared identity', hud: '☠️ If every agent shares one identity, one stolen agent has everyone\'s permissions. That is lateral movement.' },
    route: { p: ['in', 'gw', 'out'], out: 'Gateway: authenticated, rate limited, logged', hud: '✅ A gateway such as API Management gives one place to authenticate, limit and log agent-to-tool traffic.' },
    secret: { p: ['in', 'id', 'kv', 'out'], out: 'Token from managed identity, secret from Key Vault', hud: '✅ The identity fetches secrets at run time. Nothing sits in code or in the prompt.' } },
  { turn: { p: ['in', 'ses', 'out'], out: 'Session restored in milliseconds, expires after 30 idle minutes', hud: '⚡ Session state is hot and short-lived. A cache fits, with a time to live.' },
    handoff: { p: ['in', 'team', 'out'], out: 'Billing agent read what intake wrote (tenant A)', hud: '✅ Shared team state lets agents hand work over without re-asking. It needs a durable store.' },
    old: { p: ['in', 'sem', 'out'], out: 'Found a similar case from last March', hud: '🔎 Long-term semantic memory is searched by meaning. Give it a lifecycle so it forgets on schedule.' },
    leak: { p: ['in', 'team'], bad: true, out: 'Blocked: query has no tenant key', hud: '⛔ Tenant isolation: the partition key is the tenant id and every query must carry it. A cross-tenant read is refused.' },
    burst: { p: ['in', 'ca', 'out'], out: 'Scaled from 2 to 8 replicas, none dropped', hud: '📦 A container host with a minimum replica count stays warm for the orchestrator and scales out on bursts.' } },
  { trace: { p: ['in', 'tr', 'out'], out: 'trace 8f3c: orchestrator → billing → payments tool · 4.1 s', hud: '✅ One correlation ID follows the request through every agent and service, so you read the whole run in one place.' },
    why: { p: ['in', 'lg', 'out'], out: 'Chose issue_refund: amount 1,200 under the 5,000 limit', hud: '📝 A structured log of the reasoning path (decision, tool, inputs) answers why the agent did what it did.' },
    replay: { p: ['in', 'rp', 'out'], out: 'Replayed with the new prompt: answer changed in step 3', hud: '🎞️ Replay capture stores a run\'s inputs and tool results so you can re-run it against a new prompt or model.' },
    drift: { p: ['in', 'mn'], bad: true, out: 'Quality 4.4 → 3.6 · alert fired · rollback started', hud: '📉 A monitor watches quality scores over time. A sustained drop triggers an alert and an automatic remediation such as rolling back the prompt version.' } },
  { clone: { p: ['in', 'dc', 'out'], out: 'Ready in minutes: same Python, tools and extensions', hud: '✅ A dev container gives everyone the same environment, so \"works on my machine\" stops being an excuse.' },
    lock: { p: ['in', 'dp', 'out'], out: 'Lock file pins every package version', hud: '📌 Pinned dependencies make builds repeatable. Agent SDKs change fast, so pin and upgrade on purpose.' },
    ai: { p: ['in', 'ai', 'out'], out: 'Assistant follows: no secrets in code, use DefaultAzureCredential', hud: '📝 An AI instructions file tells coding assistants the team\'s rules before they write a line.' },
    works: { p: ['in', 'out'], bad: true, out: 'Works on my machine: not reproducible', hud: '⛔ Without a shared environment, versions drift and bugs can\'t be reproduced.' } },
];

export function masarch({ stage, hud, cost }: Ctx): Ctl {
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
