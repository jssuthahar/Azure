/** AI-300 practice labs, merged from each area. Lab ids start mlo-. */
import type { Lab } from '../labs';
import { LABS as infra } from './infra';
import { LABS as train } from './train';
import { LABS as deploy } from './deploy';
import { LABS as genaiops } from './genaiops';
import { LABS as quality } from './quality';
import { LABS as optimize } from './optimize';

export const MLOPS_LABS: Lab[] = [...infra, ...train, ...deploy, ...genaiops, ...quality, ...optimize].map((l) => ({ ...l, exam: 'ai-300' }));
