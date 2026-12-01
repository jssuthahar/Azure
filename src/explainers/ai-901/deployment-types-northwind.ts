import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

const types: [string, string, string, string, string][] = [
  ['Global Standard', 'Any Azure region', 'Pay per token', 'Starting out, newest models', 'a1'],
  ['Data Zone Standard', 'Inside one data zone', 'Pay per token', 'Processing must stay in the EU', 'ok'],
  ['Provisioned', 'Global, zone or region', 'Reserved capacity (PTUs)', 'Steady, high traffic and low latency variance', 'you'],
  ['Batch', 'Global or data zone', 'About 50% cheaper per token', 'Big, non-urgent jobs, 24-hour target', 'warn'],
];
const dots: [string, boolean][] = [['US', false], ['EU West', true], ['EU North', true], ['Asia', false], ['Brazil', false], ['Australia', false]];

function view(m: XApi, n: number) {
  const map = n === 1 || n === 2 || n === 5;
  const sel: Record<string, boolean> = {
    '.dtn-list': n === 0 || n === 6,
    '.dtn-map': map,
    '.dtn-cap': n === 3,
    '.dtn-bat': n === 4,
  };
  Object.entries(sel).forEach(([k, on]) => (on ? m.show(k, 0, true) : m.hide(k)));
  m.cls('.dtn-list', 'clue', n === 6);
  m.cls('.dtn-d', 'off', n === 2 || n === 5);
  m.qa('.dtn-d').forEach((d) => d.classList.toggle('off', (n === 2 || n === 5) && d.dataset.eu !== '1'));
  m.cls('.dtn-d', 'on', map);
  m.cls('.dtn-zone', 'lit', n === 2 || n === 5);
  m.cls('.dtn-rest', 'show', n === 5);
  m.text('.dtn-mt', n === 1 ? 'Global Standard: processed in any region Microsoft routes to' : 'Data Zone Standard: processed only inside the EU zone');
  m.cls('.dtn-cap', 'go', n === 3);
  m.cls('.dtn-bat', 'go', n === 4);
}

