/**
 * Which exam My Progress shows. One choice drives the whole page.
 * Order: ?exam= in the link, this tab's last choice, the coach's focus exam,
 * the exam of the last opened lesson, then the first exam in the list.
 */
import { loadCoach } from './coach';

const KEY = 'msdb-progress-exam';
export const EXAM_EVENT = 'progress-exam-change';
let chosen = '';

export function currentExam(slugs: string[]): string {
  if (slugs.includes(chosen)) return chosen;
  const tries: (() => string | null | undefined)[] = [
    () => new URLSearchParams(location.search).get('exam'),
    () => sessionStorage.getItem(KEY),
    () => loadCoach().focus,
    () => (JSON.parse(localStorage.getItem('msdb-last-lesson') || 'null')?.url as string | undefined)?.split('/')[1],
  ];
  for (const t of tries) {
    try { const s = t(); if (s && slugs.includes(s)) return (chosen = s); } catch { /* storage blocked or old data */ }
  }
  return (chosen = slugs[0]);
}

export function chooseExam(slug: string) {
  chosen = slug;
  try { sessionStorage.setItem(KEY, slug); } catch { /* storage blocked */ }
  window.dispatchEvent(new CustomEvent(EXAM_EVENT));
}
