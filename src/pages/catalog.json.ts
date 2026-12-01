/**
 * /catalog.json: every course on this site as data, for other MSDEVBUILD sites.
 * www.msdevbuild.com reads it at build time for its course catalog (Coursera-style
 * browse page and home rows), so the course list lives in one place: here.
 *
 * Public by design: only what the course pages already show. Keep field names
 * stable; the home site (jssuthahar/msdevbuild src/lib/catalog.ts) depends on them.
 */
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../config';
import { CERTIFICATIONS, difficulty } from '../data/certifications';
import { liveExams, PRIMARY_EXAM, getExam } from '../data/exams';
import { COURSE_FEATURES } from '../data/course-features';
import { PROJECTS } from '../data/projects';
import { labsForExam } from '../lib/sim/labs';
import { ogImagePath } from '../lib/og-pages';

export const GET: APIRoute = async () => {
  const banks = await getCollection('questions');
  const questionsFor = (slug: string) => banks.filter((b) => b.data.cert === slug).reduce((n, b) => n + b.data.questions.length, 0);

  const live = new Map(liveExams().map((e) => [e.slug, e]));
  const courses = CERTIFICATIONS.map((c) => {
    const e = live.get(c.slug);
    const base = { code: c.code, slug: c.slug, name: c.name, level: c.level, difficulty: difficulty(c), status: e ? 'live' : 'planned', blurb: c.blurb, officialUrl: c.officialUrl, next: !!c.next, featured: !!c.featured, icon: c.icon ?? 'cloud' };
    if (!e) return base;
    const url = `${SITE.url}/${c.slug}/`;
    return {
      ...base,
      url,
      image: `${SITE.url}${ogImagePath(`/${c.slug}/`)}`,
      subtitle: e.course.subtitle,
      outcomes: e.course.outcomes.slice(0, 5),
      modules: e.modules.map((m) => ({ title: m.title, weight: m.weight, topics: m.topics.length })),
      lessons: e.modules.reduce((n, m) => n + m.topics.length, 0),
      questions: questionsFor(c.slug),
      labs: labsForExam(c.slug).length,
      sims3d: Object.keys(e.sims3d).length,
      tours: Object.keys(e.tours).length,
      examMinutes: e.facts.durationMinutes,
      passingScore: e.facts.passingScore,
      links: {
        learn: `${url}learn/`, practice: `${url}practice/`, labs: `${url}labs/`, mock: `${url}mock-exam/`,
        interview: `${url}interview/`, explorer3d: `${url}3d-explorer/`,
      },
    };
  });

  const primary = getExam(PRIMARY_EXAM);
  const body = {
    site: SITE.url,
    updated: new Date().toISOString(),
    courses,
    features: COURSE_FEATURES.map(({ id, icon, title, text }) => ({ id, icon, title, text })),
    projects: PROJECTS.map((p) => ({ id: p.id, icon: p.icon, title: p.title, story: p.story, outcome: p.outcome, level: p.level, exams: p.exams, steps: p.steps.length, url: `${SITE.url}/projects/#${p.id}` })),
    simulations: primary.whatIfs.map((w) => ({ q: w.q, emoji: w.emoji, url: `${SITE.url}/simulator/${w.slug}/` })),
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
};
