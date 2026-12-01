import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const row = (k: string, name: string, method: string) =>
  `<div class="cdx-r cdx-${k}"><span class="cdx-n">${name}</span><span class="cdx-m msd-pill">${method}</span><span class="cdx-v msd-mono msd-reveal"></span><span class="cdx-c msd-mono msd-reveal"></span></div>`;

const spec: ExplainerSpec = {
  id: 'content-understanding-claim-fields',
  lesson: 'content-understanding-document-extraction',
  title: {
    main: 'From a messy claim form to <em>data you can trust.</em>',
    sub: 'Prebuilt first, then a custom analyzer with extract, classify and generate fields, and a confidence check.',
  },
  summary: 'An animation of an insurance claim PDF going through Azure Content Understanding in Foundry. OCR and layout read the page, a prebuilt analyzer such as prebuilt-documentSearch returns Markdown for RAG, and a custom analyzer extending prebuilt-document adds a field schema. Extract fields copy values from the page, a classify field picks one value from a list, and a generate field writes a summary. With confidence and source turned on, a handwritten policy number scores 0.61 and goes to a person, while confident fields flow straight into the claims system.',
  html: `
  <div class="cdx">
    <div class="cdx-doc msd-card">
      <div class="msd-label">claim-0418.pdf</div>
      <div class="cdx-l1 cdx-ln">Claim no. <b>CLM-20418</b></div>
      <div class="cdx-l2 cdx-ln">Cause: burst pipe flooded kitchen</div>
      <div class="cdx-l3 cdx-ln">Policy no. <i>handwritten</i></div>
      <div class="cdx-scan msd-scan"></div>
    </div>
    <div class="cdx-side">
      <div class="cdx-an msd-chip msd-reveal">${I.layers}prebuilt-documentSearch → Markdown</div>
      <div class="cdx-an2 msd-chip msd-reveal">${I.gear}claims-analyzer · base prebuilt-document</div>
      <div class="cdx-tab msd-card">
        ${row('a', 'ClaimNumber', 'extract')}
        ${row('b', 'IncidentType', 'classify')}
        ${row('c', 'Summary', 'generate')}
        ${row('d', 'PolicyNumber', 'extract')}
      </div>
      <div class="cdx-out msd-reveal"><span class="msd-pill ok">${I.check}<span>CLM-20418 · flows to claims system</span></span><span class="msd-pill bad">${I.eye}<span>PolicyNumber 0.61 · person reviews</span></span></div>
    </div>
    <div class="cdx-flow"></div>
  </div>`,
  css: `
  @S .cdx{ position:relative; height:100%; display:grid; grid-template-columns:.8fr 1.2fr; gap:18px; }
  @S .cdx-doc{ padding:18px; display:flex; flex-direction:column; gap:12px; position:relative; overflow:hidden; align-self:start; }
  @S .cdx-ln{ padding:10px 12px; border-radius:10px; border:1.5px dashed var(--x-line); color:var(--x-text); font-size:20px; } @S .cdx-ln b{ color:#fff; } @S .cdx-ln i{ color:var(--x-warn); }
  @S .cdx-ln.cdx-hit{ border-style:solid; border-color:var(--x-a1); background:rgb(58 160 255 / .1); }
  @S .cdx-side{ display:flex; flex-direction:column; gap:12px; min-width:0; } @S .cdx-side .msd-chip{ align-self:flex-start; font-size:17px; }
  @S .cdx-tab{ padding:10px 14px; display:flex; flex-direction:column; gap:6px; }
  @S .cdx-r{ display:grid; grid-template-columns:auto auto 1fr auto; gap:10px; align-items:center; padding:6px 0; border-bottom:1px solid var(--x-line); }
  @S .cdx-n{ color:#fff; font-weight:700; font-size:18px; } @S .cdx-m{ font-size:14px; padding:3px 10px; } @S .cdx-v{ font-size:16px; color:var(--x-text); min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } @S .cdx-c{ font-size:16px; color:var(--x-ok); }
  @S .cdx-c.cdx-low{ color:var(--x-bad); }
  @S .cdx-out{ display:flex; flex-direction:column; gap:8px; align-items:flex-start; } @S .cdx-out .msd-pill{ font-size:16px; padding:6px 14px; }
  @S .cdx-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .cdx{ grid-template-columns:1fr; gap:12px; } @P .cdx-doc{ padding:12px; gap:8px; align-self:stretch; } @P .cdx-ln{ font-size:19px; padding:7px 10px; }
  @P .cdx-r{ grid-template-columns:auto 1fr auto; } @P .cdx-v{ grid-column:1 / 3; grid-row:2; } @P .cdx-c{ grid-row:2; grid-column:3; } @P .cdx-n{ font-size:17px; }
  @P .cdx-side .msd-chip{ font-size:15px; } @P .cdx-out .msd-pill{ font-size:15px; }
  `,
  stages: [
    {
      title: 'OCR is only a photocopy',
      key: 'photocopy',
      desc: 'OCR and layout analysis read the text, tables and figures. That alone gives you no fields.',
      status: 'prebuilt-read · layout · no fields',
      thinking: true,
      say: "A claim form arrives as a PDF with a photo and some handwriting. OCR and layout analysis read the text, the tables and the figures. That's a photocopy of the words. It doesn't tell your claims system which number is the claim number.",
      run: (m) => {
        m.hide('.cdx-an'); m.hide('.cdx-an2'); m.hide('.cdx-v'); m.hide('.cdx-c'); m.hide('.cdx-out');
        m.cls('.cdx-ln', 'cdx-hit', false);
        m.cls('.cdx-doc', 'msd-breathing');
        m.after(300, () => m.cls('.cdx-ln', 'cdx-hit'));
      },
    },
    {
      title: 'Try a prebuilt analyzer first',
      key: 'prebuilt',
      desc: 'prebuilt-documentSearch returns clean Markdown with tables and figure descriptions, ready for RAG.',
      status: 'prebuilt-documentSearch → Markdown',
      say: "Start with a prebuilt analyzer. Prebuilt document search returns clean Markdown, with tables, figure descriptions and handwritten notes kept in place, which is ideal for search and for agents. If a prebuilt analyzer gives you what you need, don't build a custom one.",
      run: (m) => {
        m.cls('.cdx-ln', 'cdx-hit', false);
        m.show('.cdx-an', 0, true);
        m.particles('.cdx-flow', { from: '.cdx-doc', to: '.cdx-an', count: 4, duration: 700 });
      },
    },
    {
      title: 'A custom analyzer adds a field schema',
      key: 'field schema',
      desc: 'To get typed fields, extend prebuilt-document and describe each field. The description is the instruction.',
      status: 'baseAnalyzerId · fieldSchema',
      say: "When you need your own fields, create a custom analyzer. It extends the prebuilt document base, uses a chat and an embedding model you've deployed, and carries a field schema. Each field has a name, a type, a method and a description, and the description works as the instruction.",
      run: (m) => {
        m.show('.cdx-an', 0, true);
        m.show('.cdx-an2', 0, true);
        m.sfx.lock();
      },
    },
    {
      title: 'Extract, classify, generate',
      key: 'Extract',
      desc: 'Extract copies a value written on the page. Classify picks from your list. Generate lets the model write.',
      status: 'extract · classify · generate',
      say: "Now the fields fill in. Extract copies a value that's written on the page, like the claim number. Classify picks one value from a list you give, here water damage. Generate lets the model write something, like a two-sentence summary. Use the least creative method that works, because extract can be checked against the page and generate can't.",
      run: (m) => {
        m.text('.cdx-a .cdx-v', 'CLM-20418'); m.text('.cdx-b .cdx-v', 'water damage'); m.text('.cdx-c .cdx-v', 'Burst pipe flooded the kitchen.'); m.text('.cdx-d .cdx-v', '…');
        m.show('.cdx-a .cdx-v', 0, true);
        m.after(400, () => m.show('.cdx-b .cdx-v', 0, true));
        m.after(800, () => { m.show('.cdx-c .cdx-v', 0, true); m.sfx.chime(); });
      },
    },
    {
      title: 'Every field gets a confidence and a source',
      key: 'confidence',
      desc: 'With estimateFieldSourceAndConfidence on, each value says how sure it is and where it was found.',
      status: 'confidence + source per field',
      say: "Turn on confidence and source, and every field says how sure it is and where on the page it found the value. The claim number is solid. But the handwritten policy number comes back at point six one, exactly the value you shouldn't trust blindly.",
      run: (m) => {
        m.text('.cdx-a .cdx-c', '0.98'); m.text('.cdx-b .cdx-c', '0.95'); m.text('.cdx-c .cdx-c', '0.90');
        m.text('.cdx-d .cdx-v', 'POL-7?9'); m.text('.cdx-d .cdx-c', '0.61'); m.cls('.cdx-d .cdx-c', 'cdx-low');
        m.show('.cdx-v', 0, true); m.show('.cdx-c', 0.15, true);
        m.cls('.cdx-ln', 'cdx-hit', false); m.cls('.cdx-l3', 'cdx-hit');
        m.after(700, () => m.sfx.error());
      },
    },
    {
      title: 'Confident values flow, doubtful ones get a person',
      key: 'flow',
      desc: 'Above your threshold, values go straight into the claims system. Below it, a person sees the exact spot on the page.',
      status: 'straight-through · review below threshold',
      say: "That makes straight-through processing possible. Values above your threshold flow into the claims system, and anything below goes to a person who sees the exact spot on the page. The Markdown feeds search and agents, and the fields feed workflows, both from one call.",
      run: (m) => {
        m.show('.cdx-out', 0, true);
        m.particles('.cdx-flow', { from: '.cdx-tab', to: '.cdx-out', count: 5, duration: 800, color: '#3fb950' });
        m.after(900, () => m.sfx.resolve());
      },
    },
  ],
  end: {
    title: 'Prebuilt first, schema when you need fields',
    sub: 'Extract what’s written, classify from a list, generate sparingly, and review what falls below the threshold.',
  },
};

export default spec;
