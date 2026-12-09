/** Simulations in each AI-500 lesson (Azure Portal | 3D View | Practice Lab), merged from ./areas/<area>/index.ts. */
import type { LessonSims } from '../az-900/lesson-sims';
import * as arch from './areas/arch';
import * as build from './areas/build';
import * as tools from './areas/tools';
import * as evaluate from './areas/evaluate';
import * as secure from './areas/secure';

export const AREAS = [arch, build, tools, evaluate, secure];
export const LESSON_SIMS: Record<string, LessonSims> = Object.assign({}, ...AREAS.map((a) => a.SIMS));
