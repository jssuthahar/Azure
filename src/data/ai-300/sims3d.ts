/** Narration for the AI-300 3D scenes. Builders live in src/lib/dc3d/mlops/. */
import type { Sim3D } from '../az-900/sims3d';
import { SCENE as mloinfra } from './areas/infra';
import { SCENE as mlotrain } from './areas/train';
import { SCENE as mlodeploy } from './areas/deploy';
import { SCENE as mlogenai } from './areas/genaiops';
import { SCENE as mloquality } from './areas/quality';
import { SCENE as mlooptimize } from './areas/optimize';

export type MlopsMode3D = 'mloinfra' | 'mlotrain' | 'mlodeploy' | 'mlogenai' | 'mloquality' | 'mlooptimize';
const ALL: Record<MlopsMode3D, Sim3D> = { mloinfra, mlotrain, mlodeploy, mlogenai, mloquality, mlooptimize };
/** Only scenes that have steps: an area's scene joins (and gets its /embed/3d/ page) once its lesson agent writes it. */
export const SIMS3D_MLOPS = Object.fromEntries(Object.entries(ALL).filter(([, s]) => s.steps.length)) as Record<MlopsMode3D, Sim3D>;
