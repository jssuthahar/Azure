import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const vers = [1, 2, 3, 4, 5];
const map: [string, string][] = [
  ['Answer from our documents', 'File search'],
  ['Calculate or make a chart', 'Code interpreter'],
  ['Latest news or prices', 'Web search'],
  ['Check stock in our system', 'Function calling'],
];

const spec: ExplainerSpec = {
  id: 'foundry-agent-builder-versions',
  lesson: 'build-an-agent-in-foundry',
  title: {
    main: 'Build an agent <em>in the portal.</em>',
    sub: 'Name, model, instructions and tools, then test it and keep every version.',
  },
  summary: 'An animation of building an HR helper agent in the Microsoft Foundry portal. Under Build, Agents, Create agent the team names it hr-helper, picks a deployed model, writes instructions and adds file search with a handbook plus code interpreter. In the agent playground it searches the handbook, calculates the leave days and answers. Each save makes an immutable version, so a worse version can be replaced by going back, and the scenario decides which tool to pick.',
  html: `
  <div class="abf">
    <div class="abf-form msd-card">
      <div class="abf-path msd-mono">Build → Agents → Create agent</div>
      <div class="abf-row"><small>Name</small><b class="msd-mono abf-name"></b></div>
      <div class="abf-row"><small>Model</small><b class="msd-mono abf-model"></b></div>
      <div class="abf-row ins"><small>Instructions</small><b class="abf-ins"></b></div>
      <div class="abf-tools">
        <div class="abf-tool t0"><span>${I.file}</span><b>File search</b><small class="msd-mono">handbook.pdf</small></div>
        <div class="abf-tool t1"><span>${I.code}</span><b>Code interpreter</b><small class="msd-mono">Python sandbox</small></div>
      </div>
    </div>
    <div class="abf-play msd-card">
      <div class="abf-pt"><span>${I.chat}</span><b>Agent playground</b></div>
      <div class="abf-msg u"><span>${I.user}</span><p>How many leave days do I have left? I've taken 7.</p></div>
      <div class="abf-calls">
        <div class="abf-call c0 msd-mono">${I.file}file_search → "24 days a year"</div>
        <div class="abf-call c1 msd-mono">${I.code}code_interpreter → 24 - 7 = 17</div>
      </div>
      <div class="abf-msg a"><span>${I.sparkle}</span><p>You have 17 days left. The handbook gives 24 a year.</p></div>
      <div class="abf-guess"><span>${I.warn}</span>Without tools it would only guess the policy.</div>
    </div>
    <div class="abf-vers">
      <small>Versions</small>
      ${vers.map((v) => `<div class="abf-v v${v}"><b>v${v}</b></div>`).join('')}
      <em class="abf-vn"></em>
    </div>
    <div class="abf-map msd-card msd-reveal">
      ${map.map(([a, b]) => `<div class="abf-m"><span>${a}</span><i>→</i><b>${b}</b></div>`).join('')}
    </div>
  </div>`,
  css: `
  @S .abf{ position:relative; height:100%; display:grid; grid-template-columns:1fr 1.1fr; grid-template-rows:1fr auto; gap:16px 18px; }
  @S .abf-form{ padding:16px; display:flex; flex-direction:column; gap:10px; min-height:0; }
  @S .abf-path{ color:var(--x-a1); font-size:17px; font-weight:800; }
  @S .abf-row{ padding:8px 12px; border-radius:12px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); min-height:52px; }
  @S .abf-row small{ display:block; color:var(--x-dim); font-size:14px; } @S .abf-row b{ display:block; color:var(--x-cyan); font-size:19px; min-height:24px; }
  @S .abf-row .abf-ins{ color:#fff; font-size:18px; line-height:1.35; font-weight:600; }
  @S .abf-tools{ display:flex; gap:10px; }
  @S .abf-tool{ flex:1; display:flex; flex-direction:column; align-items:center; gap:4px; padding:10px 8px; border-radius:14px; border:1.5px dashed var(--x-line); color:var(--x-dim); opacity:.4; transition:all .3s; text-align:center; }
  @S .abf-tool span svg{ width:26px; height:26px; } @S .abf-tool b{ font-size:18px; color:inherit; } @S .abf-tool small{ font-size:14px; }
  @S .abf-tool.on{ opacity:1; border-style:solid; border-color:var(--x-ok); color:var(--x-ok); background:rgb(63 185 80 / .07); }
  @S .abf-play{ padding:16px; display:flex; flex-direction:column; gap:10px; min-height:0; }
  @S .abf-pt{ display:flex; align-items:center; gap:8px; color:var(--x-a1); } @S .abf-pt svg{ width:24px; height:24px; } @S .abf-pt b{ color:#fff; font-size:20px; }
  @S .abf-msg{ display:flex; gap:10px; align-items:flex-start; }
  @S .abf-msg > span{ width:36px; height:36px; flex-shrink:0; border-radius:10px; display:grid; place-items:center; background:rgb(180 140 255 / .16); color:var(--x-you); }
  @S .abf-msg.a > span{ background:rgb(58 160 255 / .14); color:var(--x-a1); } @S .abf-msg span svg{ width:22px; height:22px; }
  @S .abf-msg p{ margin:0; padding:10px 14px; border-radius:14px; font-size:19px; line-height:1.4; color:#fff; background:rgb(255 255 255 / .05); border:1.5px solid var(--x-line); }
  @S .abf-msg.a p{ border-color:var(--x-ok); background:rgb(63 185 80 / .08); }
  @S .abf-msg{ opacity:0; transition:opacity .35s; } @S .abf-msg.on{ opacity:1; }
  @S .abf-calls{ display:flex; flex-direction:column; gap:6px; }
  @S .abf-call{ display:flex; align-items:center; gap:8px; padding:8px 12px; border-radius:10px; font-size:16px; color:var(--x-warn); border:1.5px solid var(--x-warn); background:rgb(240 166 74 / .08); opacity:0; transition:opacity .3s; }
  @S .abf-call svg{ width:20px; height:20px; flex-shrink:0; } @S .abf-call.on{ opacity:1; }
  @S .abf-guess{ display:flex; align-items:center; gap:8px; color:var(--x-bad); font-size:17px; opacity:0; transition:opacity .3s; }
  @S .abf-guess svg{ width:22px; height:22px; } @S .abf-guess.on{ opacity:1; }
  @S .abf-vers{ grid-column:1 / -1; display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  @S .abf-vers small{ color:var(--x-dim); font-size:17px; font-weight:800; }
  @S .abf-v{ padding:6px 16px; border-radius:999px; border:1.5px solid var(--x-line); color:var(--x-dim); font-size:19px; opacity:.25; transition:all .3s; }
  @S .abf-v.on{ opacity:1; color:var(--x-text); border-color:var(--x-a1); }
  @S .abf-v.bad{ border-color:var(--x-bad); color:var(--x-bad); } @S .abf-v.good{ border-color:var(--x-ok); color:var(--x-ok); box-shadow:0 0 22px rgb(63 185 80 / .3); }
  @S .abf-vn{ font-style:normal; color:var(--x-cyan); font-size:17px; }
  @S .abf-map{ position:absolute; inset:auto 0 0 0; z-index:7; padding:16px; display:flex; flex-direction:column; gap:8px; background:rgb(14 20 32 / .97); border:1.5px solid rgb(58 160 255 / .5); }
  @S .abf-m{ display:flex; align-items:center; gap:10px; font-size:19px; color:var(--x-text); } @S .abf-m i{ color:var(--x-dim); font-style:normal; } @S .abf-m b{ color:var(--x-cyan); margin-left:auto; }
  @P .abf{ grid-template-columns:1fr; grid-template-rows:auto auto auto; align-content:start; gap:12px; }
  @P .abf-form{ padding:12px; gap:8px; } @P .abf-row{ min-height:46px; } @P .abf-msg p{ font-size:17px; padding:8px 12px; } @P .abf-m{ font-size:16px; }
  `,
  stages: [
    {
      title: 'A plain chat model guesses',
      key: 'guesses',
      desc: 'It has never seen your HR handbook, so it can only guess the policy.',
      status: 'chat model · no handbook · guessing',
      say: "Ask a plain chat model how many leave days you have left, and it guesses. It has never seen your company's HR handbook. An agent can open the handbook and do the sum first.",
      run: (m) => {
        m.cls('.abf-msg.u', 'on');
        m.after(500, () => m.cls('.abf-guess', 'on'));
      },
    },
    {
      title: 'Create the agent in the portal',
      key: 'Create',
      desc: 'Build, then Agents, then Create agent. Give it a name like hr-helper.',
      status: 'build · agents · create agent',
      say: 'In the Foundry portal, go to Build, then Agents, then Create agent. First give it a name. Letters, numbers and hyphens work, so hr-helper is fine. Your code will use that name later.',
      run: (m) => {
        m.cls('.abf-guess', 'on', false); m.cls('.abf-msg.u', 'on', false);
        m.type('.abf-name', 'hr-helper', 45);
      },
    },
    {
      title: 'Pick a model, write instructions',
      key: 'instructions',
      desc: 'The model is a deployment you already made. The instructions are the agent’s system prompt.',
      status: 'model · gpt-4.1-mini · instructions set',
      say: "Next it picks a model deployment, gpt-4.1-mini here. Then come the instructions, which are the agent's system prompt. Say who it is, use the handbook for policy questions, and what to do when the answer isn't there.",
      run: (m) => {
        m.text('.abf-name', 'hr-helper');
        m.type('.abf-model', 'gpt-4.1-mini', 35);
        m.after(700, () => m.type('.abf-ins', 'Use the handbook for policy questions. If it isn’t there, say so.', 22));
      },
    },
    {
      title: 'Add tools and knowledge',
      key: 'tools',
      desc: 'File search reads the uploaded handbook. Code interpreter runs Python for the maths.',
      status: 'tools · file search + code interpreter',
      say: "Then the tools. File search lets it read the uploaded handbook, and code interpreter lets it run Python for the maths. That's the backpack the agent can reach into.",
      run: (m) => {
        m.text('.abf-name', 'hr-helper'); m.text('.abf-model', 'gpt-4.1-mini');
        m.text('.abf-ins', 'Use the handbook for policy questions. If it isn’t there, say so.');
        m.cls('.abf-tool.t0', 'on'); m.sfx.blip(2);
        m.after(600, () => { m.cls('.abf-tool.t1', 'on'); m.sfx.blip(4); });
      },
    },
    {
      title: 'Test it in the agent playground',
      key: 'agent playground',
      desc: 'The playground shows which tools it called, so you can see how it reached the answer.',
      status: 'playground · file search → code interpreter → answer',
      say: "Now save, and test in the agent playground. It searches the handbook and finds 24 days a year. Then code interpreter works out 24 minus 7. The answer is 17 days, and you can see every tool it used.",
      run: (m) => {
        m.cls('.abf-tool', 'on');
        m.cls('.abf-guess', 'on', false);
        m.cls('.abf-msg.u', 'on');
        m.after(600, () => { m.cls('.abf-call.c0', 'on'); m.sfx.data(2); });
        m.after(1700, () => { m.cls('.abf-call.c1', 'on'); m.sfx.data(4); });
        m.after(2800, () => { m.cls('.abf-msg.a', 'on'); m.sfx.chime(); });
      },
    },
    {
      title: 'Every save is a version',
      key: 'version',
      desc: 'A version is immutable. If version 5 is worse, go back to version 4.',
      status: 'versions · v5 worse → back to v4',
      say: "Every save creates a new version of the agent, and a version never changes after that. So when version 5 starts answering worse, you simply go back to version 4.",
      run: (m) => {
        m.cls('.abf-tool', 'on');
        m.cls('.abf-msg', 'on'); m.cls('.abf-call', 'on');
        m.cls('.abf-v', 'on', false); m.cls('.abf-v', 'bad', false); m.cls('.abf-v', 'good', false);
        [1, 2, 3, 4, 5].forEach((v, i) => m.after(i * 350, () => { m.cls('.abf-v.v' + v, 'on'); m.sfx.blip(i); }));
        m.after(2100, () => { m.cls('.abf-v.v5', 'bad'); m.text('.abf-vn', 'v5 answers worse'); });
        m.after(3300, () => { m.cls('.abf-v.v4', 'good'); m.text('.abf-vn', 'use v4'); m.sfx.lock(); });
      },
    },
    {
      title: 'Spot the tool in the scenario',
      key: 'tool',
      desc: 'Documents point to file search, maths to code interpreter, news to web search, your systems to function calling.',
      status: 'exam · scenario → tool',
      say: "On the exam, the scenario hides the tool. Answers from your documents means file search. Calculations and charts mean code interpreter. Fresh news means web search. And your own systems mean function calling.",
      run: (m) => {
        m.cls('.abf-tool', 'on');
        m.cls('.abf-msg', 'on'); m.cls('.abf-call', 'on');
        m.cls('.abf-v', 'on', false); m.cls('.abf-v', 'bad', false); m.cls('.abf-v', 'good', false);
        m.text('.abf-vn', '');
        m.show('.abf-map', 0);
        m.after(600, () => m.sfx.resolve());
      },
    },
  ],
  end: {
    title: 'Model, instructions, tools, versions',
    sub: 'Build it in the portal, test in the playground, roll back if a version gets worse.',
  },
};

export default spec;
