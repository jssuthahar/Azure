import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const nd = (k: string, icon: string, name: string, sub: string) =>
  `<div class="rpa-${k} msd-node"><span class="ic">${icon}</span><span><b>${name}</b><small>${sub}</small></span></div>`;

const spec: ExplainerSpec = {
  id: 'rag-app-ingest-and-query',
  lesson: 'rag-in-an-application',
  title: {
    main: 'Open the book <em>before</em> you answer.',
    sub: 'Chunk, embed and index once. Then retrieve, ground and cite on every question.',
  },
  summary: 'An animation of a retail support chatbot. Without retrieval it guesses a 30 day return window for a damaged kettle. In the RAG version, policy PDFs are split into chunks of about 500 tokens with a 50 token overlap, embedded, and uploaded to an Azure AI Search index. For each question a hybrid search returns the top three chunks, which go into the prompt with a rule to answer from the sources and cite them. The model answers 10 days with a citation, says it does not know when the sources are silent, and the answer updates when the policy file changes.',
  html: `
  <div class="rpa">
    <div class="rpa-h msd-label">Before any question</div>
    <div class="rpa-ing">
      ${nd('doc', I.file, 'Policy PDFs', 'returns.pdf')}
      ${nd('chk', I.layers, 'Chunks', '~500 tokens, 50 overlap')}
      ${nd('emb', I.net, 'Embed', 'text-embedding-3-small')}
      ${nd('idx', I.search, 'AI Search', 'policies-index')}
    </div>
    <div class="rpa-h msd-label">For every question</div>
    <div class="rpa-qry">
      ${nd('q', I.user, 'Question', 'damaged kettle')}
      ${nd('hy', I.search, 'Hybrid search', 'top 3 chunks')}
      ${nd('llm', I.brain, 'support-chat', 'answer from sources')}
    </div>
    <div class="rpa-ans msd-card">
      <div class="msd-label">Answer</div>
      <p class="rpa-at">…</p>
    </div>
    <div class="rpa-flow"></div>
  </div>`,
  css: `
  @S .rpa{ position:relative; height:100%; display:flex; flex-direction:column; gap:12px; }
  @S .rpa-h{ margin-top:2px; }
  @S .rpa-ing{ display:grid; grid-template-columns:repeat(4,1fr); gap:12px; } @S .rpa-qry{ display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  @S .rpa .msd-node{ flex-direction:column; text-align:center; padding:14px 8px; gap:8px; min-width:0; }
  @S .rpa .msd-node b{ display:block; color:#fff; font-size:20px; } @S .rpa .msd-node small{ display:block; color:var(--x-dim); font-size:14px; font-weight:600; margin-top:2px; }
  @S .rpa .msd-node .ic{ width:48px; height:48px; } @S .rpa .msd-node.rpa-lit{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok), 0 0 30px rgb(63 185 80 / .22); }
  @S .rpa-ans{ padding:14px 20px; flex:1; display:flex; flex-direction:column; justify-content:center; gap:6px; min-height:0; }
  @S .rpa-at{ margin:0; font-size:23px; line-height:1.35; color:var(--x-text); } @S .rpa-at.rpa-bad{ color:var(--x-bad); } @S .rpa-at.rpa-ok{ color:var(--x-ok); }
  @S .rpa-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .rpa{ gap:10px; } @P .rpa-ing{ grid-template-columns:repeat(2,1fr); } @P .rpa .msd-node{ padding:10px 6px; gap:6px; } @P .rpa .msd-node .ic{ width:40px; height:40px; }
  @P .rpa .msd-node small{ font-size:13px; } @P .rpa-at{ font-size:22px; }
  `,
  stages: [
    {
      title: 'Without the book, it guesses',
      key: 'guesses',
      desc: 'A model with no retrieval has never seen the shop’s policy page. It gives a fluent guess.',
      status: 'no retrieval · guess',
      say: "A customer asks how many days she has to return a damaged kettle. A model with no retrieval has never seen Contoso's policy, so it guesses thirty days. It sounds sure. The real policy says ten.",
      run: (m) => {
        m.cls('.rpa .msd-node', 'rpa-lit', false);
        m.cls('.rpa-q, .rpa-llm', 'rpa-lit');
        m.text('.rpa-at', '"You have 30 days to return it."'); m.cls('.rpa-at', 'rpa-bad'); m.cls('.rpa-at', 'rpa-ok', false);
        m.after(400, () => { m.particles('.rpa-flow', { from: '.rpa-q', to: '.rpa-llm', count: 4, duration: 700, color: '#f44a6a' }); m.sfx.error(); });
      },
    },
    {
      title: 'Ingestion: chunk, embed, upload',
      key: 'Ingestion',
      desc: 'Before any question: split the documents, embed each chunk, and upload text, source name and vector to an index.',
      status: 'ingest · 500-token chunks · 50 overlap',
      thinking: true,
      say: "RAG opens the book first, and that starts before any question. Split the policy PDFs into chunks, about five hundred tokens with a fifty token overlap. Embed each chunk, then upload the text, the source name and the vector to an Azure AI Search index.",
      run: (m) => {
        m.cls('.rpa .msd-node', 'rpa-lit', false);
        m.cls('.rpa-at', 'rpa-bad', false); m.text('.rpa-at', '…');
        m.cls('.rpa-doc', 'rpa-lit');
        m.after(500, () => { m.particles('.rpa-flow', { from: '.rpa-doc', to: '.rpa-chk', count: 3, duration: 600 }); m.cls('.rpa-chk', 'rpa-lit'); });
        m.after(1300, () => { m.particles('.rpa-flow', { from: '.rpa-chk', to: '.rpa-emb', count: 3, duration: 600 }); m.cls('.rpa-emb', 'rpa-lit'); });
        m.after(2100, () => { m.particles('.rpa-flow', { from: '.rpa-emb', to: '.rpa-idx', count: 3, duration: 600 }); m.cls('.rpa-idx', 'rpa-lit'); m.sfx.lock(); });
      },
    },
    {
      title: 'Hybrid search finds the pieces',
      key: 'Hybrid search',
      desc: 'Keywords plus a vector query, then take the top few chunks. Use the same embedding model as the index.',
      status: 'hybrid · keywords + vector · top 3',
      say: "Now the question arrives. Run a hybrid search, keywords plus a vector query, and take the top three chunks. Hybrid matters because vector-only can miss exact codes. And the question must be embedded with the same model as the index, or the vectors can't be compared.",
      run: (m) => {
        m.cls('.rpa .msd-node', 'rpa-lit', false);
        m.cls('.rpa-idx, .rpa-q', 'rpa-lit');
        m.particles('.rpa-flow', { from: '.rpa-q', to: '.rpa-hy', count: 4, duration: 700 });
        m.after(800, () => { m.cls('.rpa-hy', 'rpa-lit'); m.particles('.rpa-flow', { from: '.rpa-idx', to: '.rpa-hy', count: 4, duration: 700, color: '#3fb950' }); m.sfx.chime(); });
      },
    },
    {
      title: 'Ground the prompt, then answer',
      key: 'Ground',
      desc: 'The chunks go in the prompt with a rule: answer from the sources and cite them.',
      status: 'prompt · sources + cite rule',
      say: "The three chunks go into the prompt, with a rule: answer from the sources and cite them. The model reads the right page and writes the answer in its own words. It says ten days, with the file and chunk it came from.",
      run: (m) => {
        m.cls('.rpa .msd-node', 'rpa-lit', false);
        m.cls('.rpa-hy, .rpa-llm', 'rpa-lit');
        m.particles('.rpa-flow', { from: '.rpa-hy', to: '.rpa-llm', count: 5, duration: 700, color: '#3fb950' });
        m.after(900, () => { m.text('.rpa-at', '"Damaged kettles can be returned within 10 days. [returns.pdf#2]"'); m.cls('.rpa-at', 'rpa-ok'); m.sfx.ding(); });
      },
    },
    {
      title: 'When the book is silent',
      key: 'silent',
      desc: 'Tell the model to say it doesn’t know. Otherwise it fills the gap with a confident guess.',
      status: 'sources empty · refuse',
      say: "What if the documents don't cover the question? A model that was never told to refuse will still produce a fluent answer. So the instructions say it plainly: if the sources don't contain the answer, say you don't know. Then test that with questions your documents can't answer.",
      run: (m) => {
        m.cls('.rpa .msd-node', 'rpa-lit', false);
        m.cls('.rpa-hy, .rpa-llm', 'rpa-lit');
        m.text('.rpa-at', '"I don\'t know. The sources don\'t cover this."'); m.cls('.rpa-at', 'rpa-ok');
      },
    },
    {
      title: 'The policy changes, nothing retrains',
      key: 'nothing retrains',
      desc: 'When a policy file changes, the index refreshes. Retrieval picks up the new text on the next question.',
      status: 'index refresh · no retraining',
      say: "Next quarter the policy changes again. Someone updates the file, the index refreshes, and the next answer uses the new text. Nothing was retrained. That's why RAG beats fine-tuning every week when your facts keep moving.",
      run: (m) => {
        m.cls('.rpa .msd-node', 'rpa-lit', false);
        m.cls('.rpa-doc', 'rpa-lit');
        m.particles('.rpa-flow', { from: '.rpa-doc', to: '.rpa-idx', count: 5, duration: 900 });
        m.after(900, () => { m.cls('.rpa-idx', 'rpa-lit'); m.text('.rpa-at', '"Damaged kettles can be returned within 7 days. [returns.pdf#2]"'); m.cls('.rpa-at', 'rpa-ok'); m.sfx.resolve(); });
      },
    },
  ],
  end: {
    title: 'Retrieve, ground, cite',
    sub: 'Ingest once, retrieve every time, and let the model say it doesn’t know.',
  },
};

export default spec;
