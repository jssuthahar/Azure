/**
 * AZ-305 practice labs: architect decisions built and tested in the simulated
 * Azure portal and Cloud Shell. Every task is checked from simulator events,
 * and every task's `cli` hint completes it when run as written, in order.
 */
import type { Lab } from '../labs';
import { LABS as governance } from './governance';
import { LABS as data } from './data';
import { LABS as continuity } from './continuity';
import { LABS as apps } from './apps';
import { LABS as platform } from './platform';

export const ARCH_LABS: Lab[] = [...governance, ...data, ...continuity, ...apps, ...platform].map((l) => ({ ...l, exam: 'az-305' }));
