import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

// job, input, output, workload label, tone
const jobs: [string, string, string, string, string, string][] = [
  [I.chat, 'Draft a reply to a complaint', 'a prompt', 'new text', 'Generative AI', 'a1'],
  [I.search, 'Find the unhappy reviews', 'existing text', 'a label', 'Text analysis', 'cyan'],
  [I.wifi, 'Turn a support call into text', 'audio', 'a transcript', 'Speech', 'you'],
  [I.image, 'Spot damaged stock in a photo', 'an image', 'tags and objects', 'Computer vision', 'ok'],
  [I.file, 'Read total and due date from an invoice', 'a document', 'fields + confidence', 'Information extraction', 'warn'],
  [I.gear, 'Check an order, then issue a refund', 'a goal', 'actions + an answer', 'Agentic AI', 'bad'],
];

// How many job tags are showing at each step.
const TAGS = [0, 0, 2, 4, 5, 6, 6];

function view(m: XApi, n: number) {
  const mix = n === 6;
  mix ? m.show('.wsj-mix', 0, true) : m.hide('.wsj-mix');
  mix ? m.hide('.wsj-list') : m.show('.wsj-list', 0, true);
  m.cls('.wsj-list', 'io', n >= 1);
  m.qa('.wsj-job').forEach((r, i) => r.classList.toggle('tg', i < TAGS[n]));
  m.cls('.wsj-job', 'dim', false);
  if (n === 2) { m.cls('.wsj-job.j2, .wsj-job.j3, .wsj-job.j4, .wsj-job.j5', 'dim'); }
  if (n === 3) { m.cls('.wsj-job.j0, .wsj-job.j1, .wsj-job.j4, .wsj-job.j5', 'dim'); }
  if (n === 4) { m.cls('.wsj-job.j0, .wsj-job.j1, .wsj-job.j2, .wsj-job.j3, .wsj-job.j5', 'dim'); }
  if (n === 5) { m.cls('.wsj-job.j0, .wsj-job.j1, .wsj-job.j2, .wsj-job.j3, .wsj-job.j4', 'dim'); }
}

