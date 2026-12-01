import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';
import type { XApi } from '../../lib/explainer/player';

const pol = (k: string, name: string, tag: string, tone: string) =>
  `<div class="opl-p ${k} msd-reveal"><span>${name}</span><span class="msd-pill ${tone}">${tag}</span></div>`;

const TABS = ['access', 'policies', 'models'];
const tab = (m: XApi, t: string) => {
  TABS.forEach((x) => { m.cls('.opl', 'opl-t-' + x, x === t); m.cls('.opl-tab-' + x, 'on', x === t); });
};

const spec: ExplainerSpec = {
  id: 'copilot-org-policies-rollout',
  lesson: 'organization-policies',
  title: {
    main: 'Who decides <em>what Copilot can do</em>',
    sub: 'Access, policies and models in the Contoso organization, and what an enterprise can enforce above it.',
  },
  summary:
    'An animation of GitHub Copilot organization policies. Contoso has bought Copilot Business for its organization. Under Organization settings, Copilot, three pages answer different questions: Access decides who gets a seat, Policies decide which features seat holders can use (chat on github.com, the CLI, code review, the coding agent, MCP servers and suggestions matching public code), and Models decide which models appear in the picker. An enterprise owner can enforce a policy for every organization, shown locked, or choose No policy so each organization decides. The payments organization disables MCP servers and the coding agent while research enables everything, and changes appear in the audit log.',
  html: `
  <div class="opl opl-t-none">
    <div class="opl-set msd-card msd-reveal">
      <div class="opl-path msd-mono">contoso · Organization settings › Copilot</div>
      <div class="opl-tabs">
        <span class="opl-tab opl-tab-access">${I.users}Access</span>
        <span class="opl-tab opl-tab-policies">${I.gear}Policies</span>
        <span class="opl-tab opl-tab-models">${I.brain}Models</span>
      </div>
      <div class="opl-body">
        <div class="opl-b opl-b-access">
          <div class="opl-q msd-mono">Who gets a Copilot seat?</div>
          <div class="opl-opts msd-stagger"><span class="msd-pill accent">all members</span><span class="msd-pill accent">selected members and teams</span><span class="msd-pill">nobody</span></div>
        </div>
        <div class="opl-b opl-b-policies">
          ${pol('opl-p1', 'Copilot Chat in github.com', 'Enabled', 'ok')}
          ${pol('opl-p2', 'Copilot CLI', 'Enabled', 'ok')}
          ${pol('opl-p3', 'Copilot code review', 'Enabled', 'ok')}
          ${pol('opl-p4', 'Copilot coding agent', 'Disabled', 'bad')}
          ${pol('opl-p5', 'MCP servers in Copilot', 'Disabled', 'bad')}
          ${pol('opl-p6', 'Suggestions matching public code', 'Block', 'accent')}
        </div>
        <div class="opl-b opl-b-models">
          <div class="opl-q msd-mono">Which models show in the model picker?</div>
          <div class="opl-opts msd-stagger"><span class="msd-pill ok">model A · on</span><span class="msd-pill ok">model B · on</span><span class="msd-pill bad">model C · off</span></div>
        </div>
      </div>
    </div>
    <div class="opl-ent msd-card accent msd-reveal">
      <div class="opl-eh">${I.building}<b>Enterprise · Contoso</b></div>
      <div class="opl-er"><span>Suggestions matching public code</span><span class="msd-pill ok">${I.lock}Blocked · enforced</span></div>
      <div class="opl-er"><span>Every other Copilot policy</span><span class="msd-pill">No policy</span></div>
    </div>
    <div class="opl-orgs msd-reveal">
      <div class="opl-org msd-card"><b>payments</b><span class="msd-pill bad">${I.x}MCP off</span><span class="msd-pill bad">${I.x}coding agent off</span><span class="msd-pill">models limited</span></div>
      <div class="opl-org msd-card"><b>research</b><span class="msd-pill ok">${I.check}everything on</span></div>
    </div>
    <div class="opl-aud msd-pill accent msd-reveal">${I.file}audit log records every policy change</div>
  </div>`,
  css: `
  @S .opl{ position:relative; height:100%; display:flex; flex-direction:column; gap:14px; }
  @S .opl-set, @S .opl-ent{ padding:16px 22px; display:flex; flex-direction:column; gap:12px; }
  @S .opl-path{ color:var(--x-dim); font-size:18px; }
  @S .opl-tabs{ display:flex; gap:10px; flex-wrap:wrap; }
  @S .opl-tab{ display:inline-flex; align-items:center; gap:8px; padding:8px 16px; border-radius:12px; border:1.5px solid var(--x-line); color:var(--x-dim); font-size:21px; font-weight:700; transition:all .3s; }
  @S .opl-tab svg{ width:22px; height:22px; }
  @S .opl-tab.on{ color:#fff; border-color:var(--x-a1); background:rgb(58 160 255 / .16); }
  @S .opl-body{ display:flex; flex-direction:column; }
  @S .opl-b{ display:none; flex-direction:column; gap:10px; }
  @S .opl-t-access .opl-b-access, @S .opl-t-policies .opl-b-policies, @S .opl-t-models .opl-b-models{ display:flex; }
  @S .opl-q{ color:#fff; font-size:22px; font-weight:700; }
  @S .opl-opts{ display:flex; flex-wrap:wrap; gap:10px; }
  @S .opl-opts .msd-pill, @S .opl-p .msd-pill, @S .opl-er .msd-pill, @S .opl-org .msd-pill, @S .opl-aud{ font-size:18px; padding:6px 14px; }
  @S .opl-p, @S .opl-er{ display:flex; justify-content:space-between; align-items:center; gap:12px; padding:8px 0; border-top:1px solid var(--x-line); color:var(--x-text); font-size:21px; font-weight:600; }
  @S .opl-p .msd-pill, @S .opl-er .msd-pill{ white-space:nowrap; }
  @S .opl-er svg{ width:20px; height:20px; }
  @S .opl-eh{ display:flex; align-items:center; gap:12px; color:#fff; font-size:24px; } @S .opl-eh svg{ width:30px; height:30px; color:var(--x-a1); }
  @S .opl-p.opl-hl{ background:rgb(58 160 255 / .1); border-radius:10px; padding-left:10px; padding-right:10px; }
  @S .opl-orgs{ display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  @S .opl-org{ padding:14px 16px; display:flex; flex-wrap:wrap; align-items:center; gap:8px; } @S .opl-org b{ width:100%; color:#fff; font-size:22px; }
  @S .opl-org svg{ width:18px; height:18px; }
  @S .opl-aud{ align-self:flex-start; } @S .opl-aud svg{ width:22px; height:22px; }
  @S .opl-shrink .opl-set{ padding-top:12px; padding-bottom:12px; }
  @P .opl{ gap:16px; }
  @P .opl-orgs{ grid-template-columns:1fr; }
  `,
  stages: [
    {
      title: 'Three pages, three questions',
      key: 'three questions',
      desc: 'Under Organization settings › Copilot: Access, Policies and Models. Each answers a different question.',
      status: 'contoso · Settings › Copilot',
      say: "Contoso bought Copilot Business for three hundred developers. So who decides what they can use? Under Organization settings, Copilot, there are three pages, and each answers a different question.",
      run: (m) => {
        m.show('.opl-set', 0, true);
      },
    },
    {
      title: 'Access: who gets a seat',
      key: 'who gets a seat',
      desc: 'All members, selected members and teams, or nobody.',
      status: 'Access · seats',
      say: "Access is about who. Everyone in the organization, selected members and teams, or nobody at all.",
      run: (m) => {
        tab(m, 'access');
        m.show('.opl-opts > *', 0, true);
      },
    },
    {
      title: 'Policies: what they can use',
      key: 'what they can use',
      desc: 'Each feature is Enabled or Disabled: chat on github.com, the CLI, code review, the coding agent, MCP servers, public code matching.',
      status: 'Policies · features',
      say: "Policies are about what. Chat on github dot com, the CLI, code review, the coding agent, MCP servers, and whether suggestions matching public code are blocked. Contoso starts with the agent and MCP off.",
      run: (m) => {
        tab(m, 'policies');
        m.show('.opl-p', 150);
      },
    },
    {
      title: 'Models: what shows in the picker',
      key: 'Models',
      desc: 'Each model can be turned on or off for the people who get Copilot from the organization.',
      status: 'Models · model picker',
      say: "Models controls which models show up in the model picker. Turn one off here and your developers don't see it.",
      run: (m) => {
        tab(m, 'models');
        m.show('.opl-opts > *', 0, true);
        m.show('.opl-p', 0, true);
      },
    },
    {
      title: 'An enterprise can enforce',
      key: 'enforce',
      desc: 'An enterprise owner sets each policy to Enforce Enabled, Enforce Disabled or No policy. Enforced values show locked in every organization.',
      status: 'enterprise · enforced policy',
      say: "Above the organizations sits the enterprise. The owner can enforce a policy, like blocking public code matches, and every organization sees it locked. Anything set to No policy is left to each organization.",
      run: (m) => {
        tab(m, 'policies');
        m.cls('.opl', 'opl-shrink');
        m.show('.opl-p', 0, true);
        m.cls('.opl-p6', 'opl-hl');
        m.show('.opl-ent', 0, true);
        m.sfx.lock();
      },
    },
    {
      title: 'Each organization picks the rest',
      key: 'picks the rest',
      desc: 'Payments is regulated and turns off MCP servers and the coding agent. Research turns everything on.',
      status: 'payments · research · No policy',
      say: "For everything left at No policy, each organization chooses. Payments is regulated, so it turns off MCP servers and the coding agent, and limits models. Research enables everything.",
      run: (m) => {
        tab(m, 'none');
        m.show('.opl-p', 0, true);
        m.show('.opl-ent', 0, true);
        m.show('.opl-orgs', 0, true);
      },
    },
    {
      title: 'Central rules, easy to change',
      key: 'easy to change',
      desc: 'Policies apply across IDEs and github.com. Changes show in the audit log.',
      status: 'audit log · policy changes',
      say: "Because policies are central, they apply in every supported editor and on github dot com, and turning something off later is one click. Every change shows up in the audit log.",
      run: (m) => {
        m.show('.opl-aud', 0, true);
        m.sfx.pop();
      },
    },
  ],
  end: {
    title: 'Who, what, which model',
    sub: 'Access is who. Policies are what. Enterprise enforcement beats organization choice.',
  },
};

export default spec;