const spec: ExplainerSpec = {
  id: 'deployment-types-northwind',
  lesson: 'model-deployment-and-parameters',
  title: {
    main: 'Same model. <em>Different deployment type.</em>',
    sub: 'Pay per token, stay inside a data zone, reserve capacity or send a batch.',
  },
  summary: 'An animation of an insurer choosing deployment types for one model in Microsoft Foundry. It starts on Global Standard, moves claims processing to Data Zone Standard to keep processing in the EU, considers Provisioned capacity for steady heavy traffic, sends a nightly report job to a Batch deployment that costs about half as much per token, and notes that data at rest stays in the resource geography whichever type is chosen.',
  html: `
  <div class="dtn">
    <div class="dtn-list msd-reveal">
      ${types.map(([n, w, p, c, t]) => `<div class="dtn-row msd-card" style="--c:var(--x-${t})">
        <b>${n}</b><span>${w}</span><span>${p}</span><em>${c}</em>
      </div>`).join('')}
    </div>
    <div class="dtn-map msd-card msd-reveal">
      <div class="dtn-world">
        <div class="dtn-zone"><i>EU data zone</i>
          ${dots.filter(([, e]) => e).map(([d]) => `<div class="dtn-d on" data-eu="1"><span>${I.server}</span>${d}</div>`).join('')}
        </div>
        ${dots.filter(([, e]) => !e).map(([d]) => `<div class="dtn-d on" data-eu="0"><span>${I.server}</span>${d}</div>`).join('')}
      </div>
      <b class="dtn-mt">Global Standard: processed in any region Microsoft routes to</b>
      <div class="dtn-rest msd-reveal"><span>${I.db}</span><b>Data at rest stays in your resource’s geography, whichever type you pick.</b></div>
    </div>
    <div class="dtn-cap msd-card msd-reveal">
      <span class="msd-label">Provisioned: reserved capacity in PTUs</span>
      <div class="dtn-bars"><div class="dtn-res"><i>reserved</i></div>${[70, 78, 72, 80, 74, 76, 79].map((h) => `<u style="--h:${h}%"></u>`).join('')}</div>
      <div class="dtn-ok"><span>${I.check}</span><b>Steady, high traffic and predictable latency</b></div>
      <div class="dtn-no"><span>${I.x}</span><b>Not for spiky, unpredictable or tiny workloads</b></div>
    </div>
    <div class="dtn-bat msd-card msd-reveal">
      <span class="msd-label">Batch: nobody is waiting</span>
      <div class="dtn-flow">
        <div><span>${I.file}</span><b>Nightly file of reports</b></div>
        <i>${I.arrow}</i>
        <div class="dtn-clk"><span>${I.clock}</span><b>Up to 24 hours</b></div>
        <i>${I.arrow}</i>
        <div><span>${I.check}</span><b>Summaries ready</b></div>
      </div>
      <div class="dtn-price"><span>${I.coin}</span><b>About 50% cheaper per token</b></div>
    </div>
  </div>`,
  css: `
  @S .dtn{ position:relative; height:100%; display:grid; }
  @S .dtn > *{ grid-area:1 / 1; align-self:center; }
  @S .dtn > :not(.show){ pointer-events:none; }
  @S .dtn-list{ display:flex; flex-direction:column; gap:14px; }
  @S .dtn-row{ display:grid; grid-template-columns:1.1fr 1fr 1.1fr; gap:6px 18px; align-items:center; padding:16px 22px; border-color:var(--c); }
  @S .dtn-row b{ color:var(--c); font-size:28px; } @S .dtn-row span{ color:var(--x-text); font-size:23px; }
  @S .dtn-row em{ grid-column:1 / -1; font-style:normal; color:var(--x-dim); font-size:23px; display:none; }
  @S .dtn-list.clue .dtn-row em{ display:block; color:#fff; }
  @P .dtn-row{ grid-template-columns:1fr; padding:18px 22px; gap:4px; }
  @S .dtn-map{ padding:24px; display:flex; flex-direction:column; gap:18px; }
  @S .dtn-world{ display:grid; grid-template-columns:repeat(4,1fr); gap:14px; align-items:center; }
  @P .dtn-world{ grid-template-columns:repeat(2,1fr); }
  @S .dtn-zone{ grid-column:span 2; display:grid; grid-template-columns:1fr 1fr; gap:14px; padding:34px 14px 14px; position:relative; border-radius:20px; border:2px dashed var(--x-line); transition:all .3s; }
  @S .dtn-zone i{ position:absolute; top:8px; left:16px; font-style:normal; font-size:19px; font-weight:800; letter-spacing:1px; text-transform:uppercase; color:var(--x-dim); }
  @S .dtn-zone.lit{ border-color:var(--x-ok); background:rgb(63 185 80 / .07); } @S .dtn-zone.lit i{ color:var(--x-ok); }
  @S .dtn-d{ display:flex; flex-direction:column; align-items:center; gap:6px; padding:14px 8px; border-radius:16px; border:1.5px solid var(--x-line); color:var(--x-dim); font-size:21px; font-weight:700; transition:all .35s; }
  @S .dtn-d svg{ width:36px; height:36px; }
  @S .dtn-d.on{ border-color:var(--x-a1); color:var(--x-a1); background:rgb(58 160 255 / .1); }
  @S .dtn-d.on.off{ border-color:var(--x-line); color:var(--x-dim); background:none; opacity:.45; }
  @S .dtn-zone .dtn-d.on:not(.off){ border-color:var(--x-ok); color:var(--x-ok); background:rgb(63 185 80 / .1); }
  @S .dtn-mt{ color:#fff; font-size:27px; line-height:1.3; }
  @S .dtn-rest{ display:flex; align-items:center; gap:14px; padding:14px 18px; border-radius:16px; border:1.5px solid var(--x-cyan); color:var(--x-cyan); }
  @S .dtn-rest svg{ width:36px; height:36px; flex-shrink:0; } @S .dtn-rest b{ font-size:23px; }
  @S .dtn-cap, @S .dtn-bat{ padding:26px; display:flex; flex-direction:column; gap:20px; }
  @S .dtn-bars{ position:relative; height:220px; display:flex; align-items:flex-end; gap:14px; padding:0 14px; }
  @S .dtn-res{ position:absolute; inset:0 0 0 0; border:2px dashed var(--x-you); border-radius:14px; background:rgb(180 140 255 / .08); } @S .dtn-res i{ position:absolute; top:6px; right:14px; font-style:normal; font-size:20px; color:var(--x-you); font-weight:800; }
  @S .dtn-bars u{ position:relative; flex:1; height:0; background:var(--x-a1); border-radius:8px 8px 0 0; text-decoration:none; transition:height .8s; }
  @S .dtn-cap.go .dtn-bars u{ height:var(--h); }
  @S .dtn-ok, @S .dtn-no, @S .dtn-price{ display:flex; align-items:center; gap:12px; font-size:24px; }
  @S .dtn-ok{ color:var(--x-ok); } @S .dtn-no{ color:var(--x-bad); } @S .dtn-price{ color:var(--x-warn); }
  @S .dtn-ok svg, @S .dtn-no svg, @S .dtn-price svg{ width:34px; height:34px; flex-shrink:0; }
  @S .dtn-flow{ display:flex; align-items:center; gap:14px; }
  @P .dtn-flow{ flex-direction:column; }
  @S .dtn-flow > div{ flex:1; display:flex; flex-direction:column; align-items:center; gap:8px; padding:18px 12px; border-radius:18px; border:1.5px solid var(--x-line); text-align:center; color:var(--x-text); width:100%; }
  @S .dtn-flow > div svg{ width:44px; height:44px; color:var(--x-a1); } @S .dtn-flow b{ font-size:24px; }
  @S .dtn-flow > i{ color:var(--x-dim); } @S .dtn-flow > i svg{ width:30px; height:30px; } @P .dtn-flow > i svg{ transform:rotate(90deg); }
  @S .dtn-clk{ border-color:var(--x-warn) !important; } @S .dtn-clk svg{ color:var(--x-warn) !important; }
  `,
  stages: [
    {
      title: 'One model, four ways to run it',
      key: 'four ways',
      desc: 'Deploying a model means choosing a deployment type: pay per token, stay in a zone, reserve capacity, or batch.',
      status: 'deployment types · northwind insurance',
      say: "Northwind Insurance wants to use one model in Foundry. Deploying it means choosing a type. Standard types charge per token. Provisioned reserves capacity. And batch is for big jobs that aren't urgent.",
      run: (m) => { view(m, 0); m.after(150, () => m.sfx.whoosh()); },
    },
    {
      title: 'Start with Global Standard',
      key: 'Global Standard',
      desc: 'Pay per token, newest models, high default quota. Microsoft can process the request in any region.',
      status: 'global standard · any region',
      say: "They start with Global Standard. It's pay per token and a good default for a new app. The catch is that a request can be processed in any Azure region Microsoft routes it to.",
      run: (m) => { view(m, 1); m.qa('.dtn-d').forEach((d, i) => m.after(200 + i * 220, () => { d.classList.add('msd-flash'); m.sfx.blip(i); })); },
    },
    {
      title: 'Compliance says: EU only',
      key: 'EU only',
      desc: 'A rule says prompts must be processed inside the EU. Data Zone Standard keeps processing inside that zone.',
      status: 'data zone standard · EU zone',
      say: "Then compliance says every prompt must be processed inside the EU. So the claims assistant moves to Data Zone Standard. It's still pay per token, but processing stays within the EU data zone.",
      run: (m) => { view(m, 2); m.after(250, () => m.sfx.lock()); },
    },
    {
      title: 'Steady heavy traffic',
      key: 'Steady',
      desc: 'Provisioned deployments reserve capacity in PTUs for steady, high, predictable traffic that needs consistent latency.',
      status: 'provisioned · PTUs',
      say: "If the assistant gets steady, heavy traffic all day, Provisioned fits. You reserve capacity in PTUs and get predictable latency. But it's wasted on spiky, unpredictable or tiny workloads.",
      run: (m) => { view(m, 3); m.after(300, () => m.sfx.riser(700)); },
    },
    {
      title: 'Nightly job? Use Batch',
      key: 'Batch',
      desc: 'Batch takes a file of requests and returns results within about 24 hours, at roughly half the token price.',
      status: 'batch · 24-hour target',
      say: "The nightly report summaries are different. Nobody's waiting for them. So they go to a Data Zone Batch deployment as a file. Results can take up to twenty-four hours, but it costs about half as much per token.",
      run: (m) => { view(m, 4); m.after(300, () => m.sfx.data()); },
    },
    {
      title: 'Data at rest stays put',
      key: 'at rest',
      desc: 'The type changes where a request is processed. Stored data stays in the resource geography either way.',
      status: 'processing vs storage',
      say: "One more thing to remember. The deployment type only changes where a request is processed. Data at rest stays in your resource's geography, whichever type you pick.",
      run: (m) => { view(m, 5); m.after(300, () => m.sfx.chime()); },
    },
    {
      title: 'Match the clue to the type',
      key: 'clue',
      desc: 'Exam clue words: starting out, processed within the EU, steady traffic, large and non-urgent.',
      status: 'exam · clue → type',
      say: "On the exam, read the clue. Starting out means Global Standard. Processed only within the EU means Data Zone. Steady traffic with predictable latency means Provisioned. And large, non-urgent, cheapest means Batch.",
      run: (m) => { view(m, 6); m.after(300, () => m.sfx.resolve()); },
    },
  ],
  end: {
    title: 'Pick the type from the clue',
    sub: 'Global Standard to start, Data Zone for residency, Provisioned for steady load, Batch for big overnight jobs.',
  },
};

export default spec;
