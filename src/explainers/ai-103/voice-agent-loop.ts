import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'voice-agent-loop',
  lesson: 'speech-to-text-and-text-to-speech',
  title: {
    main: 'A voice agent is only as good as <em>its ears.</em>',
    sub: 'Speech to text, a phrase list, the agent, SSML, custom speech and Voice Live.',
  },
  summary: 'An animation of a pharmacy phone agent. A caller asks for a Metformin refill, but speech to text hears "met for men 500" and the agent finds no such drug. Adding a phrase list fixes what is heard, the agent answers, and text to speech with a neural voice speaks the reply, shaped with SSML breaks and prosody. Custom speech suits many terms, accents and noisy lines, and Voice Live joins listening, thinking and speaking in one real-time connection.',
  html: `
  <div class="vsl">
    <div class="vsl-stt msd-node"><span class="ic">${I.user}</span><span><b>Speech to text</b><small>the ears</small></span></div>
    <div class="vsl-ag msd-node"><span class="ic">${I.brain}</span><span><b>Model or agent</b><small>the brain</small></span></div>
    <div class="vsl-tts msd-node"><span class="ic">${I.chat}</span><span><b>Text to speech</b><small class="msd-mono">en-IN-NeerjaNeural</small></span></div>
    <div class="vsl-tr msd-card">
      <div class="msd-label">Contoso Pharmacy · phone call</div>
      <div class="vsl-line"><span class="vsl-k">Caller said</span><span class="vsl-v msd-mono">"I need a refill of Metformin 500."</span></div>
      <div class="vsl-line"><span class="vsl-k">Heard</span><span class="vsl-v vsl-heard msd-mono">…</span></div>
      <div class="vsl-line"><span class="vsl-k">Agent</span><span class="vsl-v vsl-agent msd-mono">…</span></div>
      <div class="vsl-phr msd-chip msd-reveal">${I.check}phrase list: Metformin, Atorvastatin</div>
    </div>
    <div class="vsl-ssml msd-editor msd-reveal"><div class="body">
      <div class="vsl-s1"><span class="kw">&lt;voice</span> name=<span class="st">"en-IN-NeerjaNeural"</span><span class="kw">&gt;</span></div>
      <div class="vsl-s2">Your Metformin is ready <span class="kw">&lt;break</span> time=<span class="st">"300ms"</span> <span class="kw">/&gt;</span></div>
      <div class="vsl-s3"><span class="kw">&lt;prosody</span> rate=<span class="st">"-10%"</span><span class="kw">&gt;</span>after 5 PM.<span class="kw">&lt;/prosody&gt;</span></div>
    </div></div>
    <div class="vsl-more msd-reveal">
      <span class="vsl-cs msd-pill">custom speech · many terms, accents, noisy lines</span>
      <span class="vsl-vl msd-pill accent">${I.bolt}<span>Voice Live · one real-time connection</span></span>
    </div>
    <div class="vsl-flow"></div>
  </div>`,
  css: `
  @S .vsl{ position:relative; height:100%; display:grid; gap:18px; grid-template-columns:1fr 1fr 1fr; grid-template-rows:auto 1fr auto; grid-template-areas:"stt ag tts" "tr tr ssml" "more more more"; }
  @S .msd-node b{ display:block; color:#fff; font-size:22px; } @S .msd-node small{ display:block; color:var(--x-dim); font-size:16px; margin-top:3px; font-weight:600; }
  @S .vsl-stt{ grid-area:stt; } @S .vsl-ag{ grid-area:ag; } @S .vsl-tts{ grid-area:tts; }
  @S .vsl .msd-node.vsl-lit{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok), 0 0 40px rgb(63 185 80 / .22); }
  @S .vsl .msd-node.vsl-bad{ border-color:var(--x-bad); box-shadow:0 0 0 1px var(--x-bad); }
  @S .vsl-tr{ grid-area:tr; padding:18px; display:flex; flex-direction:column; gap:12px; min-width:0; }
  @S .vsl-line{ display:flex; flex-direction:column; gap:4px; padding:10px 14px; border-radius:12px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); }
  @S .vsl-k{ color:var(--x-dim); font-size:15px; font-weight:700; letter-spacing:1.2px; text-transform:uppercase; } @S .vsl-v{ font-size:20px; color:var(--x-text); }
  @S .vsl-v.vsl-bad{ color:var(--x-bad); } @S .vsl-v.vsl-ok{ color:var(--x-ok); }
  @S .vsl-phr{ align-self:flex-start; font-size:17px; }
  @S .vsl-ssml{ grid-area:ssml; align-self:start; } @S .vsl-ssml .body{ font-size:16px; line-height:1.7; padding:12px 14px; } @S .vsl-ssml .body > div{ white-space:nowrap; }
  @S .vsl-more{ grid-area:more; display:flex; gap:12px; flex-wrap:wrap; } @S .vsl-more .msd-pill{ font-size:18px; }
  @S .vsl-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .vsl{ grid-template-columns:1fr 1fr 1fr; grid-template-rows:auto auto auto auto; grid-template-areas:"stt ag tts" "tr tr tr" "ssml ssml ssml" "more more more"; gap:16px; }
  @P .msd-node{ flex-direction:column; text-align:center; padding:16px 8px; } @P .vsl-tts small{ font-size:13px; } @P .vsl-v{ font-size:25px; }
  @P .vsl-ssml .body{ font-size:21px; } @P .vsl-more{ flex-direction:column; }
  `,
  stages: [
    {
      title: 'The caller speaks',
      key: 'speaks',
      desc: 'Speech to text listens and writes down what it hears. It’s the first step of the loop.',
      status: 'call open · speech to text listening',
      say: "A caller phones Contoso Pharmacy and asks for a refill of Metformin five hundred. The loop starts with speech to text, the ears, writing down what it hears.",
      run: (m) => {
        m.cls('.vsl-stt', 'hot');
        m.after(500, () => m.particles('.vsl-flow', { from: '.vsl-tr', to: '.vsl-stt', count: 5, duration: 700 }));
      },
    },
    {
      title: 'The mistake happens at the ears',
      key: 'ears',
      desc: 'It hears “met for men 500”. The agent searches for a drug that doesn’t exist, and every later step inherits the error.',
      status: 'heard: met for men 500 · no match',
      say: "But the model hears met for men five hundred. The agent searches for a drug that doesn't exist, apologises, and the caller hangs up. The agent's brain is fine. The mistake came one step earlier, and everything after it inherited it.",
      run: (m) => {
        m.cls('.vsl-stt', 'hot', false);
        m.cls('.vsl-stt', 'vsl-bad');
        m.text('.vsl-heard', '"met for men 500"');
        m.cls('.vsl-heard', 'vsl-bad');
        m.after(500, () => m.particles('.vsl-flow', { from: '.vsl-stt', to: '.vsl-ag', count: 4, duration: 700, color: '#f44a6a' }));
        m.after(1200, () => { m.text('.vsl-agent', 'No drug called "met for men". Sorry.'); m.cls('.vsl-agent', 'vsl-bad'); m.shake('.vsl-ag'); m.sfx.error(); });
      },
    },
    {
      title: 'A phrase list fixes the hearing',
      key: 'phrase list',
      desc: 'Add the words you expect to hear. Start here, and move to custom speech only when the list stops helping.',
      status: 'PhraseListGrammar.addPhrase("Metformin")',
      thinking: true,
      say: "A phrase list fixes it. You hand the recogniser the words you expect, like Metformin and Atorvastatin, and now it hears the right drug. Start with a phrase list. Move to custom speech only when the list stops helping.",
      run: (m) => {
        m.cls('.vsl-stt', 'vsl-bad', false);
        m.cls('.vsl-agent', 'vsl-bad', false);
        m.cls('.vsl-heard', 'vsl-bad', false);
        m.text('.vsl-agent', '…');
        m.show('.vsl-phr', 0, true);
        m.after(500, () => { m.cls('.vsl-stt', 'vsl-lit'); m.text('.vsl-heard', '"Metformin 500"'); m.cls('.vsl-heard', 'vsl-ok'); m.sfx.lock(); });
      },
    },
    {
      title: 'The agent answers',
      key: 'answers',
      desc: 'With the right text, the model or agent finds the refill and writes a reply.',
      status: 'agent · refill found · reply ready',
      say: "With the right words in, the agent can do its job. It finds the refill and writes a reply, still just text at this point.",
      run: (m) => {
        m.cls('.vsl-stt', 'vsl-lit');
        m.particles('.vsl-flow', { from: '.vsl-stt', to: '.vsl-ag', count: 5, duration: 700, color: '#3fb950' });
        m.after(800, () => { m.cls('.vsl-ag', 'vsl-lit'); m.text('.vsl-agent', '"Your Metformin is ready after 5 PM."'); m.cls('.vsl-agent', 'vsl-ok'); m.sfx.chime(); });
      },
    },
    {
      title: 'A neural voice speaks, shaped by SSML',
      key: 'SSML',
      desc: 'SSML controls the delivery: breaks for pauses, prosody for rate and pitch. It changes how it sounds, never what was heard.',
      status: 'text to speech · SSML break + prosody',
      say: "Text to speech turns that reply into a neural voice, such as Neerja. SSML shapes the delivery, a short break here, a slower pace there. It changes how the answer sounds. It never fixes what was heard.",
      run: (m) => {
        m.show('.vsl-ssml', 0, true);
        m.after(300, () => m.particles('.vsl-flow', { from: '.vsl-ag', to: '.vsl-tts', count: 5, duration: 700 }));
        m.after(1000, () => { m.cls('.vsl-tts', 'vsl-lit'); m.sfx.ding(); });
      },
    },
    {
      title: 'Bigger vocabularies and one connection',
      key: 'one connection',
      desc: 'Custom speech suits many terms, accents and noisy lines. Voice Live joins listening, thinking and speaking in one real-time connection.',
      status: 'custom speech · Voice Live',
      say: "If the vocabulary is huge, or the line is noisy, or the accents vary, train a custom speech model. And stitching three calls together adds delay and makes interruptions awkward. Voice Live gives you one real-time connection with audio in, an answer, and audio out.",
      run: (m) => {
        m.show('.vsl-more', 0, true);
        m.after(500, () => m.cls('.vsl-stt, .vsl-ag, .vsl-tts', 'vsl-lit'));
        m.after(900, () => m.sfx.resolve());
      },
    },
  ],
  end: {
    title: 'Fix the ears first',
    sub: 'Phrase list before custom speech, SSML for delivery, and Voice Live when one connection beats three calls.',
  },
};

export default spec;
