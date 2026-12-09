/** Guided Azure portal and Foundry walkthroughs for AI-500, merged from ./areas/<area>/. Ids start mas-. */
import type { Tour } from '../../lib/portal-tour';
import { AREAS } from './lesson-sims';

export const TOURS_MULTI: Record<string, Tour> = Object.assign({}, ...AREAS.map((a) => a.TOURS));
