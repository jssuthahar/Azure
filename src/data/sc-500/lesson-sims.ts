/**
 * Simulations shown in each SC-500 lesson's "Simulations" section
 * (Azure Portal | 3D View | Practice Lab). Each course area keeps its own
 * entries in ./areas/<area>/index.ts; this file merges them.
 */
import type { LessonSims } from '../az-900/lesson-sims';
import * as identity from './areas/identity';
import * as data from './areas/data';
import * as compute from './areas/compute';
import * as posture from './areas/posture';

export const AREAS = [identity, data, compute, posture];
export const LESSON_SIMS: Record<string, LessonSims> = Object.assign({}, ...AREAS.map((a) => a.SIMS));
