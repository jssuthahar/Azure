import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

const tags: [number, string, string][] = [
  [1, 'Hallucination', 'tests, check the docs'],
  [2, 'Knowledge cut-off', 'read the current docs'],
  [3, 'Insecure code', 'code scanning'],
  [4, 'Different each time', 'tests pin behaviour'],
  [5, 'Limited context', 'attach the right file'],
  [6, 'No real understanding', 'human review'],
];
const tag = ([n, name, fix]: [number, string, string]) =>
  `<div class="llm-t llm-t${n}"><b>${name}</b><em>${fix}</em></div>`;

/** Highlight board tags; the rest stay neutral. */
const hot = (m: XApi, ...on: number[]) => [1, 2, 3, 4, 5, 6].forEach((i) => m.cls(`.llm-t${i}`, 'hot', on.includes(i)));
/** Show one evidence card, hide the rest. */
const card = (m: XApi, n: number) => [1, 2, 3, 4, 5, 6].forEach((i) => (i === n ? m.show(`.llm-c${i}`, 0, true) : m.hide(`.llm-c${i}`)));

const spec: ExplainerSpec = {
  id: 'copilot-llm-limits-and-guardrails',
  lesson: 'generative-ai-risks-and-limitations',
  title: {
    main: 'Confident, <em>not always correct</em>',
    sub: 'Why Copilot invents a helper that doesn’t exist, and which check catches each kind of limit.',
  },
  summary:
    'An animation of the limits of generative AI in GitHub Copilot, using a contoso-shop suggestion that calls Money.roundBankers(), a helper the project never had. A search finds zero matches, which is a hallucination: the model produced a plausible name from patterns. The same happens with a package name, which is a supply-chain risk, so the developer checks that it is real, maintained and the one meant. Asking twice returns two different versions of the same function because generation involves sampling. A knowledge cut-off means newer releases are missing, and a limited context window means a rule in a file Copilot never saw is ignored. The video ends by mapping each limit to a guardrail: tests, documentation, code scanning, dependency review, attaching the right file and human review.',
  html: `
  <div class="llm">
    <div class="llm-slot">
      <div class="llm-c llm-c1 msd-editor msd-reveal">
        <div class="ed-bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span class="llm-file msd-mono">Copilot suggestion · src/cart.js</span></div>
        <div class="body">
          <div class="llm-l"><span class="kw">const</span> net = total - discount;</div>
          <div class="llm-l llm-hl"><span class="kw">const</span> rounded = Money.<span class="fn">roundBankers</span>(net);</div>
          <div class="llm-l"><span class="kw">return</span> rounded;</div>
        </div>
        <div class="llm-note">${I.check}<span>Formatted like every other suggestion. No warning label.</span></div>
      </div>
      <div class="llm-c llm-c2 msd-card msd-reveal">
        <div class="msd-label">Search the project</div>
        <code class="llm-q msd-mono">grep -r "Money" src/</code>
        <div class="llm-res"><span class="msd-pill bad">0 matches</span><span>plausible name from patterns, not from your code</span></div>
      </div>
      <div class="llm-c llm-c3 msd-card msd-reveal">
        <code class="llm-q msd-mono">npm install money-round-utils</code>
        <div class="llm-chk msd-stagger">
          <span class="msd-pill">${I.search}is it real?</span><span class="msd-pill">${I.clock}maintained?</span><span class="msd-pill">${I.check}the one you meant?</span>
        </div>
        <div class="llm-sub">Then dependency review and npm audit on the pull request.</div>
      </div>
      <div class="llm-c llm-c4 msd-reveal">
        <div class="llm-two">
          <div class="msd-card llm-v"><div class="msd-label">Ask 1</div><code class="msd-mono">return total - (total * pct) / 100;</code></div>
          <div class="msd-card llm-v"><div class="msd-label">Ask 2, same prompt</div><code class="msd-mono">return Math.max(0, total - total * pct / 100);</code></div>
        </div>
      </div>
      <div class="llm-c llm-c5 msd-card msd-reveal">
        <div class="llm-rl msd-stagger">
          <div class="llm-rr"><span>a newer release or fix</span><span class="msd-pill bad">not in the training data</span></div>
          <div class="llm-rr"><span>rule lives in a file it never saw</span><span class="msd-pill bad">ignored</span></div>
        </div>
      </div>
      <div class="llm-c llm-c6 msd-card accent msd-reveal">
        <div class="msd-label">Treat the output as a draft</div>
        <div class="llm-chk msd-stagger">
          <span class="msd-pill ok">${I.check}tests</span><span class="msd-pill ok">${I.search}code scanning</span><span class="msd-pill ok">${I.layers}dependency review</span><span class="msd-pill ok">${I.eye}human review</span>
        </div>
      </div>
    </div>
    <div class="llm-board">${tags.map(tag).join('')}</div>
  </div>`,
  css: `
  @S code{ background:none; padding:0; border-radius:0; }
  @S .llm{ height:100%; display:flex; flex-direction:column; gap:16px; }
  @S .llm-slot{ position:relative; flex:1; min-height:300px; }
  @S .llm-c{ position:absolute; inset:0; }
  @S .llm-c.msd-card{ padding:20px 24px; display:flex; flex-direction:column; justify-content:center; gap:16px; }
  @S .llm-file{ margin-left:12px; color:#9aa4b4; font-size:18px; }
  @S .llm-c1 .body{ font-size:21px; line-height:1.7; padding:16px 22px; }
  @S .llm-l{ white-space:nowrap; border-radius:6px; padding:0 6px; }
  @S .llm-hl.on, @S .llm-c1.show .llm-hl{ background:rgb(240 166 74 / .16); }
  @S .llm-note{ display:flex; align-items:center; gap:10px; margin:0 18px 16px; color:var(--x-warn); font-size:19px; }
  @S .llm-note svg{ width:24px; height:24px; flex-shrink:0; }
  @S .llm-q{ color:#fff; font-size:23px; background:#1e1e1e; padding:10px 16px; border-radius:12px; border:1.5px solid #000; align-self:flex-start; }
  @S .llm-res{ display:flex; align-items:center; flex-wrap:wrap; gap:12px; color:var(--x-text); font-size:20px; }
  @S .llm-res .msd-pill{ font-size:20px; }
  @S .llm-chk{ display:flex; flex-wrap:wrap; gap:10px; }
  @S .llm-chk .msd-pill{ font-size:19px; padding:8px 16px; }
  @S .llm-chk .msd-pill svg{ width:22px; height:22px; }
  @S .llm-sub{ color:var(--x-dim); font-size:20px; }
  @S .llm-two{ display:grid; grid-template-columns:1fr 1fr; gap:14px; height:100%; }
  @S .llm-v{ padding:18px 20px; display:flex; flex-direction:column; justify-content:center; gap:12px; }
  @S .llm-v code{ color:#d4d4d4; font-size:19px; line-height:1.4; }
  @S .llm-rl{ display:flex; flex-direction:column; gap:12px; }
  @S .llm-rr{ display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 16px; border-radius:12px; border:1.5px solid var(--x-line); color:var(--x-text); font-size:21px; }
  @S .llm-rr .msd-pill{ font-size:17px; padding:4px 12px; white-space:nowrap; }
  @S .llm-board{ display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  @S .llm-t{ padding:8px 14px; border-radius:14px; border:1.5px solid var(--x-line); background:rgb(20 27 43 / .7); transition:all .3s; }
  @S .llm-t b{ display:block; color:var(--x-text); font-size:20px; }
  @S .llm-t em{ display:block; font-style:normal; color:var(--x-ok); font-size:17px; opacity:0; transition:opacity .3s; }
  @S .llm-t.hot{ border-color:var(--x-warn); background:rgb(240 166 74 / .12); }
  @S .llm.guard .llm-t em{ opacity:1; }
  @S .llm.guard .llm-t{ border-color:rgb(63 185 80 / .5); }
  @P .llm{ gap:20px; }
  @P .llm-two{ grid-template-columns:1fr; }
  @P .llm-slot{ min-height:420px; }
  @P .llm-t b{ font-size:21px; }
  `,
  stages: [
    {
      title: 'It looks right',
      key: 'looks right',
      desc: 'A suggestion calls Money.roundBankers(). It’s formatted just like a correct one.',
      status: 'suggestion · Money.roundBankers',
      say: "Copilot suggests a neat line that calls Money dot round bankers. Looks fine. But there's no warning label on a wrong answer, it's formatted just like a right one.",
      run: (m) => {
        m.cls('.llm', 'guard', false);
        hot(m);
        card(m, 1);
      },
    },
    {
      title: 'The helper doesn’t exist',
      key: 'doesn’t exist',
      desc: 'Searching the project finds nothing. That’s a hallucination: a plausible name from patterns.',
      status: 'hallucination · 0 matches',
      say: "Search the project and there's no Money anywhere. That's a hallucination. Plenty of codebases have a helper like that, so the model guessed yours does. It can't check.",
      run: (m) => {
        m.cls('.llm', 'guard', false);
        hot(m, 1);
        card(m, 2);
        m.sfx.error();
      },
    },
    {
      title: 'Invented packages are a risk',
      key: 'Invented packages',
      desc: 'Check that a package is real, maintained and the one you meant before npm install.',
      status: 'supply chain · check first',
      say: "The same thing happens with package names. If a model keeps inventing one, someone can publish a bad package under that name. So check it's real, maintained, and the one you meant, before you install.",
      run: (m) => {
        m.cls('.llm', 'guard', false);
        hot(m, 1);
        card(m, 3);
        m.after(300, () => m.show('.llm-c3 .llm-chk > *', 260));
      },
    },
    {
      title: 'Ask twice, get two answers',
      key: 'two answers',
      desc: 'Generation involves sampling, so the same prompt can return different code.',
      status: 'non-deterministic output',
      say: "Ask the same question twice and you may get two different versions. Generation involves sampling, so answers vary. That's why a test, not a hunch, should pin down the behaviour you want.",
      run: (m) => {
        m.cls('.llm', 'guard', false);
        hot(m, 4);
        card(m, 4);
      },
    },
    {
      title: 'Old knowledge, small window',
      key: 'small window',
      desc: 'Training stops at a date, and only so much fits into one prompt.',
      status: 'cut-off · context window',
      say: "Two more limits. Training data ends at a date, so newer releases and fixes aren't in it. And only so much fits in the prompt, so a rule in a file Copilot never saw gets ignored.",
      run: (m) => {
        m.cls('.llm', 'guard', false);
        hot(m, 2, 5);
        card(m, 5);
        m.after(250, () => m.show('.llm-c5 .llm-rl > *', 300));
      },
    },
    {
      title: 'A guardrail for each limit',
      key: 'guardrail',
      desc: 'Tests, current docs, code scanning, dependency review, the right file attached and a human reviewer.',
      status: 'draft · then checks',
      say: "So treat the output as a draft. Tests catch confident but wrong logic. Scanning catches insecure patterns. Dependency review catches odd packages. And a person reads it last.",
      run: (m) => {
        hot(m);
        m.cls('.llm', 'guard');
        card(m, 6);
        m.after(250, () => m.show('.llm-c6 .llm-chk > *', 260));
        m.after(1100, () => m.sfx.chime());
      },
    },
  ],
  end: {
    title: 'Fast drafts, careful checks',
    sub: 'Copilot predicts likely code. Tests, scanning and review catch what it gets wrong.',
  },
};

export default spec;
