import type { ExplainerSpec } from '../../lib/explainer/types';
import type { XApi } from '../../lib/explainer/player';
import { I } from '../../lib/explainer/icons';

const MODES = ['', 'key', 'key', 'ent', 'pii', 'sen', 'sum', ''];
const chip = (t: string, c = '') => `<span class="tar-c ${c}">${t}</span>`;

function view(m: XApi, n: number) {
  m.qa('.tar-r').forEach((e, i) => e.classList.toggle('show', i === n));
  const root = m.q('.tar')!;
  ['key', 'ent', 'pii', 'sen', 'sum'].forEach((k) => root.classList.toggle(k, MODES[n] === k));
  m.text('.tar-ph', n === 4 ? '••••• •••••' : '98200 12345');
  m.cls('.tar-text', 'dim', n === 0 || n === 6);
}

const spec: ExplainerSpec = {
  id: 'text-analysis-one-review',
  lesson: 'text-analysis',
  title: {
    main: 'One review, <em>many ways to read it.</em>',
    sub: 'Key phrases, entities, PII, sentiment and summaries, all pulled from the same short review.',
  },
  summary: 'An animation that takes one customer review and runs text analysis on it step by step: language detection and key phrases, named entities with entity linking, PII detection that redacts a phone number, sentiment with opinion mining, then an extractive and an abstractive summary. It ends by comparing Azure Language with prompting a language model.',
  html: `
  <div class="tar">
    <div class="tar-rev msd-card">
      <span class="msd-label">Customer review</span>
      <p class="tar-text">Ordered a <span class="tar-k"><span class="tar-e org">Contoso</span> phone</span> from the <span class="tar-k"><span class="tar-e loc">Mumbai</span> store</span> on <span class="tar-e dt">3 March</span>. <span class="tar-k tar-t">Screen</span> is <span class="tar-pos">gorgeous</span> but the <span class="tar-k tar-t">battery</span> <span class="tar-neg">barely lasts</span> a day. Call me on <span class="tar-p tar-ph">98200 12345</span>.</p>
    </div>
    <div class="tar-out">
      <div class="tar-r msd-reveal msd-card">
        <span class="tar-big">${I.users}</span>
        <b>10,000 reviews and nobody has time to read them all.</b>
        <small>Text analysis reads text you already have.</small>
      </div>
      <div class="tar-r msd-reveal msd-card">
        <span class="msd-label">Language detection</span>${chip('English', 'ok')}
        <span class="msd-label">Key phrases: the main talking points</span>
        <div class="tar-cs">${chip('Contoso phone')}${chip('Mumbai store')}${chip('screen')}${chip('battery')}</div>
      </div>
      <div class="tar-r msd-reveal msd-card">
        <span class="msd-label">Named entities and categories</span>
        <div class="tar-cs">${chip('Contoso: Organization', 'org')}${chip('Mumbai: Location', 'loc')}${chip('3 March: DateTime', 'dt')}</div>
        <span class="msd-label">Entity linking: which Mumbai?</span>
        <div class="tar-cs">${chip('Mumbai → the city, with a reference link', 'loc')}</div>
      </div>
      <div class="tar-r msd-reveal msd-card">
        <span class="msd-label">PII detection</span>
        <div class="tar-cs">${chip('98200 12345: Phone number', 'pii')}</div>
        <div class="tar-lock"><span>${I.lock}</span><b>Redacted copy: Call me on ••••• •••••</b></div>
      </div>
      <div class="tar-r msd-reveal msd-card">
        <span class="msd-label">Sentiment, whole review</span>${chip('Mixed', 'warn')}
        <span class="msd-label">Opinion mining: opinion and target</span>
        <div class="tar-cs">${chip('screen: positive', 'ok')}${chip('battery: negative', 'bad')}</div>
      </div>
      <div class="tar-r msd-reveal msd-card">
        <div class="tar-two">
          <div><span class="msd-label">Extractive</span><p>Picks a sentence that already exists, such as “Screen is gorgeous but the battery barely lasts a day.”</p></div>
          <div><span class="msd-label">Abstractive</span><p>Writes new words: “Customer likes the screen but the battery life is poor.”</p></div>
        </div>
      </div>
      <div class="tar-r msd-reveal msd-card">
        <div class="tar-two">
          <div><span class="msd-label">Azure Language</span><p>Fixed features, structured output with confidence scores, same input gives the same result.</p></div>
          <div><span class="msd-label">Prompt a language model</span><p>Any task you can describe, custom categories, several tasks in one call. Check the output.</p></div>
        </div>
      </div>
    </div>
  </div>`,
  css: `
  @S .tar{ position:relative; height:100%; display:flex; flex-direction:column; gap:20px; }
  @S .tar-rev{ padding:22px 26px; display:flex; flex-direction:column; gap:10px; }
  @S .tar-text{ margin:0; color:#fff; font-size:30px; line-height:1.75; transition:opacity .3s; }
  @S .tar-text.dim{ opacity:.55; }
  @S .tar-text span{ border-radius:8px; padding:1px 4px; transition:background .3s, color .3s, box-shadow .3s; }
  @S .tar.key .tar-k{ background:rgb(34 211 238 / .22); box-shadow:inset 0 -3px 0 var(--x-cyan); }
  @S .tar.ent .tar-e.org{ background:rgb(58 160 255 / .3); box-shadow:inset 0 -3px 0 var(--x-a1); }
  @S .tar.ent .tar-e.loc{ background:rgb(63 185 80 / .3); box-shadow:inset 0 -3px 0 var(--x-ok); }
  @S .tar.ent .tar-e.dt{ background:rgb(240 166 74 / .3); box-shadow:inset 0 -3px 0 var(--x-warn); }
  @S .tar.pii .tar-p{ background:rgb(244 74 106 / .3); box-shadow:inset 0 -3px 0 var(--x-bad); }
  @S .tar.sen .tar-pos{ background:rgb(63 185 80 / .3); box-shadow:inset 0 -3px 0 var(--x-ok); }
  @S .tar.sen .tar-neg{ background:rgb(244 74 106 / .3); box-shadow:inset 0 -3px 0 var(--x-bad); }
  @S .tar.sen .tar-t{ background:rgb(180 140 255 / .25); box-shadow:inset 0 -3px 0 var(--x-you); }
  @S .tar.sum .tar-text span{ background:none; box-shadow:none; }
  @S .tar-out{ position:relative; flex:1; display:grid; min-height:0; }
  @S .tar-r{ grid-area:1 / 1; align-self:start; padding:22px 26px; display:flex; flex-direction:column; align-items:flex-start; gap:12px; }
  @S .tar-r:not(.show){ pointer-events:none; }
  @S .tar-big{ color:var(--x-a1); } @S .tar-big svg{ width:54px; height:54px; }
  @S .tar-r > b{ color:#fff; font-size:30px; line-height:1.3; } @S .tar-r > small{ color:var(--x-dim); font-size:24px; }
  @S .tar-cs{ display:flex; flex-wrap:wrap; gap:10px; }
  @S .tar-c{ display:inline-block; padding:8px 16px; border-radius:999px; border:1.5px solid var(--x-cyan); color:var(--x-cyan); font-size:24px; font-weight:700; }
  @S .tar-c.ok{ border-color:var(--x-ok); color:var(--x-ok); } @S .tar-c.bad, @S .tar-c.pii{ border-color:var(--x-bad); color:var(--x-bad); }
  @S .tar-c.warn, @S .tar-c.dt{ border-color:var(--x-warn); color:var(--x-warn); } @S .tar-c.org{ border-color:var(--x-a1); color:var(--x-a1); } @S .tar-c.loc{ border-color:var(--x-ok); color:var(--x-ok); }
  @S .tar-lock{ display:flex; align-items:center; gap:12px; color:var(--x-ok); font-size:25px; } @S .tar-lock svg{ width:34px; height:34px; }
  @S .tar-two{ display:grid; grid-template-columns:1fr 1fr; gap:22px; width:100%; }
  @P .tar-two{ grid-template-columns:1fr; gap:16px; }
  @S .tar-two p{ margin:6px 0 0; color:var(--x-text); font-size:25px; line-height:1.4; }
  `,
  stages: [
    {
      title: 'Too many reviews to read',
      key: 'reviews',
      desc: 'Text analysis reads text you already have and pulls out meaning. Here is one review to work with.',
      status: 'text analysis · 1 review',
      say: "You've got ten thousand customer reviews, and nobody can read them all. Text analysis reads the text for you. Let's run it on one short review and see what comes out.",
      run: (m) => { view(m, 0); m.after(150, () => m.sfx.whoosh()); },
    },
    {
      title: 'Language and key phrases',
      key: 'key phrases',
      desc: 'Language detection names the language. Key phrase extraction finds the main talking points.',
      status: 'language · key phrases',
      say: "First, language detection says this is English. Then key phrase extraction finds the main talking points: the Contoso phone, the Mumbai store, the screen and the battery.",
      run: (m) => { view(m, 1); m.after(200, () => m.sfx.blip(2)); },
    },
    {
      title: 'Entities, and which one',
      key: 'Entities',
      desc: 'Named entity recognition finds people, places, organisations and dates. Entity linking says which real thing is meant.',
      status: 'NER · entity linking',
      say: "Named entity recognition finds and categorises things. Contoso is an organisation, Mumbai is a location, and 3 March is a date. Entity linking goes further and says which Mumbai you mean, by matching it to a known reference.",
      run: (m) => { view(m, 2); m.after(200, () => m.sfx.blip(4)); m.after(900, () => m.sfx.pop()); },
    },
    {
      title: 'Hide the private bits',
      key: 'private',
      desc: 'PII detection finds personal data such as phone numbers and returns a redacted copy.',
      status: 'PII detection · redacted',
      say: "The customer left a phone number. PII detection finds personal information like that and gives back a redacted copy, so analysts can read the review without seeing the number.",
      run: (m) => { view(m, 3); m.after(300, () => m.sfx.lock()); },
    },
    {
      title: 'How they feel, and about what',
      key: 'about what',
      desc: 'Sentiment says positive, negative, neutral or mixed. Opinion mining ties each opinion to its target.',
      status: 'sentiment · opinion mining',
      say: "Sentiment analysis labels the whole review as mixed. Opinion mining is more detailed. The screen is positive, and the battery is negative. Now you know which feature people like and which one they don't.",
      run: (m) => { view(m, 4); m.after(250, () => m.sfx.blip(3)); m.after(900, () => m.sfx.error()); },
    },
    {
      title: 'Shorter, two ways',
      key: 'Shorter',
      desc: 'Extractive summaries pick existing sentences. Abstractive summaries write new, shorter ones.',
      status: 'summarisation · extractive / abstractive',
      say: "A summary can be extractive, which picks a sentence that's already there, or abstractive, which writes new words. Abstractive might say, the customer likes the screen but the battery life is poor.",
      run: (m) => { view(m, 5); m.after(250, () => m.sfx.resolve()); },
    },
    {
      title: 'Azure Language or a prompt',
      key: 'prompt',
      desc: 'Azure Language gives fixed, structured results. A language model prompt is more flexible.',
      status: 'Azure Language vs language model',
      say: "You can run all this with Azure Language in Foundry Tools, which gives fixed output with confidence scores. Or you can prompt a language model, which is more flexible but needs its output checked. Either way, the workload is text analysis.",
      run: (m) => { view(m, 6); m.after(250, () => m.sfx.chime()); },
    },
  ],
  end: {
    title: 'Same text, many answers',
    sub: 'Match the verb to the technique: talking points, names, private data, feelings, shorter version.',
  },
};

export default spec;
