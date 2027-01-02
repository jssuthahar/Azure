/** Which pages get their own share card, and what it says. Keyed by page path. */
import { getCollection } from 'astro:content';
import { getNav } from './learn';
import type { Card } from './og';
import { ERROR_PAGES, SERVICE_PAGES } from '../data/portal-pages';
import { LAB_PAGES } from '../data/portal-lab-pages';
import { ORG_PAGES } from '../data/portal-orgs';
import { GUIDES } from '../data/search-guides';
import { getExam, liveExams } from '../data/exams';

const exam = getExam();

let cache: Map<string, Card> | null = null;

export async function ogPages(): Promise<Map<string, Card>> {
  if (cache) return cache;
  const m = new Map<string, Card>();
  const entries = await getCollection('tutorials');
  for (const ex of liveExams()) {
    const nav = (await getNav(ex.slug)).filter((t) => t.published);
    for (const t of nav) {
      const d = entries.find((e) => e.id === t.key)!.data;
      m.set(t.url, { eyebrow: `${ex.code} · ${t.module.shortTitle}`, title: d.title, text: d.answer, badge: ex.slug === exam.slug ? '3D + portal simulation' : '3D + Foundry simulation' });
    }
    for (const c of ex.comparisons) m.set(`/${ex.slug}/compare/${c.slug}/`, { eyebrow: 'Compare', title: c.title, text: c.answer, accent: '#9fe870', badge: 'Side by side' });
    for (const s of ex.services) m.set(`/${ex.slug}/services/${s.slug}/`, { eyebrow: `${s.cat} · in 60 seconds`, title: s.name, text: s.what, accent: '#8fcbf7', badge: `AWS: ${s.aws}`.slice(0, 34) });
    for (const w of ex.whatIfs) m.set(`/simulator/${w.slug}/`, { eyebrow: 'What happens if…?', title: w.q, text: w.answer, accent: '#ff9f7a', badge: '▶ Simulate it' });
    if (ex.slug !== exam.slug) {
      m.set(`/${ex.slug}/`, { eyebrow: ex.name, title: `${ex.code} course and syllabus`, text: ex.modules.map((x) => x.title).join(' · ') });
      m.set(`/${ex.slug}/mock-exam/`, { eyebrow: 'Real exam experience', title: `${ex.code} mock exam`, text: 'Timer, review screen, drag and drop, build list, drop-down and Yes/No items. Scored 1–1000, 700 to pass.', accent: '#ffd75e' });
      m.set(`/${ex.slug}/labs/`, { eyebrow: 'Practice labs', title: `${ex.code} practice labs`, text: ex.course.labs?.intro ?? 'Guided tasks in a simulated portal and Cloud Shell. Education only, no account needed.' });
    }
  }
  const hub = (p: string, c: Card) => m.set(p, c);
  const live = liveExams();
  const lessons = (await Promise.all(live.map((x) => getNav(x.slug)))).reduce((n, nav) => n + nav.filter((t) => t.published).length, 0);
  const liveSlugs = new Set(live.map((x) => x.slug));
  const questions = (await getCollection('questions')).filter((q) => liveSlugs.has(q.data.cert)).reduce((n, q) => n + q.data.questions.length, 0);
  const plus = (n: number) => `${n >= 100 ? Math.floor(n / 50) * 50 : n}+`;
  hub('/', {
    eyebrow: 'Free Azure, AI & GitHub certification prep',
    title: 'Get Azure certified without an Azure account',
    stats: [`${live.length} exams`, `${plus(lessons)} lessons`, `${plus(questions)} practice questions`],
    cta: 'Start free today',
  });
  hub(`/${exam.slug}/`, { eyebrow: exam.name, title: `${exam.code} course and syllabus`, text: exam.modules.map((x) => x.title).join(' · ') });
  hub(`/${exam.slug}/mock-exam/`, { eyebrow: 'Real exam experience', title: `${exam.code} mock exam`, text: 'Timer, review screen, drag and drop, build list, drop-down and Yes/No items. Scored 1–1000, 700 to pass, with a certificate.', accent: '#9fe870' });
  hub('/certificate/', { eyebrow: 'Free certificate', title: 'Free practice certificates', text: 'Pass the full mock exam for any course and share your certificate on LinkedIn, X and WhatsApp.', accent: '#ffd75e' });
  hub('/portal/', { eyebrow: 'Practice Azure portal', title: 'Create it, break it, fix it. Free', text: 'Your own practice portal and Cloud Shell in the browser. No Azure account, no bill. Not affiliated with Microsoft.', accent: '#8fcbf7' });
  for (const p of SERVICE_PAGES) hub(p.path, { eyebrow: 'Practice portal', title: p.h1, text: p.answer, accent: '#9fe870', badge: 'Free, no Azure account' });
  for (const p of ERROR_PAGES) hub(p.path, { eyebrow: 'Azure error', title: p.code.length > 24 ? p.code.replace(/([a-z])([A-Z])/g, '$1 $2') : p.code, text: p.answer, accent: '#ff9f7a', badge: 'Meaning and fix' });
  for (const p of ORG_PAGES) hub(p.path, { eyebrow: 'Practice portal', title: p.h1, text: p.answer, accent: '#ffd75e', badge: 'Free, no accounts' });
  for (const p of LAB_PAGES) hub(p.path, { eyebrow: 'Hands-on lab', title: p.h1.replace(/^Lab: (.)/, (_, c) => c.toUpperCase()), text: p.answer, accent: '#8fcbf7', badge: 'Free, no Azure account' });
  hub('/simulator/', { eyebrow: 'Azure Simulator', title: 'Break Azure on purpose, safely', text: 'Pull the plug on a datacenter, survive a Black Friday spike, see a forgotten-VM bill, measure latency.', accent: '#ff9f7a' });
  hub(`/${exam.slug}/compare/`, { eyebrow: 'Compare', title: 'Which Azure service should I use?', text: 'Blob vs Files vs Disk, VM vs App Service vs Functions, LRS vs GRS, Azure vs AWS and more.', accent: '#9fe870' });
  hub(`/${exam.slug}/services/`, { eyebrow: 'Reference', title: 'Every Azure service in 60 seconds', text: 'What it is, when to use it, price feel in your currency and a simulation.', accent: '#8fcbf7' });
  hub(`/${exam.slug}/glossary/`, { eyebrow: 'Reference', title: 'Azure glossary', text: `Every ${exam.code} term explained in one line, linked to a lesson and a simulation.`, accent: '#8fcbf7' });
  hub(`/${exam.slug}/labs/`, { eyebrow: 'Practice labs', title: 'Click through a simulated Azure portal', text: 'Guided tasks in a simulated portal and Cloud Shell. Education only, no Azure account needed.' });
  hub('/exam-changes-2026/', { eyebrow: 'Exam changes 2026', title: 'Retired Azure exams and what replaced them', text: 'AI-900 → AI-901 · AI-102 → AI-103 · DP-100 → AI-300 · AZ-204 → AI-200 · AZ-500 → SC-500', accent: '#ffd75e' });
  hub('/ai-900-vs-ai-901/', { eyebrow: 'Exam changes 2026', title: 'AI-900 vs AI-901', text: 'Five describe-only domains became two, and most of the new exam is building with Microsoft Foundry.', accent: '#c9b3ff' });
  hub('/az-204-vs-ai-200/', { eyebrow: 'Exam changes 2026', title: 'AZ-204 vs AI-200', text: 'The developer core stays; vector search in Cosmos DB, PostgreSQL and Redis moves in.', accent: '#9fe870' });
  for (const g of GUIDES) hub(g.path, { eyebrow: g.eyebrow, title: g.h1, text: g.card, accent: '#8fcbf7', badge: 'Free guide' });
  hub('/exam-dumps/', { eyebrow: 'Exam integrity', title: 'Azure exam dumps: the real cost', text: 'Score cancelled, certifications revoked, exam ban. Free original practice tests instead.', accent: '#ff9f7a' });
  hub('/ai-certifications/', { eyebrow: 'AI certification roadmap', title: 'Which Azure AI certification fits your role?', text: 'AI-103 apps and agents · AI-200 cloud dev · AI-300 MLOps · AB-620 Copilot Studio agents · SC-500 security · AB-100 and AI-500 experts.', accent: '#c9b3ff' });
  hub('/architect-certifications/', { eyebrow: 'Azure Architect Prep', title: 'Azure Architect Prep: which exams, and in what order?', text: 'AZ-900 basics · AZ-104 platform · AZ-305 Solutions Architect Expert · AI-200, SC-500 and AI-103 for depth · AI-500 and SC-100 experts.', accent: '#ffd08a' });
  hub('/security-certifications/', { eyebrow: 'Security certification roadmap', title: 'Which Microsoft security certification fits your role?', text: 'SC-200 SecOps · SC-300 identity · SC-401 data and AI security · SC-500 cloud and AI security · SC-100 architect.', accent: '#8fcbf7' });
  hub('/github-certifications/', { eyebrow: 'GitHub certification roadmap', title: 'Which GitHub or Copilot certification fits your role?', text: 'GH-300 Copilot · GH-200 Actions · GH-500 Advanced Security · GH-100 Enterprise admin · GH-600 coding agents.', accent: '#9fe870' });
  hub('/platform/', { eyebrow: 'The platform', title: 'One learning engine for every Microsoft certification', text: 'Simulation-first lessons, an offline app, browser-side progress and quality gates on every build. Static, serverless and ready for new exams.', accent: '#ffd75e' });
  cache = m;
  return m;
}

/** Share image path for a page, or null to use the site default. */
export const ogImagePath = (pathname: string) => `/og${pathname === '/' ? '/home' : pathname.replace(/\/$/, '')}.png`;
