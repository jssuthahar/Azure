import type { SceneSpec } from '@msdevbuild/config/scenes';
import { AZ900_SCENES } from './az-900';
import { AZ104_SCENES } from './az-104';
import { AI103_SCENES } from './ai-103';
import { AI901_SCENES } from './ai-901';
import { GH300_SCENES } from './gh-300';
import { AI200_SCENES } from './ai-200';
import { AI500_SCENES } from './ai-500';
import { AI300_SCENES } from './ai-300';
import { SC500_SCENES } from './sc-500';
import { AZ305_SCENES } from './az-305';

/** Every lesson's stick-figure scene, keyed <cert>/<module>/<lesson slug>. */
export const LESSON_SCENES: Record<string, SceneSpec> = {
  ...AZ900_SCENES, ...AZ104_SCENES, ...AI103_SCENES, ...AI901_SCENES, ...GH300_SCENES, ...AI200_SCENES, ...AI500_SCENES, ...AI300_SCENES, ...SC500_SCENES, ...AZ305_SCENES,
};

/** The scene for a lesson URL such as /az-900/cloud-concepts/elasticity/. */
export function sceneForPath(pathname: string): SceneSpec | undefined {
  return LESSON_SCENES[pathname.replace(/^\/+|\/+$/g, '')];
}
