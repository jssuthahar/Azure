import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

/** Context-window meter level per step: the fill only ever grows or trims. */
const lvl = (m: XApi, n: number) =>
  ['w1', 'w2', 'w3', 'w4'].forEach((c, i) => m.cls('.pcw', c, i + 1 === n));

const spec: ExplainerSpec = {
  id: 'copilot-prompt-context-window',
  lesson: 'prompt-building-and-context',
  title: {
    main: 'Copilot packs a <em>small backpack</em>',
    sub: 'What goes into the prompt for an inline suggestion and for chat, and how you check what was really used.',
  },
  summary:
    'An animation of how GitHub Copilot builds a prompt. A developer pauses inside tests/discount.test.js. For an inline suggestion the extension gathers the code before and after the cursor, the file name and language, and a related snippet from the open tab src/discount.js. An unrelated old tab is trimmed because the context window is limited. In chat the prompt also carries the question, the selection, a #file variable, custom instructions and earlier turns. Under the answer, Used n references lists the files that were really sent. A file covered by a content exclusion is not listed, and a missing file can be attached with #file.',
  html: `
  <div class="pcw">
    <div class="pcw-ed msd-editor msd-reveal">
      <div class="pcw-tabs">
        <span class="pcw-tab pcw-tab-me msd-mono">discount.test.js</span>
        <span class="pcw-tab pcw-tab-rel msd-mono">discount.js</span>
        <span class="pcw-tab pcw-tab-old msd-mono">old-report.js</span>
      </div>
      <div class="body">
        <div class="pcw-l pcw-pre"><span class="fn">test</span>(<span class="st">'SAVE10 takes 10% off'</span>, () =&gt; {</div>
        <div class="pcw-l pcw-pre">&nbsp;&nbsp;<span class="kw">const</span> total = <span class="fn">applyDiscount</span>(<span class="st">100</span>, <span class="st">'SAVE10'</span>);</div>
        <div class="pcw-l pcw-cur">&nbsp;&nbsp;<span class="pcw-caret"></span></div>
        <div class="pcw-l pcw-suf">});</div>
      </div>
    </div>
    <div class="pcw-pr msd-card msd-reveal">
      <div class="pcw-top"><span class="msd-label">Prompt sent to the model</span><span class="pcw-win msd-mono"><span class="pcw-wt">context window</span><span class="pcw-bar"><i class="pcw-fill"></i></span></span></div>
      <div class="pcw-row pcw-in msd-stagger">
        <span class="msd-chip pcw-c-file">${I.file}discount.test.js · JavaScript</span>
        <span class="msd-chip pcw-c-pre">${I.arrow}code before cursor</span>
        <span class="msd-chip pcw-c-suf">${I.arrow}code after cursor</span>
        <span class="msd-chip pcw-c-tab">${I.layers}snippet · discount.js</span>
        <span class="msd-chip pcw-c-cut">old-report.js · trimmed</span>
      </div>
      <div class="pcw-row pcw-ch msd-stagger">
        <span class="msd-chip pcw-c-q">${I.chat}your question</span>
        <span class="msd-chip pcw-c-sel">${I.code}#selection</span>
        <span class="msd-chip pcw-c-ins">${I.gear}instructions</span>
        <span class="msd-chip pcw-c-his">${I.clock}earlier turns</span>
      </div>
      <div class="pcw-refs msd-reveal">
        <div class="pcw-rh msd-mono"><span class="pcw-rn">Used 2 references</span></div>
        <div class="pcw-rl msd-stagger">
          <span class="pcw-r pcw-r1 msd-mono">${I.check}discount.js</span>
          <span class="pcw-r pcw-r2 msd-mono">${I.check}cart.js</span>
          <span class="pcw-r pcw-r3 msd-mono">${I.check}pricing.js</span>
          <span class="pcw-r pcw-rx msd-mono">${I.lock}config/prod.env · excluded</span>
        </div>
      </div>
    </div>
  </div>`,
  css: `
  @S .pcw{ height:100%; display:flex; flex-direction:column; gap:16px; }
  @S .pcw-tabs{ display:flex; gap:8px; padding:10px 14px 0; background:#2b2b2e; }
  @S .pcw-tab{ padding:8px 16px; border-radius:10px 10px 0 0; background:#1e1e1e55; color:#9aa4b4; font-size:18px; transition:all .3s; }
  @S .pcw-tab-me{ background:#1e1e1e; color:#fff; }
  @S .pcw-tab-rel.on{ color:var(--x-cyan); background:#1e1e1e; box-shadow:inset 0 -3px 0 var(--x-cyan); }
  @S .pcw-tab-old.cut{ opacity:.45; text-decoration:line-through; color:var(--x-bad); }
  @S .pcw-ed .body{ font-size:21px; line-height:1.55; padding:14px 22px; }
  @S .pcw-l{ border-radius:6px; padding:0 6px; transition:background .3s; white-space:nowrap; }
  @S .pcw.pcw-ctx .pcw-pre{ background:rgb(58 160 255 / .18); }
  @S .pcw.pcw-ctx .pcw-suf{ background:rgb(180 140 255 / .2); }
  @S .pcw-caret{ display:inline-block; width:3px; height:26px; background:#fff; vertical-align:middle; animation:xv-breathe 1.1s ease-in-out infinite; }
  @S .pcw-pr{ padding:16px 20px; display:flex; flex-direction:column; gap:12px; flex:1; min-height:0; }
  @S .pcw-top{ display:flex; align-items:center; justify-content:space-between; gap:12px; }
  @S .pcw-top .msd-label{ font-size:19px; }
  @S .pcw-win{ display:flex; align-items:center; gap:10px; font-size:16px; color:var(--x-dim); }
  @S .pcw-bar{ width:190px; height:14px; border-radius:8px; background:#0e1420; border:1.5px solid var(--x-line); overflow:hidden; }
  @S .pcw-fill{ display:block; height:100%; width:0; background:var(--x-a1); transition:width .6s ease, background .3s; }
  @S .pcw.w1 .pcw-fill{ width:30%; } @S .pcw.w2 .pcw-fill{ width:62%; }
  @S .pcw.w3 .pcw-fill{ width:90%; background:var(--x-warn); } @S .pcw.w4 .pcw-fill{ width:90%; background:var(--x-warn); }
  @S .pcw-row{ display:flex; flex-wrap:wrap; gap:8px; min-height:44px; }
  @S .pcw-row .msd-chip{ font-size:18px; padding:6px 12px; }
  @S .pcw-row .msd-chip svg{ width:20px; height:20px; }
  @S .pcw-c-cut{ color:var(--x-bad) !important; border-color:rgb(244 74 106 / .5) !important; background:rgb(244 74 106 / .1) !important; border-style:dashed !important; }
  @S .pcw-c-ins{ color:var(--x-you) !important; border-color:rgb(180 140 255 / .45) !important; background:rgb(180 140 255 / .12) !important; }
  @S .pcw-refs{ border-top:1.5px dashed var(--x-line); padding-top:10px; display:flex; flex-direction:column; gap:8px; }
  @S .pcw-rh{ color:#fff; font-size:21px; font-weight:700; }
  @S .pcw-rl{ display:flex; flex-wrap:wrap; gap:8px; }
  @S .pcw-r{ display:inline-flex; align-items:center; gap:6px; padding:6px 12px; border-radius:10px; border:1.5px solid rgb(63 185 80 / .5); color:var(--x-ok); font-size:18px; }
  @S .pcw-r svg{ width:20px; height:20px; }
  @S .pcw-rx{ color:var(--x-bad); border-color:rgb(244 74 106 / .5); border-style:dashed; }
  @P .pcw{ gap:20px; }
  @P .pcw-ed .body{ font-size:22px; }
  @P .pcw-tab{ font-size:19px; }
  @P .pcw-bar{ width:130px; }
  @P .pcw-pr{ gap:14px; }
  `,
  stages: [
    {
      title: 'Copilot only sees the prompt',
      key: 'only sees the prompt',
      desc: 'It never reads your whole project. The IDE builds a prompt from what is near your cursor.',
      status: 'cursor · discount.test.js',
      say: "Copilot never sees your project as a whole. It only knows what's in the prompt. So when you pause here, in the middle of a test, the editor has to decide what goes in.",
      run: (m) => {
        m.show('.pcw-ed', 0, true);
        m.cls('.pcw-tab-rel', 'on', false);
      },
    },
    {
      title: 'Around the cursor, plus the file',
      key: 'Around the cursor',
      desc: 'Code before the cursor, code after it, and the file name and language. The suffix lets it fill a gap.',
      status: 'inline context · prefix, suffix, file',
      say: "For an inline suggestion it takes the code before your cursor and the code after it, plus the file name and language. That's how it knows you're writing a JavaScript test and what the closing line looks like.",
      run: (m) => {
        m.show('.pcw-ed', 0, true);
        m.cls('.pcw', 'pcw-ctx');
        m.show('.pcw-pr', 0, true);
        m.show('.pcw-c-file', 0, true);
        m.after(300, () => m.show('.pcw-c-pre', 0));
        m.after(600, () => m.show('.pcw-c-suf', 0));
        lvl(m, 1);
      },
    },
    {
      title: 'Open tabs add related snippets',
      key: 'Open tabs',
      desc: 'Related code from other open tabs joins the prompt, so the model sees the real function names.',
      status: 'neighbouring tabs · discount.js',
      say: "Open tabs count too. Because discount dot js is open next to the test, a related snippet from it goes in, and the suggestion can use the real function names.",
      run: (m) => {
        m.show('.pcw-ed', 0, true); m.cls('.pcw', 'pcw-ctx'); m.show('.pcw-pr', 0, true);
        m.show('.pcw-in > *:not(.pcw-c-cut):not(.pcw-c-tab)', 0, true);
        m.cls('.pcw-tab-rel', 'on');
        m.show('.pcw-c-tab', 0);
        lvl(m, 2);
        m.sfx.pop();
      },
    },
    {
      title: 'Rank, then trim to fit',
      key: 'trim',
      desc: 'The context window is limited and suggestions must be quick, so only the most relevant pieces stay.',
      status: 'context window · trimmed',
      say: "The model can only read so much, and suggestions have to come back fast. So the extension ranks the pieces and trims. That old report file in the third tab isn't relevant, so it's left out. Tidy tabs help.",
      run: (m) => {
        m.show('.pcw-ed', 0, true); m.cls('.pcw', 'pcw-ctx'); m.show('.pcw-pr', 0, true);
        m.show('.pcw-in > *', 0, true);
        m.cls('.pcw-tab-rel', 'on');
        m.cls('.pcw-tab-old', 'cut');
        lvl(m, 2);
        m.punch('.pcw-c-cut');
      },
    },
    {
      title: 'Chat carries more',
      key: 'Chat',
      desc: 'Your question, the selection or active file, # variables, custom instructions and earlier turns, all in the same window.',
      status: 'chat context · more to fit',
      say: "Chat packs more, because you're asking a question. Your question, the selection, anything you attach, the repository's custom instructions and earlier turns. Inline ghost text doesn't use the instructions. And a long chat can crowd the window.",
      run: (m) => {
        m.show('.pcw-ed', 0, true); m.cls('.pcw', 'pcw-ctx'); m.show('.pcw-pr', 0, true);
        m.show('.pcw-in > *', 0, true);
        m.cls('.pcw-tab-rel', 'on'); m.cls('.pcw-tab-old', 'cut');
        m.show('.pcw-ch > *', 180);
        lvl(m, 3);
      },
    },
    {
      title: 'Check Used n references',
      key: 'Used n references',
      desc: 'Expand the list under a chat answer to see which files went in. An excluded file never appears.',
      status: 'chat answer · 2 references',
      say: "To see what was really sent, expand Used references under the answer. Two files went in. The production env file isn't there, because a content exclusion keeps it out of context.",
      run: (m) => {
        m.show('.pcw-ed', 0, true); m.cls('.pcw', 'pcw-ctx'); m.show('.pcw-pr', 0, true);
        m.show('.pcw-in > *', 0, true); m.show('.pcw-ch > *', 0, true);
        m.cls('.pcw-tab-rel', 'on'); m.cls('.pcw-tab-old', 'cut');
        m.show('.pcw-refs', 0, true);
        m.text('.pcw-rn', 'Used 2 references');
        m.after(250, () => m.show('.pcw-r1, .pcw-r2', 200));
        m.after(800, () => m.show('.pcw-rx', 0));
        lvl(m, 3);
      },
    },
    {
      title: 'Missing file? Attach it',
      key: 'Attach it',
      desc: 'If an answer ignored a file you care about, attach it with #file and ask again.',
      status: 'chat · #file:src/pricing.js',
      say: "If an answer ignored a file you care about, it probably wasn't in the list. Attach it with hash file and ask again. If it still never shows up, check whether an exclusion covers it.",
      run: (m) => {
        m.show('.pcw-ed', 0, true); m.cls('.pcw', 'pcw-ctx'); m.show('.pcw-pr', 0, true);
        m.show('.pcw-in > *', 0, true); m.show('.pcw-ch > *', 0, true);
        m.cls('.pcw-tab-rel', 'on'); m.cls('.pcw-tab-old', 'cut');
        m.show('.pcw-refs', 0, true);
        m.show('.pcw-r1, .pcw-r2, .pcw-rx', 0, true);
        m.text('.pcw-rn', 'Used 3 references');
        m.show('.pcw-r3', 0);
        lvl(m, 4);
        m.sfx.chime();
      },
    },
  ],
  end: {
    title: 'A small bag, packed with care',
    sub: 'Nearby code, open tabs and what you attach go in. Check the references when an answer misses.',
  },
};

export default spec;
