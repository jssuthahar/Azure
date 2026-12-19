/** Simulations in each AI-300 lesson (Azure Portal | 3D View | Practice Lab), merged from ./areas/<area>/index.ts. */
import type { LessonSims } from '../az-900/lesson-sims';
import * as infra from './areas/infra';
import * as train from './areas/train';
import * as deploy from './areas/deploy';
import * as genaiops from './areas/genaiops';
import * as quality from './areas/quality';
import * as optimize from './areas/optimize';

export const AREAS = [infra, train, deploy, genaiops, quality, optimize];
export const LESSON_SIMS: Record<string, LessonSims> = Object.assign({}, ...AREAS.map((a) => a.SIMS));
