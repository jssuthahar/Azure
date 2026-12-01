import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'copilot-pr-review-gate',
  lesson: 'copilot-code-review',
  title: {
    main: 'A review in minutes, <em>a human still approves</em>',
    sub: 'Copilot code review on pull request #52: what it leaves, what you do with it, and what it never does.',
  },
  summary:
    'An animation of GitHub Copilot code review on pull request 52 in contoso-shop, which adds a FREE discount code. Copilot is added under Reviewers, reads the diff and the instruction files, and leaves a Comment review with a suggested change that handles upper and lower case codes. The author can commit the suggestion or resolve the conversation. Copilot always submits a Comment review, never Approves or Requests changes, and its review does not count toward required approvals, so one human approval and passing checks are still needed to merge. A ruleset can request Copilot reviews automatically, and review rules live in .github/copilot-instructions.md.',
  html: `
  <div class="crv">
    <div class="crv-pr msd-card msd-reveal">
      <div class="crv-t">${I.code}<b>#52 Add FREE discount code</b><span class="msd-pill ok">Open</span></div>
      <div class="crv-rv">
        <span class="msd-label">Reviewers</span>
        <span class="crv-me msd-pill msd-reveal">${I.user}Copilot</span>
      </div>
    </div>
    <div class="crv-cm msd-card accent msd-reveal">
      <div class="crv-ch">${I.sparkle}<b>Copilot reviewed 2 files and left 1 comment</b><span class="msd-pill">Comment</span></div>
      <div class="crv-why msd-reveal">free and FREE behave differently, so the code lookup misses.</div>
      <pre class="crv-sug msd-mono msd-reveal"><span class="crv-old">- const pct = CODES[code] ?? 0;</span>
<span class="crv-new">+ const pct = CODES[String(code).toUpperCase()] ?? 0;</span></pre>
      <div class="crv-btn msd-reveal"><span class="msd-pill accent crv-commit">${I.check}Commit suggestion</span><span class="msd-pill crv-resolve">Resolve conversation</span></div>
    </div>
    <div class="crv-never msd-stagger">
      <span class="msd-pill bad">${I.x}never Approves</span>
      <span class="msd-pill bad">${I.x}never Requests changes</span>
      <span class="msd-pill bad">${I.x}never merges</span>
    </div>
    <div class="crv-gate msd-card msd-reveal">
      <div class="crv-g crv-g1"><span>${I.sparkle}Copilot review</span><span class="msd-pill">doesn’t count as an approval</span></div>
      <div class="crv-g crv-g2"><span>${I.user}Human approval, 1 required</span><span class="crv-hs msd-pill bad">waiting</span></div>
      <div class="crv-g crv-g3"><span>${I.check}Checks and tests</span><span class="msd-pill ok">passing</span></div>
      <div class="crv-merge msd-pill msd-reveal">${I.lock}Merge blocked</div>
    </div>
    <div class="crv-auto msd-card msd-reveal">
      <span class="msd-pill accent">${I.gear}ruleset: request a Copilot review on every new PR</span>
      <span class="msd-pill accent">${I.file}.github/copilot-instructions.md: review rules</span>
    </div>
  </div>`,
  css: `
  @S code, @S pre{ background:none; padding:0; border-radius:0; margin:0; }
  @S .crv{ position:relative; height:100%; display:flex; flex-direction:column; gap:14px; }
  @S .crv-pr, @S .crv-cm, @S .crv-gate, @S .crv-auto{ padding:16px 22px; display:flex; flex-direction:column; gap:10px; }
  @S .crv-t, @S .crv-ch{ display:flex; align-items:center; gap:12px; color:#fff; font-size:23px; flex-wrap:wrap; }
  @S .crv-t svg, @S .crv-ch svg{ width:28px; height:28px; color:var(--x-a1); flex-shrink:0; }
  @S .crv-t .msd-pill, @S .crv-ch .msd-pill{ margin-left:auto; font-size:16px; padding:5px 12px; }
  @S .crv-rv{ display:flex; align-items:center; gap:14px; }
  @S .crv-rv .msd-label{ font-size:18px; }
  @S .crv-rv .msd-pill, @S .crv-btn .msd-pill, @S .crv-never .msd-pill, @S .crv-gate .msd-pill, @S .crv-auto .msd-pill{ font-size:18px; padding:6px 14px; }
  @S .crv-rv svg, @S .crv-never svg, @S .crv-gate svg, @S .crv-auto svg, @S .crv-btn svg{ width:22px; height:22px; }
  @S .crv-why{ color:var(--x-text); font-size:21px; font-weight:600; line-height:1.4; }
  @S .crv-sug{ font-size:19px; line-height:1.55; padding:10px 14px; border-radius:12px; background:#1e1e1e; overflow:hidden; white-space:pre-wrap; word-break:break-all; }
  @S .crv-old{ color:#ff7b72; } @S .crv-new{ color:#7ee787; }
  @S .crv-btn{ display:flex; flex-wrap:wrap; gap:10px; }
  @S .crv-cm .crv-done{ opacity:.5; }
  @S .crv-never{ display:flex; flex-wrap:wrap; gap:10px; }
  @S .crv-g{ display:flex; justify-content:space-between; align-items:center; gap:12px; padding:8px 0; border-top:1px solid var(--x-line); color:var(--x-text); font-size:21px; font-weight:600; }
  @S .crv-g > span:first-child{ display:inline-flex; align-items:center; gap:10px; }
  @S .crv-g svg{ color:var(--x-a1); }
  @S .crv-merge{ align-self:flex-start; }
  @S .crv-merge.ok{ border-color:rgb(63 185 80 / .6); color:var(--x-ok); }
  @S .crv-auto{ flex-direction:row; flex-wrap:wrap; }
  @S .crv-m5 .crv-pr{ display:none; }
  @S .crv-m6 .crv-cm{ display:none; }
  @P .crv{ gap:16px; }
  @P .crv-g{ font-size:22px; }
  `,
  stages: [
    {
      title: 'Ask Copilot to review',
      key: 'Copilot',
      desc: 'On pull request #52, open Reviewers and pick Copilot. Or let a ruleset do it later.',
      status: 'contoso-shop · PR #52 · Reviewers',
      say: "Pull request fifty-two adds a FREE discount code, and your senior developer is busy. So you open Reviewers and pick Copilot.",
      run: (m) => {
        m.show('.crv-pr', 0, true);
        m.after(400, () => { m.show('.crv-me', 0, true); m.sfx.pop(); });
      },
    },
    {
      title: 'It reads the diff, then comments',
      key: 'comments',
      desc: 'Copilot reads the changed files and your instruction files, then leaves a Comment review with a suggested change.',
      status: 'Copilot review · 1 comment',
      thinking: true,
      say: "A few minutes later, Copilot has read the diff and your instruction files. It leaves a review: two files looked at, one comment, and a suggested change.",
      run: (m) => {
        m.show('.crv-me', 0, true);
        m.show('.crv-cm', 0, true);
        m.after(400, () => m.show('.crv-why', 0, true));
        m.after(900, () => m.show('.crv-sug', 0, true));
      },
    },
    {
      title: 'You decide on each comment',
      key: 'You decide',
      desc: 'Commit the suggestion, or reply and resolve the conversation if it doesn’t fit.',
      status: 'author · commit or resolve',
      say: "Now it's your call on each comment. Commit the suggestion if it's right, or reply and resolve the conversation if it doesn't fit. Treat it like a colleague's idea.",
      run: (m) => {
        m.show('.crv-why', 0, true);
        m.show('.crv-sug', 0, true);
        m.show('.crv-btn', 0, true);
        m.after(500, () => { m.punch('.crv-commit'); m.sfx.tick(); });
      },
    },
    {
      title: 'Comments only, never a verdict',
      key: 'never a verdict',
      desc: 'Copilot always submits a Comment review. It never approves, never requests changes and never merges.',
      status: 'review type · Comment',
      say: "Here's the part people get wrong. Copilot always leaves a Comment review. It never approves, it never requests changes, and it never merges.",
      run: (m) => {
        m.show('.crv-why', 0, true); m.show('.crv-sug', 0, true); m.show('.crv-btn', 0, true);
        m.show('.crv-never > *', 220);
      },
    },
    {
      title: 'A human approval is still required',
      key: 'human approval',
      desc: 'Copilot’s review doesn’t count toward required approvals. Branch rules and checks still apply.',
      status: 'merge gate · 1 human approval',
      say: "Its review doesn't count toward required approvals. If the branch needs one approval, a person still has to give it, and the checks still have to pass.",
      run: (m) => {
        m.show('.crv-never > *', 0, true);
        m.cls('.crv', 'crv-m5');
        m.show('.crv-gate', 0, true);
        m.show('.crv-merge', 0, true);
        m.cls('.crv-merge', 'ok', false);
      },
    },
    {
      title: 'Then a person approves',
      key: 'person approves',
      desc: 'Once your colleague approves and checks pass, the merge button opens.',
      status: 'merge gate · approved',
      say: "Once your colleague approves, and the tests are green, the merge unlocks. She's now reading the design, not hunting for typos.",
      run: (m) => {
        m.show('.crv-never > *', 0, true);
        m.cls('.crv', 'crv-m5');
        m.show('.crv-gate', 0, true);
        m.show('.crv-merge', 0, true);
        m.text('.crv-hs', 'approved');
        m.cls('.crv-hs', 'bad', false);
        m.cls('.crv-hs', 'ok');
        m.cls('.crv-merge', 'ok');
        m.text('.crv-merge', 'Ready to merge');
        m.sfx.chime();
      },
    },
    {
      title: 'Make it automatic',
      key: 'automatic',
      desc: 'A ruleset requests a Copilot review on every new pull request. Review rules go in copilot-instructions.md.',
      status: 'ruleset · instructions',
      say: "To get this on every pull request, add a ruleset that requests a Copilot review. And put your team's review rules in the copilot instructions file, so the comments follow your standards.",
      run: (m) => {
        m.cls('.crv', 'crv-m6');
        m.show('.crv-gate', 0, true);
        m.show('.crv-merge', 0, true);
        m.show('.crv-auto', 0, true);
      },
    },
  ],
  end: {
    title: 'Fast feedback, human gate',
    sub: 'Copilot comments in minutes. A person approves, and the merge rules still apply.',
  },
};

export default spec;
