import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'copilot-few-shot-logging',
  lesson: 'zero-shot-and-few-shot-prompting',
  title: {
    main: 'Same ask, <em>better answer</em> with examples',
    sub: 'A failed-payment log line for contoso-shop, asked with no examples and then with two.',
  },
  summary:
    'An animation of zero-shot and few-shot prompting with GitHub Copilot. Asked for a log line for a failed payment on order 1004 with no examples, Copilot writes the most common answer, console.error("Payment failed"). After two example lines in the team format are added, one INFO and one WARN, it writes [ERROR] 2026-11-19 10:04 | payments | Payment failed for order 1004, inferring level, date layout, separators and module name. The video gives tips for good examples, shows that examples in the file work as few-shot context for inline suggestions, and points to custom instructions and prompt files for making the format permanent.',
  html: `
  <div class="zfs">
    <div class="zfs-zero msd-card msd-reveal">
      <div class="zfs-h"><b>Zero-shot</b><span class="msd-pill">instruction only</span></div>
      <div class="zfs-box msd-mono">Write a log line for a failed payment, order 1004.</div>
      <div class="zfs-ans zfs-a1 msd-mono msd-reveal"><span class="zfs-t1"></span></div>
      <span class="zfs-bad msd-pill bad msd-reveal">${I.warn}generic, not our format</span>
    </div>
    <div class="zfs-few msd-card accent msd-reveal">
      <div class="zfs-h"><b>Few-shot</b><span class="msd-pill accent">two examples first</span></div>
      <div class="zfs-ex msd-mono msd-reveal">
        <div>[INFO] 2026-11-19 10:02 | cart | Cart created</div>
        <div>[WARN] 2026-11-19 10:03 | discount | Unknown code NOPE</div>
        <div class="zfs-ask">Now: a failed payment for order 1004.</div>
      </div>
      <div class="zfs-ans zfs-a2 msd-mono msd-reveal"><span class="zfs-t2"></span></div>
      <div class="zfs-inf msd-stagger">
        <span class="msd-chip">level</span><span class="msd-chip">date layout</span><span class="msd-chip">pipe separators</span><span class="msd-chip">module name</span>
      </div>
      <div class="zfs-tips msd-stagger">
        <span class="msd-pill">${I.layers}2 or 3 short examples</span>
        <span class="msd-pill">${I.check}they agree with each other</span>
        <span class="msd-pill">${I.sparkle}show what varies</span>
        <span class="msd-pill bad">${I.lock}fake data only</span>
      </div>
    </div>
    <div class="zfs-ed msd-editor msd-reveal">
      <div class="ed-bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span class="zfs-file msd-mono">src/logger.js</span></div>
      <div class="body">
        <div><span class="cm">// Format: [LEVEL] yyyy-mm-dd hh:mm | module | message</span></div>
        <div><span class="fn">logLine</span>(<span class="st">'INFO'</span>, <span class="st">'cart'</span>, <span class="st">'Cart created'</span>);</div>
        <div><span class="fn">logLine</span>(<span class="st">'WARN'</span>, <span class="st">'discount'</span>, <span class="st">'Unknown code NOPE'</span>);</div>
        <div class="zfs-gh msd-reveal"><span class="fn">logLine</span>(<span class="st">'ERROR'</span>, <span class="st">'payments'</span>, <span class="st">'Payment failed'</span>);</div>
      </div>
    </div>
    <div class="zfs-keep msd-card msd-reveal">
      <span class="msd-pill accent">${I.file}.github/copilot-instructions.md · every chat</span>
      <span class="msd-pill accent">${I.chat}.github/prompts/*.prompt.md · reusable prompt</span>
    </div>
  </div>`,
  css: `
  @S code{ background:none; padding:0; }
  @S .zfs{ position:relative; height:100%; display:flex; flex-direction:column; gap:14px; }
  @S .zfs-zero, @S .zfs-few, @S .zfs-keep{ padding:16px 22px; display:flex; flex-direction:column; gap:10px; }
  @S .zfs-h{ display:flex; align-items:center; gap:12px; } @S .zfs-h b{ color:#fff; font-size:26px; }
  @S .zfs-h .msd-pill{ font-size:16px; padding:5px 12px; }
  @S .zfs-box, @S .zfs-ex, @S .zfs-ans{ padding:10px 14px; border-radius:12px; background:#1e1e1e; color:#d4d4d4; font-size:19px; line-height:1.5; border:1.5px solid #000; }
  @S .zfs-ans{ color:var(--x-cyan); min-height:44px; word-break:break-word; }
  @S .zfs-ask{ color:var(--x-a1); }
  @S .zfs-zero .msd-pill.bad, @S .zfs-tips .msd-pill{ align-self:flex-start; font-size:18px; padding:7px 14px; }
  @S .zfs-zero svg, @S .zfs-tips svg, @S .zfs-keep svg{ width:22px; height:22px; }
  @S .zfs-inf, @S .zfs-tips{ display:flex; flex-wrap:wrap; gap:8px; }
  @S .zfs-inf .msd-chip{ font-size:18px; }
  @S .zfs-ed .body{ font-size:20px; line-height:1.55; padding:14px 20px; }
  @S .zfs-file{ margin-left:12px; color:#9aa4b4; font-size:18px; }
  @S .zfs-gh{ color:#8b949e; font-style:italic; } @S .zfs-gh.zfs-in{ color:#d4d4d4; font-style:normal; }
  @S .zfs-keep{ flex-direction:row; flex-wrap:wrap; gap:10px; } @S .zfs-keep .msd-pill{ font-size:17px; padding:7px 14px; }
  @S .zfs-ed{ display:none; }
  @S .zfs-mode-ed .zfs-ed{ display:block; }
  @S .zfs-mode-ed .zfs-zero, @S .zfs-mode-ed .zfs-few{ display:none; }
  @S .zfs-zoom .zfs-zero{ opacity:.45; }
  @P .zfs{ gap:16px; }
  @P .zfs-box, @P .zfs-ex, @P .zfs-ans{ font-size:21px; }
  `,
  stages: [
    {
      title: 'Ask with no examples',
      key: 'no examples',
      desc: 'A zero-shot prompt is only the task. Copilot leans on its training data and the context it can see.',
      status: 'zero-shot · instruction only',
      say: "You ask Copilot for a log line for a failed payment on order one thousand four. No examples, just the task. That's called zero-shot.",
      run: (m) => {
        m.show('.zfs-zero', 0, true);
      },
    },
    {
      title: 'The popular answer wins',
      key: 'popular answer',
      desc: 'It can’t guess your team’s log format, so it picks the most common one.',
      status: 'zero-shot · generic answer',
      say: "Copilot can't guess your team's format, so it writes the most common answer on the internet, a console error. It works, but your log search can't parse it.",
      run: (m) => {
        m.show('.zfs-a1', 0, true);
        m.type('.zfs-t1', 'console.error("Payment failed")', 30);
        m.after(1100, () => m.show('.zfs-bad', 0, true));
      },
    },
    {
      title: 'Show two examples first',
      key: 'two examples',
      desc: 'A few-shot prompt puts examples before the real request. One INFO and one WARN show what changes.',
      status: 'few-shot · 2 examples',
      say: "Now try few-shot. Before the request, show two real lines from your logs, one info and one warning. Same ask, same model.",
      run: (m) => {
        m.text('.zfs-t1', 'console.error("Payment failed")');
        m.show('.zfs-a1', 0, true); m.show('.zfs-bad', 0, true);
        m.cls('.zfs', 'zfs-zoom');
        m.show('.zfs-few', 0, true);
        m.after(300, () => m.show('.zfs-ex', 0, true));
      },
    },
    {
      title: 'It continues the pattern',
      key: 'continues the pattern',
      desc: 'From two lines it infers the level, the date layout, the separators and the module name.',
      status: 'few-shot · pattern matched',
      thinking: true,
      say: "Now it writes an error line with the same date layout, the same pipes and a payments module, the pattern the examples set. It worked all that out from two lines.",
      run: (m) => {
        m.show('.zfs-a2', 0, true);
        m.type('.zfs-t2', '[ERROR] 2026-11-19 10:04 | payments | Payment failed for order 1004', 22);
        m.after(1900, () => m.show('.zfs-inf > *', 180));
      },
    },
    {
      title: 'Choose examples that teach',
      key: 'examples that teach',
      desc: 'Use two or three short examples that agree with each other and show what varies. Never paste real customer data.',
      status: 'good examples · checklist',
      say: "Pick examples that teach. Two or three short ones, that agree with each other, and show what changes. And use fake data, never real customer details.",
      run: (m) => {
        m.text('.zfs-t2', '[ERROR] 2026-11-19 10:04 | payments | Payment failed for order 1004');
        m.show('.zfs-a2', 0, true);
        m.show('.zfs-inf > *', 0, true);
        m.show('.zfs-tips > *', 220);
      },
    },
    {
      title: 'Examples in your file count too',
      key: 'in your file',
      desc: 'Inline suggestions read the code around the cursor, so two lines you wrote by hand act as few-shot context.',
      status: 'src/logger.js · few-shot in the editor',
      say: "You don't need chat for this. Inline suggestions read the code around your cursor, so two lines you wrote by hand work as examples. Then Tab does the rest, and you still read every line.",
      run: (m) => {
        m.cls('.zfs', 'zfs-zoom', false);
        m.cls('.zfs', 'zfs-mode-ed');
        m.show('.zfs-ed', 0, true);
        m.after(600, () => { m.show('.zfs-gh', 0, true); });
        m.after(1500, () => { m.cls('.zfs-gh', 'zfs-in'); m.sfx.pop(); });
      },
    },
    {
      title: 'Make it permanent',
      key: 'permanent',
      desc: 'A format every chat should follow belongs in custom instructions. A reusable few-shot prompt belongs in a prompt file.',
      status: 'instructions · prompt files',
      say: "If the format should apply to every chat, put it in custom instructions in the repo. A few-shot prompt you reuse belongs in a prompt file, so nobody has to paste examples.",
      run: (m) => {
        m.show('.zfs-gh', 0, true); m.cls('.zfs-gh', 'zfs-in');
        m.show('.zfs-keep', 0, true);
      },
    },
  ],
  end: {
    title: 'Examples did the work',
    sub: 'Same model, same request. Two examples turned a generic answer into your format.',
  },
};

export default spec;
