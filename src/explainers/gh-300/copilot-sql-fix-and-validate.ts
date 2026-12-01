import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

/** Code version shown in the editor: v0 original, v1 parameterised, v2 batched. */
const ver = (m: XApi, n: number) => [0, 1, 2].forEach((i) => m.cls('.sqf', `v${i}`, i === n));
/** Show one lower panel, hide the rest. */
const panel = (m: XApi, n: number) => [1, 2, 3, 4, 5, 6, 7].forEach((i) => (i === n ? m.show(`.sqf-p${i}`, 0, true) : m.hide(`.sqf-p${i}`)));

const spec: ExplainerSpec = {
  id: 'copilot-sql-fix-and-validate',
  lesson: 'security-and-performance-fixes',
  title: {
    main: 'Ask for the fix, <em>then prove it</em>',
    sub: 'Copilot spots an injectable query and an N+1 loop. Tests, code scanning and a reviewer decide whether the fix ships.',
  },
  summary:
    'An animation of fixing security and performance problems with GitHub Copilot Chat in the contoso-shop repo. The function findOrders builds SQL by joining a string, so a name like quote OR quote 1 equals quote 1 returns every order, and it runs once per customer, 200 queries for 200 customers. The developer asks Copilot to review it for injection and explains that it runs in a loop. Copilot suggests a parameterised query that selects only the needed columns, then one query with ANY. Post-processing filters check some insecure patterns but do not make code secure. The developer adds a test that fails on the old code and passes on the new, then code scanning, dependency checks and a human review run on the pull request.',
  html: `
  <div class="sqf v0">
    <div class="sqf-ed msd-editor msd-reveal">
      <div class="ed-bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span class="sqf-file msd-mono">src/orders.js</span><span class="sqf-flag msd-pill msd-reveal"><span class="sqf-ft"></span></span></div>
      <div class="body">
        <div class="sqf-v sqf-v0">
          <div class="sqf-l"><span class="kw">export async function</span> <span class="fn">findOrders</span>(db, customer) {</div>
          <div class="sqf-l">&nbsp;&nbsp;<span class="kw">return</span> db.<span class="fn">query</span>(</div>
          <div class="sqf-l sqf-bad">&nbsp;&nbsp;&nbsp;&nbsp;<span class="st">\`SELECT * FROM orders WHERE customer = '\${customer}'\`</span>);</div>
          <div class="sqf-l">}</div>
        </div>
        <div class="sqf-v sqf-v1">
          <div class="sqf-l"><span class="kw">export async function</span> <span class="fn">findOrders</span>(db, customer) {</div>
          <div class="sqf-l">&nbsp;&nbsp;<span class="kw">return</span> db.<span class="fn">query</span>(</div>
          <div class="sqf-l sqf-good">&nbsp;&nbsp;&nbsp;&nbsp;<span class="st">'SELECT id, total FROM orders WHERE customer = $1'</span>,</div>
          <div class="sqf-l sqf-good">&nbsp;&nbsp;&nbsp;&nbsp;[customer]);</div>
          <div class="sqf-l">}</div>
        </div>
        <div class="sqf-v sqf-v2">
          <div class="sqf-l"><span class="kw">export async function</span> <span class="fn">findOrders</span>(db, customers) {</div>
          <div class="sqf-l">&nbsp;&nbsp;<span class="kw">return</span> db.<span class="fn">query</span>(</div>
          <div class="sqf-l sqf-good">&nbsp;&nbsp;&nbsp;&nbsp;<span class="st">'SELECT id, total FROM orders WHERE customer = ANY($1)'</span>,</div>
          <div class="sqf-l sqf-good">&nbsp;&nbsp;&nbsp;&nbsp;[customers]);</div>
          <div class="sqf-l">}</div>
        </div>
      </div>
    </div>
    <div class="sqf-slot">
      <div class="sqf-p sqf-p1 msd-card msd-reveal">
        <div class="msd-label">Two problems on one page</div>
        <div class="sqf-rl msd-stagger">
          <div class="sqf-rr"><code class="msd-mono">' OR '1'='1</code><span class="msd-pill bad">every order returned</span></div>
          <div class="sqf-rr"><span>200 customers in a loop</span><span class="msd-pill bad">200 queries</span></div>
        </div>
      </div>
      <div class="sqf-p sqf-p2 msd-card msd-reveal">
        <div class="sqf-m sqf-you"><span class="sqf-av">${I.user}</span><p>Review this for security issues, especially injection. It runs once per customer in a loop of a few hundred.</p></div>
        <div class="sqf-m sqf-cp msd-reveal"><span class="sqf-av sqf-avc">${I.sparkle}</span><p>Two problems: the SQL is built from a string, and it runs one query per customer.</p></div>
      </div>
      <div class="sqf-p sqf-p3 msd-card msd-reveal">
        <div class="msd-label">Copilot's first fix</div>
        <div class="sqf-rl msd-stagger">
          <div class="sqf-rr"><span>value goes in as a parameter</span><span class="msd-pill ok">can't change the SQL</span></div>
          <div class="sqf-rr"><span>SELECT * becomes id, total</span><span class="msd-pill ok">only what the page needs</span></div>
        </div>
      </div>
      <div class="sqf-p sqf-p4 msd-card msd-reveal">
        <div class="msd-label">N+1 queries</div>
        <div class="sqf-big"><span class="msd-num sqf-qn">200</span><span>queries per page load</span></div>
        <span class="msd-pill ok sqf-one">one query with ANY</span>
      </div>
      <div class="sqf-p sqf-p5 msd-card msd-reveal">
        <div class="msd-label">What the filters do</div>
        <div class="sqf-rl msd-stagger">
          <div class="sqf-rr"><span>post-processing checks common insecure patterns</span><span class="msd-pill ok">helps</span></div>
          <div class="sqf-rr"><span>public code can be insecure or out of date</span><span class="msd-pill bad">not a guarantee</span></div>
        </div>
      </div>
      <div class="sqf-p sqf-p6 msd-card msd-reveal">
        <div class="msd-label">Regression test · quote OR quote 1 equals 1</div>
        <div class="sqf-rl msd-stagger">
          <div class="sqf-rr"><span>on the old code</span><span class="msd-pill bad">${I.x}fails</span></div>
          <div class="sqf-rr"><span>on the new code</span><span class="msd-pill ok">${I.check}passes</span></div>
          <div class="sqf-rr"><span>normal customers, same rows</span><span class="msd-pill ok">${I.check}passes</span></div>
        </div>
      </div>
      <div class="sqf-p sqf-p7 msd-card accent msd-reveal">
        <div class="msd-label">Pull request</div>
        <div class="sqf-ch msd-stagger">
          <span class="msd-pill ok">${I.search}CodeQL scan</span><span class="msd-pill ok">${I.layers}dependency check</span><span class="msd-pill ok">${I.eye}teammate approves</span>
        </div>
      </div>
    </div>
  </div>`,
  css: `
  @S code{ background:none; padding:0; border-radius:0; }
  @S .sqf{ height:100%; display:flex; flex-direction:column; gap:16px; }
  @S .sqf-file{ margin-left:12px; color:#9aa4b4; font-size:18px; }
  @S .sqf-flag{ margin-left:auto; font-size:16px; padding:3px 12px; }
  @S .sqf-flag.bad{ color:var(--x-bad); } @S .sqf-flag.ok{ color:var(--x-ok); }
  @S .sqf-ed .body{ font-size:19px; line-height:1.6; padding:12px 18px; min-height:196px; }
  @S .sqf-v{ display:none; }
  @S .sqf.v0 .sqf-v0, @S .sqf.v1 .sqf-v1, @S .sqf.v2 .sqf-v2{ display:block; }
  @S .sqf-l{ white-space:nowrap; border-radius:6px; padding:0 6px; }
  @S .sqf-bad{ background:rgb(244 74 106 / .2); }
  @S .sqf-good{ background:rgb(63 185 80 / .18); }
  @S .sqf-slot{ position:relative; flex:1; min-height:330px; }
  @S .sqf-p{ position:absolute; inset:0; padding:18px 22px; display:flex; flex-direction:column; gap:14px; }
  @S .sqf-rl{ display:flex; flex-direction:column; gap:10px; }
  @S .sqf-rr{ display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 16px; border-radius:12px; border:1.5px solid var(--x-line); color:var(--x-text); font-size:20px; }
  @S .sqf-rr code{ color:#fff; font-size:21px; }
  @S .sqf-rr .msd-pill{ font-size:17px; padding:4px 12px; white-space:nowrap; }
  @S .sqf-rr .msd-pill svg{ width:20px; height:20px; }
  @S .sqf-m{ display:flex; gap:12px; align-items:flex-start; padding:12px 14px; border-radius:14px; border:1.5px solid var(--x-line); }
  @S .sqf-m p{ margin:0; color:var(--x-text); font-size:20px; line-height:1.4; }
  @S .sqf-cp{ border-color:rgb(34 211 238 / .45); }
  @S .sqf-av{ width:42px; height:42px; border-radius:12px; display:grid; place-items:center; background:rgb(180 140 255 / .16); color:var(--x-you); flex-shrink:0; }
  @S .sqf-avc{ background:rgb(34 211 238 / .14); color:var(--x-cyan); }
  @S .sqf-av svg{ width:24px; height:24px; }
  @S .sqf-big{ display:flex; align-items:baseline; gap:16px; color:var(--x-text); font-size:24px; }
  @S .sqf-big .msd-num{ font-size:72px; color:var(--x-bad); }
  @S .sqf-one{ align-self:flex-start; font-size:20px; }
  @S .sqf-ch{ display:flex; flex-wrap:wrap; gap:10px; }
  @S .sqf-ch .msd-pill{ font-size:19px; padding:8px 16px; }
  @S .sqf-ch .msd-pill svg{ width:22px; height:22px; }
  @P .sqf{ gap:20px; }
  @P .sqf-ed .body{ font-size:19px; min-height:210px; }
  @P .sqf-slot{ min-height:420px; }
  @P .sqf-rr{ font-size:21px; }
  `,
  stages: [
    {
      title: 'Two problems in one function',
      key: 'Two problems',
      desc: 'The query is built by joining a string, and it runs once per customer in a loop.',
      status: 'src/orders.js · findOrders',
      say: "Here's findOrders. The customer name goes straight into the SQL, so a name like quote, OR, quote one equals quote one returns every order. And the page calls it once per customer, so two hundred customers means two hundred queries.",
      run: (m) => {
        ver(m, 0);
        m.show('.sqf-ed', 0, true);
        m.show('.sqf-flag', 0, true);
        m.text('.sqf-ft', 'injectable');
        m.cls('.sqf-flag', 'bad'); m.cls('.sqf-flag', 'ok', false);
        panel(m, 1);
        m.after(250, () => m.show('.sqf-p1 .msd-stagger > *', 260));
      },
    },
    {
      title: 'Ask with the risk and the context',
      key: 'risk and the context',
      desc: 'Name the risk and say how the code runs. Vague prompts get vague answers.',
      status: 'Copilot Chat · review',
      thinking: true,
      say: "Select it and ask Copilot to review it for injection. Say how it runs too, once per customer in a loop of a few hundred. That detail is what lets it spot the second problem.",
      run: (m) => {
        ver(m, 0);
        m.show('.sqf-ed', 0, true);
        m.show('.sqf-flag', 0, true);
        m.text('.sqf-ft', 'injectable');
        panel(m, 2);
        m.show('.sqf-you', 0, true);
        m.after(700, () => m.show('.sqf-cp', 0));
      },
    },
    {
      title: 'Parameters, and fewer columns',
      key: 'Parameters',
      desc: 'The value travels as a parameter, so it can’t change the SQL. The query also selects only what the page needs.',
      status: 'suggested fix · parameterised',
      say: "Copilot's first fix passes the name as a parameter, so it can't change the SQL. It also selects just the columns the page needs, instead of star.",
      run: (m) => {
        ver(m, 1);
        m.show('.sqf-ed', 0, true);
        m.show('.sqf-flag', 0, true);
        m.text('.sqf-ft', 'parameterised');
        m.cls('.sqf-flag', 'ok'); m.cls('.sqf-flag', 'bad', false);
        panel(m, 3);
        m.after(250, () => m.show('.sqf-p3 .msd-stagger > *', 260));
      },
    },
    {
      title: 'One query instead of two hundred',
      key: 'One query',
      desc: 'An N+1 loop becomes a single query with ANY($1).',
      status: 'performance · N+1 removed',
      say: "Then the loop. Instead of one query per customer, a single query with ANY takes the whole list. Two hundred round trips become one.",
      run: (m) => {
        ver(m, 2);
        m.show('.sqf-ed', 0, true);
        m.show('.sqf-flag', 0, true);
        m.text('.sqf-ft', 'one query');
        m.cls('.sqf-flag', 'ok'); m.cls('.sqf-flag', 'bad', false);
        panel(m, 4);
        m.text('.sqf-qn', '200');
        m.hide('.sqf-one');
        m.count('.sqf-qn', 1, 900);
        m.after(1000, () => m.show('.sqf-one', 0));
      },
    },
    {
      title: 'Filters help, they don’t guarantee',
      key: 'don’t guarantee',
      desc: 'Post-processing checks some insecure patterns. The model still predicts likely code, and public code isn’t always safe.',
      status: 'limits · not a security check',
      say: "A word on filters. Copilot's post-processing catches some insecure patterns, like hard-coded credentials. That helps, but it doesn't make a suggestion secure. So the fix still needs checking.",
      run: (m) => {
        ver(m, 2);
        m.show('.sqf-ed', 0, true);
        m.show('.sqf-flag', 0, true);
        m.text('.sqf-ft', 'unchecked');
        m.cls('.sqf-flag', 'ok', false);
        panel(m, 5);
        m.after(250, () => m.show('.sqf-p5 .msd-stagger > *', 260));
      },
    },
    {
      title: 'A test that fails first',
      key: 'fails first',
      desc: 'Write a test that fails on the old code and passes on the new, plus one that checks normal customers.',
      status: 'tests · regression',
      say: "So add a test. It sends the injection string, fails on the old code, and passes on the new. Another test checks that normal customers still get the same rows.",
      run: (m) => {
        ver(m, 2);
        m.show('.sqf-ed', 0, true);
        m.show('.sqf-flag', 0, true);
        m.text('.sqf-ft', 'tested');
        m.cls('.sqf-flag', 'ok');
        panel(m, 6);
        m.after(250, () => m.show('.sqf-p6 .msd-stagger > *', 380));
      },
    },
    {
      title: 'Scan, then a person reviews',
      key: 'a person reviews',
      desc: 'Code scanning and dependency checks run on the pull request, and a teammate approves.',
      status: 'pull request · checks and review',
      say: "On the pull request, code scanning and the dependency check run, and a teammate approves. Copilot found the problems fast. Your tests and checks decide whether the fix ships.",
      run: (m) => {
        ver(m, 2);
        m.show('.sqf-ed', 0, true);
        m.show('.sqf-flag', 0, true);
        m.text('.sqf-ft', 'tested');
        m.cls('.sqf-flag', 'ok');
        panel(m, 7);
        m.after(250, () => m.show('.sqf-p7 .msd-stagger > *', 300));
        m.after(1100, () => m.sfx.chime());
      },
    },
  ],
  end: {
    title: 'Copilot drafts, you decide',
    sub: 'Ask with context, test the fix, and let scanning and review confirm it.',
  },
};

export default spec;
