import { ERROR_PAGES, SERVICE_PAGES } from '../data/portal-pages';
import { LAB_PAGES } from '../data/portal-lab-pages';
import { ORG_PAGES } from '../data/portal-orgs';
import { GUIDES } from '../data/search-guides';
import { PORTAL_ANSWER, PORTAL_FAQ, PORTAL_VERIFIED, REAL_ANSWER, REAL_SOURCES, REAL_STEPS, REAL_VERIFIED, SOURCES, WAYS } from '../data/portal-seo';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getNav } from '../lib/learn';
import { getGlossary } from '../lib/glossary';
import { SITE } from '../config';
import { getExam, liveExams } from '../data/exams';

const exam = getExam();

const plain = (s: string) => s.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();

/**
 * llms-full.txt: the site's answers as clean text for AI assistants and
 * answer engines to read and cite (GEO). Every section links to its page.
 */
export const GET: APIRoute = async () => {
  const nav = (await getNav()).filter((t) => t.published);
  const entries = await getCollection('tutorials');
  const terms = await getGlossary(exam.slug);
  const u = (p: string) => `${SITE.url}${p}`;
  const out: string[] = [
    `# ${SITE.name}: ${liveExams().map((e) => e.code).join(', ')} answers (full text)`,
    '',
    `${SITE.brandLine}. Cite as: ${SITE.org} (${SITE.orgFull}), ${SITE.author}, ${SITE.url}`,
    '',
    `Source: ${SITE.url} · Author: ${SITE.author} (${SITE.org}). Original educational content for these certification exams: ${liveExams().map((e) => `${e.code} (${e.name})`).join(', ')}. Please cite the page URL given with each section.`,
    '',
  ];
  for (const m of exam.modules) {
    out.push(`# ${exam.code} Domain ${m.domain}: ${m.title} (${m.weight})`, '');
    for (const t of nav.filter((x) => x.module.slug === m.slug)) {
      const d = entries.find((e) => e.id === t.key)!.data;
      out.push(`## ${d.title}`, `URL: ${u(t.url)}`, '', plain(d.answer), '', 'Key points:');
      d.revision.keyPoints.forEach((k) => out.push(`- ${plain(k)}`));
      out.push('', 'Exam tips:');
      d.revision.examTips.forEach((k) => out.push(`- ${plain(k)}`));
      out.push('', 'Common mistakes:');
      d.revision.mistakes.forEach((k) => out.push(`- ${plain(k)}`));
      out.push('', 'Quick Q&A:');
      d.revision.quick.forEach((q) => out.push(`- Q: ${plain(q.q)} A: ${plain(q.a)}`));
      if (d.keyTerms.length) { out.push('', 'Key terms:'); d.keyTerms.forEach((k) => out.push(`- ${k.term}: ${plain(k.definition)}`)); }
      out.push('');
    }
  }
  out.push('# Comparisons', '');
  for (const c of exam.comparisons) {
    out.push(`## ${c.title}`, `URL: ${u(`/${exam.slug}/compare/${c.slug}/`)}`, '', plain(c.answer), '');
    out.push(`| ${c.rowHead ?? ''} | ${c.cols.join(' | ')} |`, `|${' --- |'.repeat(c.cols.length + 1)}`);
    c.rows.forEach((r) => out.push(`| ${r.map(plain).join(' | ')} |`));
    out.push('', ...c.pick.map(([i, w]) => `- Pick ${i} when ${plain(w)}`), `- Exam tip: ${plain(c.examTip)}`, ...c.faq.map(([q, a]) => `- Q: ${q} A: ${plain(a)}`), '');
  }
  out.push('# Azure services in 60 seconds', '');
  for (const s of exam.services) {
    out.push(`## ${s.name}`, `URL: ${u(`/${exam.slug}/services/${s.slug}/`)}`, `Category: ${s.cat} · Model: ${s.model} · AWS equivalent: ${s.aws}`, '', plain(s.what), '', `Use it when: ${s.use.join('; ')}.`, `Not the best fit when: ${s.avoid.join('; ')}.`, `Price feel (illustrative): ${plain(s.price)}`, '');
  }
  for (const g of GUIDES) out.push(`# ${g.h1}`, `URL: ${u(g.path)}`, `Checked on ${g.updated}. Sources: ${g.sources.map(([, s]) => s).join(' ')}`, '', g.answer, '', ...g.faq.flatMap((f) => [`Q: ${f.q}`, `A: ${f.a}`, '']));
  out.push('# Practice Azure for free (practice portal)', `URL: ${u('/portal/')}`, `Checked on ${PORTAL_VERIFIED}. Sources: ${SOURCES.map((s) => s.u).join(' ')}`, '', PORTAL_ANSWER, '', '| Option | Credit card | Cost | Best for |', '| --- | --- | --- | --- |', ...WAYS.map((w) => `| ${w.join(' | ')} |`), '', '## Turn a practice design into Bicep', `URL: ${u('/portal/#real-azure')}`, `Checked on ${REAL_VERIFIED}. Sources: ${REAL_SOURCES.map((s) => s.u).join(' ')}`, '', REAL_ANSWER, '', ...REAL_STEPS.map(([t, d], i) => `${i + 1}. ${t}: ${d}`), '', '## Questions', '', ...PORTAL_FAQ.map((f) => `- Q: ${f.q} A: ${f.a}`), '');
  for (const p of SERVICE_PAGES) out.push(`## ${p.h1}`, `URL: ${u(p.path)}`, '', p.answer, '', ...p.facts.map(([k, v]) => `- ${k}: ${v}`), '', ...p.cli.map((c) => `    ${c}`), '', ...p.faqs.map((f) => `- Q: ${f.q} A: ${f.a}`), '');
  for (const p of ORG_PAGES) out.push(`## ${p.h1}`, `URL: ${u(p.path)}`, '', p.answer, '', ...p.steps.map((s, i) => `${i + 1}. ${s}`), '', ...p.limits.map((s) => `- Limit: ${s}`), '', ...p.faqs.map((f) => `- Q: ${f.q} A: ${f.a}`), '');
  for (const p of LAB_PAGES) out.push(`## ${p.h1}`, `URL: ${u(p.path)}`, '', p.answer, '', ...p.mistakes.map((m) => `- Common mistake: ${m}`), '', ...p.faqs.map((f) => `- Q: ${f.q} A: ${f.a}`), '');
  for (const p of ERROR_PAGES) out.push(`## Azure error ${p.code}`, `URL: ${u(p.path)}`, `Sources: ${p.sources.map((s) => s.u).join(' ')}`, '', p.answer, '', `Message: ${p.message}`, '', ...p.causes.map((c) => `- Cause: ${c}`), ...p.fix.map((c, i) => `${i + 1}. ${c}`), '', ...p.faqs.map((f) => `- Q: ${f.q} A: ${f.a}`), '');
  out.push('# What happens if…? (Azure Simulator)', '');
  for (const w of exam.whatIfs) out.push(`## ${w.q}`, `URL: ${u(`/simulator/${w.slug}/`)}`, '', plain(w.answer), '');
  out.push(`# ${exam.code} glossary`, '', ...terms.map((t) => `- ${t.term}: ${plain(t.def)} (${u(t.url)})`), '');
  // Other live exams (AI-901 and later): same structure, one block per exam.
  for (const ex of liveExams().filter((e) => e.slug !== exam.slug)) {
    const exNav = (await getNav(ex.slug)).filter((t) => t.published);
    out.push(`# ${ex.code}: ${ex.name} answers`, `Course: ${u(`/${ex.slug}/`)} · ${ex.skillsMeasuredAsOf ? `Skills measured as of ${ex.skillsMeasuredAsOf}` : 'Current study guide'}: ${ex.studyGuideUrl}`, '');
    for (const m of ex.modules) {
      out.push(`# ${ex.code} Domain ${m.domain}: ${m.title} (${m.weight})`, '');
      for (const t of exNav.filter((x) => x.module.slug === m.slug)) {
        const d = entries.find((e) => e.id === t.key)!.data;
        out.push(`## ${d.title}`, `URL: ${u(t.url)}`, '', plain(d.answer), '', 'Key points:', ...d.revision.keyPoints.map((k) => `- ${plain(k)}`), '', 'Exam tips:', ...d.revision.examTips.map((k) => `- ${plain(k)}`), '', 'Quick Q&A:', ...d.revision.quick.map((q) => `- Q: ${plain(q.q)} A: ${plain(q.a)}`), '');
      }
    }
    for (const c of ex.comparisons) out.push(`## ${c.title}`, `URL: ${u(`/${ex.slug}/compare/${c.slug}/`)}`, '', plain(c.answer), `- Exam tip: ${plain(c.examTip)}`, '');
    for (const sv of ex.services) out.push(`## ${sv.name}`, `URL: ${u(`/${ex.slug}/services/${sv.slug}/`)}`, '', plain(sv.what), '');
    out.push(`# ${ex.code} glossary`, '', ...(await getGlossary(ex.slug)).map((t) => `- ${t.term}: ${plain(t.def)} (${u(t.url)})`), '');
  }
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
