import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const fields: [string, string, string][] = [
  ['VendorName', 'Kaveri Steels', '0.98'],
  ['InvoiceId', 'INV-20418', '0.96'],
  ['InvoiceDate', '14 Nov 2026', '0.93'],
  ['PONumber', 'PO-7731', '0.62'],
];
const docRows = ['Kaveri Steels', 'Invoice no. INV-20418', 'Date 14 Nov 2026', 'PO ref. PO-7731'];
const steps = ['PDF or photo', 'Content extraction', 'Field extraction', 'JSON fields'];
const methods: [string, string, string][] = [
  ['extract', 'PONumber', 'printed on the invoice'],
  ['classify', 'SpendCategory', 'one of a list'],
  ['generate', 'TermsSummary', 'written from the content'],
];

const spec: ExplainerSpec = {
  id: 'foundry-content-understanding-fields',
  lesson: 'content-understanding-documents',
  title: {
    main: 'From messy invoice <em>to clean fields.</em>',
    sub: 'An analyzer reads the document and returns the values you asked for, with a confidence score.',
  },
  summary: 'An animation of an accounts clerk who types 2,000 supplier invoices a month by hand. Azure Content Understanding in Foundry Tools runs an analyzer that turns each document into Markdown and then into JSON fields. A prebuilt invoice analyzer returns vendor, number and date, a custom analyzer adds extract, classify and generate fields, confidence scores decide which values post automatically and which go to a person, and grounding shows where each value came from on the page.',
  html: `
  <div class="cud">
    <div class="cud-doc msd-card">
      <div class="cud-dh"><span>${I.file}</span><b>supplier-invoice.pdf</b></div>
      ${docRows.map((r, i) => `<div class="cud-line l${i}">${r}</div>`).join('')}
      <div class="cud-skew">layouts differ from every supplier</div>
    </div>
    <div class="cud-side">
      <div class="cud-p0 msd-card msd-reveal">
        <span class="cud-big msd-num">0</span><b>invoices a month, typed by hand</b>
        <small>Typos lead to late payments.</small>
      </div>
      <div class="cud-p1 msd-card msd-reveal">
        <div class="cud-an msd-mono">analyzer · prebuilt-invoice</div>
        <div class="cud-steps">${steps.map((s, i) => `<div class="cud-st s${i}">${s}</div>`).join('<i>→</i>')}</div>
        <div class="cud-note">${I.gear}<span>Default model deployments set on the resource first.</span></div>
      </div>
      <div class="cud-p2 msd-card msd-reveal">
        ${fields.map(([k, v, c], i) => `<div class="cud-f f${i}"><small class="msd-mono">${k}</small><b>${v}</b><em class="msd-mono ${Number(c) >= 0.85 ? 'hi' : 'lo'}">${c}</em><u class="${Number(c) >= 0.85 ? 'hi' : 'lo'}">${Number(c) >= 0.85 ? 'post' : 'review'}</u></div>`).join('')}
      </div>
      <div class="cud-p3 msd-card msd-reveal">
        ${methods.map(([m, f, d]) => `<div class="cud-m"><b class="msd-pill accent">${m}</b><span class="msd-mono">${f}</span><small>${d}</small></div>`).join('')}
      </div>
    </div>
    <div class="cud-ground msd-pill warn msd-reveal">${I.pin}Grounding: page 1, highlighted region</div>
  </div>`,
  css: `
  @S .cud{ position:relative; height:100%; display:grid; grid-template-columns:.85fr 1.25fr; gap:18px; }
  @S .cud-doc{ padding:16px; display:flex; flex-direction:column; gap:10px; align-self:start; }
  @S .cud-dh{ display:flex; align-items:center; gap:8px; color:var(--x-a1); } @S .cud-dh svg{ width:26px; height:26px; } @S .cud-dh b{ color:#fff; font-size:19px; }
  @S .cud-line{ padding:9px 12px; border-radius:8px; font-size:19px; color:var(--x-text); background:rgb(255 255 255 / .05); border:1.5px solid transparent; transition:all .3s; }
  @S .cud-line.hit{ border-color:var(--x-warn); background:rgb(240 166 74 / .14); color:#fff; box-shadow:0 0 22px rgb(240 166 74 / .3); }
  @S .cud-skew{ color:var(--x-dim); font-size:16px; }
  @S .cud-side{ position:relative; display:grid; align-content:start; min-height:0; }
  @S .cud-side > .msd-card{ padding:16px; grid-area:1 / 1; }
  @S .cud-p0{ display:flex; flex-direction:column; align-items:center; gap:6px; text-align:center; }
  @S .cud-big{ font-size:70px; font-weight:900; color:var(--x-warn); line-height:1; }
  @S .cud-p0 b{ color:#fff; font-size:21px; } @S .cud-p0 small{ color:var(--x-dim); font-size:17px; }
  @S .cud-an{ color:var(--x-cyan); font-size:18px; margin-bottom:10px; }
  @S .cud-steps{ display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
  @S .cud-steps i{ color:var(--x-dim); font-style:normal; }
  @S .cud-st{ padding:8px 12px; border-radius:12px; border:1.5px solid var(--x-line); color:var(--x-dim); font-size:18px; font-weight:700; transition:all .3s; }
  @S .cud-st.on{ color:#0e1420; background:var(--x-cyan); border-color:var(--x-cyan); box-shadow:0 0 22px rgb(34 211 238 / .45); }
  @S .cud-note{ display:flex; align-items:center; gap:8px; margin-top:12px; color:var(--x-dim); font-size:17px; } @S .cud-note svg{ width:22px; height:22px; flex-shrink:0; }
  @S .cud-p2{ display:flex; flex-direction:column; gap:8px; }
  @S .cud-f{ display:grid; grid-template-columns:1fr 1.1fr auto auto; align-items:center; gap:10px; padding:8px 12px; border-radius:12px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); }
  @S .cud-f small{ color:var(--x-dim); font-size:16px; } @S .cud-f b{ color:#fff; font-size:19px; }
  @S .cud-f em, @S .cud-f u{ font-style:normal; text-decoration:none; font-size:17px; font-weight:800; opacity:0; transition:opacity .3s; }
  @S .cud-p2.conf .cud-f em, @S .cud-p2.conf .cud-f u{ opacity:1; }
  @S .cud-f .hi{ color:var(--x-ok); } @S .cud-f .lo{ color:var(--x-warn); }
  @S .cud-f.dim{ opacity:.55; } @S .cud-f.lowf{ border-color:var(--x-warn); }
  @S .cud-p3{ display:flex; flex-direction:column; gap:10px; }
  @S .cud-m{ display:grid; grid-template-columns:auto 1fr; gap:4px 12px; align-items:center; padding:8px 12px; border-radius:12px; border:1.5px solid var(--x-line); }
  @S .cud-m span{ color:#fff; font-size:19px; } @S .cud-m small{ grid-column:1 / -1; color:var(--x-dim); font-size:16px; }
  @S .cud-ground{ position:absolute; left:0; bottom:0; z-index:7; font-size:18px; }
  @S .cud-ground svg{ width:20px; height:20px; margin-right:6px; vertical-align:middle; }
  @P .cud{ grid-template-columns:1fr; gap:12px; align-content:start; }
  @P .cud-doc{ align-self:stretch; padding:12px; gap:6px; } @P .cud-line{ font-size:17px; padding:6px 10px; } @P .cud-skew{ display:none; }
  @P .cud-big{ font-size:56px; } @P .cud-st{ font-size:16px; padding:6px 10px; } @P .cud-f{ grid-template-columns:1fr 1fr auto auto; gap:6px; padding:6px 10px; } @P .cud-f b{ font-size:17px; }
  @P .cud-ground{ position:static; align-self:flex-start; }
  `,
  stages: [
    {
      title: 'Typing 2,000 invoices by hand',
      key: 'by hand',
      desc: 'Meena types supplier, number and date from PDFs and photos, in a different layout every time.',
      status: 'manual entry · 2,000 invoices a month',
      say: "Meena in accounts types about two thousand supplier invoices into the ERP every month. They arrive as PDFs and phone photos, and every supplier lays them out differently. Typos mean late payments.",
      run: (m) => {
        m.cls('.cud-line', 'hit', false);
        m.show('.cud-p0', 0, true);
        m.count('.cud-big', 2000, 1400, {});
      },
    },
    {
      title: 'An analyzer reads the document',
      key: 'analyzer',
      desc: 'Content extraction makes Markdown and tables first. Then generative models fill your fields.',
      status: 'analyzer · extraction → fields',
      say: "Azure Content Understanding does it with an analyzer. It extracts the content first, as Markdown and tables, then generative models fill in the fields. The resource needs its default model deployments set up before any analyzer works.",
      run: (m) => {
        m.hide('.cud-p0');
        m.show('.cud-p1', 0, true);
        [0, 1, 2, 3].forEach((i) => m.after(300 + i * 650, () => { m.cls('.cud-st', 'on', false); m.cls('.cud-st.s' + i, 'on'); m.sfx.blip(i + 1); }));
      },
    },
    {
      title: 'Prebuilt invoice fields',
      key: 'Prebuilt',
      desc: 'prebuilt-invoice returns vendor, invoice number and date as JSON, with no training.',
      status: 'prebuilt-invoice · fields as JSON',
      say: 'The prebuilt invoice analyzer already knows the usual fields, like vendor, invoice number and date. It hands them back as clean JSON, with no training from you.',
      run: (m) => {
        m.hide('.cud-p0'); m.hide('.cud-p1');
        m.cls('.cud-p2', 'conf', false);
        m.show('.cud-p2', 0, true);
        m.qa('.cud-f').forEach((_, i) => m.after(i * 350, () => m.sfx.data(i)));
      },
    },
    {
      title: 'Custom fields: extract, classify, generate',
      key: 'Custom fields',
      desc: 'Extract what is printed, classify into a list, generate a new value from the content.',
      status: 'custom analyzer · 3 methods',
      say: "When the prebuilt fields aren't enough, you add custom ones. Extract reads a value that's printed, like a PO number. Classify picks from a fixed list, like spend category. Generate writes something new, like a one-line summary of the payment terms.",
      run: (m) => {
        m.hide('.cud-p0'); m.hide('.cud-p1'); m.hide('.cud-p2');
        m.show('.cud-p3', 0);
      },
    },
    {
      title: 'Confidence decides who looks',
      key: 'Confidence',
      desc: 'Each value has a score from 0 to 1. Above your threshold it posts, below it goes to a person.',
      status: 'confidence · threshold 0.85',
      say: "Every value comes with a confidence score between zero and one. Above the threshold you chose, say 0.85, the value posts straight to the ERP. Below it, a person takes a look.",
      run: (m) => {
        m.hide('.cud-p0'); m.hide('.cud-p1'); m.hide('.cud-p3');
        m.show('.cud-p2', 0, true);
        m.cls('.cud-p2', 'conf');
        m.after(300, () => { m.cls('.cud-f.f3', 'lowf'); m.flash('.cud-f.f3'); m.sfx.focus(); });
      },
    },
    {
      title: 'Grounding shows the spot',
      key: 'Grounding',
      desc: 'Grounding links a value to the page and region it came from, so the reviewer doesn’t hunt for it.',
      status: 'grounding · PONumber → page 1',
      say: "Grounding tells the reviewer where a value came from, the page and the region. So for the uncertain PO number, the person sees the highlighted spot on the invoice instead of searching for it.",
      run: (m) => {
        m.hide('.cud-p0'); m.hide('.cud-p1'); m.hide('.cud-p3');
        m.show('.cud-p2', 0, true);
        m.cls('.cud-p2', 'conf');
        m.cls('.cud-f.f3', 'lowf');
        m.cls('.cud-f:not(.f3)', 'dim');
        m.cls('.cud-line.l3', 'hit');
        m.show('.cud-ground', 0);
        m.after(600, () => m.sfx.resolve());
      },
    },
  ],
  end: {
    title: 'Fields in, people only where needed',
    sub: 'Extract, classify or generate, then let confidence and grounding guide the review.',
  },
};

export default spec;
