import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const slots = (p: string) => [1, 2, 3].map((n) => `<div class="shv-r ${p}${n}"><i class="shv-n msd-mono">${n}</i><span class="shv-t"></span><em class="shv-s msd-mono"></em></div>`).join('');

type Row = [string, string?];
/** Fill a ranked list's three slots: [title, small note]; missing rows are hidden. */
const fill = (m: import('../../lib/explainer/player').XApi, p: string, rows: Row[], bad = false) => {
  [1, 2, 3].forEach((n) => {
    const r = rows[n - 1];
    m.cls(`.${p}${n}`, 'on', !!r);
    m.cls(`.${p}${n}`, 'shv-bad', !!r && bad);
    m.text(`.${p}${n} .shv-t`, r ? r[0] : '');
    m.text(`.${p}${n} .shv-s`, r?.[1] ?? '');
  });
};

const spec: ExplainerSpec = {
  id: 'search-keyword-vector-hybrid',
  lesson: 'semantic-hybrid-and-vector-search',
  title: {
    main: 'Cab or taxi? <em>Use both searches.</em>',
    sub: 'Keyword, vector, hybrid with Reciprocal Rank Fusion, and the semantic ranker in Azure AI Search.',
  },
  summary: 'An animation of an employee asking "Can I get my cab money back?" against a policy that says "taxi fares are reimbursed". Keyword search misses it because no document says "cab". Vector search finds it by meaning, but loses exact codes like E-1074 that keyword finds. Hybrid runs both and merges the lists with Reciprocal Rank Fusion. The semantic ranker rereads the top 50 and puts the taxi policy first, but it can only reorder results that were already found.',
  html: `
  <div class="shv">
    <div class="shv-q msd-card"><span class="shv-qi">${I.search}</span><span class="shv-qt msd-mono">"Can I get my cab money back?"</span></div>
    <div class="shv-kw msd-card"><div class="msd-label">keyword · BM25</div>${slots('shv-k')}<div class="shv-tag msd-pill bad msd-reveal">no document says "cab"</div></div>
    <div class="shv-vec msd-card"><div class="msd-label">vector · nearest neighbours</div>${slots('shv-v')}</div>
    <div class="shv-res msd-card msd-reveal"><div class="msd-label shv-rl">hybrid · merged with RRF</div>${slots('shv-h')}
      <div class="shv-f msd-chip">RRF = sum of 1 / (60 + rank)</div></div>
    <div class="shv-sem msd-pill accent msd-reveal">${I.sparkle}<span class="shv-semt">semantic ranker rereads the top 50 · score 0 to 4</span></div>
    <div class="shv-flow"></div>
  </div>`,
  css: `
  @S .shv{ position:relative; height:100%; display:grid; gap:16px; grid-template-columns:1fr 1fr 1.1fr; grid-template-rows:auto 1fr auto; grid-template-areas:"q q q" "kw vec res" "sem sem sem"; }
  @S .shv-q{ grid-area:q; padding:14px 20px; display:flex; align-items:center; gap:14px; } @S .shv-qi{ width:34px; height:34px; color:var(--x-a1); } @S .shv-qi svg{ width:34px; height:34px; }
  @S .shv-qt{ font-size:24px; color:#fff; }
  @S .shv-kw, @S .shv-vec, @S .shv-res{ padding:16px; display:flex; flex-direction:column; gap:10px; min-width:0; transition:border-color .3s, box-shadow .3s; }
  @S .shv-kw{ grid-area:kw; } @S .shv-vec{ grid-area:vec; } @S .shv-res{ grid-area:res; } @S .shv-sem{ grid-area:sem; justify-self:start; font-size:19px; }
  @S .shv-res.shv-lit{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok), 0 0 40px rgb(63 185 80 / .2); }
  @S .shv-r{ display:none; align-items:center; gap:10px; padding:10px 12px; border-radius:12px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); color:var(--x-text); font-size:19px; }
  @S .shv-r.on{ display:flex; animation:shv-in .35s ease; } @S .shv-r.shv-bad{ border-color:var(--x-bad); color:var(--x-bad); } @S .shv-r.shv-top{ border-color:var(--x-ok); }
  @S .shv-n{ font-style:normal; color:var(--x-a1); font-weight:700; } @S .shv-t{ flex:1; min-width:0; }
  @S .shv-s{ font-style:normal; font-size:15px; color:var(--x-dim); white-space:nowrap; }
  @S .shv-tag{ align-self:flex-start; font-size:16px; } @S .shv-f{ align-self:flex-start; font-size:16px; margin-top:auto; }
  @keyframes shv-in{ from{ opacity:0; } to{ opacity:1; } }
  @S .shv-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .shv{ grid-template-columns:1fr 1fr; grid-template-areas:"q q" "kw vec" "res res" "sem sem"; grid-template-rows:auto auto auto auto; gap:16px; }
  @P .shv-qt{ font-size:26px; } @P .shv-r{ font-size:22px; } @P .shv-s{ font-size:16px; } @P .shv-sem{ font-size:21px; }
  `,
  stages: [
    {
      title: 'Keyword search misses a synonym',
      key: 'misses',
      desc: 'BM25 matches exact words. The policy says “taxi”, the question says “cab”, so the right page never shows up.',
      status: 'keyword · "cab" matches nothing',
      say: "An employee asks, can I get my cab money back? The policy says taxi fares are reimbursed. Keyword search only matches words, and no document says cab, so the right page never turns up.",
      run: (m) => {
        m.text('.shv-qt', '"Can I get my cab money back?"');
        fill(m, 'shv-k', [['Expense claim form', 'matches "money back"']]);
        fill(m, 'shv-v', []);
        m.hide('.shv-res, .shv-sem');
        m.show('.shv-tag', 0, true);
      },
    },
    {
      title: 'Vector search finds the meaning',
      key: 'meaning',
      desc: 'The query is embedded and the k nearest neighbours come back. Taxi and cab sit close together.',
      status: 'vector · k nearest neighbours · same embedding model',
      say: "Vector search works on meaning. The question and every document become vectors, and the closest ones come back. Cab and taxi are neighbours, so the taxi policy is first. Both sides must use the same embedding model.",
      run: (m) => {
        m.show('.shv-tag', 0, true);
        m.after(300, () => {
          fill(m, 'shv-v', [['Taxi fares are reimbursed', 'closest'], ['Expense claim form'], ['Travel booking tips']]);
          m.cls('.shv-v1', 'shv-top');
          m.particles('.shv-flow', { from: '.shv-q', to: '.shv-vec', count: 5, duration: 700, color: '#3fb950' });
          m.sfx.chime();
        });
      },
    },
    {
      title: 'But exact codes slip through',
      key: 'exact codes',
      desc: 'An error code like E-1074 has no meaning to blur into, so the nearest neighbours may be unrelated. Keyword nails it.',
      status: 'query "E-1074" · keyword hit · vector misses',
      say: "Flip it around. Someone searches for the error code E dash one zero seven four. A code has no meaning to blur into, so the nearest neighbours can be unrelated. Keyword search finds it exactly.",
      run: (m) => {
        m.cls('.shv-v1', 'shv-top', false);
        m.hide('.shv-tag');
        m.text('.shv-qt', '"E-1074"');
        fill(m, 'shv-k', [['Error E-1074: sync failed', 'exact match']]);
        m.cls('.shv-k1', 'shv-top');
        fill(m, 'shv-v', [['Holiday calendar'], ['Laptop ordering guide']], true);
      },
    },
    {
      title: 'Hybrid runs both and merges',
      key: 'Hybrid',
      desc: 'Search and vectorQueries in one request. Reciprocal Rank Fusion merges the two ranked lists into one.',
      status: 'hybrid · keyword + vector · RRF',
      thinking: true,
      say: "Hybrid sends the keyword search and the vector query in one request, in parallel. Reciprocal Rank Fusion merges the two ranked lists, so a document that does well in both beats one that's first in only one list.",
      run: (m) => {
        m.cls('.shv-k1', 'shv-top', false);
        m.text('.shv-qt', '"Can I get my cab money back?"');
        fill(m, 'shv-k', [['Expense claim form', '1/(60+1)']]);
        fill(m, 'shv-v', [['Taxi fares are reimbursed', '1/(60+1)'], ['Expense claim form', '1/(60+2)']]);
        m.show('.shv-res', 0, true);
        m.text('.shv-rl', 'hybrid · merged with RRF');
        m.after(500, () => m.particles('.shv-flow', { from: '.shv-kw', to: '.shv-res', count: 4, duration: 700 }));
        m.after(500, () => m.particles('.shv-flow', { from: '.shv-vec', to: '.shv-res', count: 4, duration: 700 }));
        m.after(1300, () => {
          fill(m, 'shv-h', [['Expense claim form', '0.033'], ['Taxi fares are reimbursed', '0.016']]);
          m.sfx.pop();
        });
      },
    },
    {
      title: 'The semantic ranker puts the best first',
      key: 'semantic ranker',
      desc: 'A second stage rereads the top 50 with a language model, reorders by a score from 0 to 4 and can return captions.',
      status: 'queryType: semantic · reranked · caption',
      say: "Now the answer is in the list, but not first. Add the semantic ranker. A second stage rereads the top fifty with a language model, reorders them with a score from zero to four, and can return captions. The taxi policy moves to the top.",
      run: (m) => {
        m.show('.shv-sem', 0, true);
        m.text('.shv-semt', 'semantic ranker rereads the top 50 · score 0 to 4');
        m.after(500, () => {
          m.text('.shv-rl', 'semantic ranker · reordered');
          fill(m, 'shv-h', [['Taxi fares are reimbursed', 'caption'], ['Expense claim form']]);
          m.cls('.shv-h1', 'shv-top');
          m.cls('.shv-res', 'shv-lit');
          m.sfx.chime();
        });
      },
    },
    {
      title: 'It only reorders what was found',
      key: 'reorders',
      desc: 'If the right passage isn’t in the first stage’s results, the ranker can’t bring it in. It needs a semantic configuration on the index.',
      status: 'ranker reorders · it can’t add results',
      say: "One limit to remember. The ranker only reorders. If the right passage isn't in the first stage's results, it can't appear. That's why you keep k at fifty on the vector query, and why the index needs a semantic configuration.",
      run: (m) => {
        m.text('.shv-semt', 'it only reorders · k = 50 · needs a semantic configuration');
        m.punch('.shv-sem', 2);
        m.sfx.resolve();
      },
    },
  ],
  end: {
    title: 'Keyword for codes, vector for meaning',
    sub: 'Hybrid merges both with RRF, and the semantic ranker reorders the top 50 and adds captions.',
  },
};

export default spec;
