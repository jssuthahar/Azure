import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

/** Editor state for the refactor: sel, diff, kept, doc. Each step sets all four. */
const ed = (m: XApi, on: string[]) => ['sel', 'diff', 'kept', 'doc'].forEach((c) => m.cls('.rfd', c, on.includes(c)));

const spec: ExplainerSpec = {
  id: 'copilot-refactor-diff-and-doc',
  lesson: 'generate-refactor-and-document',
  title: {
    main: 'Same behaviour, <em>tidier code</em>',
    sub: 'Generate from a comment, refactor with tests first, read the diff, then let /doc write the comments.',
  },
  summary:
    'An animation of generating, refactoring and documenting code with GitHub Copilot in the contoso-shop repo. A precise comment becomes ghost text for cartTotalPaise. For cartTotal, the developer first confirms the tests pass, selects the loop, and asks Edit mode to use reduce and keep the behaviour the same. The diff shows removed lines in red and the new line in green, npm test still passes, and the developer presses Keep. Then /doc writes a JSDoc comment, and the developer reads it against the code because Copilot describes what the code appears to do, bugs included.',
  html: `
  <div class="rfd">
    <div class="rfd-pr msd-card msd-reveal">
      <span class="rfd-av">${I.user}</span>
      <code class="rfd-pt msd-mono"></code>
      <span class="rfd-mode msd-pill accent">Edit</span>
    </div>
    <div class="rfd-ed msd-editor msd-reveal">
      <div class="ed-bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span class="rfd-file msd-mono">src/cart.js</span></div>
      <div class="body">
        <div class="rfd-gen">
          <div class="rfd-l"><span class="cm">// Return the cart total in paise, rounded, after applying the discount code</span></div>
          <div class="rfd-l"><span class="kw">export function</span> <span class="fn">cartTotalPaise</span>(items, code) {</div>
          <div class="rfd-l rfd-ghost msd-reveal">&nbsp;&nbsp;<span class="kw">const</span> gross = items.<span class="fn">reduce</span>((s, i) =&gt; s + i.price * i.qty, <span class="st">0</span>);</div>
          <div class="rfd-l rfd-ghost msd-reveal">&nbsp;&nbsp;<span class="kw">return</span> Math.<span class="fn">round</span>(<span class="fn">applyDiscount</span>(gross, code) * <span class="st">100</span>);</div>
          <div class="rfd-l">}</div>
        </div>
        <div class="rfd-fn">
          <div class="rfd-docb">
            <div class="rfd-l cm">/**</div>
            <div class="rfd-l cm">&nbsp;* Returns the cart total: price times qty, summed.</div>
            <div class="rfd-l cm">&nbsp;* @param {{price: number, qty: number}[]} items</div>
            <div class="rfd-l cm">&nbsp;* @returns {number}</div>
            <div class="rfd-l cm">&nbsp;*/</div>
          </div>
          <div class="rfd-l"><span class="kw">function</span> <span class="fn">cartTotal</span>(items) {</div>
          <div class="rfd-l rfd-old">&nbsp;&nbsp;<span class="kw">let</span> total = <span class="st">0</span>;</div>
          <div class="rfd-l rfd-old">&nbsp;&nbsp;<span class="kw">for</span> (<span class="kw">const</span> i <span class="kw">of</span> items) total += i.price * i.qty;</div>
          <div class="rfd-l rfd-new">&nbsp;&nbsp;<span class="kw">const</span> total = items.<span class="fn">reduce</span>((sum, i) =&gt; sum + i.price * i.qty, <span class="st">0</span>);</div>
          <div class="rfd-l">&nbsp;&nbsp;<span class="kw">return</span> total;</div>
          <div class="rfd-l">}</div>
        </div>
      </div>
    </div>
    <div class="rfd-bar">
      <span class="rfd-t msd-pill ok msd-reveal">${I.check}<span class="rfd-tt">npm test · 3 passing</span></span>
      <span class="rfd-kb msd-reveal"><span class="msd-pill ok rfd-keep">${I.check}Keep</span><span class="msd-pill rfd-undo">${I.x}Undo</span></span>
      <span class="rfd-chk msd-pill accent msd-reveal">${I.eye}docs match the code?</span>
    </div>
  </div>`,
  css: `
  @S code{ background:none; padding:0; border-radius:0; }
  @S .rfd{ height:100%; display:flex; flex-direction:column; gap:16px; }
  @S .rfd-pr{ display:flex; align-items:center; gap:14px; padding:14px 18px; }
  @S .rfd-av{ width:46px; height:46px; border-radius:12px; display:grid; place-items:center; background:rgb(180 140 255 / .16); color:var(--x-you); flex-shrink:0; }
  @S .rfd-av svg{ width:26px; height:26px; }
  @S .rfd-pt{ flex:1; color:#fff; font-size:21px; line-height:1.35; min-height:30px; }
  @S .rfd-mode{ font-size:17px; padding:4px 14px; }
  @S .rfd-file{ margin-left:12px; color:#9aa4b4; font-size:18px; }
  @S .rfd-ed .body{ font-size:19px; line-height:1.6; padding:14px 18px; min-height:330px; }
  @S .rfd-l{ white-space:nowrap; border-radius:6px; padding:0 6px; transition:background .3s, opacity .3s; }
  @S .rfd-fn{ display:none; }
  @S .rfd.rfd-fnv .rfd-gen{ display:none; } @S .rfd.rfd-fnv .rfd-fn{ display:block; }
  @S .rfd-ghost{ opacity:0; } @S .rfd-ghost.show{ opacity:1; color:#7d8590; }
  @S .rfd-ghost *{ color:#7d8590 !important; }
  @S .rfd-docb{ display:none; } @S .rfd.doc .rfd-docb{ display:block; }
  @S .rfd-new{ display:none; }
  @S .rfd.sel .rfd-old{ background:rgb(58 160 255 / .22); }
  @S .rfd.diff .rfd-old{ background:rgb(244 74 106 / .2); }
  @S .rfd.diff .rfd-new, @S .rfd.kept .rfd-new{ display:block; }
  @S .rfd.diff .rfd-new{ background:rgb(63 185 80 / .2); }
  @S .rfd.kept .rfd-old{ display:none; }
  @S .rfd-bar{ display:flex; flex-wrap:wrap; gap:12px; align-items:center; min-height:56px; }
  @S .rfd-bar .msd-pill{ font-size:19px; padding:8px 16px; }
  @S .rfd-bar .msd-pill svg{ width:22px; height:22px; }
  @S .rfd-kb{ display:inline-flex; gap:10px; }
  @P .rfd{ gap:20px; }
  @P .rfd-pt{ font-size:22px; }
  @P .rfd-ed .body{ font-size:19px; min-height:400px; }
  `,
  stages: [
    {
      title: 'A precise comment is a prompt',
      key: 'comment',
      desc: 'Write what you want, down to the unit and rounding. Copilot fills in the body as ghost text.',
      status: 'inline suggestion · ghost text',
      say: "Generating starts with a good comment. Say the total is in paise, rounded, after the discount code, and Copilot fills in the body as ghost text. A vague comment gets a vague guess.",
      run: (m) => {
        m.cls('.rfd', 'rfd-fnv', false);
        ed(m, []);
        m.show('.rfd-ed', 0, true);
        m.after(500, () => m.show('.rfd-ghost', 350));
      },
    },
    {
      title: 'Tests first, then refactor',
      key: 'Tests first',
      desc: 'A refactor changes structure, not behaviour. Check the tests pass before you touch the loop.',
      status: 'cartTotal · tests green',
      say: "Now a refactor. It changes structure, not behaviour, so you want tests in place first. They pass, and you can select the loop in cartTotal.",
      run: (m) => {
        m.cls('.rfd', 'rfd-fnv');
        ed(m, ['sel']);
        m.show('.rfd-ed', 0, true);
        m.show('.rfd-t', 0, true);
        m.text('.rfd-tt', 'npm test · 3 passing');
      },
    },
    {
      title: 'Say what must not change',
      key: 'must not change',
      desc: 'In Edit mode, ask for the change and name the behaviour to keep.',
      status: 'Edit mode · prompt',
      say: "In Edit mode, say what to change and what must stay the same. Use reduce, keep the behaviour the same. Specific prompts get safer diffs.",
      run: (m) => {
        m.cls('.rfd', 'rfd-fnv');
        ed(m, ['sel']);
        m.show('.rfd-ed', 0, true); m.show('.rfd-t', 0, true);
        m.show('.rfd-pr', 0, true);
        m.text('.rfd-pt', 'Refactor cartTotal to use reduce and keep the behaviour the same.');
      },
    },
    {
      title: 'Read the diff',
      key: 'diff',
      desc: 'Removed lines are red, added lines are green. Nothing is final until you Keep it.',
      status: 'diff · 2 removed, 1 added',
      say: "Copilot shows the change as a diff. The loop is red, the reduce line is green. Read it like you'd read a teammate's change, before anything is final.",
      run: (m) => {
        m.cls('.rfd', 'rfd-fnv');
        ed(m, ['diff']);
        m.show('.rfd-ed', 0, true); m.show('.rfd-t', 0, true); m.show('.rfd-pr', 0, true);
        m.text('.rfd-pt', 'Refactor cartTotal to use reduce and keep the behaviour the same.');
        m.after(200, () => m.flash('.rfd-new'));
      },
    },
    {
      title: 'Run the tests, then Keep',
      key: 'Keep',
      desc: 'Same tests, same result. Now Keep the change. If anything fails, Undo.',
      status: 'npm test · still 3 passing',
      say: "Run the tests again. Still three passing, so the behaviour held. Now press Keep. If something had failed, Undo is right there.",
      run: (m) => {
        m.cls('.rfd', 'rfd-fnv');
        ed(m, ['kept']);
        m.show('.rfd-ed', 0, true); m.show('.rfd-t', 0, true); m.show('.rfd-pr', 0, true);
        m.text('.rfd-pt', 'Refactor cartTotal to use reduce and keep the behaviour the same.');
        m.text('.rfd-tt', 'npm test · still 3 passing');
        m.show('.rfd-kb', 0, true);
        m.after(500, () => { m.punch('.rfd-keep'); m.sfx.chime(); });
      },
    },
    {
      title: 'Document it with /doc',
      key: '/doc',
      desc: 'On a selection, /doc writes the doc comment: JSDoc here, docstrings or XML comments in other languages.',
      status: 'chat · /doc',
      say: "Next, slash doc on the selection writes the doc comment. JSDoc for JavaScript, docstrings or XML comments for other languages.",
      run: (m) => {
        m.cls('.rfd', 'rfd-fnv');
        ed(m, ['kept', 'doc']);
        m.show('.rfd-ed', 0, true); m.show('.rfd-t', 0, true); m.show('.rfd-pr', 0, true);
        m.show('.rfd-kb', 0, true);
        m.text('.rfd-tt', 'npm test · still 3 passing');
        m.text('.rfd-pt', '/doc');
        m.flash('.rfd-docb');
      },
    },
    {
      title: 'Read the docs like code',
      key: 'Read the docs',
      desc: 'Copilot describes what the code looks like it does. If the code has a bug, the docs describe the bug.',
      status: 'review · docs vs code',
      say: "Read the docs as carefully as the code. Copilot describes what the code looks like it does. If there's a bug, the docs will happily describe the bug as intended.",
      run: (m) => {
        m.cls('.rfd', 'rfd-fnv');
        ed(m, ['kept', 'doc']);
        m.show('.rfd-ed', 0, true); m.show('.rfd-t', 0, true); m.show('.rfd-pr', 0, true);
        m.show('.rfd-kb', 0, true);
        m.text('.rfd-tt', 'npm test · still 3 passing');
        m.text('.rfd-pt', '/doc');
        m.show('.rfd-chk', 0);
      },
    },
  ],
  end: {
    title: 'Tidy, tested, explained',
    sub: 'Tests first, read the diff, Keep or Undo, and read the docs before you trust them.',
  },
};

export default spec;
