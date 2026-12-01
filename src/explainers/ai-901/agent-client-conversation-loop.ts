import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

const needs: [string, string, string][] = [
  [I.plug, 'Project endpoint', 'from the project overview page'],
  [I.key, 'A credential', 'Entra ID only, DefaultAzureCredential'],
  [I.user, 'The agent’s name', 'hr-helper'],
  [I.chat, 'A conversation', 'holds the chat history'],
];

const PANEL = [0, 1, 2, 3, 4, 4, 5];

function view(m: XApi, n: number) {
  ['.acl-intro', '.acl-needs', '.acl-ver', '.acl-bind', '.acl-chat', '.acl-end'].forEach((k, i) => (i === PANEL[n] ? m.show(k, 0, true) : m.hide(k)));
  const fresh = n === 5;
  m.cls('.acl-chat', 'fresh', fresh);
  m.text('.acl-a2', fresh ? 'Carry forward what? I don’t see an earlier question.' : 'Since you asked about casual leave, here’s its carry-forward rule.');
  m.cls('.acl-a2', 'bad', fresh);
  m.cls('.acl-a2', 'ok', !fresh);
  m.text('.acl-cv', fresh ? 'new conversation each turn' : 'one conversation, reused');
}

const spec: ExplainerSpec = {
  id: 'agent-client-conversation-loop',
  lesson: 'agent-client-app',
  title: {
    main: 'Put your agent <em>inside your app.</em>',
    sub: 'A project client, the agent’s name and one conversation, so follow-up questions work.',
  },
  summary: 'An animation of a small Python client app talking to a Foundry agent called hr-helper. It lists what the app needs, shows an agent version created from code, binds the OpenAI client to the agent by name, and holds a two-question chat that works because one conversation is reused. It then shows the mistake of creating a new conversation every turn, and ends with clean-up and the exam points.',
  html: `
  <div class="acl">
    <div class="acl-intro msd-card msd-reveal">
      <div class="acl-flow">
        <div><span>${I.users}</span><b>Staff</b><small>intranet, Teams, a command-line tool</small></div>
        <i>${I.arrow}</i>
        <div><span>${I.app}</span><b>Client app</b><small>a few lines of Python</small></div>
        <i>${I.arrow}</i>
        <div class="agent"><span>${I.user}</span><b>hr-helper</b><small>built and tested in Foundry</small></div>
      </div>
    </div>
    <div class="acl-needs msd-reveal">
      ${needs.map(([ic, t, s]) => `<div class="msd-card acl-n"><span>${ic}</span><div><b>${t}</b><small>${s}</small></div></div>`).join('')}
    </div>
    <div class="acl-ver msd-card msd-reveal">
      <span class="msd-label">Optional: create the agent from code</span>
      <code>project.agents.create_version(agent_name="hr-helper", ...)</code>
      <div class="acl-vs"><span class="v">hr-helper v1</span><span class="v">hr-helper v2</span><span class="v new">hr-helper v3</span></div>
      <small>Each call makes a new, immutable version. Keep the definition in source control. The model is your deployment name.</small>
    </div>
    <div class="acl-bind msd-card msd-reveal">
      <span class="msd-label">Bind the client to the agent</span>
      <code>openai = project.get_openai_client(agent_name="hr-helper")</code>
      <div class="acl-flow2">
        <div><b>responses.create</b><small>conversation = id, input = question</small></div>
        <i>${I.arrow}</i>
        <div class="agent"><b>hr-helper</b><small>replies with its instructions</small></div>
      </div>
    </div>
    <div class="acl-chat msd-card msd-reveal">
      <div class="acl-cvr"><span>${I.chat}</span><b class="acl-cv">one conversation, reused</b></div>
      <div class="acl-b you">How many casual leave days do I get?</div>
      <div class="acl-b bot">Here’s the yearly casual leave allowance from the handbook.</div>
      <div class="acl-b you">Can I carry them forward?</div>
      <div class="acl-b bot acl-a2">Since you asked about casual leave, here’s its carry-forward rule.</div>
    </div>
    <div class="acl-end msd-card msd-reveal">
      <span class="msd-label">Tidy up, then remember three things</span>
      <ul>
        <li><span>${I.x}</span>Delete conversations you no longer need</li>
        <li><span>${I.x}</span>Don’t create a new agent version every time the app starts</li>
        <li><span>${I.check}</span>AIProjectClient, project endpoint, Entra ID credential</li>
        <li><span>${I.check}</span>One conversation reused across turns</li>
        <li><span>${I.check}</span>model = your deployment name</li>
      </ul>
    </div>
  </div>`,
  css: `
  @S .acl{ position:relative; height:100%; display:grid; }
  @S .acl > *{ grid-area:1 / 1; align-self:center; }
  @S .acl > :not(.show){ pointer-events:none; }
  @S .acl-intro{ padding:28px 22px; }
  @S .acl-flow, @S .acl-flow2{ display:flex; align-items:center; gap:14px; }
  @P .acl-flow{ flex-direction:column; }
  @S .acl-flow > div, @S .acl-flow2 > div{ flex:1; width:100%; display:flex; flex-direction:column; align-items:center; text-align:center; gap:8px; padding:22px 14px; border-radius:20px; border:1.5px solid var(--x-line); background:rgb(255 255 255 / .04); }
  @S .acl-flow .agent, @S .acl-flow2 .agent{ border-color:var(--x-you); }
  @S .acl-flow span{ color:var(--x-a1); } @S .acl-flow .agent span{ color:var(--x-you); } @S .acl-flow span svg{ width:52px; height:52px; }
  @S .acl-flow b, @S .acl-flow2 b{ color:#fff; font-size:27px; } @S .acl-flow small, @S .acl-flow2 small{ color:var(--x-dim); font-size:21px; }
  @S .acl-flow > i, @S .acl-flow2 > i{ color:var(--x-dim); } @S .acl-flow > i svg, @S .acl-flow2 > i svg{ width:34px; height:34px; } @P .acl-flow > i svg{ transform:rotate(90deg); }
  @S .acl-needs{ display:grid; gap:16px; }
  @L .acl-needs{ grid-template-columns:1fr 1fr; }
  @S .acl-n{ display:flex; align-items:center; gap:16px; padding:22px; }
  @S .acl-n span{ color:var(--x-cyan); flex-shrink:0; } @S .acl-n span svg{ width:42px; height:42px; }
  @S .acl-n b{ display:block; color:#fff; font-size:27px; } @S .acl-n small{ color:var(--x-dim); font-size:22px; }
  @S .acl-ver, @S .acl-bind, @S .acl-end{ padding:26px; display:flex; flex-direction:column; gap:18px; align-items:flex-start; }
  @S .acl code{ font-family:var(--x-mono); color:#dcdcaa; font-size:22px; line-height:1.4; word-break:break-word; }
  @S .acl-ver small{ color:var(--x-dim); font-size:23px; line-height:1.4; }
  @S .acl-vs{ display:flex; flex-wrap:wrap; gap:12px; }
  @S .acl-vs .v{ padding:10px 18px; border-radius:14px; border:1.5px solid var(--x-line); color:var(--x-dim); font-family:var(--x-mono); font-size:22px; }
  @S .acl-vs .v.new{ border-color:var(--x-you); color:var(--x-you); background:rgb(180 140 255 / .1); }
  @S .acl-flow2{ width:100%; }
  @S .acl-chat{ padding:24px; display:flex; flex-direction:column; gap:14px; }
  @S .acl-cvr{ display:flex; align-items:center; gap:12px; padding:10px 16px; border-radius:14px; border:1.5px solid var(--x-ok); color:var(--x-ok); align-self:flex-start; transition:all .3s; }
  @S .acl-cvr svg{ width:30px; height:30px; } @S .acl-cvr b{ font-family:var(--x-mono); font-size:22px; }
  @S .acl-chat.fresh .acl-cvr{ border-color:var(--x-bad); color:var(--x-bad); }
  @S .acl-b{ max-width:88%; padding:14px 20px; border-radius:20px; font-size:25px; line-height:1.3; color:#fff; }
  @S .acl-b.you{ align-self:flex-end; background:rgb(58 160 255 / .22); border:1.5px solid rgb(58 160 255 / .5); }
  @S .acl-b.bot{ align-self:flex-start; background:rgb(255 255 255 / .06); border:1.5px solid var(--x-line); }
  @S .acl-b.bot.bad{ border-color:var(--x-bad); } @S .acl-b.bot.ok{ border-color:var(--x-ok); }
  @S .acl-end ul{ list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:14px; }
  @S .acl-end li{ display:flex; align-items:center; gap:14px; color:#fff; font-size:25px; line-height:1.3; }
  @S .acl-end li span{ flex-shrink:0; color:var(--x-ok); } @S .acl-end li:nth-child(-n+2) span{ color:var(--x-warn); } @S .acl-end li svg{ width:32px; height:32px; }
  `,
  stages: [
    {
      title: 'Great in the portal, now in the app',
      key: 'in the app',
      desc: 'Staff want the agent in the intranet, Teams or a command-line tool. A client app sends their messages to it.',
      status: 'agent → client app',
      say: "The HR helper agent works well in Foundry. But staff won't open the portal to use it. They want it in the intranet, or a Teams bot. So a small client app passes their questions to the agent and prints the answers.",
      run: (m) => { view(m, 0); m.after(150, () => m.sfx.whoosh()); },
    },
    {
      title: 'Four things the app needs',
      key: 'Four things',
      desc: 'The project endpoint, a Microsoft Entra ID credential, the agent’s name, and a conversation for the history.',
      status: 'endpoint · credential · agent · conversation',
      say: "The app needs four things. The project endpoint. A credential, which is Microsoft Entra ID only, so DefaultAzureCredential and a managed identity with the Foundry User role in Azure. The agent's name. And a conversation to hold the chat history.",
      run: (m) => { view(m, 1); m.qa('.acl-n').forEach((e, i) => m.after(i * 450, () => m.punch('.acl-n:nth-child(' + (i + 1) + ')', i))); },
    },
    {
      title: 'Optional: create it from code',
      key: 'from code',
      desc: 'create_version makes a new immutable agent version. The model you give is your deployment name.',
      status: 'agents.create_version · v3',
      say: "If you built the agent in the portal, you can skip this step. Creating it from code is handy when you want the definition in source control. Each create version call makes a new, immutable version, and the model is your deployment name.",
      run: (m) => { view(m, 2); m.after(500, () => m.sfx.pop()); },
    },
    {
      title: 'Point the client at the agent',
      key: 'agent',
      desc: 'get_openai_client with the agent name sends every request to hr-helper.',
      status: 'get_openai_client(agent_name)',
      say: "Next, get an OpenAI client with the agent name. Now every responses.create call goes to hr-helper, using the instructions and tools stored in Foundry, and your app doesn't need to repeat them.",
      run: (m) => { view(m, 3); m.after(400, () => m.sfx.data()); },
    },
    {
      title: 'One conversation, many turns',
      key: 'One conversation',
      desc: 'Create the conversation once, outside the loop, and pass its id with each question.',
      status: 'conversations.create · loop',
      say: "Create one conversation before the loop, and pass its id on every turn. Ask how many casual leave days you get, then ask, can I carry them forward. The second question works because the conversation already holds the first.",
      run: (m) => { view(m, 4); m.after(300, () => m.sfx.blip(2)); m.after(1200, () => m.sfx.chime()); },
    },
    {
      title: 'The mistake: a new one each turn',
      key: 'mistake',
      desc: 'Create a fresh conversation inside the loop and the agent has no idea what “them” means.',
      status: 'new conversation each turn · no memory',
      say: "Here's the common mistake. If you create a fresh conversation inside the loop, the agent starts empty every time. Then the word them has nothing to point at, and the answer falls apart.",
      run: (m) => { view(m, 5); m.after(300, () => m.shake('.acl-a2')); },
    },
    {
      title: 'Tidy up, and what to remember',
      key: 'Tidy up',
      desc: 'Delete test conversations, reference the agent by name, and remember the three exam points.',
      status: 'clean-up · exam points',
      say: "Tidy up after tests. Delete conversations you don't need, and don't create a new agent version every time the app starts. For the exam, remember the project client with Entra ID, one conversation reused across turns, and the deployment name as the model.",
      run: (m) => { view(m, 6); m.after(300, () => m.sfx.resolve()); },
    },
  ],
  end: {
    title: 'Client, agent name, one conversation',
    sub: 'AIProjectClient with Entra ID, the agent by name, and a conversation that lives across turns.',
  },
};

export default spec;
