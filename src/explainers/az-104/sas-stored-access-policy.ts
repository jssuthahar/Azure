import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'sas-stored-access-policy',
  lesson: 'sas-tokens-and-stored-access-policies',
  title: {
    main: 'Hand over a note, <em>not the key.</em>',
    sub: 'Service SAS, user delegation SAS and the stored access policy that lets you revoke.',
  },
  summary: 'An animation of Fabrikam giving auditors access to an invoices container. Emailing the account key gives full control. A SAS URL with permissions, expiry and a signature limits it. A service SAS is signed with the account key, a user delegation SAS is signed with a key from Microsoft Entra ID and lasts at most 7 days. A stored access policy named auditors-read lets the admin delete the policy so the SAS returns 403 without regenerating any keys.',
  html: `
  <div class="sas">
    <div class="sas-aud msd-node"><span class="ic">${I.user}</span><span><b>Auditor</b><small>outside the tenant</small></span></div>
    <div class="sas-url msd-card">
      <div class="msd-label">Blob URL</div>
      <div class="sas-u msd-mono">…/invoices<span class="sas-q msd-reveal">?<span class="sas-p1">sp=rl</span>&amp;<span class="sas-p2">se=30d</span>&amp;<span class="sas-p3">spr=https</span><span class="sas-p4 msd-reveal">&amp;si=auditors-read</span>&amp;<span class="sas-sig">sig=•••</span></span></div>
      <div class="sas-kind msd-pill accent msd-pop"><span>service SAS</span></div>
    </div>
    <div class="sas-entra msd-node msd-reveal"><span class="ic">${I.shield}</span><span><b>Microsoft Entra ID</b><small>user delegation key</small></span></div>
    <div class="sas-acct msd-card">
      <div class="sas-h"><span class="sas-ic">${I.db}</span><span><b>stcontosoprod</b><small>storage account</small></span></div>
      <div class="sas-key msd-node"><span class="ic">${I.key}</span><span><b>Account key</b><small class="sas-ks">full control, forever</small></span></div>
      <div class="sas-ct msd-node"><span class="ic">${I.file}</span><span><b>invoices</b><small>container</small></span></div>
      <div class="sas-pol msd-chip msd-reveal">policy · auditors-read · rl · 30 days</div>
      <div class="sas-res msd-pill msd-pop"><span class="sas-rt">200 OK</span></div>
    </div>
    <div class="sas-flow"></div>
  </div>`,
  css: `
  @S .sas{ position:relative; height:100%; display:grid; gap:20px; grid-template-columns:1fr 1.05fr; grid-template-rows:auto 1fr auto; grid-template-areas:"aud acct" "url acct" "entra acct"; }
  @S .sas-aud{ grid-area:aud; } @S .sas-url{ grid-area:url; padding:18px; display:flex; flex-direction:column; gap:12px; align-self:start; min-width:0; }
  @S .sas-entra{ grid-area:entra; } @S .sas-acct{ grid-area:acct; padding:20px; display:flex; flex-direction:column; gap:16px; min-width:0; }
  @S .msd-node b{ display:block; color:#fff; font-size:23px; } @S .msd-node small{ display:block; color:var(--x-dim); font-size:17px; font-family:var(--x-mono); margin-top:3px; font-weight:600; }
  @S .sas-u{ font-size:21px; line-height:1.55; color:var(--x-text); word-break:break-all; }
  @S .sas-q{ display:inline; }
  @S .sas-p1,@S .sas-p2,@S .sas-p3{ color:var(--x-a1); } @S .sas-p4{ color:var(--x-warn); } @S .sas-sig{ color:var(--x-ok); }
  @S .sas-kind{ align-self:flex-start; font-size:19px; }
  @S .sas-h{ display:flex; align-items:center; gap:12px; } @S .sas-h b{ display:block; color:#fff; font-size:25px; } @S .sas-h small{ display:block; color:var(--x-dim); font-size:17px; font-family:var(--x-mono); }
  @S .sas-ic{ width:52px; height:52px; border-radius:14px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); } @S .sas-ic svg{ width:30px; height:30px; }
  @S .sas-key.bad{ border-color:var(--x-bad); } @S .sas-key.bad .ic{ background:rgb(244 74 106 / .18); color:var(--x-bad); }
  @S .sas-key.sas-off{ opacity:.35; }
  @S .sas-pol{ align-self:flex-start; font-size:19px; } @S .sas-pol.sas-gone{ opacity:.35; text-decoration:line-through; }
  @S .sas-res{ align-self:flex-start; font-size:22px; }
  @S .sas-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .sas{ grid-template-columns:1fr 1fr; grid-template-rows:auto auto 1fr; grid-template-areas:"aud entra" "url url" "acct acct"; gap:16px; }
  @P .sas-u{ font-size:25px; }
  `,
  stages: [
    {
      title: 'The key is too much',
      key: 'too much',
      desc: 'Emailing the account key gives the auditor full control of every container, with no end date.',
      status: 'account key shared · full control',
      say: "Fabrikam's auditors need to read one container. The old way was to email them the storage account key. That key opens everything in the account, and it never expires.",
      run: (m) => {
        m.show('.sas-aud', 0, true);
        m.cls('.sas-key', 'bad');
        m.particles('.sas-flow', { from: '.sas-key', to: '.sas-aud', count: 6, duration: 1000, color: '#f44a6a' });
        m.after(900, () => { m.text('.sas-ks', 'shared with auditor'); m.shake('.sas-key'); m.sfx.error(); });
      },
    },
    {
      title: 'A SAS says what, and until when',
      key: 'SAS',
      desc: 'A shared access signature is a token on the URL: permissions, expiry, HTTPS only, plus a signature.',
      status: 'sp=rl · se=expiry · spr=https · sig',
      say: "A shared access signature is a token you add to the URL. It carries the permissions, here read and list, an expiry, HTTPS only, and a signature. Storage recomputes the signature, so if anyone edits the token, the request fails.",
      run: (m) => {
        m.cls('.sas-key', 'bad', false);
        m.text('.sas-ks', 'stays with the team');
        m.show('.sas-q', 0, true);
        m.show('.sas-p1, .sas-p2, .sas-p3, .sas-sig', 0, true);
        m.punch('.sas-u', 2);
        m.sfx.lock();
      },
    },
    {
      title: 'Signed with the account key',
      key: 'account key',
      desc: 'A service SAS is signed with the account key and covers one service. It can only be undone by changing that key.',
      status: 'service SAS · signed by account key',
      say: "This is a service SAS. The account key signs it, so the key never leaves your hands, but anything signed with it is only as safe as that key. Shorten the expiry and give only the letters you need.",
      run: (m) => {
        m.show('.sas-kind', 0, true);
        m.particles('.sas-flow', { from: '.sas-key', to: '.sas-sig', count: 5, duration: 900, color: '#3fb950' });
        m.after(900, () => { m.particles('.sas-flow', { from: '.sas-url', to: '.sas-ct', count: 4, duration: 800 }); m.sfx.blip(2); });
      },
    },
    {
      title: 'Better: sign with Entra ID',
      key: 'Entra ID',
      desc: 'A user delegation SAS uses a key from Microsoft Entra ID, covers Blob Storage and lasts at most 7 days.',
      status: 'user delegation SAS · max 7 days',
      say: "For Blob Storage there's a better option. A user delegation SAS is signed with a key that Microsoft Entra ID issues, so no account key is involved. It lasts seven days at most, and it can never do more than the person who made it is allowed to do.",
      run: (m) => {
        m.show('.sas-entra', 0);
        m.cls('.sas-key', 'sas-off');
        m.text('.sas-kind span', 'user delegation SAS');
        m.particles('.sas-flow', { from: '.sas-entra', to: '.sas-sig', count: 5, duration: 900, color: '#3aa0ff' });
        m.after(900, () => m.sfx.chime());
      },
    },
    {
      title: 'Add a stored access policy',
      key: 'stored access policy',
      desc: 'The policy auditors-read lives on the container. A service SAS points to it with si, and the token takes its rules from there.',
      status: 'policy auditors-read · rl · 30 days · si=',
      say: "Now the part that matters for control. Create a stored access policy on the container, called auditors-read, with read and list for thirty days. A service SAS can point to it with the si parameter, and the rules come from the policy.",
      run: (m) => {
        m.cls('.sas-key', 'sas-off', false);
        m.cls('.sas-entra', 'msd-recede');
        m.text('.sas-kind span', 'service SAS + policy');
        m.show('.sas-pol', 0);
        m.show('.sas-p4', 400);
        m.after(400, () => { m.particles('.sas-flow', { from: '.sas-pol', to: '.sas-p4', count: 4, duration: 800, color: '#f0a64a' }); m.sfx.lock(); });
      },
    },
    {
      title: 'Delete the policy, access ends',
      key: 'access ends',
      desc: 'Deleting the policy kills every SAS that uses it, usually within about 30 seconds. No key is regenerated.',
      status: 'policy deleted · request → 403',
      say: "The audit finishes early. The admin deletes the policy. Every SAS that pointed at it stops working, and a new request from the auditor gets a 403. Policy changes can take up to thirty seconds. The account keys never changed.",
      run: (m) => {
        m.show('.sas-res', 0, true);
        m.cls('.sas-pol', 'sas-gone');
        m.after(500, () => { m.cls('.sas-res', 'bad'); m.text('.sas-rt', '403 · policy gone'); m.shake('.sas-res'); m.sfx.error(); });
        m.particles('.sas-flow', { from: '.sas-aud', to: '.sas-ct', count: 4, duration: 800, color: '#f44a6a' });
      },
    },
    {
      title: 'An ad hoc SAS has no off switch',
      key: 'ad hoc',
      desc: 'A SAS with no policy carries its own expiry. The only way to cancel it early is to regenerate the key that signed it.',
      status: 'no policy · regenerate key to revoke',
      say: "Without a policy, a SAS carries its own permissions and expiry. The only way to cancel one early is to regenerate the key that signed it, and that breaks every other app using that key. That's why you tie service SAS tokens to a policy. Stored access policies work with service SAS only, not account or user delegation SAS.",
      run: (m) => {
        m.cls('.sas-pol', 'sas-gone', false);
        m.cls('.sas-res', 'bad', false);
        m.hide('.sas-p4');
        m.hide('.sas-pol');
        m.cls('.sas-key', 'bad');
        m.text('.sas-ks', 'regenerate = breaks apps');
        m.hide('.sas-res');
        m.punch('.sas-key', 2);
      },
    },
  ],
  end: {
    title: 'Short note, one off switch',
    sub: 'Prefer a user delegation SAS. For service SAS, use a stored access policy so you can revoke it.',
  },
};

export default spec;
