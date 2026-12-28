import type { SceneSpec } from '@msdevbuild/config/scenes';
import { SCENES as governance } from './az-305/governance';
import { SCENES as data } from './az-305/data';
import { SCENES as continuity } from './az-305/continuity';
import { SCENES as apps } from './az-305/apps';
import { SCENES as platform } from './az-305/platform';

/** AZ-305: stick-figure scenes, reused from the shared set. Each area keeps its own file. */
export const AZ305_SCENES: Record<string, SceneSpec> = { ...governance, ...data, ...continuity, ...apps, ...platform };
