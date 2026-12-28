/**
 * AZ-305 "governance" commands for the simulated Cloud Shell (EDUCATION ONLY).
 * Only claim command paths no other module knows. Events start arc.
 */
import { run, type AdminOut, type Cmd, type Handler, type World } from './kit';

const TABLE: Record<string, Cmd | Handler> = {};

export const az = (tokens: string[], w: World): AdminOut | null => run(TABLE, tokens, w);
export const shell = (_tokens: string[], _w: World): AdminOut | null => null;
export const COMPLETIONS: string[] = [];
