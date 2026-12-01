import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'foundry-deploy-chat-playground',
  lesson: 'deploy-and-chat-in-foundry',
  title: {
    main: 'Deploy first, <em>then chat.</em>',
    sub: 'From a catalog entry to a named deployment, a tuned playground, and code that matches.',
  },
  summary: 'An animation of a product team using the Microsoft Foundry portal. A model in the catalog cannot be used yet, so they deploy gpt-4.1-mini with the deployment name product-writer and the Global Standard type. They chat in the playground with a system message, lower the temperature for focused answers, raise max output tokens when a reply is cut off, then use View code to get code that calls the deployment by name.',
  html: `
  <div class="dpc">
    <div class="dpc-a msd-card">
      <div class="dpc-model"><span>${I.cpu}</span><div><b>gpt-4.1-mini</b><small>Model catalog</small></div><em class="dpc-state">Not deployed</em></div>
      <div class="dpc-form msd-reveal">
        <div class="dpc-f"><small>Deployment name</small><b class="msd-mono dpc-name"></b></div>
        <div class="dpc-f"><small>Deployment type</small><b class="msd-mono dpc-type"></b></div>
      </div>
      <div class="dpc-no msd-reveal">${I.lock}<span>No endpoint yet, so nothing can call it.</span></div>
    </div>
    <div class="dpc-b msd-card msd-reveal">
      <div class="dpc-sys"><small>System message</small><span>You write short, friendly product descriptions.</span></div>
      <div class="dpc-chat">
        <div class="dpc-u"><span>${I.user}</span><p>Describe our brass lamp.</p></div>
        <div class="dpc-r"><span>${I.sparkle}</span><p class="dpc-reply"></p></div>
      </div>
      <div class="dpc-params">
        <div class="dpc-p t"><small>Temperature</small><div class="dpc-bar"><i></i></div><b class="msd-mono dpc-tv">0.7</b><em class="dpc-tl"></em></div>
        <div class="dpc-p k"><small>Max output tokens</small><div class="dpc-bar"><i></i></div><b class="msd-mono dpc-kv">20</b></div>
      </div>
    </div>
    <div class="dpc-code msd-card msd-reveal">
      <div class="dpc-ch"><span>${I.code}</span><b>View code</b></div>
<pre class="msd-mono"><span class="c1">client.chat.completions.create(</span>
  <span class="c2">model="product-writer"</span>,
  <span class="c1">temperature=0.2, max_tokens=150</span>,
  <span class="c1">messages=[system, user])</span></pre>
      <span class="dpc-same msd-pill ok">${I.check}Same as the playground</span>
    </div>
  </div>`,
  css: `
  @S .dpc{ position:relative; height:100%; display:grid; grid-template-columns:1fr 1.3fr; gap:18px; }
  @S .dpc-a{ padding:18px; display:flex; flex-direction:column; gap:14px; align-self:start; }
  @S .dpc-model{ display:flex; align-items:center; gap:12px; }
  @S .dpc-model > span{ width:50px; height:50px; border-radius:14px; display:grid; place-items:center; background:rgb(58 160 255 / .14); color:var(--x-a1); flex-shrink:0; }
  @S .dpc-model > span svg{ width:30px; height:30px; }
  @S .dpc-model b{ display:block; color:#fff; font-size:23px; } @S .dpc-model small{ color:var(--x-dim); font-size:16px; }
  @S .dpc-state{ margin-left:auto; font-style:normal; font-size:16px; font-weight:800; padding:5px 12px; border-radius:999px; color:var(--x-warn); border:1.5px solid var(--x-warn); transition:all .3s; }
  @S .dpc-state.ok{ color:var(--x-ok); border-color:var(--x-ok); background:rgb(63 185 80 / .1); }
  @S .dpc-form{ display:flex; flex-direction:column; gap:10px; }
  @S .dpc-f{ padding:10px 14px; border-radius:12px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); min-height:62px; }
  @S .dpc-f small{ display:block; color:var(--x-dim); font-size:15px; } @S .dpc-f b{ color:var(--x-cyan); font-size:21px; min-height:26px; display:block; }
  @S .dpc-no{ display:flex; align-items:center; gap:10px; color:var(--x-warn); font-size:19px; }
  @S .dpc-no svg{ width:24px; height:24px; flex-shrink:0; }
  @S .dpc-b{ padding:16px; display:flex; flex-direction:column; gap:12px; }
  @S .dpc-sys{ padding:10px 14px; border-radius:12px; background:rgb(180 140 255 / .1); border:1.5px solid rgb(180 140 255 / .35); }
  @S .dpc-sys small{ display:block; color:var(--x-you); font-size:15px; font-weight:800; } @S .dpc-sys span{ color:#fff; font-size:19px; }
  @S .dpc-chat{ display:flex; flex-direction:column; gap:10px; }
  @S .dpc-chat > div{ display:flex; gap:10px; align-items:flex-start; }
  @S .dpc-chat > div > span{ width:38px; height:38px; flex-shrink:0; border-radius:11px; display:grid; place-items:center; background:rgb(180 140 255 / .16); color:var(--x-you); }
  @S .dpc-chat .dpc-r > span{ background:rgb(58 160 255 / .14); color:var(--x-a1); }
  @S .dpc-chat span svg{ width:22px; height:22px; }
  @S .dpc-chat p{ margin:0; padding:10px 14px; border-radius:14px; font-size:20px; line-height:1.4; color:#fff; background:rgb(255 255 255 / .05); border:1.5px solid var(--x-line); }
  @S .dpc-reply:empty{ display:none; }
  @S .dpc-params{ display:flex; flex-direction:column; gap:10px; }
  @S .dpc-p{ display:grid; grid-template-columns:auto 1fr auto; align-items:center; gap:10px; padding:8px 12px; border-radius:12px; border:1.5px solid var(--x-line); transition:all .3s; }
  @S .dpc-p small{ color:var(--x-dim); font-size:17px; min-width:150px; }
  @S .dpc-p b{ color:#fff; font-size:20px; min-width:46px; text-align:right; }
  @S .dpc-p em{ grid-column:1 / -1; font-style:normal; color:var(--x-cyan); font-size:17px; } @S .dpc-p em:empty{ display:none; }
  @S .dpc-bar{ height:10px; border-radius:6px; background:rgb(255 255 255 / .08); overflow:hidden; }
  @S .dpc-bar i{ display:block; height:100%; width:35%; background:var(--x-a1); border-radius:6px; transition:width .6s; }
  @S .dpc-p.hot{ border-color:var(--x-cyan); box-shadow:0 0 24px rgb(34 211 238 / .22); }
  @S .dpc-code{ position:absolute; inset:auto 0 0 0; z-index:7; padding:16px 18px; display:flex; flex-direction:column; gap:10px; background:rgb(14 20 32 / .97); border:1.5px solid rgb(58 160 255 / .5); }
  @S .dpc-ch{ display:flex; align-items:center; gap:10px; color:var(--x-a1); } @S .dpc-ch svg{ width:26px; height:26px; } @S .dpc-ch b{ color:#fff; font-size:22px; }
  @S .dpc-code pre{ margin:0; font-size:18px; line-height:1.5; color:var(--x-dim); white-space:pre-wrap; }
  @S .dpc-code .c2{ color:var(--x-cyan); font-weight:800; }
  @S .dpc-same{ align-self:flex-start; } @S .dpc-same svg{ width:20px; height:20px; margin-right:6px; vertical-align:middle; }
  @P .dpc{ grid-template-columns:1fr; gap:12px; align-content:start; }
  @P .dpc-a{ align-self:stretch; padding:14px; } @P .dpc-f{ min-height:54px; }
  @P .dpc-p small{ min-width:0; font-size:15px; } @P .dpc-chat p{ font-size:18px; } @P .dpc-code pre{ font-size:15px; }
  `,
  stages: [
    {
      title: 'A catalog entry can’t be used yet',
      key: 'can’t be used',
      desc: 'The model catalog is a list. Until you deploy, there’s no endpoint to call.',
      status: 'gpt-4.1-mini · not deployed',
      say: "A product team finds gpt-4.1-mini in the Foundry model catalog. But the catalog is only a list. Until you deploy a model, there's nothing in your resource to chat with.",
      run: (m) => {
        m.cls('.dpc-state', 'ok', false);
        m.text('.dpc-state', 'Not deployed');
        m.show('.dpc-no', 0, true);
        m.after(700, () => m.shake('.dpc-model'));
      },
    },
    {
      title: 'Deploy it: name and type',
      key: 'Deploy',
      desc: 'Choose a deployment name and a deployment type. Global Standard is the default.',
      status: 'deploy · product-writer · Global Standard',
      say: 'So they select Deploy. They give it a deployment name, product-writer, and pick the deployment type. Global Standard is the default, and you pay per token.',
      run: (m) => {
        m.hide('.dpc-no');
        m.show('.dpc-form', 0, true);
        m.type('.dpc-name', 'product-writer', 40);
        m.after(900, () => m.type('.dpc-type', 'Global Standard', 30));
        m.after(1900, () => { m.text('.dpc-state', 'Deployed'); m.cls('.dpc-state', 'ok'); m.sfx.chime(); });
      },
    },
    {
      title: 'Chat in the playground',
      key: 'playground',
      desc: 'Add a system message, ask a question and read the reply. No code needed.',
      status: 'playground · system message + chat',
      say: 'Now the chat playground works. They add a system message, ask for a description of a brass lamp, and read the reply, all without writing code.',
      run: (m) => {
        m.hide('.dpc-no');
        m.show('.dpc-form', 0, true);
        m.text('.dpc-name', 'product-writer');
        m.text('.dpc-type', 'Global Standard');
        m.text('.dpc-state', 'Deployed'); m.cls('.dpc-state', 'ok');
        m.show('.dpc-b', 0);
        m.after(600, () => m.type('.dpc-reply', 'A hand-polished brass lamp that glows warm and looks great on any shelf.', 20));
      },
    },
    {
      title: 'Lower temperature, steadier answers',
      key: 'temperature',
      desc: 'Temperature runs from 0 to 2. Low is focused and repeatable, high is more varied.',
      status: 'temperature 0.7 → 0.2 · focused',
      say: "The tone is a bit random from one try to the next. Temperature controls that. Turn it down to 0.2 and the answers get more focused and repeatable. Turn it up and they get more varied.",
      run: (m) => {
        m.show('.dpc-b', 0, true);
        m.text('.dpc-reply', 'A hand-polished brass lamp that glows warm and looks great on any shelf.');
        m.cls('.dpc-p.t', 'hot');
        m.after(300, () => { m.q('.dpc-p.t .dpc-bar i')!.style.width = '10%'; m.text('.dpc-tv', '0.2'); m.text('.dpc-tl', 'low · focused, repeatable'); m.sfx.focus(); });
      },
    },
    {
      title: 'Cut off? Raise max output tokens',
      key: 'max output tokens',
      desc: 'Max output tokens caps the length of a reply. If answers stop mid-sentence, raise it.',
      status: 'max output tokens 20 → 150',
      say: "Next, the reply stops in the middle of a sentence. That's the max output tokens limit. It caps how long each reply can be, so they raise it to 150 and the full answer fits.",
      run: (m) => {
        m.show('.dpc-b', 0, true);
        m.q('.dpc-p.t .dpc-bar i')!.style.width = '10%'; m.text('.dpc-tv', '0.2'); m.text('.dpc-tl', 'low · focused, repeatable');
        m.cls('.dpc-p.t', 'hot', false);
        m.cls('.dpc-p.k', 'hot');
        m.q('.dpc-p.k .dpc-bar i')!.style.width = '12%';
        m.text('.dpc-reply', 'A hand-polished brass lamp that glows warm and looks great on…');
        m.after(1200, () => {
          m.q('.dpc-p.k .dpc-bar i')!.style.width = '70%'; m.text('.dpc-kv', '150');
          m.text('.dpc-reply', 'A hand-polished brass lamp that glows warm and looks great on any shelf. Light it at dusk.');
          m.sfx.pop();
        });
      },
    },
    {
      title: 'View code matches the playground',
      key: 'View code',
      desc: 'View code shows sample code with your deployment name, system message and parameters filled in.',
      status: 'view code · model="product-writer"',
      say: "When it behaves the way they want, they select View code. It shows code with the deployment name and parameters already filled in, so the app behaves like the playground.",
      run: (m) => {
        m.show('.dpc-b', 0, true);
        m.q('.dpc-p.k .dpc-bar i')!.style.width = '70%'; m.text('.dpc-kv', '150');
        m.text('.dpc-reply', 'A hand-polished brass lamp that glows warm and looks great on any shelf. Light it at dusk.');
        m.cls('.dpc-p', 'hot', false);
        m.show('.dpc-code', 0);
        m.after(600, () => m.sfx.resolve());
      },
    },
    {
      title: 'Deploy, chat, tune, copy',
      key: 'Deploy',
      desc: 'Code passes the deployment name as model, not the catalog name.',
      status: 'remember · code calls the deployment name',
      say: "So remember the order. Deploy first, then chat. And in code, the model you pass is the deployment name, product-writer here, not the name in the catalog.",
      run: (m) => {
        m.show('.dpc-b', 0, true);
        m.show('.dpc-code', 0, true);
        m.flash('.dpc-code .c2');
        m.after(500, () => m.sfx.chime());
      },
    },
  ],
  end: {
    title: 'Deploy first, call it by name',
    sub: 'Playground to test, View code to ship the same setup.',
  },
};

export default spec;
