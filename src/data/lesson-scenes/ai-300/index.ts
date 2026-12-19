import type { SceneSpec } from '@msdevbuild/config/scenes';
import { SCENES as infra } from './infra';
import { SCENES as train } from './train';
import { SCENES as deploy } from './deploy';
import { SCENES as genaiops } from './genaiops';
import { SCENES as quality } from './quality';
import { SCENES as optimize } from './optimize';

/** AI-300: one stick-figure scene per lesson, merged from each area (one file per lesson agent). */
export const AI300_SCENES: Record<string, SceneSpec> = { ...infra, ...train, ...deploy, ...genaiops, ...quality, ...optimize };
