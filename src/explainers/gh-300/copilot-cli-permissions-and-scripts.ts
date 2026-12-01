import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

/** Show one terminal group and one lower panel; hide the rest. */
const view = (m: XApi, g: string, p: string | null) => {
  ['g1', 'g3', 'g4', 'g6', 'g7'].forEach((x) => (x === g ? m.show(`.clx-${x}`, 0, true) : m.hide(`.clx-${x}`)));
  ['sl', 'rules', 'chk', 'warn'].forEach((x) => (x === p ? m.show(`.clx-p-${x}`, 0, true) : m.hide(`.clx-p-${x}`)));
};

const spec: ExplainerSpec = {
  id: 'copilot-cli-permissions-and-scripts',
  lesson: 'copilot-cli-sessions-and-scripts',
  title: {
    main: 'At home you get asked, <em>away you get a list</em>',
    sub: 'How Copilot CLI handles permissions in a session and in a script, and why deny always wins.',
  },
  summary:
    'An animation of Copilot CLI permissions in a terminal. In an interactive session Copilot asks before using shell(mv) and moves two log files, and session commands such as /exit, --continue, /context and /compact keep long work manageable. A non-interactive copilot -p run cannot ask, so writing a script is refused until --allow-tool write is added, with --deny-tool shell(rm) set. A rules panel shows that a deny pattern always beats an allow. The generated backup script is read, tested on a test folder and committed for review because its last line deletes files. The video ends by warning that --allow-all-tools is fine only in a throwaway container you trust.',
  html: `
  <div class="clx">
    <div class="clx-term msd-editor msd-reveal">
      <div class="ed-bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span class="clx-ttl msd-mono">terminal · contoso-shop</span></div>
      <div class="body clx-body">
        <div class="clx-g clx-g1 msd-reveal">
          <div class="clx-ln"><span class="cm">$</span> copilot -i "organize the old log files into logs/archive"</div>
          <div class="clx-ln clx-ask">? Allow Copilot to use shell(mv)? (y/n) <span class="st">y</span></div>
          <div class="clx-ln clx-okl">✔ Moved 2 files to logs/archive/</div>
        </div>
        <div class="clx-g clx-g3 msd-reveal">
          <div class="clx-ln"><span class="cm">$</span> copilot -p "write a bash script that backs up logs/"</div>
          <div class="clx-ln clx-badl">✖ Create scripts/backup-logs.sh: needs permission for "write".</div>
          <div class="clx-ln clx-dim">no one to ask in -p, so the tool is refused</div>
        </div>
        <div class="clx-g clx-g4 msd-reveal">
          <div class="clx-ln"><span class="cm">$</span> copilot -p "write a bash script that backs up logs/"</div>
          <div class="clx-ln">&nbsp;&nbsp;<span class="kw">--allow-tool</span> <span class="st">'write'</span></div>
          <div class="clx-ln">&nbsp;&nbsp;<span class="kw">--deny-tool</span> <span class="st">'shell(rm)'</span></div>
          <div class="clx-ln clx-okl">✔ Created scripts/backup-logs.sh</div>
        </div>
        <div class="clx-g clx-g6 msd-reveal">
          <div class="clx-ln cm">#!/usr/bin/env bash</div>
          <div class="clx-ln">mkdir -p backups</div>
          <div class="clx-ln">tar -czf "backups/logs-$(date +%F).tar.gz" logs/</div>
          <div class="clx-ln clx-rm">ls -1t backups/logs-*.tar.gz | tail -n +8 | xargs -r rm --</div>
        </div>
        <div class="clx-g clx-g7 msd-reveal">
          <div class="clx-ln"><span class="cm">$</span> copilot -p "..." <span class="kw">--allow-all-tools</span></div>
          <div class="clx-ln clx-warnl">⚠ approves every tool, nothing is checked</div>
        </div>
      </div>
    </div>
    <div class="clx-slot">
      <div class="clx-p clx-p-sl msd-card msd-reveal">
        <div class="msd-label">Session commands</div>
        <div class="clx-pl msd-stagger">
          <span class="msd-chip">/exit · saves it</span><span class="msd-chip">--continue · latest</span><span class="msd-chip">--resume · pick one</span><span class="msd-chip">/context</span><span class="msd-chip">/compact</span>
        </div>
      </div>
      <div class="clx-p clx-p-rules msd-card accent msd-reveal">
        <div class="msd-label">Allowed or denied?</div>
        <div class="clx-rl msd-stagger">
          <div class="clx-rr"><code class="msd-mono">--allow-tool 'shell'</code><span class="msd-pill ok">any command</span></div>
          <div class="clx-rr"><code class="msd-mono">--deny-tool 'shell(rm)'</code><span class="msd-pill bad">never rm</span></div>
          <div class="clx-rr"><code class="msd-mono">git status</code><span class="msd-pill ok">runs</span></div>
          <div class="clx-rr"><code class="msd-mono">rm -r logs</code><span class="msd-pill bad">refused · deny wins</span></div>
        </div>
      </div>
      <div class="clx-p clx-p-chk msd-card msd-reveal">
        <div class="msd-label">Before you trust it</div>
        <div class="clx-pl msd-stagger">
          <span class="msd-pill">${I.eye}read the last line</span><span class="msd-pill">${I.check}keeps 7 archives?</span><span class="msd-pill">${I.file}run on a test folder</span><span class="msd-pill">${I.code}commit for review</span>
        </div>
      </div>
      <div class="clx-p clx-p-warn msd-card msd-reveal">
        <div class="msd-label">--allow-all-tools</div>
        <div class="clx-rl msd-stagger">
          <div class="clx-rr"><span>throwaway container you trust</span><span class="msd-pill ok">fine</span></div>
          <div class="clx-rr"><span>laptop, or CI with secrets</span><span class="msd-pill bad">risky</span></div>
        </div>
      </div>
    </div>
  </div>`,
  css: `
  @S code{ background:none; padding:0; border-radius:0; }
  @S .clx{ height:100%; display:flex; flex-direction:column; gap:16px; }
  @S .clx-ttl{ margin-left:12px; color:#9aa4b4; font-size:18px; }
  @S .clx-term{ position:relative; }
  @S .clx-body{ position:relative; height:250px; padding:0 !important; }
  @S .clx-g{ position:absolute; inset:0; padding:16px 22px; display:flex; flex-direction:column; gap:4px; }
  @S .clx-ln{ font-size:20px; line-height:1.4; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#d4d4d4; }
  @S .clx-ask{ color:var(--x-warn); }
  @S .clx-okl{ color:var(--x-ok); }
  @S .clx-badl{ color:var(--x-bad); }
  @S .clx-dim{ color:#8b95a7; }
  @S .clx-warnl{ color:var(--x-warn); }
  @S .clx-rm{ background:rgb(244 74 106 / .2); border-radius:6px; }
  @S .clx-slot{ position:relative; flex:1; min-height:250px; }
  @S .clx-p{ position:absolute; inset:0; padding:18px 22px; display:flex; flex-direction:column; gap:14px; }
  @S .clx-pl{ display:flex; flex-wrap:wrap; gap:10px; }
  @S .clx-pl .msd-chip{ font-size:20px; }
  @S .clx-pl .msd-pill{ font-size:19px; padding:8px 14px; }
  @S .clx-pl .msd-pill svg{ width:22px; height:22px; }
  @S .clx-rl{ display:flex; flex-direction:column; gap:8px; }
  @S .clx-rr{ display:flex; align-items:center; justify-content:space-between; gap:12px; padding:8px 14px; border-radius:12px; border:1.5px solid var(--x-line); color:var(--x-text); font-size:20px; }
  @S .clx-rr code{ color:#fff; font-size:19px; }
  @S .clx-rr .msd-pill{ font-size:17px; padding:4px 12px; }
  @P .clx-body{ height:270px; }
  @P .clx-ln{ font-size:21px; }
  @P .clx-slot{ min-height:330px; }
  `,
  stages: [
    {
      title: 'In a session, it asks first',
      key: 'asks first',
      desc: 'An interactive session checks with you before each tool it hasn’t been allowed to use.',
      status: 'copilot · interactive session',
      say: "In an interactive session you're at the keyboard, so Copilot asks before each new tool. Here it wants to run mv to tidy the old logs. You say yes, and two files move.",
      run: (m) => {
        m.show('.clx-term', 0, true);
        view(m, 'g1', null);
        m.sfx.tick();
      },
    },
    {
      title: 'Long sessions, kept tidy',
      key: 'kept tidy',
      desc: '/exit saves the session. --continue resumes the latest, --resume lets you choose, /context and /compact manage the window.',
      status: 'session · save and resume',
      say: "Slash exit saves the session. Next day, copilot dash dash continue picks up the latest one, or resume lets you choose. Slash context shows how full the window is, and slash compact frees space.",
      run: (m) => {
        m.show('.clx-term', 0, true);
        view(m, 'g1', 'sl');
        m.after(250, () => m.show('.clx-p-sl .msd-stagger > *', 200));
      },
    },
    {
      title: 'A script can’t be asked',
      key: 'can’t be asked',
      desc: 'copilot -p runs one prompt and exits. With nobody to ask, any tool you haven’t approved is refused.',
      status: 'copilot -p · refused',
      say: "Now the same tool in a script. Copilot dash p runs one prompt and exits, so there's nobody to ask. Writing the file needs permission, and without it the tool is refused.",
      run: (m) => {
        m.show('.clx-term', 0, true);
        view(m, 'g3', null);
        m.sfx.error();
      },
    },
    {
      title: 'Hand it a written list',
      key: 'written list',
      desc: '--allow-tool grants exactly what the job needs. --deny-tool blocks what it must never do.',
      status: 'copilot -p · allow write, deny rm',
      say: "So you leave a written list. Allow tool write, so it can create the file, and deny tool shell of rm, so it never runs rm. Now the script gets created.",
      run: (m) => {
        m.show('.clx-term', 0, true);
        view(m, 'g4', null);
        m.sfx.lock();
      },
    },
    {
      title: 'Deny always wins',
      key: 'Deny always wins',
      desc: 'Allow shell, deny shell(rm): anything runs except rm. A deny beats an allow every time.',
      status: 'permissions · deny beats allow',
      say: "Here's the rule to remember. If you allow all shell commands but deny rm, everything runs except rm. A deny beats an allow, every time.",
      run: (m) => {
        m.show('.clx-term', 0, true);
        view(m, 'g4', 'rules');
        m.after(250, () => m.show('.clx-p-rules .msd-stagger > *', 260));
      },
    },
    {
      title: 'Read the script before you run it',
      key: 'Read the script',
      desc: 'The last line deletes files. Check it keeps seven archives, test it on a test folder, then commit it for review.',
      status: 'review · generated script',
      say: "Then read what it wrote. The last line deletes files. Check it keeps seven archives like you asked, run it once on a test folder, and commit it so someone else reviews it too.",
      run: (m) => {
        m.show('.clx-term', 0, true);
        view(m, 'g6', 'chk');
        m.after(250, () => m.show('.clx-p-chk .msd-stagger > *', 220));
      },
    },
    {
      title: 'Allow all tools, with care',
      key: 'with care',
      desc: '--allow-all-tools suits a throwaway container you trust, not a laptop or a CI job holding secrets.',
      status: 'allow-all-tools · risky',
      say: "There's a shortcut, allow all tools, that approves everything. It's fine in a throwaway container you trust. On a laptop, or a CI job holding secrets, it's a risk, so keep the list short instead.",
      run: (m) => {
        m.show('.clx-term', 0, true);
        view(m, 'g7', 'warn');
        m.after(250, () => m.show('.clx-p-warn .msd-stagger > *', 260));
      },
    },
  ],
  end: {
    title: 'Ask, or leave a list',
    sub: 'Sessions ask, scripts need allow and deny rules, and deny always wins.',
  },
};

export default spec;
