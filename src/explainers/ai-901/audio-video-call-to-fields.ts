import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

const PANELS = ['.avc-intro', '.avc-pipe', '.avc-aud', '.avc-vid', '.avc-fld', '.avc-dash', '.avc-sp'];

function view(m: XApi, n: number) {
  PANELS.forEach((k, i) => (i === n ? m.show(k, 0, true) : m.hide(k)));
  m.cls('.avc-vid', 'go', n === 3);
  m.cls('.avc-aud', 'go', n === 2);
}

const spec: ExplainerSpec = {
  id: 'audio-video-call-to-fields',
  lesson: 'content-understanding-audio-video',
  title: {
    main: 'Thousands of calls, <em>one dashboard.</em>',
    sub: 'Content Understanding turns recorded audio and video into transcripts, summaries, segments and fields.',
  },
  summary: 'An animation of a broadband company that records 8,000 support calls a day and cannot listen to them. Content Understanding extracts content then fields. The prebuilt-audioSearch analyzer returns a timestamped transcript, speaker labels and a summary, and prebuilt-videoSearch returns segments, key frames, a transcript and descriptions. A custom analyzer based on prebuilt-audio adds a classify field for call sentiment and a generate field for the main issue, and negative calls reach a supervisor dashboard. Live captions belong to Azure Speech instead.',
  html: `
  <div class="avc">
    <div class="avc-intro msd-card msd-reveal">
      <div class="avc-wave">${Array.from({ length: 28 }, (_, i) => `<u style="--h:${20 + ((i * 37) % 70)}%; --d:${(i % 7) * 0.12}s"></u>`).join('')}</div>
      <div class="avc-big"><b>8,000</b><span>support calls a day</span></div>
      <div class="avc-pill"><span>${I.user}</span>A supervisor can hear a handful</div>
    </div>
    <div class="avc-pipe msd-reveal">
      <div class="msd-card avc-ph"><span>${I.file}</span><b>Recording</b><small>WAV, MP3 or MP4</small></div>
      <div class="msd-card avc-ph"><span>${I.search}</span><b>1. Content extraction</b><small>transcript, speakers, segments, key frames</small></div>
      <div class="msd-card avc-ph"><span>${I.tag}</span><b>2. Field extraction</b><small>summary, descriptions, your fields</small></div>
      <div class="avc-note">${I.gear}<b>Needs default model deployments on the Foundry resource</b></div>
    </div>
    <div class="avc-aud msd-card msd-reveal">
      <span class="msd-label">prebuilt-audioSearch</span>
      <div class="avc-tr"><i>00:01:12</i><em class="b">Speaker 2</em><p>My internet keeps dropping every evening.</p></div>
      <div class="avc-tr"><i>00:01:20</i><em class="a">Speaker 1</em><p>I can book an engineer visit for Friday.</p></div>
      <div class="avc-sum"><span>${I.sparkle}</span><div><b>Summary</b><p>Customer reports evening drop-outs; agent books an engineer visit for Friday.</p></div></div>
    </div>
    <div class="avc-vid msd-card msd-reveal">
      <span class="msd-label">prebuilt-videoSearch</span>
      <div class="avc-seg">
        ${[['0:00 to 5:00', 'The king’s speech'], ['5:00 to 12:00', 'The dragon scene'], ['12:00 to 20:00', 'The feast']].map(([t, d], i) => `<div class="avc-sg" style="--i:${i}"><span class="avc-kf">${I.image}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}
      </div>
      <div class="avc-tags"><span>Segments</span><span>Key frames</span><span>Transcript</span><span>Descriptions</span></div>
    </div>
    <div class="avc-fld msd-card msd-reveal">
      <span class="msd-label">Custom analyzer · baseAnalyzerId = prebuilt-audio</span>
      <div class="avc-f"><b>CallSentiment</b><em>classify</em><span class="bad">Negative</span></div>
      <div class="avc-f"><b>RefundOffered</b><em>classify</em><span class="ok">Yes</span></div>
      <div class="avc-f"><b>MainIssue</b><em>generate</em><span>Evening Wi-Fi drop-outs since the router change.</span></div>
      <small>Audio and video fields use classify and generate. Extract is for documents only.</small>
    </div>
    <div class="avc-dash msd-card msd-reveal">
      <span class="msd-label">Supervisor dashboard · next morning</span>
      <div class="avc-row bad"><span>${I.warn}</span><b>Call 4,812</b><em>Negative</em><small>jump to 00:01:12</small></div>
      <div class="avc-row bad"><span>${I.warn}</span><b>Call 6,030</b><em>Negative</em><small>jump to 00:03:40</small></div>
      <div class="avc-row"><span>${I.check}</span><b>Call 1,205</b><em>Positive</em><small>no action</small></div>
      <small class="avc-asy">Long files run asynchronously: start the job, then poll for the result.</small>
    </div>
    <div class="avc-sp msd-reveal">
      <div class="msd-card avc-c cu"><span>${I.file}</span><b>Content Understanding</b><small>Recorded files. Structured fields, summaries, descriptions.</small></div>
      <div class="msd-card avc-c sp"><span>${I.wifi}</span><b>Azure Speech</b><small>Live captions, voice output, real-time translation.</small></div>
    </div>
  </div>`,
  css: `
  @S .avc{ position:relative; height:100%; display:grid; }
  @S .avc > *{ grid-area:1 / 1; align-self:center; }
  @S .avc > :not(.show){ pointer-events:none; }
  @S .avc-intro{ padding:30px; display:flex; flex-direction:column; gap:22px; align-items:center; }
  @S .avc-wave{ display:flex; align-items:center; gap:6px; height:170px; width:100%; }
  @S .avc-wave u{ flex:1; height:var(--h); background:linear-gradient(var(--x-a1), var(--x-cyan)); border-radius:6px; animation:avc-w 1.1s ease-in-out infinite; animation-delay:var(--d); }
  @keyframes avc-w{ 0%,100%{ transform:scaleY(.45); } 50%{ transform:scaleY(1); } }
  @S .avc-big{ display:flex; align-items:baseline; gap:16px; flex-wrap:wrap; justify-content:center; }
  @S .avc-big b{ font-size:84px; color:#fff; font-family:var(--x-mono); } @S .avc-big span{ font-size:30px; color:var(--x-dim); }
  @S .avc-pill{ display:flex; align-items:center; gap:12px; padding:12px 24px; border-radius:999px; border:1.5px solid var(--x-warn); color:var(--x-warn); font-size:25px; } @S .avc-pill svg{ width:32px; height:32px; }
  @S .avc-pipe{ display:flex; flex-direction:column; gap:14px; }
  @S .avc-ph{ display:grid; grid-template-columns:auto 1fr; gap:2px 18px; align-items:center; padding:20px 24px; }
  @S .avc-ph span{ grid-row:span 2; color:var(--x-a1); } @S .avc-ph svg{ width:46px; height:46px; }
  @S .avc-ph b{ color:#fff; font-size:29px; } @S .avc-ph small{ color:var(--x-dim); font-size:23px; }
  @S .avc-note{ display:flex; align-items:center; gap:14px; padding:12px 20px; border-radius:16px; border:1.5px solid var(--x-cyan); color:var(--x-cyan); } @S .avc-note svg{ width:34px; height:34px; flex-shrink:0; } @S .avc-note b{ font-size:23px; }
  @S .avc-aud, @S .avc-vid, @S .avc-fld, @S .avc-dash{ padding:26px; display:flex; flex-direction:column; gap:16px; }
  @S .avc-tr{ display:grid; grid-template-columns:auto auto 1fr; gap:6px 16px; align-items:baseline; }
  @P .avc-tr{ grid-template-columns:auto 1fr; } @P .avc-tr p{ grid-column:1 / -1; }
  @S .avc-tr i{ font-style:normal; font-family:var(--x-mono); color:var(--x-dim); font-size:21px; }
  @S .avc-tr em{ font-style:normal; font-weight:800; font-size:21px; padding:4px 12px; border-radius:999px; } @S .avc-tr em.a{ background:rgb(58 160 255 / .2); color:var(--x-a1); } @S .avc-tr em.b{ background:rgb(180 140 255 / .2); color:var(--x-you); }
  @S .avc-tr p, @S .avc-sum p{ margin:0; color:#fff; font-size:26px; line-height:1.35; }
  @S .avc-sum{ display:flex; gap:16px; padding:16px 20px; border-radius:18px; border:1.5px solid var(--x-ok); background:rgb(63 185 80 / .07); }
  @S .avc-sum span{ color:var(--x-ok); flex-shrink:0; } @S .avc-sum svg{ width:36px; height:36px; } @S .avc-sum b{ color:var(--x-ok); font-size:22px; letter-spacing:1px; text-transform:uppercase; }
  @S .avc-seg{ display:flex; flex-direction:column; gap:12px; }
  @S .avc-sg{ display:flex; align-items:center; gap:18px; padding:14px 18px; border-radius:16px; border:1.5px solid var(--x-line); background:rgb(255 255 255 / .04); opacity:0; transform:translateX(-24px); transition:all .4s; transition-delay:calc(var(--i) * .35s); }
  @S .avc-vid.go .avc-sg{ opacity:1; transform:none; }
  @S .avc-kf{ width:88px; height:60px; border-radius:10px; background:rgb(58 160 255 / .15); color:var(--x-a1); display:grid; place-items:center; flex-shrink:0; } @S .avc-kf svg{ width:34px; height:34px; }
  @S .avc-sg b{ display:block; color:#fff; font-size:25px; font-family:var(--x-mono); } @S .avc-sg small{ color:var(--x-dim); font-size:23px; }
  @S .avc-tags{ display:flex; flex-wrap:wrap; gap:10px; } @S .avc-tags span{ padding:8px 16px; border-radius:999px; border:1.5px solid var(--x-cyan); color:var(--x-cyan); font-size:22px; font-weight:700; }
  @S .avc-f{ display:grid; grid-template-columns:1fr auto; gap:4px 16px; align-items:center; padding:14px 18px; border-radius:16px; border:1.5px solid var(--x-line); background:rgb(255 255 255 / .04); }
  @S .avc-f b{ color:#fff; font-size:26px; font-family:var(--x-mono); } @S .avc-f em{ font-style:normal; color:var(--x-you); font-size:21px; font-weight:800; text-transform:uppercase; letter-spacing:1px; justify-self:end; }
  @S .avc-f span{ grid-column:1 / -1; color:var(--x-text); font-size:24px; } @S .avc-f span.bad{ color:var(--x-bad); font-weight:800; } @S .avc-f span.ok{ color:var(--x-ok); font-weight:800; }
  @S .avc-fld small, @S .avc-asy{ color:var(--x-dim); font-size:22px; line-height:1.4; }
  @S .avc-row{ display:grid; grid-template-columns:auto 1fr auto; gap:4px 14px; align-items:center; padding:14px 18px; border-radius:16px; border:1.5px solid var(--x-line); }
  @S .avc-row.bad{ border-color:var(--x-bad); background:rgb(244 74 106 / .08); }
  @S .avc-row span{ color:var(--x-ok); } @S .avc-row.bad span{ color:var(--x-bad); } @S .avc-row svg{ width:32px; height:32px; }
  @S .avc-row b{ color:#fff; font-size:25px; } @S .avc-row em{ font-style:normal; font-weight:800; font-size:22px; color:var(--x-dim); } @S .avc-row.bad em{ color:var(--x-bad); }
  @S .avc-row small{ grid-column:2 / -1; color:var(--x-dim); font-size:21px; }
  @S .avc-sp{ display:grid; gap:18px; } @L .avc-sp{ grid-template-columns:1fr 1fr; }
  @S .avc-c{ display:flex; flex-direction:column; gap:10px; padding:26px; } @S .avc-c.cu{ border-color:rgb(58 160 255 / .6); } @S .avc-c.sp{ border-color:rgb(180 140 255 / .6); }
  @S .avc-c span{ color:var(--x-a1); } @S .avc-c.sp span{ color:var(--x-you); } @S .avc-c svg{ width:48px; height:48px; }
  @S .avc-c b{ color:#fff; font-size:29px; } @S .avc-c small{ color:var(--x-dim); font-size:24px; line-height:1.4; }
  `,
  stages: [
    {
      title: 'Nobody can hear 8,000 calls',
      key: '8,000 calls',
      desc: 'A broadband company records thousands of support calls a day. Supervisors can only hear a handful.',
      status: 'fabrikam broadband · 8,000 calls/day',
      say: "A broadband company in Hyderabad records about eight thousand support calls a day. A supervisor can listen to a handful, so most angry customers are only spotted when they cancel.",
      run: (m) => { view(m, 0); m.after(150, () => m.sfx.whoosh()); },
    },
    {
      title: 'Content first, then fields',
      key: 'fields',
      desc: 'Content Understanding extracts content, then fills the fields you define using generative models.',
      status: 'content extraction → field extraction',
      say: "Content Understanding works in two stages. Content extraction transcribes speech, labels speakers and finds scenes and key frames. Then field extraction fills the fields you defined. Like every analyzer, it needs default model deployments on your Foundry resource.",
      run: (m) => { view(m, 1); m.qa('.avc-ph').forEach((e, i) => m.after(i * 450, () => m.punch('.avc-ph:nth-child(' + (i + 1) + ')', i))); },
    },
    {
      title: 'A call becomes a transcript',
      key: 'transcript',
      desc: 'prebuilt-audioSearch returns a timestamped transcript, speaker labels and a summary.',
      status: 'prebuilt-audioSearch',
      say: "For a call, the prebuilt audio search analyzer returns a transcript with timestamps, labels for who spoke, so you can tell agent from customer, and a short summary of the whole call.",
      run: (m) => { view(m, 2); m.after(300, () => m.sfx.data()); m.after(1400, () => m.sfx.chime()); },
    },
    {
      title: 'A video becomes chapters',
      key: 'chapters',
      desc: 'prebuilt-videoSearch returns segments, key frames, a transcript and descriptions of each segment.',
      status: 'prebuilt-videoSearch',
      say: "For video, the prebuilt video search analyzer splits it into segments with start and end times, picks a key frame for each, adds the transcript, and describes what happens in each part. A long recording becomes chapters you can jump between.",
      run: (m) => { view(m, 3); m.after(300, () => m.sfx.step(1)); m.after(650, () => m.sfx.step(3)); m.after(1000, () => m.sfx.step(5)); },
    },
    {
      title: 'Your own fields: classify and generate',
      key: 'classify and generate',
      desc: 'A custom analyzer based on prebuilt-audio adds fields. Audio and video use classify and generate, not extract.',
      status: 'baseAnalyzerId: prebuilt-audio',
      say: "For questions only your business asks, build a custom analyzer on top of prebuilt audio. Call sentiment is a classify field. Main issue is a generate field. For audio and video you use classify and generate, because extract is for documents only.",
      run: (m) => { view(m, 4); m.after(300, () => m.sfx.lock()); },
    },
    {
      title: 'Unhappy callers, found overnight',
      key: 'found',
      desc: 'Negative calls reach a supervisor dashboard by the next morning, with timestamps to jump to.',
      status: 'dashboard · sentiment: negative',
      say: "Each call goes through the analyzer, and calls with negative sentiment show up on a supervisor dashboard by the next morning, with timestamps to jump to the key moment. Long files run asynchronously, so the app starts the job and polls for the result.",
      run: (m) => { view(m, 5); m.after(300, () => m.sfx.error()); m.after(1400, () => m.sfx.resolve()); },
    },
    {
      title: 'Recorded or live?',
      key: 'live',
      desc: 'Content Understanding is for recorded files. Live captions and voice output belong to Azure Speech.',
      status: 'content understanding vs azure speech',
      say: "One last check. If a scenario needs live captions, a voice assistant or text to speech, that's Azure Speech. Recorded calls and videos where you want a summary, segments and business fields point to Content Understanding.",
      run: (m) => { view(m, 6); m.after(300, () => m.sfx.chime()); },
    },
  ],
  end: {
    title: 'Recordings in, fields out',
    sub: 'audioSearch for calls, videoSearch for chapters, and classify or generate fields for your own questions.',
  },
};

export default spec;
