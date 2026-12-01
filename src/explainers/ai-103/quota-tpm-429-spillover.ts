import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'quota-tpm-429-spillover',
  lesson: 'quotas-rate-limits-and-cost',
  title: {
    main: 'When the tokens run out, <em>429 says wait.</em>',
    sub: 'Quota, TPM and RPM, retry with backoff, spillover and the cost levers.',
  },
  summary: 'An animation of model quota in tokens per minute. A region has a quota, a deployment takes a slice of it, and its requests per minute follow at about 6 per 1,000 TPM. When traffic goes past the slice the endpoint returns 429 with a retry-after header, and the client retries with backoff and jitter instead of looping instantly. Lasting fixes are more TPM, more quota, another deployment or region, provisioned throughput with spillover to a standard deployment, or batch for work that can wait. The animation ends with cost levers: measure, smaller models, shorter prompts, caching and budget alerts. All numbers are examples.',
  html: `
  <div class="qrc">
    <div class="qrc-q msd-card">
      <div class="msd-label">Quota · one region · one model · example numbers</div>
      <div class="qrc-bar"><div class="qrc-use"><span>deployment</span></div><div class="qrc-free"><span>left</span></div></div>
      <div class="qrc-nums msd-mono"><span class="qrc-tpm">quota 300K TPM</span><span class="qrc-rpm"></span></div>
    </div>
    <div class="qrc-t msd-card">
      <div class="msd-label">Traffic on the deployment</div>
      <div class="qrc-lim"><div class="qrc-load"></div><i></i></div>
      <div class="qrc-st msd-pill ok">${I.check}<span>200 OK</span></div>
    </div>
    <div class="qrc-opts msd-reveal"></div>
    <div class="qrc-sp msd-reveal">
      <div class="qrc-a msd-node"><span class="ic">${I.server}</span><span><b>Provisioned</b><small>steady base load</small></span></div>
      <span class="qrc-ar">${I.arrow}</span>
      <div class="qrc-b msd-node"><span class="ic">${I.cloud}</span><span><b>Standard</b><small>overflow, pay per token</small></span></div>
    </div>
    <div class="qrc-cost msd-reveal"><span class="msd-chip">${I.meter}measure</span><span class="msd-chip">${I.cpu}smaller model</span><span class="msd-chip">${I.code}trim prompt</span><span class="msd-chip">${I.bolt}cache</span><span class="msd-chip">${I.warn}budget at 80%</span></div>
    <div class="qrc-flow"></div>
  </div>`,
  css: `
  @S .qrc{ position:relative; height:100%; display:flex; flex-direction:column; gap:14px; }
  @S .qrc-q, @S .qrc-t{ padding:14px 20px; display:flex; flex-direction:column; gap:10px; }
  @S .qrc-bar{ display:flex; height:46px; border-radius:12px; overflow:hidden; border:1.5px solid var(--x-line); }
  @S .qrc-use{ width:0%; background:rgb(58 160 255 / .35); transition:width .8s; display:grid; place-items:center; color:#fff; font-weight:700; font-size:18px; overflow:hidden; white-space:nowrap; }
  @S .qrc-free{ flex:1; background:rgb(63 185 80 / .15); display:grid; place-items:center; color:var(--x-ok); font-weight:700; font-size:18px; }
  @S .qrc-nums{ display:flex; justify-content:space-between; gap:10px; font-size:19px; color:var(--x-text); flex-wrap:wrap; }
  @S .qrc-lim{ position:relative; height:30px; border-radius:10px; background:rgb(14 20 32 / .9); border:1.5px solid var(--x-line); overflow:hidden; }
  @S .qrc-load{ height:100%; width:30%; background:var(--x-ok); transition:width .8s, background .3s; }
  @S .qrc-lim i{ position:absolute; right:30%; top:0; bottom:0; width:3px; background:var(--x-warn); }
  @S .qrc-st{ align-self:flex-start; font-size:20px; }
  @S .qrc-opts{ display:flex; flex-wrap:wrap; gap:10px; } @S .qrc-opts .msd-chip{ font-size:18px; }
  @S .qrc-sp{ display:flex; align-items:center; gap:12px; } @S .qrc-sp .msd-node{ flex:1; padding:12px 14px; gap:12px; min-width:0; }
  @S .qrc-sp b{ display:block; color:#fff; font-size:20px; } @S .qrc-sp small{ display:block; color:var(--x-dim); font-size:14px; font-weight:600; }
  @S .qrc-sp .ic{ width:44px; height:44px; } @S .qrc-ar svg{ width:34px; height:34px; color:var(--x-a1); }
  @S .qrc-cost{ display:flex; flex-wrap:wrap; gap:10px; } @S .qrc-cost .msd-chip{ font-size:18px; }
  @S .qrc-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .qrc{ gap:10px; } @P .qrc-q, @P .qrc-t{ padding:12px 14px; } @P .qrc-nums{ font-size:18px; } @P .qrc-sp{ flex-direction:column; } @P .qrc-sp .msd-node{ width:100%; }
  @P .qrc-ar{ transform:rotate(90deg); } @P .qrc-opts .msd-chip, @P .qrc-cost .msd-chip{ font-size:17px; }
  `,
  stages: [
    {
      title: 'Quota is a pool of tokens per minute',
      key: 'tokens per minute',
      desc: 'Quota is set per subscription, per region, per model and deployment type, in thousands of tokens per minute.',
      status: 'quota · per region · per model',
      say: "Quota is a pool of tokens per minute. It's set per subscription, per region, per model and deployment type. Think of a region holding three hundred thousand tokens a minute for one model. These numbers are just an example.",
      run: (m) => {
        m.hide('.qrc-opts'); m.hide('.qrc-sp'); m.hide('.qrc-cost');
        m.q('.qrc-use')!.style.width = '0%';
        m.text('.qrc-rpm', '');
        m.q('.qrc-load')!.style.width = '30%'; m.q('.qrc-load')!.style.background = 'var(--x-ok)';
        m.cls('.qrc-st', 'bad', false); m.cls('.qrc-st', 'ok');
        m.q('.qrc-st')!.innerHTML = `${I.check}<span>200 OK</span>`;
      },
    },
    {
      title: 'A deployment takes a slice',
      key: 'slice',
      desc: 'You choose a TPM for each deployment, and it comes out of the quota. RPM is about 6 per 1,000 TPM.',
      status: 'deployment · 200K TPM · ~1,200 RPM',
      say: "When you create a deployment you choose its TPM, and that comes out of the quota. Give this one two hundred thousand, and the matching requests per minute is about six per thousand tokens, so roughly twelve hundred. Deployments share the pool, so a new one shrinks what's left.",
      run: (m) => {
        m.q('.qrc-use')!.style.width = '67%';
        m.text('.qrc-rpm', '200K TPM → ~1,200 RPM');
        m.sfx.lock();
      },
    },
    {
      title: 'Past the slice, you get a 429',
      key: '429',
      desc: 'When traffic goes over TPM or RPM, the endpoint answers 429 with a retry-after header.',
      status: '429 · retry-after: 12',
      say: "Then a busy hour arrives. Traffic climbs past the slice, and the endpoint answers four twenty-nine, too many requests, with a retry-after header that says how long to wait. Requests fail on and off, which is the classic sign you've hit TPM or RPM.",
      run: (m) => {
        m.q('.qrc-load')!.style.width = '96%'; m.q('.qrc-load')!.style.background = 'var(--x-bad)';
        m.cls('.qrc-st', 'ok', false); m.cls('.qrc-st', 'bad');
        m.q('.qrc-st')!.innerHTML = `${I.warn}<span>429 · retry-after 12</span>`;
        m.shake('.qrc-t'); m.sfx.error();
      },
    },
    {
      title: 'Retry with backoff, not in a tight loop',
      key: 'backoff',
      desc: 'Wait for retry-after, add a little random jitter, and give up after a few tries. Never retry instantly.',
      status: 'retry-after + jitter · 6 tries',
      thinking: true,
      say: "The quick fix is retry with backoff. Wait as long as retry-after says, add a little random jitter, and stop after a few tries. The SDKs already retry a few times, so tune them, and never write a loop that retries instantly, because that just makes the pile-up worse.",
      run: (m) => {
        m.q('.qrc-load')!.style.width = '60%'; m.q('.qrc-load')!.style.background = 'var(--x-warn)';
        m.cls('.qrc-st', 'bad', false); m.cls('.qrc-st', 'ok');
        m.q('.qrc-st')!.innerHTML = `${I.clock}<span>waiting 12 s + jitter</span>`;
        m.after(1800, () => { m.q('.qrc-load')!.style.width = '45%'; m.q('.qrc-load')!.style.background = 'var(--x-ok)'; m.q('.qrc-st')!.innerHTML = `${I.check}<span>200 OK on retry</span>`; m.sfx.chime(); });
      },
    },
    {
      title: 'Lasting fixes: more capacity',
      key: 'more capacity',
      desc: 'Raise the deployment’s TPM, request more quota, add another deployment or region, or use batch for work that can wait.',
      status: 'scale options',
      say: "Retries only smooth a spike. For lasting fixes you have options. Raise the deployment's TPM if you have spare quota, request more quota if the subscription is the limit, or add another deployment or region and balance across them. Work that can wait up to a day belongs in batch.",
      run: (m) => {
        m.q('.qrc-opts')!.innerHTML = ['more TPM', 'request quota', 'another region', 'batch · up to 24 h'].map((t) => `<span class="msd-chip">${t}</span>`).join('');
        m.show('.qrc-opts', 0, true);
        m.q('.qrc-use')!.style.width = '67%';
      },
    },
    {
      title: 'Provisioned base, spillover for peaks',
      key: 'spillover',
      desc: 'Provisioned throughput gives predictable latency. When it’s full, spillover sends the overflow to a standard deployment.',
      status: 'PTU · spillover to standard',
      say: "For steady high volume that needs predictable latency, use provisioned throughput. It's billed for what you reserve, used or not, so size it for the steady base, not the peak. When it fills up, spillover sends the overflow to a standard deployment instead of failing.",
      run: (m) => {
        m.hide('.qrc-opts');
        m.show('.qrc-sp', 0, true);
        m.after(400, () => m.particles('.qrc-flow', { from: '.qrc-a', to: '.qrc-b', count: 5, duration: 800 }));
      },
    },
    {
      title: 'Keep the token bill in check',
      key: 'token bill',
      desc: 'Measure per deployment, pick smaller models, trim prompts, cache repeated prefixes, and set a budget with alerts.',
      status: 'measure · trim · cache · budget',
      say: "Last, control cost. Measure tokens per deployment in Azure Monitor. Use smaller models for easy tasks, trim the prompt, and let the service cache repeated prefixes. Then set a budget with an alert at around eighty percent, so the surprise comes early.",
      run: (m) => {
        m.hide('.qrc-sp');
        m.show('.qrc-cost', 0, true);
        m.after(500, () => m.sfx.resolve());
      },
    },
  ],
  end: {
    title: '429 means you hit TPM or RPM',
    sub: 'Retry with backoff now, add capacity or spillover for good, and watch the budget.',
  },
};

export default spec;
