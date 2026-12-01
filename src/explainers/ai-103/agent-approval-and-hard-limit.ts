import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'agent-approval-and-hard-limit',
  lesson: 'autonomous-workflows-with-approvals',
  title: {
    main: 'Reads are free. Refunds <em>ask first.</em>',
    sub: 'Approval on risky tools, and a hard limit in code that no one can talk past.',
  },
  summary: 'An animation of a refund agent with tools at four levels. A read-only lookup runs freely and is logged. A high-impact issue_refund tool is set to always require approval, so the run pauses with the exact arguments and a person approves or rejects. A rejected call never runs. A refund over 20,000 rupees is blocked by a hard limit inside the tool before any approval. The animation closes with safeguards: least privilege, limits in code, run limits, guardrails and traces, and notes that an approval is not a substitute for a limit.',
  html: `
  <div class="apv">
    <div class="apv-ag msd-node"><span class="ic">${I.brain}</span><span><b>Refund agent</b><small>runs on its own, within rules</small></span></div>
    <div class="apv-tools msd-card">
      <div class="apv-t apv-t1"><span class="apv-tn">lookup_order</span><span class="apv-k">read-only</span><span class="apv-s msd-pill">free</span></div>
      <div class="apv-t apv-t2"><span class="apv-tn">add ticket note</span><span class="apv-k">low-impact write</span><span class="apv-s msd-pill">limits + log</span></div>
      <div class="apv-t apv-t3"><span class="apv-tn">issue_refund</span><span class="apv-k">high-impact write</span><span class="apv-s msd-pill apv-s3">approval</span></div>
      <div class="apv-t apv-t4"><span class="apv-tn">refund over 20,000</span><span class="apv-k">beyond policy</span><span class="apv-s msd-pill bad">blocked in code</span></div>
    </div>
    <div class="apv-req msd-card msd-reveal">
      <div class="msd-label apv-rl">approval request</div>
      <div class="apv-ra msd-mono">issue_refund(order_id="ORD-1042", amount_inr=3200)</div>
      <div class="apv-btn"><span class="msd-pill ok apv-yes">${I.check}<span>Approve</span></span><span class="msd-pill bad apv-no">${I.x}<span>Reject</span></span></div>
    </div>
    <div class="apv-log msd-mono msd-reveal"></div>
    <div class="apv-safe msd-reveal"><span class="msd-chip">least privilege</span><span class="msd-chip">limits in code</span><span class="msd-chip">run limits</span><span class="msd-chip">guardrails</span><span class="msd-chip">traces</span></div>
    <div class="apv-flow"></div>
  </div>`,
  css: `
  @S .apv{ position:relative; height:100%; display:flex; flex-direction:column; gap:12px; }
  @S .apv-ag{ padding:12px 18px; } @S .apv-ag b{ display:block; color:#fff; font-size:23px; } @S .apv-ag small{ display:block; color:var(--x-dim); font-size:16px; font-weight:600; }
  @S .apv-ag .ic{ width:48px; height:48px; }
  @S .apv-tools{ padding:8px 14px; display:flex; flex-direction:column; }
  @S .apv-t{ display:grid; grid-template-columns:1.2fr 1fr auto; gap:10px; align-items:center; padding:9px 4px; border-bottom:1px solid var(--x-line); transition:background .3s; }
  @S .apv-t:last-child{ border-bottom:0; } @S .apv-t.apv-on{ background:rgb(58 160 255 / .1); border-radius:10px; }
  @S .apv-tn{ font-family:var(--x-mono); color:#fff; font-size:19px; font-weight:700; } @S .apv-k{ color:var(--x-dim); font-size:16px; } @S .apv-s{ font-size:15px; padding:4px 12px; }
  @S .apv-req{ padding:12px 16px; display:flex; flex-direction:column; gap:8px; } @S .apv-ra{ font-size:17px; color:var(--x-text); word-break:break-word; }
  @S .apv-btn{ display:flex; gap:10px; } @S .apv-btn .msd-pill{ font-size:18px; padding:6px 16px; opacity:.5; } @S .apv-btn .msd-pill.apv-pick{ opacity:1; box-shadow:0 0 0 2px currentColor; }
  @S .apv-log{ font-size:17px; color:var(--x-text); padding:8px 12px; border-radius:10px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); line-height:1.5; }
  @S .apv-safe{ display:flex; flex-wrap:wrap; gap:8px; } @S .apv-safe .msd-chip{ font-size:16px; }
  @S .apv-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .apv{ gap:10px; } @P .apv-t{ grid-template-columns:1fr auto; } @P .apv-k{ grid-column:1; font-size:15px; } @P .apv-s{ grid-column:2; grid-row:1 / 3; } @P .apv-tn{ font-size:19px; }
  @P .apv-ra{ font-size:16px; } @P .apv-log{ font-size:16px; }
  `,
  stages: [
    {
      title: 'Reads run freely',
      key: 'Reads',
      desc: 'A read-only tool such as lookup_order needs no approval. It runs and it’s logged.',
      status: 'lookup_order · read-only · logged',
      say: "Picture a new hire who handles refunds. They can look up orders as much as they like, and nobody needs to say yes. Same for the agent. A read-only tool like lookup order just runs, and it's logged.",
      run: (m) => {
        m.hide('.apv-req'); m.hide('.apv-log'); m.hide('.apv-safe');
        m.cls('.apv-t', 'apv-on', false); m.cls('.apv-t1', 'apv-on');
        m.cls('.apv-btn .msd-pill', 'apv-pick', false);
        m.text('.apv-ra', 'issue_refund(order_id="ORD-1042", amount_inr=3200)');
        m.after(400, () => m.particles('.apv-flow', { from: '.apv-ag', to: '.apv-t1', count: 4, duration: 700, color: '#3fb950' }));
      },
    },
    {
      title: 'A risky write pauses for a person',
      key: 'pauses',
      desc: 'issue_refund is set to require approval. The run stops and returns the exact arguments to a reviewer.',
      status: 'approval_mode = always_require · paused',
      thinking: true,
      say: "Now the agent decides to issue a refund. That tool is marked always require approval, so the run pauses and hands back an approval request with the exact arguments. Nothing has been sent yet. The money waits for a person.",
      run: (m) => {
        m.cls('.apv-t', 'apv-on', false); m.cls('.apv-t3', 'apv-on');
        m.particles('.apv-flow', { from: '.apv-ag', to: '.apv-t3', count: 4, duration: 700 });
        m.after(700, () => { m.show('.apv-req', 0, true); m.sfx.focus(); });
      },
    },
    {
      title: 'Approve, and it runs',
      key: 'Approve',
      desc: 'The approval response lets the run continue. The trace records the call, the arguments, the approver and the decision.',
      status: 'approved · refund sent · traced',
      say: "The reviewer checks the arguments and approves. The run continues and the refund goes out. The trace records the tool call, the arguments, who approved and when. That's your audit trail.",
      run: (m) => {
        m.show('.apv-req', 0, true);
        m.cls('.apv-yes', 'apv-pick'); m.cls('.apv-no', 'apv-pick', false);
        m.text('.apv-log', 'trace: issue_refund(ORD-1042, 3200) · approved by A. Rao · ran');
        m.after(300, () => { m.show('.apv-log', 0, true); m.sfx.chime(); });
      },
    },
    {
      title: 'Reject, and it never runs',
      key: 'Reject',
      desc: 'A rejected call is not executed. The agent is told no.',
      status: 'rejected · not executed',
      say: "Another request comes in, and this time the reviewer says no. A rejected call never runs. The agent is told the answer was no, and the trace still shows who decided.",
      run: (m) => {
        m.text('.apv-ra', 'issue_refund(order_id="ORD-2210", amount_inr=2900)');
        m.cls('.apv-yes', 'apv-pick', false); m.cls('.apv-no', 'apv-pick');
        m.text('.apv-log', 'trace: issue_refund(ORD-2210, 2900) · rejected by A. Rao · not run');
        m.show('.apv-req', 0, true); m.show('.apv-log', 0, true);
        m.after(300, () => m.sfx.error());
      },
    },
    {
      title: 'A hard limit stops it before approval',
      key: 'hard limit',
      desc: 'A maximum amount is checked inside the tool, whatever the model says. Over it, the call fails before any reviewer is asked.',
      status: 'amount_inr 45000 > 20000 · blocked in code',
      say: "Then someone asks for a refund of forty-five thousand rupees. The tool itself checks the amount, and over twenty thousand it refuses. It happens in code, before any approval, however politely the customer asks. An approval is a person's judgement. A tired reviewer can click yes, so the limit can't live only there.",
      run: (m) => {
        m.cls('.apv-t', 'apv-on', false); m.cls('.apv-t4', 'apv-on');
        m.text('.apv-ra', 'issue_refund(order_id="ORD-3377", amount_inr=45000)');
        m.cls('.apv-yes', 'apv-pick', false); m.cls('.apv-no', 'apv-pick', false);
        m.text('.apv-log', 'ValueError: refunds over 20,000 go to the finance team');
        m.show('.apv-req', 0, true); m.show('.apv-log', 0, true);
        m.after(400, () => { m.shake('.apv-t4'); m.sfx.error(); });
      },
    },
    {
      title: 'Safeguards around the approval',
      key: 'Safeguards',
      desc: 'Least privilege, limits in code, run limits, guardrails and traces. Relax approval only for tools that prove safe.',
      status: 'least privilege · limits · traces',
      say: "Around the approval sit more safeguards. Give the agent only the tools it needs. Put hard limits in code. Cap steps, time and tokens per run so a loop can't run away. Add a guardrail and keep traces. Start with approval on every write, and relax it only for tools that prove safe, never for mistakes you can't undo.",
      run: (m) => {
        m.hide('.apv-req'); m.hide('.apv-log');
        m.cls('.apv-t', 'apv-on', false);
        m.show('.apv-safe', 0, true);
        m.after(500, () => m.sfx.resolve());
      },
    },
  ],
  end: {
    title: 'Approvals plus hard limits',
    sub: 'Reads run free, risky writes wait for a person, and the limits that matter live in code.',
  },
};

export default spec;
