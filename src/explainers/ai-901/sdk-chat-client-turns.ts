import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

const checks: [string, string, string][] = [
  [I.cpu, 'A project with a deployed model', 'gpt-4.1-mini'],
  [I.plug, 'The project endpoint', 'saved in FOUNDRY_PROJECT_ENDPOINT'],
  [I.code, 'The packages', 'azure-ai-projects, azure-identity'],
  [I.key, 'A signed-in identity', 'Foundry User role, az login'],
];

function view(m: XApi, n: number) {
  const on = ['.scc-app', '.scc-chk', '.scc-code', '.scc-chat', '.scc-rec'];
  const idx = [0, 1, 2, 3, 3, 4][n] ?? 4;
  on.forEach((k, i) => (i === idx ? m.show(k, 0, true) : m.hide(k)));
  m.cls('.scc-chat', 'mem', n === 4);
  m.text('.scc-r2', n === 4 ? 'Munnar has plenty of hotels, from homestays to resorts.' : 'Which place do you mean?');
  m.cls('.scc-r2', 'bad', n !== 4);
  m.cls('.scc-r2', 'ok', n === 4);
}

const spec: ExplainerSpec = {
  id: 'sdk-chat-client-turns',
  lesson: 'chat-app-with-foundry-sdk',
  title: {
    main: 'From the playground <em>into your own app.</em>',
    sub: 'Connect with the Foundry SDK, call the deployment by name, and keep the conversation.',
  },
  summary: 'An animation showing how a travel app calls a deployed model with the Foundry SDK in Python. It lists what must be ready, then walks through AIProjectClient with DefaultAzureCredential, get_openai_client and responses.create using the deployment name. A first version forgets the previous question, and a second version passes a conversation id so a follow-up question is understood.',
  html: `
  <div class="scc">
    <div class="scc-app msd-card msd-reveal">
      <div class="scc-flow">
        <div><span>${I.users}</span><b>Customers</b><small>use your app, not ai.azure.com</small></div>
        <i>${I.arrow}</i>
        <div><span>${I.code}</span><b>A few lines of Python</b><small>the Foundry SDK</small></div>
        <i>${I.arrow}</i>
        <div><span>${I.cpu}</span><b>Your model</b><small>deployed in the project</small></div>
      </div>
    </div>
    <div class="scc-chk msd-reveal">
      ${checks.map(([ic, t, s], i) => `<div class="msd-card scc-ci"><span>${ic}</span><div><b>${i + 1}. ${t}</b><small>${s}</small></div></div>`).join('')}
    </div>
    <div class="scc-code msd-card msd-reveal">
      <div class="scc-ln"><code>project = AIProjectClient(</code><em>connect with Entra ID, no API key</em></div>
      <div class="scc-ln in"><code>endpoint=..., credential=DefaultAzureCredential())</code></div>
      <div class="scc-ln"><code>openai = project.get_openai_client()</code><em>already points at your project</em></div>
      <div class="scc-ln"><code>openai.responses.create(</code></div>
      <div class="scc-ln in"><code>model="gpt-4.1-mini",</code><em>the deployment name</em></div>
      <div class="scc-ln in"><code>input="Good time to visit Munnar?")</code></div>
      <div class="scc-ln"><code>print(response.output_text)</code><em>the reply</em></div>
    </div>
    <div class="scc-chat msd-card msd-reveal">
      <div class="scc-conv"><span>${I.chat}</span><b>conversation id: conv_01</b><small>earlier turns added for you</small></div>
      <div class="scc-b you">Good time of year to visit Munnar?</div>
      <div class="scc-b bot">Winter and early spring are cool and clear.</div>
      <div class="scc-b you">And what about hotels there?</div>
      <div class="scc-b bot scc-r2">Which place do you mean?</div>
    </div>
    <div class="scc-rec msd-card msd-reveal">
      <span class="msd-label">Know the pieces by name</span>
      <div class="scc-names">
        <span>azure-ai-projects</span><span>AIProjectClient</span><span>DefaultAzureCredential</span>
        <span>get_openai_client()</span><span>responses.create</span><span>output_text</span>
        <span>model = deployment name</span><span>conversation or previous_response_id</span>
      </div>
    </div>
  </div>`,
  css: `
  @S .scc{ position:relative; height:100%; display:grid; }
  @S .scc > *{ grid-area:1 / 1; align-self:center; }
  @S .scc > :not(.show){ pointer-events:none; }
  @S .scc-app{ padding:30px 24px; }
  @S .scc-flow{ display:flex; align-items:center; gap:14px; }
  @P .scc-flow{ flex-direction:column; }
  @S .scc-flow > div{ flex:1; width:100%; display:flex; flex-direction:column; align-items:center; text-align:center; gap:8px; padding:22px 14px; border-radius:20px; border:1.5px solid var(--x-line); background:rgb(255 255 255 / .04); }
  @S .scc-flow span{ color:var(--x-a1); } @S .scc-flow span svg{ width:52px; height:52px; }
  @S .scc-flow b{ color:#fff; font-size:27px; } @S .scc-flow small{ color:var(--x-dim); font-size:21px; }
  @S .scc-flow > i{ color:var(--x-dim); } @S .scc-flow > i svg{ width:34px; height:34px; } @P .scc-flow > i svg{ transform:rotate(90deg); }
  @S .scc-chk{ display:grid; gap:16px; }
  @L .scc-chk{ grid-template-columns:1fr 1fr; }
  @S .scc-ci{ display:flex; align-items:center; gap:16px; padding:20px 22px; }
  @S .scc-ci span{ color:var(--x-cyan); flex-shrink:0; } @S .scc-ci span svg{ width:42px; height:42px; }
  @S .scc-ci b{ display:block; color:#fff; font-size:26px; } @S .scc-ci small{ color:var(--x-dim); font-size:22px; }
  @S .scc-code{ padding:22px 24px; display:flex; flex-direction:column; gap:10px; }
  @S .scc-ln{ display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 18px; }
  @S .scc-ln.in{ padding-left:34px; }
  @S .scc-ln code{ font-family:var(--x-mono); color:#d4d4d4; font-size:23px; }
  @S .scc-ln em{ font-style:normal; color:var(--x-cyan); font-size:21px; }
  @S .scc-chat{ padding:24px; display:flex; flex-direction:column; gap:14px; }
  @S .scc-conv{ display:none; align-items:center; gap:12px; padding:10px 16px; border-radius:14px; border:1.5px solid var(--x-ok); color:var(--x-ok); }
  @S .scc-conv svg{ width:30px; height:30px; } @S .scc-conv b{ font-family:var(--x-mono); font-size:22px; } @S .scc-conv small{ color:var(--x-dim); font-size:20px; margin-left:auto; }
  @S .scc-chat.mem .scc-conv{ display:flex; }
  @S .scc-b{ max-width:86%; padding:14px 20px; border-radius:20px; font-size:26px; line-height:1.3; color:#fff; }
  @S .scc-b.you{ align-self:flex-end; background:rgb(58 160 255 / .22); border:1.5px solid rgb(58 160 255 / .5); }
  @S .scc-b.bot{ align-self:flex-start; background:rgb(255 255 255 / .06); border:1.5px solid var(--x-line); }
  @S .scc-b.bot.bad{ border-color:var(--x-bad); } @S .scc-b.bot.ok{ border-color:var(--x-ok); }
  @S .scc-rec{ padding:26px; display:flex; flex-direction:column; gap:16px; }
  @S .scc-names{ display:flex; flex-wrap:wrap; gap:12px; }
  @S .scc-names span{ padding:9px 18px; border-radius:999px; border:1.5px solid var(--x-a1); color:var(--x-a1); font-family:var(--x-mono); font-size:22px; font-weight:600; }
  `,
  stages: [
    {
      title: 'Your customers aren’t in the portal',
      key: 'your own app',
      desc: 'The playground is for testing. Real users reach the model through your app.',
      status: 'playground → your app',
      say: "The model works in the playground. But your customers won't log in to the Foundry portal. They'll use your website or your bot, and a few lines of code in it have to call the model.",
      run: (m) => { view(m, 0); m.after(150, () => m.sfx.whoosh()); },
    },
    {
      title: 'Four things first',
      key: 'Four things',
      desc: 'A deployed model, the project endpoint, two Python packages, and a signed-in identity with the Foundry User role.',
      status: 'setup · endpoint · packages · role',
      say: "Four things need to be ready. A project with a deployed model. The project endpoint, saved in an environment variable. The azure-ai-projects and azure-identity packages. And a signed-in identity with the Foundry User role.",
      run: (m) => { view(m, 1); m.qa('.scc-ci').forEach((e, i) => m.after(i * 450, () => { m.punch('.scc-ci:nth-child(' + (i + 1) + ')', i); })); },
    },
    {
      title: 'Connect, then call by deployment name',
      key: 'deployment name',
      desc: 'AIProjectClient with DefaultAzureCredential connects. responses.create sends the input to your deployment.',
      status: 'AIProjectClient · responses.create',
      say: "AIProjectClient connects to the project with DefaultAzureCredential, so it uses Microsoft Entra ID and no API key. get_openai_client gives you a client pointed at the project. Then responses.create takes the deployment name as the model, and output_text holds the reply.",
      run: (m) => { view(m, 2); m.qa('.scc-ln').forEach((l, i) => m.after(i * 350, () => m.sfx.tick())); },
    },
    {
      title: 'On its own, each call forgets',
      key: 'forgets',
      desc: 'A second call without history has no idea what “there” means.',
      status: 'no conversation · no memory',
      say: "On its own, each call forgets the one before. Ask about Munnar, then ask about hotels there, and the model has to guess what there means.",
      run: (m) => { view(m, 3); m.after(500, () => m.sfx.error()); },
    },
    {
      title: 'A conversation remembers',
      key: 'conversation',
      desc: 'Create a conversation once, pass its id on every turn, and the service adds the earlier turns for you.',
      status: 'conversations.create · conversation=id',
      say: "So create a conversation once, and pass its id on every turn. The service includes the earlier turns for you, and now the follow-up question about hotels makes sense. You can also chain turns with previous response id.",
      run: (m) => { view(m, 4); m.after(300, () => m.sfx.lock()); m.after(900, () => m.sfx.chime()); },
    },
    {
      title: 'Know the pieces by name',
      key: 'name',
      desc: 'Package, client, credential, openai client, responses.create, output_text, and memory by conversation.',
      status: 'exam · SDK names',
      say: "For the exam, know the pieces by name. The package is azure-ai-projects. The client is AIProjectClient, signed in with DefaultAzureCredential. And for memory across turns, use a conversation or a previous response id.",
      run: (m) => { view(m, 5); m.qa('.scc-names span').forEach((e, i) => m.after(i * 160, () => m.sfx.blip(i))); },
    },
  ],
  end: {
    title: 'Endpoint, identity, deployment name',
    sub: 'Connect with Entra ID, call by deployment name, and keep one conversation per chat.',
  },
};

export default spec;
