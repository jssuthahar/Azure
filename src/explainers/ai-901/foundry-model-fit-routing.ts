import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const rows: [string, string, string, string][] = [
  [I.search, 'Where is my parcel?', 'Phi small model', 'slm'],
  [I.image, 'Photo of a damaged parcel', 'Multimodal GPT', 'mm'],
  [I.file, 'Find the matching claims policy', 'Embedding model', 'emb'],
];
const tri: [string, number, number, number, string][] = [
  ['Small', 40, 15, 15, 'ok'],
  ['Large', 80, 55, 50, 'accent'],
  ['Reasoning', 95, 90, 90, 'warn'],
];

const map: [string, string][] = [
  ['Similar meaning', 'Embedding'],
  ['Question about a photo', 'Multimodal'],
  ['Create an image', 'Image generation'],
  ['Cheap, fast, narrow', 'Small language model'],
  ['Multi-step problem', 'Reasoning'],
];

const bar = (l: string, v: number) => `<div class="fmr-b"><small>${l}</small><div><i style="--w:${v}%"></i></div></div>`;

const spec: ExplainerSpec = {
  id: 'foundry-model-fit-routing',
  lesson: 'choosing-an-ai-model',
  title: {
    main: 'Don’t hire an architect <em>to change a bulb.</em>',
    sub: 'Match each job to the smallest model that does it well, and test before you trust a leaderboard.',
  },
  summary: 'An animation of a parcel company that sends every customer message to one large model and pays for it in cost and wait time. Using the Foundry model catalog it routes tracking questions to a Phi small model, damage photos to a multimodal GPT model and policy search to an embedding model. It compares small, large and reasoning models on quality, cost and latency, reads model cards and benchmarks to shortlist, and tests candidates on its own prompts.',
  html: `
  <div class="fmr">
    <div class="fmr-rows">
      ${rows.map(([ic, msg, mod, k], i) => `<div class="fmr-row r${i}">
        <div class="fmr-msg"><span>${ic}</span><p>${msg}</p></div>
        <i>→</i>
        <div class="fmr-mod ${k}"><span class="fmr-mn">Large model</span></div>
        <em class="fmr-fit">${mod}</em>
      </div>`).join('')}
      <div class="fmr-meter msd-reveal"><span class="fmr-mi">${I.coin}</span><b class="fmr-mt">Slow and costly for simple questions</b></div>
    </div>
    <div class="fmr-low">
      <div class="fmr-tri msd-card msd-reveal">
        ${tri.map(([n, q, c, w, t]) => `<div class="fmr-t"><b class="msd-pill ${t}">${n}</b>${bar('Quality', q)}${bar('Cost', c)}${bar('Wait', w)}</div>`).join('')}
      </div>
      <div class="fmr-card msd-card msd-reveal">
        <div class="fmr-ch"><span>${I.tag}</span><b>Model card</b></div>
        <div class="fmr-cl"><i>Provider</i><i>Inputs and outputs</i><i>Context window</i><i>License</i></div>
        <div class="fmr-test"><span>${I.scale}</span><b>Benchmarks shortlist. Your own prompts decide.</b></div>
      </div>
      <div class="fmr-map msd-card msd-reveal">
        ${map.map(([a, b]) => `<div class="fmr-mp"><span>${a}</span><i>→</i><b>${b}</b></div>`).join('')}
      </div>
    </div>
  </div>`,
  css: `
  @S .fmr{ position:relative; height:100%; display:flex; flex-direction:column; gap:16px; }
  @S .fmr-rows{ display:flex; flex-direction:column; gap:10px; }
  @S .fmr-row{ display:grid; grid-template-columns:1.3fr auto 1fr; align-items:center; gap:10px; }
  @S .fmr-row > i{ color:var(--x-dim); font-style:normal; font-size:24px; }
  @S .fmr-msg{ display:flex; align-items:center; gap:10px; padding:10px 14px; border-radius:14px; border:1.5px solid var(--x-line); background:rgb(255 255 255 / .04); }
  @S .fmr-msg span{ color:var(--x-you); } @S .fmr-msg svg{ width:26px; height:26px; } @S .fmr-msg p{ margin:0; color:#fff; font-size:20px; }
  @S .fmr-mod{ padding:12px 14px; border-radius:14px; border:1.5px solid var(--x-warn); color:var(--x-warn); background:rgb(240 166 74 / .08); text-align:center; font-weight:800; font-size:20px; transition:all .35s; }
  @S .fmr-mod.fit.slm{ border-color:var(--x-ok); color:var(--x-ok); background:rgb(63 185 80 / .09); }
  @S .fmr-mod.fit.mm{ border-color:var(--x-a1); color:var(--x-a1); background:rgb(58 160 255 / .1); }
  @S .fmr-mod.fit.emb{ border-color:var(--x-you); color:var(--x-you); background:rgb(180 140 255 / .1); }
  @S .fmr-fit{ display:none; }
  @S .fmr-meter{ display:flex; align-items:center; gap:10px; padding:10px 14px; border-radius:12px; border:1.5px solid var(--x-warn); background:rgb(240 166 74 / .07); color:var(--x-warn); font-size:19px; transition:all .3s; }
  @S .fmr-meter svg{ width:26px; height:26px; flex-shrink:0; } @S .fmr-meter.good{ border-color:var(--x-ok); color:var(--x-ok); background:rgb(63 185 80 / .08); }
  @S .fmr-low{ position:relative; flex:1; display:grid; min-height:0; align-content:start; }
  @S .fmr-low > .msd-card{ grid-area:1 / 1; padding:14px 16px; }
  @S .fmr-tri{ display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  @S .fmr-t{ display:flex; flex-direction:column; gap:8px; } @S .fmr-t > b{ align-self:flex-start; font-size:19px; }
  @S .fmr-b small{ display:block; color:var(--x-dim); font-size:15px; }
  @S .fmr-b div{ height:10px; border-radius:6px; background:rgb(255 255 255 / .08); overflow:hidden; }
  @S .fmr-b i{ display:block; height:100%; width:0; background:var(--x-a1); border-radius:6px; transition:width .8s; }
  @S .fmr-tri.go .fmr-b i{ width:var(--w); }
  @S .fmr-t .fmr-b:nth-of-type(2) i{ background:var(--x-warn); } @S .fmr-t .fmr-b:nth-of-type(3) i{ background:var(--x-bad); }
  @S .fmr-ch{ display:flex; align-items:center; gap:8px; color:var(--x-a1); } @S .fmr-ch svg{ width:24px; height:24px; } @S .fmr-ch b{ color:#fff; font-size:21px; }
  @S .fmr-cl{ display:flex; flex-wrap:wrap; gap:8px; margin:10px 0; } @S .fmr-cl i{ font-style:normal; padding:5px 12px; border-radius:999px; border:1.5px solid var(--x-line); color:var(--x-text); font-size:17px; }
  @S .fmr-test{ display:flex; align-items:center; gap:10px; color:var(--x-cyan); font-size:19px; } @S .fmr-test svg{ width:26px; height:26px; flex-shrink:0; }
  @S .fmr-map{ display:flex; flex-direction:column; gap:8px; }
  @S .fmr-mp{ display:flex; align-items:center; gap:10px; font-size:19px; color:var(--x-text); } @S .fmr-mp i{ color:var(--x-dim); font-style:normal; } @S .fmr-mp b{ margin-left:auto; color:var(--x-cyan); }
  @P .fmr-row{ grid-template-columns:1fr; gap:4px; } @P .fmr-row > i{ display:none; }
  @P .fmr-msg p{ font-size:18px; } @P .fmr-mod{ font-size:18px; padding:8px 12px; }
  @P .fmr-tri{ grid-template-columns:1fr; gap:10px; } @P .fmr-t{ display:grid; grid-template-columns:auto 1fr 1fr 1fr; align-items:end; gap:8px; } @P .fmr-b small{ font-size:13px; }
  @P .fmr-meter{ font-size:16px; }
  `,
  stages: [
    {
      title: 'One big model for everything',
      key: 'One big model',
      desc: 'Every message goes to the largest model. It copes, but it costs more and replies slower.',
      status: 'routing · 3 jobs → 1 large model',
      say: "Fabrikam Logistics sends every customer message to one large model, from where is my parcel to a damage claim with photos. It copes, but it's like paying an architect to change a light bulb.",
      run: (m) => {
        m.cls('.fmr-mod', 'fit', false);
        m.qa('.fmr-mn').forEach((e) => (e.textContent = 'Large model'));
        m.show('.fmr-meter', 0, true);
        m.after(500, () => m.sfx.error());
      },
    },
    {
      title: 'Start with what the job needs',
      key: 'job',
      desc: 'The job rules most models out. Text only, text plus images, or meaning-based search?',
      status: 'catalog · filter by task first',
      say: "In the Foundry model catalog, start with what each job has to do, because that rules most models out. A tracking question is plain text. A damage claim includes a photo. And finding a policy is a search by meaning.",
      run: (m) => {
        m.show('.fmr-meter', 0, true);
        m.qa('.fmr-row').forEach((_, i) => m.after(i * 600, () => { m.cls('.fmr-row', 'hot', false); m.punch('.fmr-row.r' + i + ' .fmr-msg', i); m.sfx.blip(i + 1); }));
      },
    },
    {
      title: 'Route each job to its fit',
      key: 'Route',
      desc: 'A Phi small model for tracking, a multimodal GPT model for photos, an embedding model for policy search.',
      status: 'small · multimodal · embedding',
      say: "So the work gets split. A Phi small model handles tracking questions, fast and cheap. A multimodal GPT model reads the damage photos. And an embedding model searches the claims policy, because that needs vectors, not chat.",
      run: (m) => {
        m.show('.fmr-meter', 0, true);
        m.qa('.fmr-row').forEach((r, i) => m.after(i * 700, () => {
          const mod = r.querySelector<HTMLElement>('.fmr-mod')!;
          mod.classList.add('fit');
          mod.querySelector<HTMLElement>('.fmr-mn')!.textContent = r.querySelector('.fmr-fit')!.textContent;
          m.sfx.pop();
        }));
        m.after(2300, () => { m.cls('.fmr-meter', 'good'); m.text('.fmr-mt', 'Simple replies faster, token bill down'); m.sfx.chime(); });
      },
    },
    {
      title: 'Quality, cost and wait',
      key: 'cost',
      desc: 'You rarely get all three. Small is cheap and quick, reasoning is strongest and slowest.',
      status: 'trade-off · quality · cost · latency',
      say: "Most choices come down to three things: quality, cost, and how long the user waits. A small model is cheapest and quickest but weaker. A large one is the safe start. A reasoning model is best at multi-step problems, and slowest.",
      run: (m) => {
        m.qa('.fmr-row').forEach((r) => {
          const mod = r.querySelector<HTMLElement>('.fmr-mod')!;
          mod.classList.add('fit');
          mod.querySelector<HTMLElement>('.fmr-mn')!.textContent = r.querySelector('.fmr-fit')!.textContent;
        });
        m.cls('.fmr-meter', 'good'); m.text('.fmr-mt', 'Simple replies faster, token bill down');
        m.show('.fmr-meter', 0, true);
        m.hide('.fmr-card');
        m.show('.fmr-tri', 0, true);
        m.after(400, () => { m.cls('.fmr-tri', 'go'); m.sfx.riser(800); });
      },
    },
    {
      title: 'Benchmarks shortlist, tests decide',
      key: 'tests decide',
      desc: 'Read the model card, use benchmarks to shortlist, then try two or three on your own prompts.',
      status: 'model card · benchmarks · your own prompts',
      say: "Each model has a model card with its provider, inputs, context window and license. Benchmarks help you make a shortlist. But a model that wins a leaderboard can still struggle with your data, so deploy two or three and test with your own prompts.",
      run: (m) => {
        m.qa('.fmr-row').forEach((r) => {
          const mod = r.querySelector<HTMLElement>('.fmr-mod')!;
          mod.classList.add('fit');
          mod.querySelector<HTMLElement>('.fmr-mn')!.textContent = r.querySelector('.fmr-fit')!.textContent;
        });
        m.cls('.fmr-meter', 'good'); m.text('.fmr-mt', 'Simple replies faster, token bill down');
        m.show('.fmr-meter', 0, true);
        m.cls('.fmr-tri', 'go');
        m.hide('.fmr-tri');
        m.show('.fmr-card', 0);
        m.after(700, () => m.sfx.resolve());
      },
    },
    {
      title: 'Name the model from the job',
      key: 'job',
      desc: 'Exam scenarios describe the job. Name the model type that fits.',
      status: 'exam · job → model type',
      say: "On the exam, the question describes the job and you name the model type. Similar meaning is an embedding model. A question about a photo is multimodal. Creating an image is image generation. Cheap, fast and narrow is a small model, and a multi-step problem is a reasoning model.",
      run: (m) => {
        m.qa('.fmr-row').forEach((r) => {
          const mod = r.querySelector<HTMLElement>('.fmr-mod')!;
          mod.classList.add('fit');
          mod.querySelector<HTMLElement>('.fmr-mn')!.textContent = r.querySelector('.fmr-fit')!.textContent;
        });
        m.cls('.fmr-meter', 'good'); m.text('.fmr-mt', 'Simple replies faster, token bill down');
        m.show('.fmr-meter', 0, true);
        m.hide('.fmr-tri'); m.hide('.fmr-card');
        m.show('.fmr-map', 0);
        m.after(600, () => m.sfx.chime());
      },
    },
  ],
  end: {
    title: 'Smallest model that does the job',
    sub: 'Pick by task, balance quality, cost and wait, and test on your own prompts.',
  },
};

export default spec;
