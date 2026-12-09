/** Narration for the AI-500 3D scenes. Builders live in src/lib/dc3d/multi/. */
import type { Sim3D } from '../az-900/sims3d';
import { SCENE as masarch } from './areas/arch';
import { SCENE as masbuild } from './areas/build';
import { SCENE as mastools } from './areas/tools';
import { SCENE as maseval } from './areas/evaluate';
import { SCENE as massecure } from './areas/secure';

export type MultiMode3D = 'masarch' | 'masbuild' | 'mastools' | 'maseval' | 'massecure';
export const SIMS3D_MULTI: Record<MultiMode3D, Sim3D> = { masarch, masbuild, mastools, maseval, massecure };
