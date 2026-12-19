import { launch, lessonUrls, watch } from './lib.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const BASE='http://localhost:4501', SH=process.env.OUT; const bad=[], hudlog=[]; const st={tourSteps:0,clicked:0,acts:0,labs:0,tasks:0};
const b=await launch(); const ctx=await b.newContext({viewport:{width:1280,height:900}}); const p=await ctx.newPage(); const errs=[]; watch(p,errs);
const urls=lessonUrls().filter(u=>u.startsWith('/ai-300/')); const modes=new Map();
for(const u of urls){ const s=u.split('/').at(-2);
  try{
  await p.goto(BASE+u,{waitUntil:'load'});
  const n=await p.evaluate(()=>JSON.parse(document.querySelector('#simulations figure.pt-root').dataset.tour).length);
  for(let i=0;i<n;i++){ st.tourSteps++;
    const r=await p.evaluate(()=>{const f=document.querySelector('#simulations figure.pt-root');const h=f.querySelector('.pt-hl');const t=JSON.parse(f.dataset.tour);const k=parseInt(f.querySelector('.pt-cap-n').textContent.match(/\d+/)[0])-1;const fr=f.querySelector('.pt-frame').getBoundingClientRect();const q=h?.getBoundingClientRect();return{k,want:t[k].t,has:!!h,vis:h?q.width>0&&q.height>0:null}});
    if(r.k!==i) bad.push(`${s} tour expected step ${i+1} got ${r.k+1}`);
    if(r.want&&!r.has) bad.push(`${s} tour step ${i+1}: target ${r.want} not highlighted`);
    if(r.has&&!r.vis) bad.push(`${s} tour step ${i+1}: target invisible`);
    if(i===n-1) break;
    if(r.has){ try{ await p.locator('#simulations .pt-hl').first().click({timeout:2500}); st.clicked++; }catch(e){ bad.push(`${s} tour step ${i+1} (${r.want}) can't be clicked: ${e.message.split('\n').find(l=>/intercepts|visible|outside/.test(l))??e.message.split('\n')[0]}`); await p.click('#simulations .pt-next'); } }
    else await p.click('#simulations .pt-next');
  }
  const d=await p.evaluate(()=>{const f=document.querySelector('#simulations figure.d3');return{mode:f.dataset.mode,start:+f.dataset.start}}); if(!modes.has(d.mode)) modes.set(d.mode,u); 
  await p.evaluate(()=>{const t=[...document.querySelectorAll('#simulations [role=tab]')].find(t=>/Practice Lab/.test(t.textContent));t.click()});
  const ok=await p.waitForFunction(()=>/\/embed\/lab\//.test(document.querySelector('.lsims-frame').src)&&document.querySelector('.lsims-frame-wrap').hasAttribute('data-ready'),null,{timeout:15000}).then(()=>true,()=>false);
  const lab=await p.evaluate(()=>document.querySelector('.lsims-frame').src); if(!ok) bad.push(`${s} lab tab didn't load`); if(!/\/lab\/mlo-/.test(lab)) bad.push(`${s} opens ${lab}`);
  const fr=p.frames().find(f=>/embed\/lab/.test(f.url())); if(!fr||!(await fr.$('.sim-root'))) bad.push(`${s} lab frame has no simulator`);
  }catch(e){bad.push(`${s}: ${e.message.split('\n')[0]}`)}
}
console.log('lessons done',urls.length,JSON.stringify(st));
for(const m of modes.keys()){ await p.goto(`${BASE}/embed/3d/${m}/`,{waitUntil:'load'}); await p.evaluate(()=>document.querySelector('figure.d3').scrollIntoView());
  if(!await p.waitForSelector('figure.d3.d3-ready',{timeout:40000}).then(()=>1,()=>0)){bad.push(`3D ${m} never loaded`);continue;}
  const n=await p.locator('.d3-dot').count();
  for(let i=0;i<n;i++){ await p.evaluate(i=>document.querySelectorAll('.d3-dot')[i].click(),i); await p.waitForTimeout(500);
    const title=await p.textContent('.d3-step-title'); const acts=await p.locator('.d3-act').count(); if(!acts) bad.push(`3D ${m} step ${i+1} has no buttons`);
    const seen=new Set();
    for(let a=0;a<acts;a++){ st.acts++; const label=await p.evaluate(a=>{document.querySelector('.d3-hud').innerHTML='';const x=document.querySelectorAll('.d3-act')[a];x.click();return x.textContent},a);
      const hud=await p.waitForFunction(()=>{const h=document.querySelector('.d3-hud');return !h.hidden&&h.textContent.trim()},null,{timeout:9000}).then(h=>h.jsonValue(),()=>'');
      await p.waitForTimeout(900); const full=await p.evaluate(()=>document.querySelector('.d3-hud').textContent.trim());
      if(!hud) bad.push(`3D ${m} step ${i+1} "${label}" gives no message`); if(/undefined|NaN/.test(full)) bad.push(`3D ${m} step ${i+1} "${label}" bad text`); if(full&&seen.has(full)) bad.push(`3D ${m} step ${i+1} "${label}" same message as another button`); seen.add(full); hudlog.push(`${m} ${i+1} [${title}] ${label} => ${full}`); }
    if(i%3===0){ await p.locator('.d3-view').screenshot({path:`${SH}/${m}-${i+1}.png`}); }
  } console.log('3D',m,n,'steps'); }
const labs=JSON.parse(readFileSync(process.env.LABS,'utf8'));
for(const id of labs){ st.labs++; const c=await b.newContext({viewport:{width:1280,height:900}}); const q=await c.newPage(); watch(q,errs); 
  try{ await q.goto(`${BASE}/embed/lab/${id}/`,{waitUntil:'load'}); const n=await q.locator('.sim-task').count();
  for(let i=0;i<n;i++){ st.tasks++; await q.evaluate(i=>document.querySelectorAll('.sim-task')[i].querySelector('.sim-try').click(),i);
    await q.press('.sim-in','Enter');
    const done=()=>q.waitForFunction(i=>document.querySelectorAll('.sim-task')[i].hasAttribute('data-done'),i,{timeout:4000}).then(()=>1,()=>0);
    if(!await done()){ const last=await q.evaluate(()=>document.querySelector('.sim-out').textContent.slice(-200)); if(/y\/n/i.test(await q.textContent('.sim-prompt'))){ await q.fill('.sim-in','y'); await q.press('.sim-in','Enter'); } if(!await done()) bad.push(`lab ${id} task ${i+1} not ticked: ${last}`); } }
  if(await q.evaluate(()=>document.querySelector('.sim-win').classList.contains('hidden'))) bad.push(`lab ${id} no completion card`);
  const out=await q.evaluate(()=>document.querySelector('.sim-out').textContent); if(/\bundefined\b|\[object Object\]/.test(out)) bad.push(`lab ${id} prints undefined/object`);
  if(st.labs%6===1) await q.screenshot({path:`${SH}/lab-${id}.png`});
  }catch(e){bad.push(`lab ${id}: ${e.message.split('\n')[0]}`)} await c.close(); }
await b.close(); writeFileSync(`${SH}/hud.txt`,hudlog.join('\n'));
console.log(JSON.stringify(st)); console.log(`PROBLEMS ${bad.length}\n`+bad.join('\n')); console.log(`PAGE ERRORS ${errs.length}\n`+[...new Set(errs)].slice(0,20).join('\n'));
