import type { ExplainerSpec } from '../../lib/explainer/types';

const spec: ExplainerSpec = {
  id: 'translator-vs-llm-protect-terms',
  lesson: 'translate-text-with-foundry',
  title: {
    main: 'Fast translation is easy. <em>Right terms</em> take work.',
    sub: 'Azure Translator, a dynamic dictionary, Custom Translator and an LLM flow.',
  },
  summary: 'An animation of a refund message for Contoso Pay translated into Tamil, Hindi and French in one Azure Translator call. In French the product name comes out translated as "Contoso Payer". A dynamic dictionary markup keeps "Contoso Pay" unchanged with no training, and Custom Translator is the choice for a whole domain vocabulary. An LLM translation flow follows tone and formatting rules in its instructions, at a higher cost and slower speed, with some variation, so it needs an evaluation set. A closing comparison shows when each fits.',
  html: `
  <div class="trn">
    <div class="trn-src msd-card"><span class="msd-label">English · detected en</span><p class="trn-s">Your Contoso Pay refund will arrive in 2 working days.</p></div>
    <div class="trn-res msd-card">
      <div class="trn-r trn-ta msd-reveal"><b>ta</b><span>உங்கள் Contoso Pay பணத் திரும்பப்பெறுதல் 2 வேலை நாட்களில் வந்து சேரும்.</span></div>
      <div class="trn-r trn-hi msd-reveal"><b>hi</b><span>आपका Contoso Pay रिफंड 2 कार्य दिवसों में पहुँच जाएगा।</span></div>
      <div class="trn-r trn-fr msd-reveal"><b>fr</b><span class="trn-frt">Votre remboursement Contoso Payer arrivera sous 2 jours ouvrés.</span></div>
    </div>
    <div class="trn-ed trn-dict msd-editor msd-reveal"><div class="body">
      <div><span class="kw">&lt;mstrans:dictionary</span> translation=<span class="st">"Contoso Pay"</span><span class="kw">&gt;</span>Contoso Pay<span class="kw">&lt;/mstrans:dictionary&gt;</span></div>
    </div></div>
    <div class="trn-ed trn-llm msd-editor msd-reveal"><div class="body">
      <div>Translate into Hindi. Tone: formal.</div><div>Keep "Contoso Pay" in English.</div><div>Keep numbers as digits. Temperature 0.</div>
    </div></div>
    <div class="trn-cmp msd-reveal">
      <div class="trn-c1 msd-card"><b>Azure Translator</b><span>per character · very fast · same every time</span></div>
      <div class="trn-c2 msd-card"><b>LLM flow</b><span>per token · slower · follows tone rules · can vary</span></div>
    </div>
    <div class="trn-flow"></div>
  </div>`,
  css: `
  @S .trn{ position:relative; height:100%; display:flex; flex-direction:column; gap:14px; }
  @S .trn-src{ padding:14px 20px; display:flex; flex-direction:column; gap:6px; } @S .trn-s{ margin:0; font-size:24px; color:#fff; }
  @S .trn-res{ padding:12px 16px; display:flex; flex-direction:column; gap:8px; }
  @S .trn-r{ display:flex; gap:12px; align-items:baseline; padding:8px 12px; border-radius:12px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); }
  @S .trn-r b{ color:var(--x-a1); font-family:var(--x-mono); font-size:19px; } @S .trn-r span{ font-size:19px; color:var(--x-text); line-height:1.35; }
  @S .trn-r.trn-bad{ border-color:var(--x-bad); } @S .trn-r.trn-bad span{ color:var(--x-bad); } @S .trn-r.trn-good{ border-color:var(--x-ok); }
  @S .trn-ed .body{ font-size:17px; line-height:1.6; padding:12px 14px; } @S .trn-ed .body > div{ white-space:normal; word-break:break-word; }
  @S .trn-cmp{ display:grid; grid-template-columns:1fr 1fr; gap:12px; } @S .trn-cmp .msd-card{ padding:14px 16px; display:flex; flex-direction:column; gap:6px; }
  @S .trn-cmp b{ color:#fff; font-size:22px; } @S .trn-cmp span{ color:var(--x-text); font-size:18px; line-height:1.35; }
  @S .trn-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .trn{ gap:10px; } @P .trn-s{ font-size:22px; } @P .trn-r span{ font-size:17px; } @P .trn-cmp{ grid-template-columns:1fr; gap:8px; } @P .trn-ed .body{ font-size:19px; }
  `,
  stages: [
    {
      title: 'One message, three customers',
      key: 'three customers',
      desc: 'Contoso Pay sends refund messages to customers in Chennai, Delhi and Lyon.',
      status: 'source · en · detected',
      say: "Contoso Pay sends refund messages to customers in Chennai, Delhi and Lyon. One English message has to reach all three in their own language. Leave the source language out and Translator detects it for you, with a score.",
      run: (m) => {
        m.hide('.trn-r'); m.hide('.trn-dict'); m.hide('.trn-llm'); m.hide('.trn-cmp');
        m.cls('.trn-r', 'trn-bad', false); m.cls('.trn-r', 'trn-good', false);
        m.text('.trn-frt', 'Votre remboursement Contoso Payer arrivera sous 2 jours ouvrés.');
      },
    },
    {
      title: 'Translator: three targets, one call',
      key: 'one call',
      desc: 'Pass a list of target languages and get one result per language, fast and the same every time.',
      status: 'translate · to: ta, hi, fr',
      say: "Azure Translator takes a list of target languages and gives back one result for each, in a single call. It's very fast, billed per character, and the same input gives the same output every time, which helps testing.",
      run: (m) => {
        m.show('.trn-r', 0.3, true);
        m.particles('.trn-flow', { from: '.trn-src', to: '.trn-res', count: 5, duration: 800 });
      },
    },
    {
      title: 'But the product name got translated',
      key: 'product name',
      desc: 'The French result turned “Contoso Pay” into “Contoso Payer”, as if it were ordinary words.',
      status: 'fr · “Contoso Payer”',
      say: "Look at the French line. The product name came out as Contoso Payer, translated like ordinary words. Speed was never the hard part. Keeping the terms right is.",
      run: (m) => {
        m.show('.trn-r', 0, true);
        m.cls('.trn-fr', 'trn-bad');
        m.sfx.error();
      },
    },
    {
      title: 'A dynamic dictionary protects it',
      key: 'dynamic dictionary',
      desc: 'Markup in the text keeps one name unchanged, with no training. Send it with every call.',
      status: 'mstrans:dictionary · no training',
      say: "A dynamic dictionary is a sticky note inside the request. You mark Contoso Pay as stay as it is, and the French line comes back right. There's no training, but you send it with every call. For a whole domain, like medical or legal, train Custom Translator on sentence pairs instead.",
      run: (m) => {
        m.hide('.trn-llm'); m.hide('.trn-cmp');
        m.show('.trn-dict', 0, true);
        m.after(700, () => { m.text('.trn-frt', 'Votre remboursement Contoso Pay arrivera sous 2 jours ouvrés.'); m.cls('.trn-fr', 'trn-bad', false); m.cls('.trn-fr', 'trn-good'); m.sfx.lock(); });
      },
    },
    {
      title: 'An LLM flow follows your style rules',
      key: 'style rules',
      desc: 'Put tone and format rules in the model’s instructions. Temperature 0 keeps the output steadier.',
      status: 'LLM translation · tone + terms',
      say: "Sometimes you need more than words. Put the rules in a model's instructions: formal tone, keep Contoso Pay in English, numbers as digits. Set the temperature to zero for steadier output. The model follows rules Translator can't, but it's slower, costs per token, and may phrase things a little differently each time.",
      run: (m) => {
        m.hide('.trn-dict'); m.hide('.trn-cmp');
        m.show('.trn-llm', 0, true);
        m.sfx.chime();
      },
    },
    {
      title: 'Pick by what the job needs',
      key: 'Pick',
      desc: 'Volume and steadiness point to Translator. Tone and format rules point to an LLM flow, checked with an evaluation set.',
      status: 'compare · evaluate before release',
      say: "So pick by the job. Cost, speed and steadiness at volume point to Azure Translator. Tone and formatting rules point to an LLM flow. And with an LLM, build an evaluation set of real messages and check accuracy, tone and terms before release.",
      run: (m) => {
        m.hide('.trn-llm'); m.hide('.trn-dict');
        m.show('.trn-cmp', 0, true);
        m.after(500, () => m.sfx.resolve());
      },
    },
  ],
  end: {
    title: 'Translate fast, protect the terms',
    sub: 'Translator for volume, a dictionary for names, Custom Translator for a domain, an LLM for tone.',
  },
};

export default spec;
