/**
 * Simulations shown in each AZ-305 lesson's "Simulations" section
 * (Azure Portal | 3D View | Practice Lab). Each course area keeps its own
 * entries in ./areas/<area>/index.ts; this file merges them.
 */
import type { LessonSims } from '../az-900/lesson-sims';
import * as governance from './areas/governance';
import * as data from './areas/data';
import * as continuity from './areas/continuity';
import * as apps from './areas/apps';
import * as platform from './areas/platform';

export const AREAS = [governance, data, continuity, apps, platform];
export const LESSON_SIMS: Record<string, LessonSims> = Object.assign({}, ...AREAS.map((a) => a.SIMS));
