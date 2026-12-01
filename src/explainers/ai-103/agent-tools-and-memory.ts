import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const msg = (cls: string, who: 'user' | 'bot', text: string) =>
  `<div class="atm-msg ${who} ${cls} msd-reveal"><span>${who === 'user' ? I.user : I.sparkle}</span><p>${text}</p></div>`;

const spec: ExplainerSpec = {
  id: 'agent-tools-and-memory',
  lesson: 'agents-with-retrieval-functions-and-memory',
  title: {
    main: 'Three gadgets. <em>One helpful agent.</em>',
    sub: 'A function for live data, file search for documents, and memory that survives into the next conversation.',
  },
  summary: 'An animation of a shop agent answering one customer with three tools. A function lets the model ask and the application code run an order lookup. File search reads the return policy documents. Memory extracts the fact that the customer prefers WhatsApp, stores it in a memory store scoped to that user, and recalls it in a brand-new conversation.',
  html: `
  <div class="atm">
    <div class="atm-chat msd-card">
      <div class="atm-top"><span class="msd-label atm-cv">conversation 1</span><span class="msd-pill accent atm-who">${I.user}<span>Priya</span></span></div>
      ${msg('atm-u1', 'user', 'Where is order ORD-1042?')}
      ${msg('atm-a1', 'bot', 'It left the Pune hub today and arrives tomorrow.')}
      ${msg('atm-u2', 'user', 'Can I return it if it doesn’t fit?')}
      ${msg('atm-a2', 'bot', 'Yes, within 30 days. See the returns policy.')}
      ${msg('atm-u3', 'user', 'Please message me on WhatsApp.')}
      ${msg('atm-u4', 'user', 'Any update on my refund?')}
      ${msg('atm-a4', 'bot', 'Sure, I’ll send it on WhatsApp, the way you like.')}
    </div>
    <div class="atm-agent msd-card">
      <span class="atm-ic">${I.brain}</span><span><b>Support agent</b><small>model + instructions + tools</small></span>
    </div>
    <div class="atm-tools">
      <div class="atm-fn msd-node"><span class="ic">${I.gear}</span><span><b>Function</b><small class="atm-fns">lookup_order</small></span></div>
      <div class="atm-fs msd-node"><span class="ic">${I.file}</span><span><b>File search</b><small class="atm-fss">returns policy</small></span></div>
      <div class="atm-mem msd-node"><span class="ic">${I.db}</span><span><b>Memory</b><small class="msd-mono">customer-memory · scope = user</small>
        <em class="atm-fact msd-reveal msd-mono">prefers WhatsApp updates</em></span></div>
    </div>
    <div class="atm-flow"></div>
  </div>`,
  css: `
  @S .atm{ position:relative; height:100%; display:grid; gap:18px; grid-template-columns:1.05fr 1fr; grid-template-rows:auto 1fr; grid-template-areas:"chat agent" "chat tools"; }
  @S .atm-chat{ grid-area:chat; padding:18px; display:flex; flex-direction:column; gap:10px; min-width:0; }
  @S .atm-top{ display:flex; justify-content:space-between; align-items:center; } @S .atm-who{ font-size:17px; padding:6px 14px; }
  @S .atm-msg{ display:none; gap:12px; align-items:flex-start; padding:11px 14px; border-radius:14px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); }
  @S .atm-msg.show{ display:flex; } @S .atm-msg.bot{ border-color:rgb(58 160 255 / .45); }
  @S .atm-msg span{ width:30px; height:30px; flex-shrink:0; color:var(--x-a1); } @S .atm-msg span svg{ width:30px; height:30px; }
  @S .atm-msg p{ margin:0; font-size:20px; line-height:1.35; color:var(--x-text); }
  @S .atm-agent{ grid-area:agent; padding:14px 18px; display:flex; align-items:center; gap:14px; }
  @S .atm-agent b{ display:block; color:#fff; font-size:24px; } @S .atm-agent small{ display:block; color:var(--x-dim); font-size:17px; font-family:var(--x-mono); }
  @S .atm-ic{ width:52px; height:52px; border-radius:14px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; } @S .atm-ic svg{ width:30px; height:30px; }
  @S .atm-tools{ grid-area:tools; display:flex; flex-direction:column; gap:14px; justify-content:center; }
  @S .msd-node b{ display:block; color:#fff; font-size:22px; } @S .msd-node small{ display:block; color:var(--x-dim); font-size:16px; margin-top:3px; font-weight:600; }
  @S .atm-fact{ display:inline-block; margin-top:8px; font-style:normal; font-size:17px; padding:4px 12px; border-radius:100px; background:rgb(63 185 80 / .16); color:var(--x-ok); }
  @S .atm-tools .msd-node.atm-lit{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok), 0 0 40px rgb(63 185 80 / .22); }
  @S .atm-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .atm{ grid-template-columns:1fr; grid-template-rows:auto auto auto; grid-template-areas:"chat" "agent" "tools"; gap:16px; }
  @P .atm-msg p{ font-size:24px; } @P .atm-tools{ flex-direction:row; gap:12px; } @P .atm-tools .msd-node{ flex:1; flex-direction:column; text-align:center; padding:16px 10px; min-width:0; }
  @P .atm-tools small{ font-size:15px; }
  `,
  stages: [
    {
      title: 'A question the model can’t answer alone',
      key: 'can’t answer',
      desc: 'Order status changes by the minute and belongs to one customer. The model needs a tool.',
      status: 'agent · question needs live data',
      say: "Priya asks where her order is. That answer changes by the minute and belongs to her alone, so the model can't just know it. An agent gets tools for exactly this.",
      run: (m) => {
        m.show('.atm-u1', 0, true);
        m.after(500, () => m.particles('.atm-flow', { from: '.atm-u1', to: '.atm-agent', count: 4, duration: 700 }));
      },
    },
    {
      title: 'A function: the model asks, your code runs',
      key: 'your code runs',
      desc: 'The model returns a function call. Your application runs it and sends the result back. The model never runs your code.',
      status: 'function_call → your app → function_call_output',
      thinking: true,
      say: "The model asks for the lookup order function. Your own application code runs it, then sends the result back. The model never runs your code, which is why a function is the safe way to reach private systems.",
      run: (m) => {
        m.text('.atm-fns', 'model asks…');
        m.particles('.atm-flow', { from: '.atm-agent', to: '.atm-fn', count: 4, duration: 700 });
        m.after(800, () => { m.cls('.atm-fn', 'atm-lit'); m.text('.atm-fns', 'your app runs it'); m.sfx.lock(); });
        m.after(1600, () => m.particles('.atm-flow', { from: '.atm-fn', to: '.atm-agent', count: 4, duration: 700, color: '#3fb950' }));
        m.after(2400, () => { m.text('.atm-fns', 'result sent back'); m.show('.atm-a1', 0, true); m.sfx.chime(); });
      },
    },
    {
      title: 'File search reads the policy',
      key: 'policy',
      desc: 'For answers from documents, the agent uses file search, or Azure AI Search for a curated company index.',
      status: 'file_search · returns policy',
      say: "Then she asks about returns. That's not live data, it's a document. So the agent uses file search over the policy files. For a curated company index, you'd point it at Azure AI Search instead.",
      run: (m) => {
        m.cls('.atm-fn', 'atm-lit', false);
        m.text('.atm-fns', 'lookup_order');
        m.show('.atm-u2', 0, true);
        m.after(400, () => m.particles('.atm-flow', { from: '.atm-agent', to: '.atm-fs', count: 4, duration: 700 }));
        m.after(1100, () => { m.cls('.atm-fs', 'atm-lit'); m.sfx.lock(); });
        m.after(1800, () => m.particles('.atm-flow', { from: '.atm-fs', to: '.atm-agent', count: 4, duration: 700, color: '#3fb950' }));
        m.after(2500, () => { m.show('.atm-a2', 0, true); m.sfx.chime(); });
      },
    },
    {
      title: 'Memory keeps what matters',
      key: 'Memory',
      desc: 'Memory extracts a durable fact and stores it in a memory store, scoped to this user.',
      status: 'memory store · customer-memory · scope = user',
      say: "Now Priya says she likes WhatsApp. Memory picks out that durable fact and saves it in a memory store. The scope is set per user, so each customer only ever sees their own memory.",
      run: (m) => {
        m.cls('.atm-fs', 'atm-lit', false);
        m.show('.atm-u3', 0, true);
        m.after(400, () => m.particles('.atm-flow', { from: '.atm-u3', to: '.atm-mem', count: 5, duration: 800 }));
        m.after(1200, () => { m.cls('.atm-mem', 'atm-lit'); m.show('.atm-fact', 0, true); m.sfx.pop(); });
      },
    },
    {
      title: 'A new conversation, still remembered',
      key: 'still remembered',
      desc: 'A conversation holds one chat. Memory is searched in a later one, so the agent already knows.',
      status: 'conversation 2 · memory search → prefers WhatsApp',
      say: "Next week she opens a brand-new conversation. The old chat is gone, but memory search finds her note, so the agent replies the way she likes without asking again.",
      run: (m) => {
        m.hide('.atm-u1, .atm-a1, .atm-u2, .atm-a2, .atm-u3');
        m.text('.atm-cv', 'conversation 2');
        m.show('.atm-u4', 0, true);
        m.after(500, () => m.particles('.atm-flow', { from: '.atm-mem', to: '.atm-agent', count: 5, duration: 800, color: '#3fb950' }));
        m.after(1400, () => { m.show('.atm-a4', 0, true); m.sfx.chime(); });
      },
    },
    {
      title: 'Pick the tool by the verb',
      key: 'verb',
      desc: 'Live data or an action: function. Documents: file search. Facts about a user over time: memory.',
      status: 'function · file search · memory',
      say: "So read the verb. Live status or an action is a function. Search documents is file search. Remember across sessions is memory. And the code behind a function is always your application.",
      run: (m) => {
        m.cls('.atm-mem', 'atm-lit', false);
        m.after(200, () => m.cls('.atm-fn', 'atm-lit'));
        m.after(900, () => { m.cls('.atm-fn', 'atm-lit', false); m.cls('.atm-fs', 'atm-lit'); });
        m.after(1600, () => { m.cls('.atm-fs', 'atm-lit', false); m.cls('.atm-mem', 'atm-lit'); m.sfx.resolve(); });
      },
    },
  ],
  end: {
    title: 'Function, file search, memory',
    sub: 'Live data from your code, answers from documents, and facts that last across conversations.',
  },
};

export default spec;
