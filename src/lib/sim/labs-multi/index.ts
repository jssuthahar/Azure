/** AI-500 practice labs, merged from each area. Lab ids start mas-. */
import type { Lab } from '../labs';
import { LABS as arch } from './arch';
import { LABS as build } from './build';
import { LABS as tools } from './tools';
import { LABS as evaluate } from './evaluate';
import { LABS as secure } from './secure';

export const MULTI_LABS: Lab[] = [...arch, ...build, ...tools, ...evaluate, ...secure].map((l) => ({ ...l, exam: 'ai-500' }));
