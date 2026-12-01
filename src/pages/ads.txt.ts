// /ads.txt from the shared AdSense account (@msdevbuild/config ADSENSE), so every MSDEVBUILD site serves the same line.
import type { APIRoute } from 'astro';
import { ADSENSE } from '@msdevbuild/config';
export const GET: APIRoute = () => new Response(`${ADSENSE.adsTxt}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
