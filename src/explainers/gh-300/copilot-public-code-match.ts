import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'copilot-public-code-match',
  lesson: 'public-code-filter-and-references',
  title: {
    main: 'When a suggestion <em>matches public code</em>',
    sub: 'Block hides it, Allow shows it with a code reference. Who sets the choice, and what it does not promise.',
  },
  summary:
    'An animation of the GitHub Copilot public code filter. A long suggestion in contoso-shop is compared by post-processing with code in public GitHub repositories; a match is about 150 characters or more, so short common code like a for loop does not trigger it. With the policy set to Block, the matching suggestion simply does not appear. With Allow, it appears and a code reference in the Output panel names the licence, here MIT, and the repository. Free, Pro and Pro Plus users set it themselves, a Business organization owner sets it for seats, and an enterprise owner can enforce it. A code reference is information, not permission, and Block is not a legal guarantee.',
  html: `
  <div class="pcm">
    <div class="pcm-ed msd-editor msd-reveal">
      <div class="ed-bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span class="pcm-file msd-mono">src/total.js</span></div>
      <div class="body">
        <div><span class="kw">export function</span> <span class="fn">orderTotal</span>(items) {</div>
        <div class="pcm-ghost">&nbsp;&nbsp;<span class="pcm-gt">/* about 30 lines suggested */</span></div>
      </div>
    </div>
    <div class="pcm-chk msd-card msd-reveal">
      <div class="msd-label">Post-processing compares with public repositories</div>
      <div class="pcm-cr pcm-c1 msd-reveal"><code class="msd-mono">for (let i = 0; i &lt; n; i++)</code><span class="msd-pill ok">${I.check}short and common · no match</span></div>
      <div class="pcm-cr pcm-c2 msd-reveal"><code class="msd-mono">the 30-line suggestion</code><span class="msd-pill bad">${I.warn}150+ characters · match</span></div>
    </div>
    <div class="pcm-pol msd-reveal">
      <div class="pcm-bx pcm-block msd-card">
        <b>Block</b>
        <span class="msd-pill bad">${I.x}suggestion doesn’t appear</span>
      </div>
      <div class="pcm-bx pcm-allow msd-card">
        <b>Allow</b>
        <span class="msd-pill ok">${I.check}shown with a code reference</span>
        <pre class="pcm-log msd-mono msd-reveal">Similar code found with 1 license type: MIT
github.com/example/cart-utils/blob/main/total.js</pre>
      </div>
    </div>
    <div class="pcm-who msd-card msd-reveal">
      <div class="msd-label">Who sets it</div>
      <div class="pcm-w msd-stagger">
        <span class="msd-pill">${I.user}Free, Pro, Pro+: you, on github.com</span>
        <span class="msd-pill">${I.users}Business: organization owner</span>
        <span class="msd-pill accent">${I.building}Enterprise: enforced or per organization</span>
      </div>
    </div>
    <div class="pcm-end msd-reveal">
      <span class="msd-pill accent">${I.scale}a reference is information, not permission</span>
      <span class="msd-pill">${I.shield}Block lowers risk, not a legal guarantee</span>
    </div>
  </div>`,
  css: `
  @S code, @S pre{ background:none; padding:0; border-radius:0; margin:0; }
  @S .pcm{ position:relative; height:100%; display:flex; flex-direction:column; gap:14px; }
  @S .pcm-ed .body{ font-size:21px; line-height:1.6; padding:14px 20px; }
  @S .pcm-file{ margin-left:12px; color:#9aa4b4; font-size:18px; }
  @S .pcm-ghost{ color:#8b949e; font-style:italic; transition:opacity .3s; }
  @S .pcm-ghost.pcm-off{ opacity:0; }
  @S .pcm-chk, @S .pcm-who{ padding:16px 22px; display:flex; flex-direction:column; gap:10px; }
  @S .pcm-cr{ display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; padding:8px 0; border-top:1px solid var(--x-line); }
  @S .pcm-cr code{ color:var(--x-text); font-size:20px; }
  @S .pcm-chk .msd-pill, @S .pcm-bx .msd-pill, @S .pcm-w .msd-pill, @S .pcm-end .msd-pill{ font-size:18px; padding:6px 14px; }
  @S .pcm-chk svg, @S .pcm-bx svg, @S .pcm-w svg, @S .pcm-end svg{ width:22px; height:22px; }
  @S .pcm-pol{ display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  @S .pcm-bx{ padding:16px 20px; display:flex; flex-direction:column; align-items:flex-start; gap:10px; transition:opacity .3s, border-color .3s; }
  @S .pcm-bx b{ color:#fff; font-size:26px; }
  @S .pcm-bx.pcm-dim{ opacity:.4; }
  @S .pcm-bx.pcm-hl{ border-color:var(--x-a1); }
  @S .pcm-log{ color:var(--x-cyan); font-size:17px; line-height:1.45; background:#1e1e1e; padding:10px 12px; border-radius:10px; width:100%; white-space:pre-wrap; word-break:break-all; }
  @S .pcm-w{ display:flex; flex-wrap:wrap; gap:8px; }
  @S .pcm-end{ display:flex; flex-wrap:wrap; gap:10px; }
  @S .pcm-m5 .pcm-chk{ display:none; }
  @P .pcm{ gap:16px; }
  @P .pcm-pol{ grid-template-columns:1fr; }
  `,
  stages: [
    {
      title: 'A long suggestion arrives',
      key: 'long suggestion',
      desc: 'About thirty lines appear in contoso-shop. Some may match code that already exists in a public repository.',
      status: 'src/total.js · long suggestion',
      say: "Copilot proposes about thirty lines in contoso-shop. Most suggestions are new, but a long one can match code that already lives in a public repository.",
      run: (m) => {
        m.show('.pcm-ed', 0, true);
      },
    },
    {
      title: 'About 150 characters counts as a match',
      key: '150 characters',
      desc: 'Before you see it, post-processing compares the suggestion with public GitHub code. Short common code doesn’t trigger it.',
      status: 'post-processing · public code check',
      say: "Before you see it, post-processing compares it with public GitHub code. A match is about a hundred and fifty characters or more. A common for loop doesn't count, but the thirty lines do.",
      run: (m) => {
        m.show('.pcm-chk', 0, true);
        m.after(300, () => m.show('.pcm-c1', 0, true));
        m.after(900, () => { m.show('.pcm-c2', 0, true); m.sfx.error(); });
      },
    },
    {
      title: 'Block: it simply doesn’t appear',
      key: 'Block',
      desc: 'With the policy on Block, the matching suggestion is hidden. No licence decision at the keyboard.',
      status: 'policy · Block',
      say: "With the policy on Block, the suggestion just doesn't appear. Nobody has to make a licence decision at the keyboard.",
      run: (m) => {
        m.show('.pcm-c1', 0, true); m.show('.pcm-c2', 0, true);
        m.show('.pcm-pol', 0, true);
        m.cls('.pcm-block', 'pcm-hl');
        m.cls('.pcm-allow', 'pcm-dim');
        m.cls('.pcm-ghost', 'pcm-off');
      },
    },
    {
      title: 'Allow: shown with a code reference',
      key: 'code reference',
      desc: 'With Allow, the suggestion appears, and the Output panel names the licence and the matching repository.',
      status: 'policy · Allow · MIT',
      say: "With Allow, you do see it, plus a code reference in the Output panel. Here it says one licence type, MIT, and points to the repository, so you can decide what to do.",
      run: (m) => {
        m.cls('.pcm-block', 'pcm-hl', false);
        m.cls('.pcm-block', 'pcm-dim');
        m.cls('.pcm-allow', 'pcm-dim', false);
        m.cls('.pcm-allow', 'pcm-hl');
        m.cls('.pcm-ghost', 'pcm-off', false);
        m.show('.pcm-log', 0, true);
      },
    },
    {
      title: 'Who sets the choice',
      key: 'Who sets',
      desc: 'You on Free, Pro and Pro+. The organization owner on Business. The enterprise owner can enforce it on Enterprise.',
      status: 'policy · who controls it',
      say: "Who picks? On Free, Pro and Pro Plus, you do, in your Copilot settings on github dot com. On Business, the organization owner does. On Enterprise, the enterprise owner can enforce it. A seat from an organization can't be overridden personally.",
      run: (m) => {
        m.cls('.pcm', 'pcm-m5');
        m.cls('.pcm-block', 'pcm-dim', false);
        m.cls('.pcm-allow', 'pcm-hl', false);
        m.show('.pcm-log', 0, true);
        m.show('.pcm-who', 0, true);
        m.after(300, () => m.show('.pcm-w > *', 220));
      },
    },
    {
      title: 'A reference isn’t permission',
      key: 'isn’t permission',
      desc: 'You still follow the licence. Block lowers the risk, but it isn’t a legal guarantee.',
      status: 'licence · your responsibility',
      say: "A code reference is information, not permission. You still follow the licence. And Block lowers the risk, it isn't a legal guarantee, so keep your attribution rules and your review.",
      run: (m) => {
        m.show('.pcm-end', 0, true);
        m.sfx.pop();
      },
    },
  ],
  end: {
    title: 'Hide it, or show where it came from',
    sub: 'Block hides matches. Allow adds a code reference. The licence is still on you.',
  },
};

export default spec;
