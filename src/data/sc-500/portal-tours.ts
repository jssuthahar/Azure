/**
 * Guided Azure portal walkthroughs for SC-500. Security tasks live in
 * ./areas/<area>/ (ids start sec-); the AZ-104 tours are included so SC-500
 * lessons can reuse an admin walkthrough (NSG rules, role assignments, policy)
 * when it shows exactly the task the lesson teaches.
 */
import type { Tour } from '../../lib/portal-tour';
import { TOURS_ADMIN } from '../az-104/portal-tours';
import { AREAS } from './lesson-sims';

export const TOURS_SEC: Record<string, Tour> = Object.assign({}, TOURS_ADMIN, ...AREAS.map((a) => a.TOURS));
