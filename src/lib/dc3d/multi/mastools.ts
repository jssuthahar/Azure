import { THREE, C, v, mat, box, cyl, person, ground, plate, glow, Packets, after, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl, type Tone } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/**
 * AI-500 tool ecosystems: seven stations, one per lesson, in syllabus order:
 * function calling, MCP servers and clients, tool errors and validation, A2A
 * and MCP integration, Agent Framework and LangGraph, Hugging Face and
 * middleware. An action sends packets along a path of nodes and the result
 * lands on a board. Step order matches SCENE in
 * src/data/ai-500/areas/tools/scene.ts.
 */
type Kind = 'doc' | 'tool' | 'board' | 'bot' | 'person';
interface NodeSpec { key: string; kind: Kind; dx: number; dz: number; color: number; label: string; ly?: number; strong?: boolean }
const n = (key: string, kind: Kind, dx: number, dz: number, color: number, label: string, ly = 3.6, strong = false): NodeSpec => ({ key, kind, dx, dz, color, label, ly, strong });

const STATIONS: NodeSpec[][] = [
  /* 0 function calling */ [
    n('0u', 'doc', -13, 0, 0xffffff, '💬 “Where is ORD-1042?”'),
    n('0ag', 'bot', -5, 0, C.purple, '🤖 order-agent · tools declared', 5.8, true),
    n('0fn', 'tool', 4, -6, C.amber, '🧩 get_order_status(order_id *)', 3.8, true),
    n('0cat', 'tool', 4, 6, C.azure, '🧰 tool catalog · 40 tools', 3.8, true),
    n('0out', 'board', 12, 0, 0x223355, 'Ask the agent', 3.2),
  ],
  /* 1 MCP servers and clients */ [
    n('1ag', 'bot', -13, 0, C.purple, '🤖 agent · MCP client', 5.8, true),
    n('1fx', 'tool', -2, -7, C.amber, '⚡ Azure Functions · MCP tool trigger', 3.8, true),
    n('1la', 'tool', -2, 0, C.green, '🔗 Logic Apps · MCP server (preview)', 3.8, true),
    n('1ap', 'tool', -2, 7, C.azure, '🛡️ API Management · MCP server', 3.8, true),
    n('1out', 'board', 11, 0, 0x223355, 'Use the tools', 3.2),
  ],
  /* 2 errors, fallbacks, validation */ [
    n('2ag', 'bot', -14, 0, C.purple, '🤖 agent', 5.6, true),
    n('2cb', 'tool', -7, 0, C.red, '🔌 retry + circuit breaker', 3.8, true),
    n('2tl', 'tool', 0, -6, C.amber, '☁️ check_warranty API', 3.8, true),
    n('2fb', 'tool', 0, 6, C.green, '🗄️ fallback: cached answer', 3.8, true),
    n('2vl', 'tool', 8, -6, C.azure, '✅ validator: schema + sanity', 3.8, true),
    n('2out', 'board', 12, 4, 0x223355, 'Call the tool', 3.2),
  ],
  /* 3 A2A and MCP */ [
    n('3ag', 'bot', -13, 0, C.purple, '🤖 Contoso order-agent', 5.8, true),
    n('3cd', 'doc', -4, -7, 0xffffff, '📇 /.well-known/agent-card.json'),
    n('3pa', 'bot', 4, -3, C.green, '🤝 partner shipping-agent (A2A)', 5.6, true),
    n('3mc', 'tool', 4, 6, C.amber, '🔧 MCP server: inventory tools', 3.8, true),
    n('3out', 'board', 12, 5, 0x223355, 'Reach outside', 3.2),
  ],
  /* 4 frameworks */ [
    n('4in', 'doc', -14, 0, 0xffffff, '📧 refund request'),
    n('4af', 'tool', -5, -6, C.purple, 'Agent Framework · workflow', 3.8, true),
    n('4lg', 'tool', -5, 6, C.green, 'LangGraph · graph with a cycle', 3.8, true),
    n('4fd', 'tool', 4, 0, C.azure, '☁️ Foundry Agent Service · host + traces', 3.8, true),
    n('4out', 'board', 12, 0, 0x223355, 'Run a framework', 3.2),
  ],
  /* 5 Hugging Face */ [
    n('5in', 'doc', -14, 0, 0xffffff, '📨 50,000 reviews to label'),
    n('5ag', 'bot', -6, 0, C.purple, '🧭 planner agent', 5.6, true),
    n('5hf', 'tool', 3, -6, C.amber, '🤗 transformers · sentiment model', 3.8, true),
    n('5ll', 'tool', 3, 6, C.azure, '🧠 large model only', 3.8, true),
    n('5out', 'board', 12, 0, 0x223355, 'Label the reviews', 3.2),
  ],
  /* 6 middleware */ [
    n('6u', 'person', -15, 0, C.azure, '🙋 Request', 4.2),
    n('6lg', 'tool', -9, -6, C.azure, '1 Logging middleware', 3.8, true),
    n('6au', 'tool', -3, 6, C.amber, '2 Authorization middleware', 3.8, true),
    n('6ex', 'tool', 3, -6, C.purple, '3 Exception middleware', 3.8, true),
    n('6ag', 'bot', 9, 3, C.green, '🤖 agent + tool', 5.4, true),
    n('6out', 'board', 13, -5, 0x223355, 'Send a request', 3.2),
  ],
];