const spec: ExplainerSpec = {
  id: 'ai-workloads-spot-the-job',
  lesson: 'ai-workloads',
  title: {
    main: 'Name the job first. <em>Then pick the tool.</em>',
    sub: 'Six AI workloads, told apart by what goes in and what should come out.',
  },
  summary: 'An animation of an online grocery store with six different jobs. For each job it asks what goes in and what comes out, then names the workload: generative AI creates a reply, text analysis labels reviews, speech transcribes a call, computer vision reads a photo, information extraction pulls invoice fields, and agentic AI uses tools to act. A final step chains speech, text analysis and a generative reply for one support call.',
  html: `
  <div class="wsj">
    <div class="wsj-list msd-reveal">
      ${jobs.map(([ic, job, inp, out, wl, t], i) => `<div class="wsj-job msd-card j${i}" style="--c:var(--x-${t})">
        <span class="wsj-ic">${ic}</span>
        <div class="wsj-tx"><b>${job}</b><small class="wsj-io"><i>in</i> ${inp} <i>out</i> ${out}</small></div>
        <em class="wsj-tag">${wl}</em>
      </div>`).join('')}
    </div>
    <div class="wsj-mix msd-card msd-reveal">
      <span class="msd-label">One support call, three workloads</span>
      <div class="wsj-chain">
        <div class="wsj-st" style="--c:var(--x-you)"><span>${I.wifi}</span><b>Speech</b><small>call to transcript</small></div>
        <i>${I.arrow}</i>
        <div class="wsj-st" style="--c:var(--x-cyan)"><span>${I.search}</span><b>Text analysis</b><small>sentiment: negative</small></div>
        <i>${I.arrow}</i>
        <div class="wsj-st" style="--c:var(--x-a1)"><span>${I.chat}</span><b>Generative AI</b><small>draft the follow-up</small></div>
      </div>
      <p class="wsj-note">Real solutions often mix workloads.</p>
    </div>
  </div>`,
  css: `
  @S .wsj{ position:relative; height:100%; display:grid; }
  @S .wsj > *{ grid-area:1 / 1; }
  @S .wsj-list{ display:grid; grid-template-columns:1fr; gap:12px; align-content:start; }
  @L .wsj-list{ grid-template-columns:1fr 1fr; gap:16px; align-content:center; }
  @S .wsj-job{ display:flex; align-items:center; gap:14px; padding:14px 18px; border-color:var(--c); transition:opacity .3s, filter .3s; }
  @L .wsj-job{ flex-direction:column; align-items:flex-start; padding:20px 22px; min-height:200px; }
  @S .wsj-ic{ color:var(--c); flex-shrink:0; } @S .wsj-ic svg{ width:38px; height:38px; }
  @S .wsj-tx{ flex:1; min-width:0; display:flex; flex-direction:column; gap:6px; }
  @S .wsj-tx b{ color:#fff; font-size:26px; line-height:1.2; }
  @S .wsj-io{ display:none; color:var(--x-dim); font-size:21px; }
  @S .wsj-io i{ font-style:normal; color:var(--c); font-weight:800; margin-left:6px; text-transform:uppercase; font-size:17px; letter-spacing:1px; }
  @S .wsj-io i:first-child{ margin-left:0; }
  @S .wsj-list.io .wsj-io{ display:block; }
  @S .wsj-tag{ font-style:normal; font-weight:800; font-size:21px; color:#0e1420; background:var(--c); padding:6px 14px; border-radius:999px; opacity:0; transform:scale(.8); transition:all .35s cubic-bezier(.22,1.4,.36,1); white-space:nowrap; }
  @S .wsj-job.tg .wsj-tag{ opacity:1; transform:none; }
  @S .wsj-job.dim{ opacity:.35; filter:saturate(.4); }
  @P .wsj-job{ flex-wrap:wrap; } @P .wsj-tx b{ font-size:28px; }
  @P .wsj-tag{ position:static; }
  @S .wsj-mix{ align-self:center; padding:26px 24px; display:flex; flex-direction:column; gap:20px; }
  @S .wsj-chain{ display:flex; align-items:stretch; gap:12px; }
  @P .wsj-chain{ flex-direction:column; }
  @S .wsj-chain > i{ align-self:center; color:var(--x-dim); } @S .wsj-chain > i svg{ width:34px; height:34px; }
  @P .wsj-chain > i svg{ transform:rotate(90deg); }
  @S .wsj-st{ flex:1; display:flex; flex-direction:column; align-items:center; text-align:center; gap:6px; padding:18px 14px; border-radius:20px; border:1.5px solid var(--c); background:rgb(255 255 255 / .04); }
  @S .wsj-st span{ color:var(--c); } @S .wsj-st svg{ width:44px; height:44px; }
  @S .wsj-st b{ color:#fff; font-size:27px; } @S .wsj-st small{ color:var(--x-dim); font-size:21px; }
  @S .wsj-note{ margin:0; color:var(--x-cyan); font-size:24px; text-align:center; }
  `,
  stages: [
    {
      title: 'Six different jobs',
      key: 'jobs',
      desc: 'An online grocery store has six jobs it wants AI to help with. They are not the same kind of job.',
      status: 'contoso mart · 6 jobs',
      say: "Contoso Mart, an online grocery store, has six jobs for AI. Reply to a complaint. Find unhappy reviews. Turn a call into text. Check a photo of stock. Read an invoice. And issue a refund. Those are very different kinds of work.",
      run: (m) => { view(m, 0); m.after(100, () => m.sfx.whoosh()); },
    },
    {
      title: 'Ask: what goes in, what comes out?',
      key: 'in',
      desc: 'Two questions name almost any workload: what is the input, and what should the output be?',
      status: 'input → output',
      say: "Here's the trick. For each job, ask what goes in and what should come out. A prompt in and new text out is one thing. Audio in and a transcript out is another. The input and the output give the workload away.",
      run: (m) => { view(m, 1); m.after(200, () => m.sfx.blip(2)); },
    },
    {
      title: 'Create it, or label it',
      key: 'label',
      desc: 'Generative AI writes something new. Text analysis reads existing text and tells you something about it.',
      status: 'generative AI · text analysis',
      say: "Writing a reply creates new content, so that's generative AI. Finding the unhappy reviews reads text that already exists and gives back a label, so that's text analysis. New content versus a label.",
      run: (m) => { view(m, 2); m.punch('.wsj-job.j0', 1); m.after(500, () => m.punch('.wsj-job.j1', 3)); },
    },
    {
      title: 'Hear it, see it',
      key: 'Hear',
      desc: 'Speech turns audio into text, or text into voice. Computer vision understands images.',
      status: 'speech · computer vision',
      say: "Turning a call into text is speech. Spotting damaged stock in a photo is computer vision, because the input is an image and the output is tags or objects.",
      run: (m) => { view(m, 3); m.punch('.wsj-job.j2', 2); m.after(500, () => m.punch('.wsj-job.j3', 4)); },
    },
    {
      title: 'Fields, not just text',
      key: 'Fields',
      desc: 'Information extraction maps a document, image, audio or video into the named fields you want, with confidence scores.',
      status: 'information extraction · fields',
      say: "Reading the total and due date from an invoice is different from plain OCR. You want named fields with confidence scores, not just the words on the page. That's information extraction, and it also works on audio and video.",
      run: (m) => { view(m, 4); m.punch('.wsj-job.j4', 5); },
    },
    {
      title: 'It acts: agentic AI',
      key: 'acts',
      desc: 'Agentic AI works towards a goal, plans steps and calls tools. A chatbot without tools is still generative AI.',
      status: 'agentic AI · goal + tools',
      say: "Checking an order and then issuing a refund means the system plans steps and uses tools to act. That's agentic AI. A chatbot that only answers, with no tools, is still generative AI.",
      run: (m) => { view(m, 5); m.punch('.wsj-job.j5', 6); m.after(400, () => m.sfx.lock()); },
    },
    {
      title: 'Real jobs mix workloads',
      key: 'mix',
      desc: 'One support call can use speech, then text analysis on the transcript, then a generative reply.',
      status: 'speech → text analysis → generative',
      say: "Real solutions often mix workloads. A support call goes through speech to get a transcript, text analysis to find the sentiment, and a generative model to draft a follow-up. Name each step, then pick its tool.",
      run: (m) => {
        view(m, 6);
        m.qa('.wsj-st').forEach((e, i) => m.after(300 + i * 600, () => { m.punch('.wsj-st:nth-of-type(' + (i + 1) + ')', i); }));
        m.after(2200, () => m.sfx.chime());
      },
    },
  ],
  end: {
    title: 'Input and output name the workload',
    sub: 'Create, label, hear, see, extract or act. Spot the verb, then choose the tool.',
  },
};

export default spec;
