import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

/** Light up one surface row, dim the rest. */
const hot = (m: XApi, n: number) => [1, 2, 3, 4, 5].forEach((i) => m.cls(`.iam-r${i}`, 'hot', i === n));

const rows: [number, string, string, string, string][] = [
  [1, I.sparkle, 'Inline suggestion', 'Tab', 'ghost text at the cursor'],
  [2, I.code, 'Inline chat', 'Ctrl+I', 'changes the selection in place'],
  [3, I.chat, 'Ask', 'Ctrl+Alt+I', 'answers, never edits'],
  [4, I.file, 'Edit', 'Ctrl+Alt+I', 'changes the files you pick'],
  [5, I.bolt, 'Agent', 'Ctrl+Alt+I', 'does the whole task'],
];

const row = ([n, ic, name, key]: [number, string, string, string, string]) =>
  `<div class="iam-r iam-r${n} msd-card msd-reveal">
    <span class="iam-ic">${ic}</span>
    <div class="iam-tx"><div class="iam-nm"><b>${name}</b><span class="msd-chip">${key}</span></div><p class="iam-res msd-mono"></p></div>
  </div>`;

const spec: ExplainerSpec = {
  id: 'copilot-inline-chat-ask-edit-agent',
  lesson: 'inline-suggestions-chat-and-modes',
  title: {
    main: 'One request, <em>five ways to ask</em>',
    sub: 'Ghost text, inline chat, Ask, Edit and Agent handle the same request with a different amount of control.',
  },
  summary:
    'An animation of the ways to trigger GitHub Copilot in VS Code, using one request: add a FREE code that gives 100 percent off, with tests. An inline suggestion shows ghost text that Tab accepts. Inline chat with Ctrl+I changes the selected code in place with Accept or Discard. Ask mode in the Chat view explains and shows code without editing files. Edit mode changes the files the developer chose and lets them Keep or Undo each diff. Agent mode finds the files, asks before running npm test, reads the result and iterates. The video ends by matching each need to a surface.',
  html: `
  <div class="iam">
    <div class="iam-req msd-card msd-reveal"><span class="iam-av">${I.user}</span><span class="iam-rt msd-mono">Add a FREE code: 100% off, with tests.</span></div>
    <div class="iam-rows">${rows.map(row).join('')}</div>
    <div class="iam-pick msd-card accent msd-reveal">
      <div class="iam-pk msd-stagger">
        <span class="msd-pill">understand it: Ask</span>
        <span class="msd-pill">files I chose: Edit</span>
        <span class="msd-pill">whole task: Agent</span>
      </div>
    </div>
  </div>`,
  css: `
  @S .iam{ height:100%; display:flex; flex-direction:column; gap:12px; }
  @S .iam-req{ display:flex; align-items:center; gap:14px; padding:12px 18px; }
  @S .iam-av{ width:46px; height:46px; border-radius:12px; display:grid; place-items:center; background:rgb(180 140 255 / .16); color:var(--x-you); flex-shrink:0; }
  @S .iam-av svg{ width:26px; height:26px; }
  @S .iam-rt{ color:#fff; font-size:23px; }
  @S .iam-rows{ display:flex; flex-direction:column; gap:10px; flex:1; min-height:0; }
  @S .iam-r{ display:flex; align-items:center; gap:14px; padding:10px 18px; flex:1; min-height:0; transition:border-color .3s, box-shadow .3s, opacity .3s; }
  @S .iam-r.hot{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1), 0 0 34px rgb(58 160 255 / .3); }
  @S .iam-ic{ width:50px; height:50px; border-radius:14px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; }
  @S .iam-ic svg{ width:28px; height:28px; }
  @S .iam-tx{ min-width:0; flex:1; }
  @S .iam-nm{ display:flex; align-items:center; gap:12px; color:#fff; font-size:23px; }
  @S .iam-nm .msd-chip{ font-size:17px; padding:3px 11px; }
  @S .iam-res{ margin:2px 0 0; font-size:18px; color:var(--x-dim); min-height:26px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  @S .iam-r.hot .iam-res{ color:var(--x-cyan); }
  @S .iam-pick{ padding:12px 16px; }
  @S .iam-pk{ display:flex; flex-wrap:wrap; gap:8px; }
  @S .iam-pk .msd-pill{ font-size:18px; padding:6px 14px; }
  @P .iam{ gap:16px; }
  @P .iam-r{ padding:12px 20px; }
  @P .iam-res{ white-space:normal; font-size:19px; min-height:52px; }
  `,
  stages: [
    {
      title: 'One request, five ways to ask',
      key: 'five ways',
      desc: 'Copilot can hand you a line, change a selection, answer, edit files or take the whole task. You choose how much control to give.',
      status: 'request · add a FREE code',
      say: "Say you want a free discount code that gives a hundred percent off, with tests. Copilot can help in five ways, and the difference is how much control you hand over.",
      run: (m) => {
        m.show('.iam-req', 0, true);
        m.after(250, () => m.show('.iam-r', 160));
      },
    },
    {
      title: 'Ghost text, Tab to keep',
      key: 'Ghost text',
      desc: 'Pause while typing and grey text appears. Nothing enters the file until you accept it.',
      status: 'inline suggestion · ghost text',
      say: "Type the function start and pause, and grey ghost text appears. Tab takes it all, Control and right arrow takes one word, Escape throws it away. Nothing is in your file until you accept.",
      run: (m) => {
        m.show('.iam-req', 0, true); m.show('.iam-r', 0, true);
        hot(m, 1);
        m.text('.iam-r1 .iam-res', "const pct = CODES[code] ?? 0;  (grey until Tab)");
      },
    },
    {
      title: 'Inline chat for a small change',
      key: 'Inline chat',
      desc: 'Select code, press Ctrl+I, say what you want. The change shows as a diff in place: Accept or Discard.',
      status: 'Ctrl+I · diff in place',
      say: "Select some code, press Control I, and say what you want. Copilot shows the change right there as a diff. Accept keeps it, Discard throws it away. Good for small, local edits.",
      run: (m) => {
        m.show('.iam-req', 0, true); m.show('.iam-r', 0, true);
        hot(m, 2);
        m.text('.iam-r1 .iam-res', 'const pct = CODES[code] ?? 0;');
        m.text('.iam-r2 .iam-res', 'diff in place · Accept / Discard');
      },
    },
    {
      title: 'Ask explains, nothing changes',
      key: 'Ask',
      desc: 'In the Chat view, Ask answers and shows code blocks. It doesn’t edit your files on its own.',
      status: 'Chat view · Ask',
      say: "In the Chat view, Ask mode explains how you'd add the code and shows blocks you can copy. It doesn't edit your files, so there's nothing to undo. Perfect for understanding code.",
      run: (m) => {
        m.show('.iam-req', 0, true); m.show('.iam-r', 0, true);
        hot(m, 3);
        m.text('.iam-r1 .iam-res', 'const pct = CODES[code] ?? 0;');
        m.text('.iam-r2 .iam-res', 'diff in place · Accept / Discard');
        m.text('.iam-r3 .iam-res', 'explains and shows code · 0 files changed');
      },
    },
    {
      title: 'Edit changes the files you pick',
      key: 'Edit',
      desc: 'Add discount.js and the test file. Copilot changes both, and you Keep or Undo each diff.',
      status: 'Chat view · Edit · 2 files',
      say: "Edit mode changes the files you added. Here that's discount dot js and the test file. You tick Keep or Undo on each diff. It touches only what you pointed at.",
      run: (m) => {
        m.show('.iam-req', 0, true); m.show('.iam-r', 0, true);
        hot(m, 4);
        m.text('.iam-r1 .iam-res', 'const pct = CODES[code] ?? 0;');
        m.text('.iam-r2 .iam-res', 'diff in place · Accept / Discard');
        m.text('.iam-r3 .iam-res', 'explains and shows code · 0 files changed');
        m.text('.iam-r4 .iam-res', 'discount.js + discount.test.js · Keep / Undo');
      },
    },
    {
      title: 'Agent takes the whole task',
      key: 'Agent',
      desc: 'It finds the files, edits them, asks before running npm test, reads the result and fixes failures.',
      status: 'Chat view · Agent · asks first',
      say: "Agent mode takes the whole task. It finds the files, edits them, and asks before it runs npm test. Then it reads the output and fixes a failure. Allow once is the safer choice for that prompt.",
      run: (m) => {
        m.show('.iam-req', 0, true); m.show('.iam-r', 0, true);
        hot(m, 5);
        m.text('.iam-r1 .iam-res', 'const pct = CODES[code] ?? 0;');
        m.text('.iam-r2 .iam-res', 'diff in place · Accept / Discard');
        m.text('.iam-r3 .iam-res', 'explains and shows code · 0 files changed');
        m.text('.iam-r4 .iam-res', 'discount.js + discount.test.js · Keep / Undo');
        m.text('.iam-r5 .iam-res', 'edits, asks to run npm test, fixes, reports');
        m.sfx.lock();
      },
    },
    {
      title: 'Pick the control you want',
      key: 'control',
      desc: 'Understand something: Ask. Planned change in known files: Edit. A whole task with tests: Agent.',
      status: 'choose · by how much control',
      say: "So match the surface to the job. Ask to understand. Edit when you know which files change. Agent for a whole task. Using Agent for a quick question can start changing files.",
      run: (m) => {
        m.show('.iam-req', 0, true); m.show('.iam-r', 0, true);
        [1, 2, 3, 4, 5].forEach((i) => m.cls(`.iam-r${i}`, 'hot', false));
        m.text('.iam-r1 .iam-res', 'const pct = CODES[code] ?? 0;');
        m.text('.iam-r2 .iam-res', 'diff in place · Accept / Discard');
        m.text('.iam-r3 .iam-res', 'explains and shows code · 0 files changed');
        m.text('.iam-r4 .iam-res', 'discount.js + discount.test.js · Keep / Undo');
        m.text('.iam-r5 .iam-res', 'edits, asks to run npm test, fixes, reports');
        m.show('.iam-pick', 0, true);
        m.after(300, () => m.show('.iam-pk > *', 220));
      },
    },
  ],
  end: {
    title: 'More control, or less',
    sub: 'Ask answers, Edit changes the files you choose, Agent does the task. You decide.',
  },
};

export default spec;
