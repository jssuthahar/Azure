/** Readable names for a resource's checked Microsoft Learn pages, taken from their addresses. */
import type { ResourceDef } from './schema';
export const sourceLinks = (def: ResourceDef, max = 4) => def.sourceUrl.slice(0, max).map((u) => {
  const s = u.replace(/\/+$/, '').split('/');
  return { t: u.includes('/cli/') ? `az ${s.slice(s.indexOf('azure') + 1).join(' ')}` : u.includes('/templates/') ? `${def.name} template reference` : s[s.length - 1].replace(/-/g, ' '), u };
});
