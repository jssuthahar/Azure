/** Build-time list of every lab a teacher can assign: practice portal labs and the older labs. */
import { getExam, liveExams } from '../../data/exams';
import { labsForExam, type Lab } from '../sim/labs';
import { readPortalData, labCards } from './registry.server';
import type { LabDef } from './schema';
import { MODE } from './ui/views';

export interface LabRow { ref: string; title: string; minutes: number; kind: string; url: string; group: string }
export const GROUP_PORTAL = 'Practice portal';
export function labRows(): LabRow[] {
  const portal = labCards(readPortalData().labs).map((l) => ({ ref: l.id, title: l.title, minutes: l.minutes, kind: MODE[l.mode], url: `/portal/assignment/lab/#/lab/${l.id}`, group: GROUP_PORTAL }));
  // GitHub labs run in another kind of terminal and have their own course, so this list keeps to Azure.
  const older = liveExams().filter((e) => !e.slug.startsWith('gh-')).flatMap((e) => labsForExam(e.slug).map((l) => ({ ref: `${e.slug}/${l.id}`, title: l.title, minutes: l.minutes, kind: l.kind === 'challenge' ? 'Troubleshooting' : 'Lab', url: `/${e.slug}/labs/${l.id}/`, group: getExam(e.slug).code })));
  return [...portal, ...older];
}
/** Goal and answers, for the printable teacher guide. */
export function labDetail(ref: string): { objective: string; wrap: string; tasks: { text: string; hint?: string; cli?: string }[] } {
  if (ref.startsWith('portal-')) { const l = readPortalData().labs.find((x): x is LabDef => x.id === ref)!; return { objective: l.objective, wrap: l.wrap, tasks: l.tasks.map((t) => ({ text: t.text, hint: t.hint, cli: t.cli })) }; }
  const [exam, id] = ref.split('/'), l: Lab = labsForExam(exam).find((x) => x.id === id)!;
  return { objective: l.intro, wrap: l.wrap, tasks: l.tasks.map((t) => ({ text: t.text, hint: t.portal, cli: t.cli })) };
}
