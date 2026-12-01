import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'foundry-keyless-private',
  lesson: 'secure-foundry-identity-and-networking',
  title: {
    main: 'Remove the key. <em>Then close the door.</em>',
    sub: 'Managed identity, the Foundry User role, disabled key auth, a private endpoint and Azure Policy.',
  },
  summary: 'An animation of a web app whose model API key is committed to a public repo and abused by bots. The fix: give the app a managed identity, assign it the Foundry User role, let it call with a Microsoft Entra token, disable key authentication so a key request returns 403, set public network access to Disabled, reach the resource through a private endpoint with a private DNS zone, and keep it that way with Azure Policy.',
  html: `
  <div class="fkp">
    <div class="fkp-app msd-card">
      <div class="fkp-h"><span class="fkp-ic">${I.app}</span><span><b>fabrikam-web</b><small>web app</small></span>
        <span class="fkp-mi msd-pill accent msd-pop">${I.user}<span>managed identity</span></span></div>
      <div class="fkp-code msd-editor"><div class="body">
        <div class="fkp-c1"><span class="kw">API_KEY</span> = <span class="st">"…"</span> <span class="cm"># in .env</span></div>
        <div class="fkp-c2 msd-reveal">cred = <span class="fn">DefaultAzureCredential</span>()</div>
        <div class="fkp-c3 msd-reveal"><span class="fn">get_bearer_token_provider</span>(cred, …)</div>
      </div></div>
    </div>
    <div class="fkp-bot msd-node"><span class="ic">${I.code}</span><span><b>Public repo and bots</b><small class="fkp-bs">.env committed by mistake</small></span></div>
    <div class="fkp-entra msd-node msd-reveal"><span class="ic">${I.shield}</span><span><b>Microsoft Entra ID</b><small>issues the token</small></span></div>
    <div class="fkp-fd msd-card">
      <div class="fkp-h"><span class="fkp-ic">${I.brain}</span><span><b>contoso-ai</b><small>Foundry resource</small></span></div>
      <div class="fkp-role msd-chip msd-reveal">${I.key}Foundry User · narrowest scope</div>
      <div class="fkp-row"><span>Key authentication</span><b class="fkp-auth">On</b></div>
      <div class="fkp-row"><span>Public network access</span><b class="fkp-pub">Enabled</b></div>
      <div class="fkp-res msd-mono">waiting for a request</div>
    </div>
    <div class="fkp-vnet msd-node msd-reveal"><span class="ic">${I.net}</span><span><b>VNet · private endpoint</b><small>private DNS zone linked</small></span></div>
    <div class="fkp-pol msd-node msd-reveal"><span class="ic">${I.gear}</span><span><b>Azure Policy</b><small>deny public access</small></span></div>
    <div class="fkp-flow"></div>
  </div>`,
  css: `
  @S .fkp{ position:relative; height:100%; display:grid; gap:18px; grid-template-columns:1.2fr 0.8fr 1.1fr; grid-template-rows:1fr auto; grid-template-areas:"app entra fd" "bot vnet pol"; }
  @S .fkp-app{ grid-area:app; padding:18px; display:flex; flex-direction:column; gap:14px; min-width:0; transition:border-color .3s, box-shadow .3s; }
  @S .fkp-h{ display:flex; align-items:center; gap:12px; flex-wrap:wrap; }
  @S .fkp-h b{ display:block; color:#fff; font-size:24px; } @S .fkp-h small{ display:block; color:var(--x-dim); font-size:17px; font-family:var(--x-mono); }
  @S .fkp-ic{ width:52px; height:52px; border-radius:14px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; }
  @S .fkp-ic svg{ width:30px; height:30px; }
  @S .fkp-mi{ font-size:17px; padding:7px 14px; } @S .fkp-mi svg{ width:22px; height:22px; }
  @S .fkp-code .body{ font-size:17px; line-height:1.7; padding:14px 16px; } @S .fkp-code .body > div{ white-space:nowrap; }
  @S .fkp-c1{ transition:opacity .3s; } @S .fkp-c1.fkp-gone{ text-decoration:line-through; opacity:.4; }
  @S .msd-node b{ display:block; color:#fff; font-size:22px; } @S .msd-node small{ display:block; color:var(--x-dim); font-size:16px; margin-top:3px; font-weight:600; }
  @S .fkp-bot{ grid-area:bot; } @S .fkp-entra{ grid-area:entra; flex-direction:column; text-align:center; justify-content:center; align-self:center; }
  @S .fkp-entra.fkp-lit{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1), 0 0 40px rgb(58 160 255 / .25); }
  @S .fkp-fd{ grid-area:fd; padding:18px; display:flex; flex-direction:column; gap:12px; min-width:0; transition:border-color .3s, box-shadow .3s; }
  @S .fkp-fd.fkp-bad{ border-color:var(--x-bad); box-shadow:0 0 0 1px var(--x-bad); }
  @S .fkp-fd.fkp-good{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok), 0 0 40px rgb(63 185 80 / .2); }
  @S .fkp-role{ align-self:flex-start; font-size:17px; }
  @S .fkp-row{ display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 14px; border-radius:12px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); font-size:19px; color:var(--x-text); }
  @S .fkp-row b{ font-family:var(--x-mono); color:var(--x-warn); } @S .fkp-row b.fkp-off{ color:var(--x-ok); }
  @S .fkp-res{ font-size:17px; color:var(--x-dim); padding-top:4px; } @S .fkp-res.fkp-r-ok{ color:var(--x-ok); } @S .fkp-res.fkp-r-bad{ color:var(--x-bad); }
  @S .fkp-vnet{ grid-area:vnet; } @S .fkp-pol{ grid-area:pol; }
  @S .fkp-vnet.fkp-lit, @S .fkp-pol.fkp-lit{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok); }
  @S .fkp-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .fkp{ grid-template-columns:1fr 1fr; grid-template-rows:auto auto auto auto auto; grid-template-areas:"app app" "bot entra" "fd fd" "vnet pol"; gap:16px; }
  @P .fkp-code .body{ font-size:22px; } @P .fkp-entra{ flex-direction:row; text-align:left; align-self:stretch; justify-content:flex-start; }
  @P .fkp-row{ font-size:23px; } @P .fkp-res{ font-size:21px; }
  `,
  stages: [
    {
      title: 'A key in a repo gets abused',
      key: 'abused',
      desc: 'Bots find the committed key in minutes and call the model deployment. Every request looks like the real app.',
      status: '.env committed · key in use by bots',
      say: "A developer at Fabrikam commits the dot env file by mistake. Bots find the key within minutes and start calling the model deployment. Every request looks like the real app, and the bill climbs.",
      run: (m) => {
        m.after(400, () => m.particles('.fkp-flow', { from: '.fkp-c1', to: '.fkp-bot', count: 5, duration: 800, color: '#f44a6a' }));
        m.after(1300, () => {
          m.cls('.fkp-bot', 'down');
          m.text('.fkp-bs', 'key copied by bots');
          m.particles('.fkp-flow', { from: '.fkp-bot', to: '.fkp-fd', count: 6, duration: 800, color: '#f44a6a' });
        });
        m.after(2100, () => {
          m.cls('.fkp-fd', 'fkp-bad');
          m.text('.fkp-res', 'bot request with key → 200 · bill climbs');
          m.cls('.fkp-res', 'fkp-r-bad');
          m.shake('.fkp-fd');
        });
      },
    },
    {
      title: 'Give the app an identity',
      key: 'identity',
      desc: 'Turn on a managed identity. The code creates a DefaultAzureCredential and holds no secret.',
      status: 'managed identity · on · no key in code',
      say: "Rotating the key fixes today's leak, not the design. So remove the key. Turn on a managed identity for the app, and in code just create a Default Azure Credential. There's nothing left to leak.",
      run: (m) => {
        m.cls('.fkp-fd', 'fkp-bad', false);
        m.cls('.fkp-bot', 'down', false);
        m.cls('.fkp-bot', 'msd-recede');
        m.text('.fkp-bs', 'nothing to steal');
        m.text('.fkp-res', 'waiting for a request');
        m.cls('.fkp-res', 'fkp-r-bad', false);
        m.cls('.fkp-c1', 'fkp-gone');
        m.show('.fkp-c2', 0, true);
        m.after(500, () => { m.show('.fkp-mi', 0, true); m.sfx.lock(); });
      },
    },
    {
      title: 'A role, then a token',
      key: 'role',
      desc: 'Assign Foundry User at the narrowest scope. Entra ID issues a token and the call succeeds with no key.',
      status: 'Foundry User · Entra token · 200',
      thinking: true,
      say: "Next, assign the identity the Foundry User role on the resource or project, at the narrowest scope. Entra ID issues a token, the app sends it, and the call works. No key anywhere.",
      run: (m) => {
        m.show('.fkp-entra', 0, true);
        m.show('.fkp-c3', 0, true);
        m.show('.fkp-role', 0, true);
        m.particles('.fkp-flow', { from: '.fkp-mi', to: '.fkp-entra', count: 5, duration: 700 });
        m.after(700, () => m.cls('.fkp-entra', 'fkp-lit'));
        m.after(1000, () => m.particles('.fkp-flow', { from: '.fkp-entra', to: '.fkp-fd', count: 5, duration: 800, color: '#3fb950' }));
        m.after(1800, () => {
          m.cls('.fkp-fd', 'fkp-good');
          m.text('.fkp-res', 'Entra token + Foundry User → 200');
          m.cls('.fkp-res', 'fkp-r-ok');
          m.sfx.chime();
        });
      },
    },
    {
      title: 'Turn the keys off',
      key: 'off',
      desc: 'With local authentication disabled, a request signed with a key fails with 403.',
      status: 'disableLocalAuth = true · key request → 403',
      say: "Once every caller uses Entra ID, disable local authentication. Now a request signed with a key fails with a 403, so even a leaked key is useless.",
      run: (m) => {
        m.cls('.fkp-entra', 'fkp-lit', false);
        m.cls('.fkp-fd', 'fkp-good', false);
        m.text('.fkp-auth', 'Disabled');
        m.cls('.fkp-auth', 'fkp-off');
        m.cls('.fkp-bot', 'msd-recede', false);
        m.cls('.fkp-bot', 'down');
        m.after(300, () => m.particles('.fkp-flow', { from: '.fkp-bot', to: '.fkp-fd', count: 5, duration: 800, color: '#f44a6a' }));
        m.after(1100, () => {
          m.text('.fkp-res', 'request with key → 403');
          m.cls('.fkp-res', 'fkp-r-ok', false);
          m.cls('.fkp-res', 'fkp-r-bad');
          m.shake('.fkp-fd');
          m.sfx.error();
        });
      },
    },
    {
      title: 'Close the public door',
      key: 'public door',
      desc: 'Set public network access to Disabled. The resource no longer answers from the internet at all.',
      status: 'public network access · Disabled',
      say: "Then close the front door. Set public network access to Disabled, and the resource stops answering the open internet at all.",
      run: (m) => {
        m.text('.fkp-pub', 'Disabled');
        m.cls('.fkp-pub', 'fkp-off');
        m.cls('.fkp-fd', 'fkp-good');
        m.text('.fkp-res', 'request from the internet → blocked');
        m.cls('.fkp-res', 'fkp-r-bad');
        m.sfx.lock();
      },
    },
    {
      title: 'Open a private door',
      key: 'private door',
      desc: 'A private endpoint puts the resource on a private IP in your VNet. A linked private DNS zone makes the normal name resolve to it.',
      status: 'private endpoint · account · DNS zone linked',
      say: "Your app still needs a way in. Add a private endpoint in your virtual network, and link the private DNS zones so the normal name resolves to the private IP. Now only traffic from the network gets through.",
      run: (m) => {
        m.show('.fkp-vnet', 0, true);
        m.cls('.fkp-app', 'msd-recede');
        m.particles('.fkp-flow', { from: '.fkp-app', to: '.fkp-vnet', count: 5, duration: 700 });
        m.after(700, () => { m.cls('.fkp-vnet', 'fkp-lit'); m.particles('.fkp-flow', { from: '.fkp-vnet', to: '.fkp-fd', count: 5, duration: 700, color: '#3fb950' }); });
        m.after(1500, () => {
          m.cls('.fkp-app', 'msd-recede', false);
          m.text('.fkp-res', 'from the VNet, private IP → 200');
          m.cls('.fkp-res', 'fkp-r-bad', false);
          m.cls('.fkp-res', 'fkp-r-ok');
          m.sfx.chime();
        });
      },
    },
    {
      title: 'Keep it from drifting',
      key: 'drifting',
      desc: 'Azure Policy denies public access and requires private endpoints. Role policies guard admin roles.',
      status: 'Azure Policy · deny public access · enforced',
      say: "Last, keep it that way. Azure Policy can deny public access and require private endpoints, so the next resource someone creates can't quietly undo all this.",
      run: (m) => {
        m.show('.fkp-pol', 0, true);
        m.after(300, () => { m.cls('.fkp-pol', 'fkp-lit'); m.sfx.ding(); });
        m.after(800, () => m.punch('.fkp-pol', 2));
      },
    },
  ],
  end: {
    title: 'Identity in, keys off, door private',
    sub: 'Managed identity with Foundry User, local auth disabled, a private endpoint with private DNS, and Azure Policy on watch.',
  },
};

export default spec;
