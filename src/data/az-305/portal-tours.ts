/**
 * Guided Azure portal walkthroughs for AZ-305. Architect tasks live in
 * ./areas/<area>/ (ids start arc-); the AZ-104 tours are included so AZ-305
 * lessons can reuse an admin walkthrough (NSG rules, role assignments, policy)
 * when it shows exactly the task the lesson teaches.
 */
import type { Tour } from '../../lib/portal-tour';
import { TOURS_ADMIN } from '../az-104/portal-tours';
import { AREAS } from './lesson-sims';

export const TOURS_ARCH: Record<string, Tour> = Object.assign({}, TOURS_ADMIN, ...AREAS.map((a) => a.TOURS));
