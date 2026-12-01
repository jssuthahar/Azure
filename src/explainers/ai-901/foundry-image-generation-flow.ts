import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const pipe = ['Prompt', 'Prompt check', 'Generate', 'Output check', 'Credentials'];

const spec: ExplainerSpec = {
  id: 'foundry-image-generation-flow',
  lesson: 'image-generation',
  title: {
    main: 'Words in, <em>a new picture out.</em>',
    sub: 'One prompt to gpt-image-1, checked by guardrails and stamped with content credentials.',
  },
  summary: 'An animation of a sweet shop owner who types a prompt for a Diwali poster. In Microsoft Foundry she sets the size and quality, and the request goes through a prompt check, gpt-image-1, an output check and content credentials. The poster appears, an edit with a mask changes only the background, a blocked request returns a content-filter error, and the finished image carries signed C2PA metadata saying it was made with AI.',
  html: `
  <div class="igp">
    <div class="igp-left">
      <div class="igp-prompt msd-card">
        <div class="igp-ph"><span>${I.chat}</span><b>Prompt</b><small class="msd-mono">gpt-image-1</small></div>
        <p class="igp-pt"></p>
        <div class="igp-set msd-reveal">
          <span class="msd-pill">size 1024x1536</span><span class="msd-pill">quality medium</span>
        </div>
      </div>
      <div class="igp-pipe msd-card">
        ${pipe.map((p, i) => `<div class="igp-s s${i}"><i>${i + 1}</i><b>${p}</b></div>`).join('')}
      </div>
      <div class="igp-block msd-reveal">${I.shield}<span><b>Blocked by guardrails.</b> Content-filter error, so the app shows a friendly message.</span></div>
    </div>
    <div class="igp-right">
      <div class="igp-art">
        <div class="igp-wait">${I.image}</div>
        <div class="igp-mask"></div>
        <div class="igp-plate"></div>
        <div class="igp-diyas"><i></i><i></i><i></i></div>
        <div class="igp-txt">Diwali Specials</div>
        <div class="igp-cr msd-pill ok">${I.check}Content credentials · made with AI</div>
      </div>
      <div class="igp-edit msd-pill accent msd-reveal">${I.sparkle}Edit: replace the background, keep the plate</div>
    </div>
  </div>`,
  css: `
  @S .igp{ position:relative; height:100%; display:grid; grid-template-columns:1.15fr 1fr; gap:18px; }
  @S .igp-left{ display:flex; flex-direction:column; gap:12px; min-height:0; }
  @S .igp-prompt{ padding:14px 16px; display:flex; flex-direction:column; gap:8px; }
  @S .igp-ph{ display:flex; align-items:center; gap:8px; color:var(--x-a1); } @S .igp-ph svg{ width:24px; height:24px; } @S .igp-ph b{ color:#fff; font-size:20px; } @S .igp-ph small{ margin-left:auto; color:var(--x-dim); font-size:16px; }
  @S .igp-pt{ margin:0; color:var(--x-text); font-size:19px; line-height:1.4; min-height:80px; }
  @S .igp-set{ display:flex; gap:8px; flex-wrap:wrap; }
  @S .igp-pipe{ padding:12px 14px; display:flex; flex-direction:column; gap:6px; }
  @S .igp-s{ display:flex; align-items:center; gap:10px; padding:6px 10px; border-radius:10px; border:1.5px solid var(--x-line); color:var(--x-dim); transition:all .3s; }
  @S .igp-s i{ width:26px; height:26px; border-radius:50%; display:grid; place-items:center; font-style:normal; font-size:15px; font-weight:800; border:1.5px solid currentColor; }
  @S .igp-s b{ font-size:19px; }
  @S .igp-s.on{ color:#0e1420; background:var(--x-cyan); border-color:var(--x-cyan); box-shadow:0 0 20px rgb(34 211 238 / .4); }
  @S .igp-s.done{ color:var(--x-ok); border-color:rgb(63 185 80 / .6); }
  @S .igp-s.bad{ color:var(--x-bad); border-color:var(--x-bad); background:rgb(244 74 106 / .1); }
  @S .igp-block{ display:flex; align-items:center; gap:10px; padding:10px 14px; border-radius:12px; border:1.5px solid var(--x-bad); background:rgb(244 74 106 / .08); color:var(--x-text); font-size:17px; }
  @S .igp-block svg{ width:28px; height:28px; color:var(--x-bad); flex-shrink:0; } @S .igp-block b{ color:var(--x-bad); }
  @S .igp-right{ display:flex; flex-direction:column; gap:12px; align-items:center; min-height:0; }
  @S .igp-art{ position:relative; flex:1; min-height:0; width:100%; max-width:380px; aspect-ratio:2 / 3; max-height:100%; border-radius:18px; overflow:hidden; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); transition:background .8s; }
  @S .igp-art > *{ position:absolute; }
  @S .igp-wait{ inset:0; display:grid; place-items:center; color:var(--x-dim); } @S .igp-wait svg{ width:64px; height:64px; opacity:.5; }
  @S .igp-art.shimmer .igp-wait{ animation:igp-p 1s ease-in-out infinite alternate; } @keyframes igp-p{ to{ opacity:.35; } }
  @S .igp-art.made{ background:linear-gradient(180deg,#5a1230,#b8481f 70%,#e9a23b); } @S .igp-art.made .igp-wait{ display:none; }
  @S .igp-art.beach{ background:linear-gradient(180deg,#2b2a6e,#d9577a 55%,#f4b25a 100%); }
  @S .igp-plate,@S .igp-diyas,@S .igp-txt{ opacity:0; transition:opacity .6s; }
  @S .igp-art.made .igp-plate,@S .igp-art.made .igp-diyas,@S .igp-art.made .igp-txt{ opacity:1; }
  @S .igp-txt{ left:0; right:0; top:9%; text-align:center; color:#ffe9a8; font-weight:900; font-size:30px; text-shadow:0 2px 14px rgb(0 0 0 / .5); }
  @S .igp-plate{ left:18%; right:18%; top:38%; aspect-ratio:1; border-radius:50%; background:radial-gradient(circle at 40% 35%,#ffe29a,#c78a26 70%); box-shadow:0 10px 30px rgb(0 0 0 / .4); }
  @S .igp-diyas{ left:8%; right:8%; bottom:9%; display:flex; justify-content:space-around; }
  @S .igp-diyas i{ width:34px; height:22px; border-radius:0 0 40px 40px; background:#c6612b; box-shadow:0 -12px 22px 6px rgb(255 190 70 / .8); }
  @S .igp-mask{ inset:0 0 0 0; height:30%; border:2px dashed var(--x-cyan); background:rgb(34 211 238 / .12); opacity:0; transition:opacity .3s; z-index:2; }
  @S .igp-art.masking .igp-mask{ opacity:1; }
  @S .igp-cr{ left:10px; right:10px; bottom:8px; justify-content:center; font-size:15px; opacity:0; transition:opacity .4s; text-align:center; z-index:3; background:rgb(14 20 32 / .92); }
  @S .igp-cr svg{ width:18px; height:18px; margin-right:6px; vertical-align:middle; } @S .igp-art.cred .igp-cr{ opacity:1; }
  @S .igp-edit{ font-size:17px; text-align:center; } @S .igp-edit svg{ width:20px; height:20px; margin-right:6px; vertical-align:middle; }
  @P .igp{ grid-template-columns:1fr; grid-template-rows:auto 1fr; gap:12px; }
  @P .igp-pt{ font-size:17px; min-height:70px; } @P .igp-pipe{ flex-direction:row; flex-wrap:wrap; padding:10px; } @P .igp-s{ padding:4px 8px; } @P .igp-s b{ font-size:16px; } @P .igp-s i{ display:none; }
  @P .igp-art{ max-width:260px; } @P .igp-txt{ font-size:24px; } @P .igp-block{ font-size:15px; }
  `,
  stages: [
    {
      title: 'Describe it in words',
      key: 'words',
      desc: 'Priya types one sentence for a Diwali poster. An image model creates a picture that never existed.',
      status: 'prompt · gpt-image-1',
      say: "Priya runs a sweet shop, and Diwali is two weeks away. She types one sentence describing the poster she wants. An image-generation model, gpt-image-1 in Foundry, creates a brand-new picture from those words.",
      run: (m) => {
        m.cls('.igp-art', 'shimmer', false);
        m.type('.igp-pt', 'A festive poster: a brass plate of laddoos, glowing diyas, and the words "Diwali Specials" at the top.', 22);
      },
    },
    {
      title: 'Pick size and quality',
      key: 'size and quality',
      desc: 'Size sets the shape, quality sets the detail. Change one thing at a time.',
      status: 'size 1024x1536 · quality medium',
      say: "In the images playground she sets the size and the quality. Portrait, 1024 by 1536, suits a poster. Quality changes the detail, and it affects time and cost, so she changes one thing at a time.",
      run: (m) => {
        m.text('.igp-pt', 'A festive poster: a brass plate of laddoos, glowing diyas, and the words "Diwali Specials" at the top.');
        m.show('.igp-set', 0);
      },
    },
    {
      title: 'Guardrails check both ends',
      key: 'Guardrails',
      desc: 'The prompt is checked, the image is generated, then the image is checked too.',
      status: 'prompt check → generate → output check',
      say: "When she hits generate, the request goes through a few steps. Guardrails check the prompt first. Then gpt-image-1 creates the image. Then the guardrails check the image itself.",
      run: (m) => {
        m.text('.igp-pt', 'A festive poster: a brass plate of laddoos, glowing diyas, and the words "Diwali Specials" at the top.');
        m.show('.igp-set', 0, true);
        m.cls('.igp-art', 'shimmer');
        m.cls('.igp-s', 'on', false); m.cls('.igp-s', 'done', false);
        [0, 1, 2, 3].forEach((i) => m.after(i * 800, () => {
          m.cls('.igp-s', 'on', false);
          if (i > 0) m.cls('.igp-s.s' + (i - 1), 'done');
          m.cls('.igp-s.s' + i, 'on'); m.sfx.data(i + 1);
        }));
      },
    },
    {
      title: 'The poster appears',
      key: 'poster',
      desc: 'A new image, made from the prompt. Content credentials are attached before it is returned.',
      status: 'image returned · base64 → poster.png',
      say: "A few seconds later the poster appears. Laddoos, diyas, and the words she asked for. The code gets the image back as base64 data and saves it as a PNG.",
      run: (m) => {
        m.text('.igp-pt', 'A festive poster: a brass plate of laddoos, glowing diyas, and the words "Diwali Specials" at the top.');
        m.show('.igp-set', 0, true);
        m.cls('.igp-art', 'shimmer', false);
        m.cls('.igp-s', 'on', false); m.cls('.igp-s', 'done');
        m.cls('.igp-art', 'made');
        m.sfx.sparkle();
      },
    },
    {
      title: 'Edit just part of it',
      key: 'Edit',
      desc: 'Send the image plus an instruction, and a mask so only that area changes.',
      status: 'images.edit · mask over background',
      say: "Next she wants a different background. Image editing takes the picture, an instruction, and a mask, so only the masked area changes. The plate and the diyas stay exactly as they were.",
      run: (m) => {
        m.show('.igp-set', 0, true);
        m.cls('.igp-s', 'done');
        m.cls('.igp-art', 'made');
        m.show('.igp-edit', 0, true);
        m.cls('.igp-art', 'masking');
        m.after(1200, () => { m.cls('.igp-art', 'masking', false); m.cls('.igp-art', 'beach'); m.sfx.pop(); });
      },
    },
    {
      title: 'Unsafe requests get blocked',
      key: 'blocked',
      desc: 'If a guardrail trips, you get a content-filter error instead of an image.',
      status: 'content filter · request blocked',
      say: "And if a request asks for harmful content, a guardrail blocks it. The call fails with a content-filter error instead of returning an image, so the app should show a friendly message.",
      run: (m) => {
        m.show('.igp-set', 0, true);
        m.cls('.igp-art', 'made'); m.cls('.igp-art', 'beach');
        m.show('.igp-edit', 0, true);
        m.cls('.igp-s', 'done'); m.cls('.igp-s.s1', 'done', false); m.cls('.igp-s.s1', 'bad');
        m.show('.igp-block', 0, true);
        m.sfx.error();
      },
    },
    {
      title: 'Content credentials say it’s AI',
      key: 'Content credentials',
      desc: 'Every generated image carries signed C2PA metadata, so anyone can check where it came from.',
      status: 'C2PA · made with AI',
      say: "Every image it generates also carries content credentials. That's signed C2PA metadata saying it was made with AI, so a newspaper or a customer can check where it came from. It isn't a watermark you add yourself.",
      run: (m) => {
        m.show('.igp-set', 0, true);
        m.cls('.igp-art', 'made'); m.cls('.igp-art', 'beach');
        m.show('.igp-edit', 0, true);
        m.cls('.igp-s', 'bad', false); m.cls('.igp-s', 'done');
        m.hide('.igp-block');
        m.cls('.igp-art', 'cred');
        m.after(400, () => m.sfx.lock());
      },
    },
  ],
  end: {
    title: 'Create with words, check, then credit',
    sub: 'Prompt, guardrails, image, guardrails, content credentials.',
  },
};

export default spec;
