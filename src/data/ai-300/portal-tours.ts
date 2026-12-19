/** Guided Azure portal and Foundry walkthroughs for AI-300, merged from ./areas/<area>/. Ids start mlo-. */
import type { Tour } from '../../lib/portal-tour';
import { AREAS } from './lesson-sims';

export const TOURS_MLOPS: Record<string, Tour> = Object.assign({}, ...AREAS.map((a) => a.TOURS));
