import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const row = (k: string, icon: string, name: string, sub: string, tag: string, tone: string) =>
  `<div class="dfr-row ${k} msd-reveal"><span class="ic">${icon}</span><div class="dfr-t"><b>${name}</b><small>${sub}</small></div><span class="msd-pill ${tone}">${tag}</span></div>`;

const spec: ExplainerSpec = {
  id: 'copilot-data-retention',
  lesson: 'copilot-data-flow',
  title: {
    main: 'What Copilot <em>keeps</em> and what it doesn’t',
    sub: 'Follow one completion in contoso-shop: what leaves your machine, what GitHub retains, and what admins can see.',
  },
  summary:
    'An animation of how GitHub Copilot handles data on Business and Enterprise plans. For a completion in contoso-shop, the extension sends only nearby context over HTTPS, not the whole repository. Per the Copilot Trust Center at the time of writing, completion prompts and suggestions are not retained once the response returns, while chat and CLI prompts may be kept for up to 28 days. Engagement data such as accepts, rejects, errors and latency is kept to run the service and build metrics, and the code is never used to train GitHub models. Admins see metrics and audit log events, not prompts.',
  html: `
  <div class="dfr">
    <div class="dfr-sent msd-card msd-reveal">
      <div class="msd-label">Sent for one completion</div>
      <div class="dfr-chips msd-stagger">
        <span class="msd-chip">code before the cursor</span>
        <span class="msd-chip">code after the cursor</span>
        <span class="msd-chip">discount.js · JavaScript</span>
        <span class="msd-chip">open tab: cart.js</span>
      </div>
      <div class="dfr-pills">
        <span class="msd-pill ok msd-reveal dfr-lock">${I.lock}encrypted over HTTPS</span>
        <span class="msd-pill msd-reveal dfr-repo">${I.x}whole repo isn’t uploaded</span>
      </div>
    </div>
    <div class="dfr-led msd-card msd-reveal">
      <div class="msd-label">What GitHub keeps · Business and Enterprise</div>
      ${row('dfr-r1', I.bolt, 'IDE code completions', 'prompts and suggestions', 'not retained', 'ok')}
      ${row('dfr-r2', I.chat, 'Chat and the CLI', 'prompts and answers', 'up to 28 days', 'accent')}
      ${row('dfr-r3', I.meter, 'Engagement data', 'accepts, rejects, errors, latency', 'kept', 'accent')}
      ${row('dfr-r4', I.brain, 'Model training', 'your code, prompts, suggestions', 'never used', 'ok')}
      <div class="dfr-note msd-mono">Per the Trust Center, at the time of writing</div>
    </div>
    <div class="dfr-adm msd-card accent msd-reveal">
      <div class="msd-label">What admins and individuals see</div>
      <div class="dfr-ap msd-stagger">
        <span class="msd-pill">${I.users}active users, acceptance rate</span>
        <span class="msd-pill">${I.file}audit log: copilot. events</span>
        <span class="msd-pill bad">${I.eye}no prompts to read</span>
        <span class="msd-pill accent">${I.gear}Free, Pro, Pro+: personal data setting</span>
      </div>
    </div>
  </div>`,
  css: `
  @S .dfr{ position:relative; height:100%; display:flex; flex-direction:column; gap:16px; }
  @S .dfr-sent, @S .dfr-led, @S .dfr-adm{ padding:18px 22px; display:flex; flex-direction:column; gap:12px; }
  @S .dfr-chips{ display:flex; flex-wrap:wrap; gap:8px; }
  @S .dfr-chips .msd-chip{ font-size:19px; }
  @S .dfr-pills{ display:flex; flex-wrap:wrap; gap:10px; }
  @S .dfr-pills .msd-pill, @S .dfr-ap .msd-pill{ font-size:18px; padding:7px 14px; }
  @S .dfr-pills svg, @S .dfr-ap svg{ width:22px; height:22px; }
  @S .dfr-min .dfr-chips{ display:none; }
  @S .dfr-row{ display:grid; grid-template-columns:48px 1fr auto; gap:14px; align-items:center; padding:10px 0; border-top:1px solid var(--x-line); }
  @S .dfr-row .ic{ width:48px; height:48px; border-radius:14px; display:flex; align-items:center; justify-content:center; background:rgb(58 160 255 / .12); color:var(--x-a1); }
  @S .dfr-row .ic svg{ width:28px; height:28px; }
  @S .dfr-t{ display:flex; flex-direction:column; gap:2px; min-width:0; }
  @S .dfr-t b{ color:#fff; font-size:23px; }
  @S .dfr-t small{ color:var(--x-dim); font-size:17px; font-family:var(--x-mono); font-weight:600; }
  @S .dfr-row .msd-pill{ font-size:17px; padding:6px 12px; }
  @S .dfr-row.dfr-on{ background:rgb(58 160 255 / .08); border-radius:12px; }
  @S .dfr-note{ color:var(--x-dim); font-size:16px; }
  @S .dfr-ap{ display:flex; flex-wrap:wrap; gap:8px; }
  @P .dfr{ gap:14px; }
  @P .dfr-t b{ font-size:25px; }
  `,
  stages: [
    {
      title: 'Only nearby context leaves',
      key: 'nearby context',
      desc: 'For a completion, the extension sends the code around the cursor, the file name and language, and short snippets from related tabs.',
      status: 'completion · context picked',
      say: "Start with what actually leaves your machine. For a completion, the extension sends the code around your cursor, the file name and language, and a few snippets from related tabs.",
      run: (m) => {
        m.show('.dfr-sent', 0, true);
        m.after(300, () => m.show('.dfr-chips > *', 180));
      },
    },
    {
      title: 'Encrypted, and not the whole repo',
      key: 'not the whole repo',
      desc: 'The prompt travels over HTTPS. Your repository is not uploaded for a completion.',
      status: 'HTTPS · context only',
      say: "It travels encrypted over HTTPS. And your whole repository doesn't go with it, only the context the extension picked.",
      run: (m) => {
        m.show('.dfr-lock', 0, true);
        m.after(400, () => { m.show('.dfr-repo', 0, true); m.sfx.lock(); });
      },
    },
    {
      title: 'Completions aren’t retained',
      key: 'aren’t retained',
      desc: 'On Business and Enterprise, the Trust Center says completion prompts and suggestions aren’t kept once the response returns.',
      status: 'completions · not retained',
      say: "Now, what does GitHub keep? On Copilot Business and Enterprise, the Trust Center says completion prompts and suggestions aren't retained once the response comes back. That's at the time of writing, so check the current page.",
      run: (m) => {
        m.cls('.dfr', 'dfr-min');
        m.show('.dfr-led', 0, true);
        m.after(300, () => { m.show('.dfr-r1', 0, true); m.cls('.dfr-r1', 'dfr-on'); });
      },
    },
    {
      title: 'Chat and CLI can differ',
      key: 'differ',
      desc: 'Prompts and answers from chat and the CLI may be kept for up to 28 days.',
      status: 'chat and CLI · up to 28 days',
      say: "Chat and the command line are treated differently. Those prompts and answers may be kept for up to twenty-eight days.",
      run: (m) => {
        m.cls('.dfr-r1', 'dfr-on', false);
        m.show('.dfr-r1', 0, true);
        m.show('.dfr-r2', 0, true);
        m.cls('.dfr-r2', 'dfr-on');
      },
    },
    {
      title: 'Engagement data keeps the lights on',
      key: 'Engagement data',
      desc: 'Accepts, rejects, errors and latency are kept to run the service and build usage metrics. It isn’t your code.',
      status: 'engagement data · metrics',
      say: "What is kept is engagement data. Suggestions accepted or dismissed, errors, and latency. It runs the service and feeds your usage metrics. It isn't your code.",
      run: (m) => {
        m.cls('.dfr-r2', 'dfr-on', false);
        m.show('.dfr-r2', 0, true);
        m.show('.dfr-r3', 0, true);
        m.cls('.dfr-r3', 'dfr-on');
      },
    },
    {
      title: 'No training on your code',
      key: 'No training',
      desc: 'On Business and Enterprise, your code, prompts and suggestions aren’t used to train GitHub’s models.',
      status: 'model training · none',
      say: "And on Business and Enterprise, your code, prompts and suggestions aren't used to train GitHub's models.",
      run: (m) => {
        m.cls('.dfr-r3', 'dfr-on', false);
        m.show('.dfr-r3', 0, true);
        m.show('.dfr-r4', 0, true);
        m.cls('.dfr-r4', 'dfr-on');
        m.sfx.lock();
      },
    },
    {
      title: 'Admins see metrics, not code',
      key: 'metrics, not code',
      desc: 'Active users, acceptance rate and audit log events. Individual plans have a personal data setting on github.com.',
      status: 'admin view · metrics + audit log',
      say: "So admins get metrics, like active users and acceptance rate, plus audit log events. They can't read anyone's prompts. On Free, Pro and Pro Plus, you control a data setting yourself on github.com.",
      run: (m) => {
        m.cls('.dfr-r4', 'dfr-on', false);
        m.show('.dfr-r4', 0, true);
        m.show('.dfr-adm', 0, true);
        m.after(300, () => m.show('.dfr-ap > *', 200));
      },
    },
  ],
  end: {
    title: 'Context in, metrics out',
    sub: 'Completions aren’t retained, chat may be for 28 days, engagement data runs the service, and nothing trains the model.',
  },
};

export default spec;
