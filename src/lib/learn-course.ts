/**
 * Azure exam → the shared learning-screen shape (@msdevbuild/config/learn).
 * The sidebar, lesson shell, learner card and curriculum are shared with every
 * MSDEVBUILD course; this file is the only place Azure's exam data meets them.
 */
import { getCollection } from 'astro:content';
import type { LearnCourse } from '@msdevbuild/config/learn';
import type { Exam } from '../data/exams';
import { getNav, getQuestionBank, type NavTopic } from './learn';
import { labsForTopic } from './sim/labs';

const practice = (x: string) => [
  { icon: '🧪', label: 'Practice labs', href: `/${x}/labs/` },
  { icon: '🧠', label: 'Smart practice', href: `/${x}/practice/` },
  { icon: '⏱', label: 'Mock exam', href: `/${x}/mock-exam/` },
  { icon: '📅', label: 'Study plan', href: `/${x}/study-plan/` },
  { icon: '🏆', label: 'Certificate', href: '/certificate/' },
  { icon: '🃏', label: 'Revision flashcards', href: `/${x}/revision/` },
  { icon: '📝', label: 'Cheat sheet', href: `/${x}/cheat-sheet/` },
  { icon: '✅', label: 'Exam day guide', href: `/${x}/exam-day/` },
  { icon: '🎤', label: 'Interview questions', href: `/${x}/interview/` },
];

/** Sidebar and lesson shell: titles and links only. */
export function learnCourse(exam: Exam, nav: NavTopic[]): LearnCourse {
  return {
    code: exam.code,
    title: `${exam.code} Tutorial`,
    href: `/${exam.slug}/`,
    progressHref: '/progress/',
    tools: practice(exam.slug),
    toolsMeta: 'Labs, mock exam, certificate',
    final: { href: `/${exam.slug}/mock-exam/`, label: 'Mock exam' },
    learner: { icon: '🌱', name: 'Cloud Seed' },
    sections: exam.modules.map((m) => ({
      id: m.slug,
      badge: String(m.domain),
      title: m.shortTitle,
      heading: `Domain ${m.domain}: ${m.shortTitle}`,
      meta: `${m.weight} of exam`,
      summary: m.summary,
      overviewHref: `/${exam.slug}/${m.slug}/`,
      items: nav.filter((t) => t.module.slug === m.slug).map((t) => ({ key: t.key, title: t.title, href: t.published ? t.url : undefined })),
    })),
  };
}

/** Curriculum: adds each lesson's description and practice badges, plus the summary line. */
export async function learnCurriculum(exam: Exam) {
  const nav = await getNav(exam.slug);
  const course = learnCourse(exam, nav);
  const entries = new Map((await getCollection('tutorials', (e) => e.id.startsWith(`${exam.slug}/`))).map((e) => [e.id, e]));
  const bank = await getQuestionBank(exam.slug);
  const qByTopic = bank.reduce<Record<string, number>>((m, q) => { if (q.topic) m[q.topic] = (m[q.topic] ?? 0) + 1; return m; }, {});
  for (const sec of course.sections) {
    for (const item of sec.items) {
      const t = nav.find((x) => x.key === item.key)!;
      if (!t.published) continue;
      const sims = exam.lessonSims[t.slug];
      const labs = labsForTopic(t.slug).length;
      const q = qByTopic[t.slug] ?? 0;
      item.desc = entries.get(t.key)?.data.description;
      item.tags = [
        sims && ['🧊', '3D'], sims && ['🖥️', 'Portal'], labs > 0 && ['🧪', labs > 1 ? `${labs} labs` : 'Lab'],
        q > 0 && ['✅', `${q}-question quiz`], exam.activities[t.slug] && ['🎯', 'Activities'], t.beyondExam && ['⭐', 'Beyond the exam'],
      ].filter(Boolean) as [string, string][];
    }
  }
  const total = nav.filter((t) => t.published).length;
  return { course, summary: `${exam.modules.length} domains · ${total} lessons · ${bank.length} practice questions` };
}
