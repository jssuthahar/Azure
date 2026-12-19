import type { APIRoute } from 'astro';
import { buildSearchIndex } from '../lib/search-index';

/** /search.json: every live exam's lessons, terms, comparisons and tools for the top bar search. Fetched only when the box is used. */
export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await buildSearchIndex()), { headers: { 'Content-Type': 'application/json' } });
