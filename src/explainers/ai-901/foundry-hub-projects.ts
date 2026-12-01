import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const teams = ['Patient chat', 'Clinical notes', 'Billing'];
const inner = ['Deployments', 'Agents', 'Files', 'Evaluations'];
const shared = [
  ['Billing', I.coin],
  ['Networking', I.net],
  ['Security', I.lock],
  ['Foundry Tools', I.gear],
];

const spec: ExplainerSpec = {
  id: 'foundry-hub-projects',
  lesson: 'what-is-microsoft-foundry',
  title: {
    main: 'One building, <em>many classrooms.</em>',
    sub: 'A Foundry resource holds the shared setup. Projects are where each team works.',
  },
  summary: 'An animation of three hospital teams that each created their own AI services with separate keys. They move into one Foundry resource that holds billing, networking, security and Foundry Tools, with a project per team. Each project holds deployments, agents, files and evaluations, has its own project endpoint, and developers get the Foundry User role with Microsoft Entra ID instead of shared keys.',
  html: `
  <div class="fhp">
    <div class="fhp-teams">
      ${teams.map((t) => `<div class="fhp-team"><span>${I.key}</span><b>${t}</b><small>own key</small></div>`).join('')}
    </div>
    <div class="fhp-res msd-card msd-reveal">
      <div class="fhp-rh"><span>${I.building}</span><b>Foundry resource</b><small class="msd-mono">Northwind Health</small></div>
      <div class="fhp-shared">
        ${shared.map(([n, ic], i) => `<div class="fhp-sh s${i}"><span>${ic}</span><b>${n}</b></div>`).join('')}
      </div>
      <div class="fhp-projs">
        ${teams.map((t, i) => `<div class="fhp-proj p${i}"><div class="fhp-pn"><span>${I.layers}</span><b>${t}</b></div>
          <div class="fhp-in">${inner.map((x) => `<i>${x}</i>`).join('')}</div></div>`).join('')}
      </div>
    </div>
    <div class="fhp-ep msd-mono"></div>
    <div class="fhp-role msd-pill ok msd-reveal">${I.shield}Foundry User on one project · sign in with Entra ID</div>
    <div class="fhp-flow"></div>
  </div>`,
  css: `
  @S .fhp{ position:relative; height:100%; display:flex; flex-direction:column; gap:14px; }
  @S .fhp-teams{ display:flex; gap:12px; justify-content:center; transition:opacity .4s; }
  @S .fhp-team{ flex:1; display:flex; align-items:center; gap:10px; padding:12px 14px; border-radius:14px; border:1.5px dashed var(--x-bad); background:rgb(244 74 106 / .07); }
  @S .fhp-team span{ color:var(--x-bad); } @S .fhp-team span svg{ width:26px; height:26px; }
  @S .fhp-team b{ color:#fff; font-size:21px; } @S .fhp-team small{ color:var(--x-dim); font-size:16px; margin-left:auto; }
  @S .fhp-teams.faded{ opacity:.35; }
  @S .fhp-res{ flex:1; padding:18px; display:flex; flex-direction:column; gap:14px; min-height:0; }
  @S .fhp-rh{ display:flex; align-items:center; gap:12px; }
  @S .fhp-rh span{ color:var(--x-a1); } @S .fhp-rh span svg{ width:32px; height:32px; }
  @S .fhp-rh b{ color:#fff; font-size:26px; } @S .fhp-rh small{ margin-left:auto; color:var(--x-dim); font-size:17px; }
  @S .fhp-shared{ display:flex; gap:10px; flex-wrap:wrap; }
  @S .fhp-sh{ display:flex; align-items:center; gap:8px; padding:8px 14px; border-radius:999px; border:1.5px solid var(--x-line); color:var(--x-dim); opacity:.35; transition:all .3s; }
  @S .fhp-sh svg{ width:22px; height:22px; } @S .fhp-sh b{ font-size:19px; }
  @S .fhp-sh.on{ opacity:1; color:var(--x-cyan); border-color:var(--x-cyan); background:rgb(34 211 238 / .08); }
  @S .fhp-projs{ flex:1; display:grid; grid-template-columns:repeat(3,1fr); gap:12px; min-height:0; }
  @S .fhp-proj{ padding:12px; border-radius:16px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); display:flex; flex-direction:column; gap:10px; opacity:0; transform:translateY(10px); transition:all .4s; }
  @S .fhp-proj.on{ opacity:1; transform:none; }
  @S .fhp-pn{ display:flex; align-items:center; gap:8px; } @S .fhp-pn span{ color:var(--x-a1); } @S .fhp-pn svg{ width:24px; height:24px; } @S .fhp-pn b{ color:#fff; font-size:21px; }
  @S .fhp-in{ display:flex; flex-direction:column; gap:6px; }
  @S .fhp-in i{ font-style:normal; font-size:17px; padding:5px 10px; border-radius:8px; color:var(--x-dim); background:rgb(255 255 255 / .04); opacity:0; transition:opacity .3s; }
  @S .fhp-proj.open{ border-color:var(--x-a1); box-shadow:0 0 28px rgb(58 160 255 / .25); }
  @S .fhp-proj.open .fhp-in i{ opacity:1; color:var(--x-text); }
  @S .fhp-ep{ min-height:34px; font-size:18px; color:var(--x-cyan); padding:8px 12px; border-radius:10px; background:rgb(34 211 238 / .06); overflow-wrap:anywhere; }
  @S .fhp-ep:empty{ visibility:hidden; }
  @S .fhp-role{ align-self:center; font-size:19px; }
  @S .fhp-role svg{ width:22px; height:22px; margin-right:8px; vertical-align:middle; }
  @S .fhp-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .fhp-teams{ flex-direction:column; gap:8px; }
  @P .fhp-projs{ grid-template-columns:1fr; }
  @P .fhp-in{ flex-direction:row; flex-wrap:wrap; }
  @P .fhp-sh b{ font-size:17px; } @P .fhp-ep{ font-size:16px; } @P .fhp-role{ font-size:17px; text-align:center; }
  `,
  stages: [
    {
      title: 'Three teams, three setups',
      key: 'three setups',
      desc: 'Each team made its own AI service, with its own keys and no shared safety settings.',
      status: 'scattered · 3 keys · no shared guardrails',
      say: "Northwind Health has three teams building AI. Each one created its own AI service, with its own keys in config files, and no shared safety settings. That's hard to secure, and harder to pay for.",
      run: (m) => {
        m.cls('.fhp-teams', 'faded', false);
        m.qa('.fhp-team').forEach((t, i) => m.after(i * 350, () => m.punch('.fhp-team:nth-child(' + (i + 1) + ')', i)));
        m.sfx.error();
      },
    },
    {
      title: 'One Foundry resource',
      key: 'Foundry resource',
      desc: 'The resource is the Azure-level container: billing, networking, security and Foundry Tools.',
      status: 'resource · kind AIServices',
      say: 'Microsoft Foundry fixes that with one Foundry resource. It holds the things you want to set once: billing, networking, security, and access to the Foundry Tools like Speech and Vision.',
      run: (m) => {
        m.cls('.fhp-teams', 'faded');
        m.show('.fhp-res', 0, true);
        m.qa('.fhp-sh').forEach((_, i) => m.after(300 + i * 400, () => { m.cls('.fhp-sh.s' + i, 'on'); m.sfx.blip(i + 1); }));
      },
    },
    {
      title: 'A project for each team',
      key: 'project',
      desc: 'Projects live inside the resource, so every team inherits the same security and billing.',
      status: 'resource · 3 projects',
      say: 'Inside the resource, each team gets its own project. Patient chat, clinical notes and billing all inherit the same security and the same bill, but they work separately.',
      run: (m) => {
        m.cls('.fhp-sh', 'on');
        m.show('.fhp-res', 0, true);
        [0, 1, 2].forEach((i) => m.after(300 + i * 450, () => { m.cls('.fhp-proj.p' + i, 'on'); m.sfx.pop(); }));
      },
    },
    {
      title: 'What a project holds',
      key: 'holds',
      desc: 'Deployments, agents, files and evaluations for one team.',
      status: 'project · deployments · agents · files · evaluations',
      say: "A project is a team workspace. It keeps that team's model deployments, its agents, its files, and its evaluations, so one team can't see another team's work by accident.",
      run: (m) => {
        m.cls('.fhp-proj', 'on');
        m.cls('.fhp-proj.p0', 'open');
        m.sfx.focus();
      },
    },
    {
      title: 'Code calls the project endpoint',
      key: 'project endpoint',
      desc: 'Each project has its own endpoint URL that your app calls.',
      status: 'endpoint · services.ai.azure.com/api/projects',
      say: 'Your code talks to one project through its project endpoint. It starts with the resource name, then slash api, slash projects, then the project name.',
      run: (m) => {
        m.cls('.fhp-proj', 'on');
        m.cls('.fhp-proj.p0', 'open');
        m.type('.fhp-ep', 'https://northwind.services.ai.azure.com/api/projects/patient-chat', 18);
      },
    },
    {
      title: 'Foundry User, no shared keys',
      key: 'Foundry User',
      desc: 'Developers sign in with Entra ID and get the Foundry User role on their own project.',
      status: 'role · Foundry User · Entra ID sign-in',
      say: "Access is controlled with roles. A developer gets Foundry User on their own project and signs in with Microsoft Entra ID, so there's no shared key to rotate or leak.",
      run: (m) => {
        m.cls('.fhp-proj', 'on');
        m.cls('.fhp-proj.p0', 'open');
        m.text('.fhp-ep', 'https://northwind.services.ai.azure.com/api/projects/patient-chat');
        m.show('.fhp-role', 0, true);
        m.after(300, () => m.sfx.lock());
      },
    },
    {
      title: 'Resource shares, project separates',
      key: 'shares',
      desc: 'Shared billing and security go on the resource. A team workspace is a project.',
      status: 'rule · resource = shared · project = team',
      say: 'So here is the rule for the exam. Shared billing, networking or Foundry Tools access points to the resource. A workspace for one team points to a project.',
      run: (m) => {
        m.cls('.fhp-proj', 'on');
        m.cls('.fhp-proj', 'open');
        m.show('.fhp-role', 0, true);
        m.after(500, () => m.sfx.resolve());
      },
    },
  ],
  end: {
    title: 'Resource for shared, project for team',
    sub: 'Set billing and security once, then give each team its own project.',
  },
};

export default spec;