interface Act { path?: string[]; paths?: string[][]; color: number; flash?: [string, 'ok' | 'bad' | 'warn'][]; set?: Record<string, string>; hud: string; tone: Tone; then?: Act }
const ACTS: Record<string, Act> = {
  // 0 function calling
  specified: { path: ['0u', '0ag', '0fn', '0ag', '0out'], color: C.green, flash: [['0fn', 'ok'], ['0out', 'ok']], set: { '0out': '“ORD-1042 shipped yesterday and arrives Friday.” ✅ tool_choice named the function' }, hud: '🎯 With a named tool choice the model must request get_order_status. It returned the arguments, your code ran the function and the result went back to the model.', tone: 'ok' },
  auto: { path: ['0u', '0ag', '0out'], color: C.azure, flash: [['0out', 'ok']], set: { '0out': '“You’re welcome!” · 0 tool calls (tool_choice = auto)' }, hud: '🤖 With auto, the model decides. A thank-you needs no lookup, so it answered directly. That is the right default for most agents.', tone: 'info' },
  dynamic: { path: ['0u', '0ag', '0cat', '0ag', '0fn', '0ag', '0out'], color: C.purple, flash: [['0cat', 'ok'], ['0fn', 'ok'], ['0out', 'ok']], set: { '0out': 'Searched 40 tools → loaded 2 definitions → called get_order_status ✅' }, hud: '🔎 With dynamic tool use the agent searches a catalog at run time and loads only the few definitions it needs. A short tool list keeps the prompt small and the choice accurate.', tone: 'ok' },
  badname: { path: ['0u', '0ag', '0cat'], color: C.red, flash: [['0cat', 'bad'], ['0out', 'bad']], set: { '0out': '⛔ delete_all_orders is not a declared tool: refused by the dispatcher' }, hud: '🧱 The model asked for a tool name nobody declared. Your code decides what runs: look the name up in an allow-list and refuse anything else.', tone: 'bad' },
  // 1 MCP
  discover: { paths: [['1ag', '1fx', '1out'], ['1ag', '1la', '1out'], ['1ag', '1ap', '1out']], color: C.azure, flash: [['1out', 'ok']], set: { '1out': 'tools/list → 2 from Functions · 2 from Logic Apps · 3 from API Management' }, hud: '🔌 The MCP client asked each server what it offers. Every server answers with tool names, descriptions and input schemas in the same shape, wherever it is hosted.', tone: 'ok' },
  callfn: { path: ['1ag', '1fx', '1out'], color: C.green, flash: [['1fx', 'ok'], ['1out', 'ok']], set: { '1out': 'get_order_status → {"status":"shipped"} · Streamable HTTP /runtime/webhooks/mcp' }, hud: '⚡ A function with an MCP tool trigger ran. Code-first hosting suits custom logic, and the extension serves the endpoint for you.', tone: 'ok' },
  callapim: { path: ['1ag', '1ap', '1out'], color: C.green, flash: [['1ap', 'ok'], ['1out', 'ok']], set: { '1out': 'create_return → 201 · token validated, 5 calls/30 s limit applied' }, hud: '🛡️ API Management validated the caller, applied the rate limit and forwarded the call to the REST API behind the tool. One gateway governs every tool in the server.', tone: 'ok' },
  nokey: { path: ['1ag', '1ap'], color: C.red, flash: [['1ap', 'bad'], ['1out', 'bad']], set: { '1out': '401 Unauthorized: no subscription key or token' }, hud: '🔒 The client sent no credentials, so the gateway answered 401 before the backend saw anything. Securing the server is what makes shared tools safe.', tone: 'bad' },
  // 2 errors and validation
  retry: { path: ['2ag', '2cb', '2tl', '2vl', '2out'], color: C.green, flash: [['2tl', 'warn'], ['2vl', 'ok'], ['2out', 'ok']], set: { '2tl': '503 ×2 → waited 1 s, 2 s → 200', '2out': '“Covered until 14 Aug 2027.” ✅ validated' }, hud: '🔁 The API failed twice with a temporary 503. The wrapper retried with growing waits and a limit, the third try worked, and the validator accepted the result.', tone: 'ok' },
  breaker: { path: ['2ag', '2cb', '2tl'], color: C.amber, flash: [['2tl', 'bad'], ['2cb', 'bad']], set: { '2tl': '5 failures in a row ✗', '2cb': 'circuit OPEN: calls skipped for 30 s' }, hud: '🔌 Five failures in a row opened the circuit breaker. It stops hammering a sick service and answers quickly instead of waiting on timeouts…', tone: 'bad',
    then: { path: ['2cb', '2fb', '2out'], color: C.green, flash: [['2fb', 'ok'], ['2out', 'warn']], set: { '2out': '“Last known: covered until 14 Aug 2027 (cached 2 h ago).” ⚠️ flagged as stale' }, hud: '🗄️ The fallback served a cached answer and labelled it stale. A fallback should be honest about what it is.', tone: 'info' } },
  badresult: { path: ['2ag', '2cb', '2tl', '2vl'], color: C.amber, flash: [['2vl', 'bad'], ['2out', 'bad']], set: { '2tl': '200 OK · {"warranty_end":"1970-01-01"}', '2out': '⛔ Rejected: date is before the purchase date. Not sent to the model.' }, hud: '🧪 The call succeeded but the answer is nonsense. The validator checks schema and sanity (a date in 1970 can’t be a warranty end) and refuses to pass it on.', tone: 'bad' },
  goodresult: { path: ['2ag', '2cb', '2tl', '2vl', '2out'], color: C.green, flash: [['2vl', 'ok'], ['2out', 'ok']], set: { '2out': '“Covered until 14 Aug 2027.” ✅ schema OK · date after purchase' }, hud: '✅ The result matched the schema and passed the sanity rules, so it reached the model. Validation is cheap, and a wrong tool result is costly.', tone: 'ok' },
  // 3 A2A and MCP
  card: { path: ['3ag', '3cd', '3ag', '3out'], color: C.azure, flash: [['3cd', 'ok'], ['3out', 'ok']], set: { '3out': 'Agent card: “shipping-agent” · skill: get a delivery quote · auth: API key' }, hud: '📇 The agent card is a JSON file at a well-known path. It names the agent, lists its skills and says how to authenticate, so a stranger can discover it.', tone: 'info' },
  task: { path: ['3ag', '3pa', '3ag', '3out'], color: C.green, flash: [['3pa', 'ok'], ['3out', 'ok']], set: { '3out': 'Partner agent: “Express to Pune by Friday” ✅ over A2A' }, hud: '🤝 Your agent sent a task to the partner agent over A2A. The partner did its own reasoning with its own tools and returned a result.', tone: 'ok' },
  unauth: { path: ['3ag', '3pa'], color: C.red, flash: [['3pa', 'bad'], ['3out', 'bad']], set: { '3out': '401 / 403: the calling identity isn’t allowed to call this agent' }, hud: '🔐 The partner agent only accepts callers that authenticate. Agents are services, so give each caller its own identity and the least role needed.', tone: 'bad' },
  mcptool: { path: ['3ag', '3mc', '3ag', '3out'], color: C.amber, flash: [['3mc', 'ok'], ['3out', 'ok']], set: { '3out': 'inventory_lookup → 14 in stock (one call, no reasoning on the far side)' }, hud: '🔧 A plain capability with a fixed input and output belongs behind MCP. Use A2A when the other side is an agent that reasons and may take several steps.', tone: 'info' },
  // 4 frameworks
  af: { path: ['4in', '4af', '4fd', '4out'], color: C.purple, flash: [['4af', 'ok'], ['4out', 'ok']], set: { '4out': 'Workflow: classify → check policy → draft → approve · traced ✅' }, hud: '🧭 An Agent Framework workflow connects steps (executors) with edges, and its orchestration builders cover sequential, concurrent, handoff and group chat patterns.', tone: 'ok' },
  lg: { path: ['4in', '4lg', '4fd', '4out'], color: C.green, flash: [['4lg', 'ok'], ['4out', 'ok']], set: { '4out': 'Graph: classify → lookup → draft → review ↺ revise → done ✅' }, hud: '🕸️ LangGraph models the flow as a graph with shared state, conditional edges and cycles, which suits “draft, review, revise” loops.', tone: 'ok' },
  loop: { path: ['4in', '4lg'], color: C.red, flash: [['4lg', 'bad'], ['4out', 'bad']], set: { '4lg': 'review ↔ revise ×25', '4out': '⛔ Stopped by the recursion limit. Add a max-iterations guard in the state.' }, hud: '♾️ The reviewer never approved, so the cycle kept going until the recursion limit stopped it. Put your own iteration cap in the graph state, and decide what happens when it trips.', tone: 'bad' },
  mixed: { path: ['4in', '4af', '4lg', '4fd', '4out'], color: C.amber, flash: [['4fd', 'ok'], ['4out', 'ok']], set: { '4out': 'One Agent Framework step calls a LangGraph agent · one trace in Foundry ✅' }, hud: '🔀 Frameworks can share a solution. Each part keeps its own control flow, and hosting plus OpenTelemetry tracing give you one view across both.', tone: 'ok' },
  // 5 Hugging Face
  specialist: { path: ['5in', '5ag', '5hf', '5ag', '5out'], color: C.green, flash: [['5hf', 'ok'], ['5out', 'ok']], set: { '5out': '50,000 labels in minutes · small model on managed compute · low cost' }, hud: '🤗 The planner agent handed the labelling to a small specialist model from the Hugging Face collection. It does one job, fast and cheaply.', tone: 'ok' },
  general: { path: ['5in', '5ag', '5ll', '5out'], color: C.amber, flash: [['5ll', 'warn'], ['5out', 'warn']], set: { '5out': 'Same labels · many times the tokens, cost and time' }, hud: '🧠 The large model can do it, but you pay a large-model price for every review. Match the model to the job.', tone: 'bad' },
  unvetted: { path: ['5ag', '5hf'], color: C.red, flash: [['5hf', 'bad'], ['5out', 'bad']], set: { '5out': '⛔ trust_remote_code on an unreviewed repo: blocked. Pin a revision and review first.' }, hud: '🛑 A model repository can ask to run its own code. Load only reviewed models, pin the revision, and keep trust_remote_code off unless you have read what it runs.', tone: 'bad' },
  // 6 middleware
  allowed: { path: ['6u', '6lg', '6au', '6ex', '6ag', '6out'], color: C.green, flash: [['6out', 'ok']], set: { '6lg': 'logged: user, tool, start', '6au': 'allowed: role “support”', '6out': '“Refund of ₹1,200 queued.” ✅ one pipeline, one place for each concern' }, hud: '🧅 The request passed through logging, authorization and exception handling before the agent ran. Each concern lives in one reusable layer, not in every tool.', tone: 'ok' },
  denied: { path: ['6u', '6lg', '6au'], color: C.red, flash: [['6au', 'bad'], ['6out', 'bad']], set: { '6lg': 'logged: user, tool, DENIED', '6out': '⛔ Blocked before the tool ran: role “intern” can’t call issue_refund' }, hud: '⛔ Authorization middleware stopped the call and ended the chain. The tool never ran, and the logging layer still recorded the denial.', tone: 'bad' },
  crash: { path: ['6u', '6lg', '6au', '6ex', '6ag'], color: C.amber, flash: [['6ag', 'bad']], set: { '6ag': 'tool raised TimeoutError' }, hud: '💥 The tool threw an exception on its way back through the chain…', tone: 'bad',
    then: { path: ['6ag', '6ex', '6out'], color: C.green, flash: [['6ex', 'ok'], ['6out', 'warn']], set: { '6ex': 'caught → logged → safe message', '6out': '“I couldn’t reach the order system. A person will follow up.” (no stack trace)' }, hud: '🩹 Exception middleware caught it, logged the details for you and returned a safe message. The user never sees a stack trace or a secret.', tone: 'info' } },
  redact: { path: ['6u', '6lg'], color: C.azure, flash: [['6lg', 'ok'], ['6out', 'ok']], set: { '6lg': 'prompt logged with the token and card number masked', '6out': 'Log line: user=u-381 tool=issue_refund args={card:****}' }, hud: '🕶️ Logging middleware records who called what and how long it took, and masks secrets and personal data before anything is written.', tone: 'ok' },
};
const ACTS_AT: Record<number, string[]> = {
  0: ['specified', 'auto', 'dynamic', 'badname'], 1: ['discover', 'callfn', 'callapim', 'nokey'], 2: ['retry', 'breaker', 'badresult', 'goodresult'],
  3: ['card', 'task', 'unauth', 'mcptool'], 4: ['af', 'lg', 'loop', 'mixed'], 5: ['specialist', 'general', 'unvetted'], 6: ['allowed', 'denied', 'crash', 'redact'],
};

export function mastools({ stage, hud, cost }: Ctx): Ctl {
  const S = stage.scene;
  ground(stage, 190, 0xdde6ef);
  const packets = new Packets(stage, 0.4);
  const later = after(stage);
  const solid = (c: number, e = 0.25) => mat(c, { emissive: c, emissiveIntensity: e });
  const L = stepLabels(stage);

  // 4 columns of stations; step k lives at ST[k].
  const ST: [number, number][] = STATIONS.map((_, k) => [((k % 4) - 1.5) * 40, (Math.floor(k / 4) - 1.5) * 32]);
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
      if (i === 0) hud('An agent with a tool belt. Pick how the model may use its tools.', 'info');
    },
    act(id) {
      if (!(ACTS_AT[step] ?? []).includes(id)) return;
      packets.clear();
      later.cancelAll();
      nodes.forEach((nd) => { if (nd.step === step) nd.lbl.set(nd.text); });
      play(ACTS[id]);
    },
  };
}
