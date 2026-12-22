/**
 * SC-500 practice labs: security tasks in the simulated Azure portal and Cloud
 * Shell. Every task is checked from simulator events, and every task's `cli`
 * hint completes it when run as written, in order. Lab ids start sec-.
 */
import type { Lab } from '../labs';
import { LABS as identity } from './identity';
import { LABS as data } from './data';
import { LABS as compute } from './compute';
import { LABS as posture } from './posture';

export const SEC_LABS: Lab[] = [...identity, ...data, ...compute, ...posture].map((l) => ({ ...l, exam: 'sc-500' }));
