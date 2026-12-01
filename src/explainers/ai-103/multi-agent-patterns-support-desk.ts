import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const KEYS = ['tri', 'bil', 'del', 'wri', 'rev'];
/** Greys out every agent that isn't part of the current pattern. */
const use = (m: { cls: (s: string, c: string, o?: boolean) => void }, on: string[]) =>
  KEYS.forEach((k) => m.cls('.mao-' + k, 'mao-off', !on.includes(k)));
const node = (k: string, icon: string, name: string, sub: string) =>
  `<div class="mao-${k} msd-node"><span class="ic">${icon}</span><span><b>${name}</b><small>${sub}</small></span></div>`;

const spec: ExplainerSpec = {
  id: 'multi-agent-patterns-support-desk',
  lesson: 'multi-agent-orchestration',
  title: {
    main: 'Same five agents. <em>Different who-goes-next.</em>',
    sub: 'Sequential, concurrent, handoff, group chat and Magentic, on one support desk.',
  },
  summary: 'An animation of a retail support desk with five narrow agents: triage, billing, delivery, writer and reviewer. A customer says she was charged twice and has no parcel. The same agents are arranged as sequential (you fix the order), concurrent (billing and delivery run together and results are merged), handoff (the current agent decides who goes next), group chat (a manager picks the speaker, with a round limit) and Magentic (a manager plans and delegates). It ends on tracing every turn and starting with one agent.',
  html: `
  <div class="mao">
    <div class="mao-msg msd-card"><span class="mao-mi">${I.user}</span><p>"I was charged twice and my parcel still hasn't come."</p></div>
    <div class="mao-row">
      ${node('tri', I.net, 'Triage', 'routes, never answers')}
      ${node('bil', I.coin, 'Billing', 'refund policy')}
      ${node('del', I.pin, 'Delivery', 'get_order_status')}
      ${node('wri', I.chat, 'Writer', 'one friendly reply')}
      ${node('rev', I.shield, 'Reviewer', 'APPROVED or fixes')}
    </div>
    <div class="mao-pat msd-card">
      <span class="msd-label mao-pn">pattern</span>
      <b class="mao-pt">One job each</b>
      <small class="mao-pw">Short instructions, only the tools each agent needs.</small>
    </div>
    <div class="mao-trace msd-chip msd-reveal">${I.search}trace: triage → billing → writer → reviewer</div>
    <div class="mao-flow"></div>
  </div>`,
  css: `
  @S .mao{ position:relative; height:100%; display:flex; flex-direction:column; gap:18px; }
  @S .mao-msg{ padding:14px 20px; display:flex; align-items:center; gap:14px; }
  @S .mao-mi{ width:34px; height:34px; color:var(--x-you); flex-shrink:0; } @S .mao-mi svg{ width:34px; height:34px; }
  @S .mao-msg p{ margin:0; font-size:22px; color:var(--x-text); }
  @S .mao-row{ display:grid; grid-template-columns:repeat(5,1fr); gap:12px; }
  @S .mao-row .msd-node{ flex-direction:column; text-align:center; padding:16px 8px; gap:10px; min-width:0; transition:opacity .35s, border-color .3s; }
  @S .mao-row b{ display:block; color:#fff; font-size:21px; } @S .mao-row small{ display:block; color:var(--x-dim); font-size:15px; font-weight:600; margin-top:3px; }
  @S .mao-row .msd-node.mao-off{ opacity:.28; } @S .mao-row .msd-node.mao-lit{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok), 0 0 30px rgb(63 185 80 / .22); }
  @S .mao-pat{ padding:16px 20px; display:flex; flex-direction:column; gap:6px; }
  @S .mao-pt{ color:#fff; font-size:30px; } @S .mao-pw{ color:var(--x-text); font-size:20px; line-height:1.35; }
  @S .mao-trace{ align-self:flex-start; font-size:18px; }
  @S .mao-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .mao{ gap:14px; } @P .mao-msg p{ font-size:22px; }
  @P .mao-row{ grid-template-columns:repeat(3,1fr); } @P .mao-row .msd-node{ padding:12px 6px; } @P .mao-row .ic{ width:46px; height:46px; }
  @P .mao-row small{ font-size:14px; } @P .mao-pt{ font-size:28px; } @P .mao-pw{ font-size:22px; } @P .mao-trace{ font-size:16px; }
  `,
  stages: [
    {
      title: 'One desk, narrow jobs',
      key: 'narrow jobs',
      desc: 'A customer writes in with two problems. Each agent has a small job and only the tools it needs.',
      status: '5 agents · short instructions',
      say: "A customer writes that she was charged twice and her parcel hasn't come. At a good service desk nobody handles everything. Here, five agents each get a narrow job, and a pattern decides who goes next.",
      run: (m) => {
        use(m, KEYS);
        m.cls('.mao-row .msd-node', 'mao-lit', false);
        m.cls('.mao-tri', 'mao-lit');
        m.text('.mao-pn', 'pattern'); m.text('.mao-pt', 'One job each'); m.text('.mao-pw', 'Short instructions, only the tools each agent needs.');
        m.after(400, () => m.particles('.mao-flow', { from: '.mao-msg', to: '.mao-tri', count: 4, duration: 700 }));
      },
    },
    {
      title: 'Sequential: you fix the order',
      key: 'Sequential',
      desc: 'Triage, then writer, then reviewer. Each one uses the previous output. Time adds up.',
      status: 'pattern · sequential',
      say: "Sequential is a fixed line you decide in advance. Triage works out what she needs, the writer drafts one reply, and the reviewer checks it against policy. Each agent uses the output before it, and the waiting time adds up.",
      run: (m) => {
        use(m, ['tri', 'wri', 'rev']);
        m.cls('.mao-row .msd-node', 'mao-lit', false);
        m.text('.mao-pn', 'who decides · you, in advance'); m.text('.mao-pt', 'Sequential'); m.text('.mao-pw', 'Draft, then review. Good for a fixed line. Time adds up.');
        m.after(300, () => { m.cls('.mao-tri', 'mao-lit'); m.particles('.mao-flow', { from: '.mao-tri', to: '.mao-wri', count: 4, duration: 700 }); });
        m.after(1200, () => { m.cls('.mao-wri', 'mao-lit'); m.particles('.mao-flow', { from: '.mao-wri', to: '.mao-rev', count: 4, duration: 700 }); });
        m.after(2100, () => { m.cls('.mao-rev', 'mao-lit'); m.sfx.chime(); });
      },
    },
    {
      title: 'Concurrent: fan out, then merge',
      key: 'Concurrent',
      desc: 'Billing and delivery check at the same time. The results must be merged afterwards.',
      status: 'pattern · concurrent · fan out + aggregate',
      say: "Concurrent runs independent checks at the same time. Billing looks at the double charge while delivery looks at the parcel, then the two answers get merged. You wait less, but you don't save any tokens, and somebody has to combine the results.",
      run: (m) => {
        use(m, ['bil', 'del']);
        m.cls('.mao-row .msd-node', 'mao-lit', false);
        m.text('.mao-pn', 'who decides · you, in advance'); m.text('.mao-pt', 'Concurrent'); m.text('.mao-pw', 'Independent checks in parallel. Results must be merged.');
        m.particles('.mao-flow', { from: '.mao-msg', to: '.mao-bil', count: 4, duration: 700 });
        m.particles('.mao-flow', { from: '.mao-msg', to: '.mao-del', count: 4, duration: 700 });
        m.after(900, () => { m.cls('.mao-bil, .mao-del', 'mao-lit'); m.sfx.lock(); });
      },
    },
    {
      title: 'Handoff: the agent decides',
      key: 'Handoff',
      desc: 'Triage sees a billing problem and transfers the conversation to the billing agent.',
      status: 'pattern · handoff · triage → billing',
      say: "Handoff is different, because the current agent decides the next step. Triage reads the message, says this is a billing problem, and transfers the conversation to the billing agent. The route depends on what the customer actually said.",
      run: (m) => {
        use(m, ['tri', 'bil']);
        m.cls('.mao-row .msd-node', 'mao-lit', false);
        m.cls('.mao-tri', 'mao-lit');
        m.text('.mao-pn', 'who decides · the current agent'); m.text('.mao-pt', 'Handoff'); m.text('.mao-pw', 'Triage to a specialist. The route depends on the conversation.');
        m.after(500, () => m.particles('.mao-flow', { from: '.mao-tri', to: '.mao-bil', count: 5, duration: 800 }));
        m.after(1300, () => { m.cls('.mao-tri', 'mao-lit', false); m.cls('.mao-bil', 'mao-lit'); m.sfx.ding(); });
      },
    },
    {
      title: 'Group chat and Magentic: a manager',
      key: 'manager',
      desc: 'In group chat a manager picks the speaker. In Magentic it plans and delegates. Set a maximum number of rounds.',
      status: 'pattern · group chat · Magentic',
      say: "In a group chat, a manager picks who speaks next, which suits debate and refinement. Set a maximum number of rounds, or it can keep going. Magentic goes further. The manager builds a plan and hands out tasks, which is great for open-ended work, but it makes the most calls and is the least predictable.",
      run: (m) => {
        use(m, KEYS);
        m.cls('.mao-row .msd-node', 'mao-lit', false);
        m.text('.mao-pn', 'who decides · a manager'); m.text('.mao-pt', 'Group chat'); m.text('.mao-pw', 'The manager picks the speaker. Cap the rounds.');
        m.after(300, () => m.cls('.mao-bil, .mao-wri', 'mao-lit'));
        m.after(1600, () => { m.cls('.mao-bil, .mao-wri', 'mao-lit', false); m.text('.mao-pt', 'Magentic'); m.text('.mao-pw', 'The manager plans and delegates. Most calls, least predictable.'); m.cls('.mao-del, .mao-rev', 'mao-lit'); m.sfx.focus(); });
      },
    },
    {
      title: 'Trace every turn, start small',
      key: 'Trace',
      desc: 'When an answer is wrong, the trace shows which agent said what. Start with one agent and split only when you need to.',
      status: 'trace · evaluate the whole flow',
      say: "Whatever the pattern, trace every turn, because when an answer is wrong you need to see which agent said what. Evaluate the whole flow, not just each agent. And start with one agent. Split only when instructions get long or tools collide.",
      run: (m) => {
        use(m, KEYS);
        m.cls('.mao-row .msd-node', 'mao-lit', false);
        m.cls('.mao-tri, .mao-bil, .mao-wri, .mao-rev', 'mao-lit');
        m.text('.mao-pn', 'rules that save you'); m.text('.mao-pt', 'Start with one agent'); m.text('.mao-pw', 'Narrow jobs, limited rounds, a trace of every turn.');
        m.show('.mao-trace', 0, true);
        m.after(400, () => m.sfx.resolve());
      },
    },
  ],
  end: {
    title: 'Pick the pattern by who decides',
    sub: 'You decide: sequential or concurrent. The agent decides: handoff. A manager decides: group chat or Magentic.',
  },
};

export default spec;
