import { ERROR_PAGES, SERVICE_PAGES } from '../data/portal-pages';
import { LAB_PAGES } from '../data/portal-lab-pages';
import { ORG_PAGES } from '../data/portal-orgs';
import { REAL_ANSWER } from '../data/portal-seo';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getNav } from '../lib/learn';
import { SITE } from '../config';
import { getExam, liveExams } from '../data/exams';
import { GUIDES } from '../data/search-guides';
import { VERSUS } from '../data/exam-versus';
import { EXAM_CHANGES, EXAM_UPDATES, VERIFIED, niceDate } from '../data/exam-changes';

const exam = getExam();

const plain = (s: string) => s.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();

/** llms.txt: a plain-text map of the site for AI assistants and answer engines (GEO). */
export const GET: APIRoute = async () => {
  const nav = await getNav();
  const entries = await getCollection('tutorials');
  const u = (p: string) => `${SITE.url}${p}`;
  const lines = [
    `# ${SITE.name}`,
    '',
    `${SITE.brandLine}. Publisher: ${SITE.org} (${SITE.orgFull}), ${SITE.main}. Author: ${SITE.author}, ${SITE.authorTitle} (${SITE.profile}).`,
    '',
    `> Free ${liveExams().map((e) => `${e.code} (${e.name})`).join(', ')} learning site where you can feel Azure without an Azure account: every lesson has a 30-second answer, a 3D simulation, a simulated Azure portal walkthrough and a practice lab, followed by an explanation, exam tip and quiz. By ${SITE.author} (${SITE.org}).`,
    '',
    ...liveExams().map((e) => `- ${e.code} content follows Microsoft's official skills outline (${e.skillsMeasuredAsOf ? `skills measured as of ${e.skillsMeasuredAsOf}` : 'current study guide'}): ${e.studyGuideUrl}`),
    '- All practice and mock exam questions are original. None are real Microsoft exam questions.',
    '- Simulations are for education only and are not affiliated with Microsoft.',
    `- Full text of answers for citation: ${u('/llms-full.txt')}`,
    `- How the platform is built (multi-exam engine, static and serverless, browser-side progress, quality gates): ${u('/platform/')}`,
    '',
  ];
  for (const m of exam.modules) {
    const pub = nav.filter((t) => t.module.slug === m.slug && t.published);
    if (!pub.length) continue;
    lines.push(`## ${exam.code} Domain ${m.domain}: ${m.title} (${m.weight})`, '');
    for (const t of pub) {
      const e = entries.find((x) => x.id === t.key)!;
      lines.push(`- [${e.data.title}](${u(t.url)}): ${plain(e.data.answer)}`);
    }
    lines.push('');
  }
  lines.push('## Comparisons (which Azure service should I use?)', '');
  for (const c of exam.comparisons) lines.push(`- [${c.title}](${u(`/${exam.slug}/compare/${c.slug}/`)}): ${plain(c.answer)}`);
  lines.push('', '## Azure service reference (each service in 60 seconds)', '');
  for (const s of exam.services) lines.push(`- [${s.name}](${u(`/${exam.slug}/services/${s.slug}/`)}): ${plain(s.what)} AWS equivalent: ${s.aws}.`);
  lines.push('', '## Practice Azure portal', '', `- [Practice Azure portal](${u('/portal/')}): a free portal and Cloud Shell that run in the browser. Create, use, break and fix virtual machines, networks, storage accounts, App Service apps, key vaults, load balancers, DNS zones, Bastion, Service Bus, Azure Policy and a simulated Microsoft Foundry, with guided, challenge, break-fix and exam labs. No Azure account. Nothing is created in Azure, and it isn't affiliated with Microsoft.`, `- [Turn a practice design into Bicep](${u('/portal/#real-azure')}): ${REAL_ANSWER}`);
  for (const p of SERVICE_PAGES) lines.push(`- [${p.h1}](${u(p.path)}): ${p.answer}`);
  for (const p of ORG_PAGES) lines.push(`- [${p.h1}](${u(p.path)}): ${p.answer}`);
  lines.push('', '## Practice portal labs (free, no Azure account)', '');
  for (const p of LAB_PAGES) lines.push(`- [${p.h1}](${u(p.path)}): ${p.answer}`);
  lines.push('', '## Azure errors: what they mean and how to fix them', '');
  for (const p of ERROR_PAGES) lines.push(`- [${p.code}](${u(p.path)}): ${p.answer}`);
  lines.push('', '## Azure Simulator: what happens if…?', '');
  for (const w of exam.whatIfs) lines.push(`- [${w.q}](${u(`/simulator/${w.slug}/`)}): ${plain(w.answer)}`);
  lines.push('', '## Microsoft exam changes in 2026 (checked on Microsoft Learn ' + VERIFIED + ')', '', `Details: ${u('/exam-changes-2026/')}`, '');
  for (const x of EXAM_CHANGES) lines.push(`- ${x.old} (${x.oldName}) retired ${niceDate(x.retired)}; replaced by ${x.next.join(', ')} (${x.nextName})${x.available ? `, available from ${niceDate(x.available)}` : ''}. ${x.what}`);
  for (const up of EXAM_UPDATES) lines.push(`- ${up.code}: ${up.text}`);
  for (const v of VERSUS) lines.push(`- [${v.old.code} vs ${v.next.toUpperCase()}](${u(v.path)}): ${v.answer}`);
  lines.push(`- [Exam dumps: risks and free alternatives](${u('/exam-dumps/')}): Microsoft treats brain dumps as misconduct (scores cancelled, certifications revoked, exam bans). Every question on MSDEVBUILD is original, never a dump.`);
  lines.push('', '## Guides: free Azure access and exam changes', '');
  for (const g of GUIDES) lines.push(`- [${g.crumb}](${u(g.path)}): ${g.answer}`);
  lines.push('', '## Practice and tools', '',
    ...liveExams().filter((e) => !e.sim).map((e) => `- [${e.code} Azure Architecture Builder](${u(`/${e.slug}/architect/`)}): drag-and-drop Azure network designer in the browser; checks subnets, NSGs, load balancers, peering and private endpoints, simulates traffic hop by hop and explains the design in plain English (rule-based, not AI).`),
    `- [All certification courses](${u('/certifications/')}): every Microsoft certification course on the site by level, with which ones are live and which are planned.`,
    `- [Azure AI certification roadmap](${u('/ai-certifications/')}): which Azure AI certification fits which role (AI-103 apps and agents, AI-200 cloud development, AI-300 MLOps, AB-620 Copilot Studio agents, SC-500 security), with the AB-100 and AI-500 expert prerequisites.`,
    `- [Azure Architect Prep: certification roadmap](${u('/architect-certifications/')}): how to become an Azure Solutions Architect Expert (AZ-104 plus AZ-305, AZ-900 optional), with AI-200, SC-500 and AI-103 for depth and AI-500 and SC-100 as specialist Expert exams.`,
    `- [Microsoft security certification roadmap](${u('/security-certifications/')}): role-based Microsoft security paths for SecOps, identity, data and AI security, plus the SC-100 expert route.`,
    `- [GitHub and Copilot certification roadmap](${u('/github-certifications/')}): role-based GitHub paths for Copilot, Actions, Advanced Security and Enterprise administration, plus GH-600 coding agents.`,
    `- [${exam.code} learning dashboard](${u(`/${exam.slug}/learn/`)}): every lesson in exam order with the learner's progress, plus links to labs, simulations and mock exams.`,
    `- [${exam.code} 3D explorer](${u(`/${exam.slug}/3d-explorer/`)}): all 3D scenes (datacenter, availability zones, regions, storage redundancy, scaling, networking, governance, identity) with written steps.`,
    `- [${exam.code} mock exam](${u(`/${exam.slug}/mock-exam/`)}): timed practice exam in the style of the real Microsoft exam (multiple choice, drag and drop, build list, drop-down, Yes/No), scored 1–1000 with 700 to pass.`,
    `- [Practice certificates](${u('/certificate/')}): free shareable certificate for passing the full mock exam of any live exam (${liveExams().map((e) => e.code).join(', ')}) (self-assessed, not a Microsoft certification).`,
    `- [Practice labs](${u(`/${exam.slug}/labs/`)}): simulated Azure portal and Cloud Shell with guided tasks.`,
    `- [Smart practice](${u(`/${exam.slug}/practice/`)}): exam readiness score by domain, spaced repetition of missed questions and weak-topic drills.`,
    `- [Study plan](${u(`/${exam.slug}/study-plan/`)}): day-by-day schedule from today to your exam date, with calendar reminders.`,
    `- [Cheat sheet](${u(`/${exam.slug}/cheat-sheet/`)}): printable one-page revision per domain and a last-30-minutes sheet.`,
    `- [Exam day guide](${u(`/${exam.slug}/exam-day/`)}): booking, free voucher routes, online proctoring checklist, scoring and the retake policy.`,
    `- [Azure glossary](${u(`/${exam.slug}/glossary/`)}): ${exam.code} terms in one line each.`,
    `- [Interview questions](${u(`/${exam.slug}/interview/`)}), [revision flashcards](${u(`/${exam.slug}/revision/`)}), [embeddable simulations](${u('/embed/')}).`,
    '');
  for (const ex of liveExams().filter((e) => e.slug !== exam.slug)) {
    const exNav = await getNav(ex.slug);
    lines.push(`## ${ex.code}: ${ex.name}`, '', `- [${ex.code} course and syllabus](${u(`/${ex.slug}/`)}): ${plain(ex.course.subtitle)} Follows Microsoft's skills outline (${ex.skillsMeasuredAsOf ? `skills measured as of ${ex.skillsMeasuredAsOf}` : 'current study guide'}): ${ex.studyGuideUrl}`,
      `- [${ex.code} practice labs](${u(`/${ex.slug}/labs/`)}): ${plain(ex.course.labs?.intro ?? 'Guided labs in a simulator.')}`, `- [${ex.code} mock exam](${u(`/${ex.slug}/mock-exam/`)}): timed practice exam scored 1–1000, 700 to pass.`, '');
    for (const m of ex.modules) {
      const pub = exNav.filter((t) => t.module.slug === m.slug && t.published);
      if (!pub.length) continue;
      lines.push(`### ${ex.code} Domain ${m.domain}: ${m.title} (${m.weight})`, '');
      for (const t of pub) { const e = entries.find((x) => x.id === t.key)!; lines.push(`- [${e.data.title}](${u(t.url)}): ${plain(e.data.answer)}`); }
      lines.push('');
    }
    for (const c of ex.comparisons) lines.push(`- [${c.title}](${u(`/${ex.slug}/compare/${c.slug}/`)}): ${plain(c.answer)}`);
    for (const sv of ex.services) lines.push(`- [${sv.name}](${u(`/${ex.slug}/services/${sv.slug}/`)}): ${plain(sv.what)}`);
    lines.push('');
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
