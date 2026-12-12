/**
 * Per-page social share cards (1200×630 PNG) rendered at build time with
 * sharp. Used for og:image / twitter:image on lessons, comparisons, service
 * pages and "What happens if…?" pages, so every shared link has its own card.
 */
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SITE } from '../config';

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (s: string) => s.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();

/** Greedy word wrap by character budget, max lines, with an ellipsis. */
function wrap(text: string, perLine: number, maxLines: number) {
  const words = plain(text).split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > perLine) { lines.push(cur.trim()); cur = w; if (lines.length === maxLines) break; }
    else cur = `${cur} ${w}`;
  }
  if (lines.length < maxLines && cur.trim()) lines.push(cur.trim());
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) lines[maxLines - 1] = lines[maxLines - 1].replace(/[\s,.;:]*$/, '') + '…';
  return lines;
}

let photo = '';
const authorPhoto = () => {
  if (!photo) photo = `data:image/jpeg;base64,${readFileSync(join(process.cwd(), 'public/images/author-160.jpg')).toString('base64')}`;
  return photo;
};

export interface Card {
  eyebrow: string; title: string; text?: string; accent?: string; badge?: string;
  /** Short proof points shown as chips under the title, e.g. ["7 exams", "300+ lessons"]. */
  stats?: string[];
  /** Button text in the footer. */
  cta?: string;
}

const FONT = "Segoe UI, Inter, Helvetica Neue, Helvetica, Arial, Liberation Sans, sans-serif";
const t = (x: number, y: number, size: number, fill: string, body: string, extra = '') =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}" ${extra}>${body}</text>`;

/** A small picture of the product: the three simulation tabs, a 3D stack and a passed quiz. */
function productPanel(accent: string) {
  const cube = (x: number, y: number, top: string, left: string, right: string) => `
    <polygon points="${x},${y} ${x + 46},${y - 26} ${x + 92},${y} ${x + 46},${y + 26}" fill="${top}"/>
    <polygon points="${x},${y} ${x + 46},${y + 26} ${x + 46},${y + 80} ${x},${y + 54}" fill="${left}"/>
    <polygon points="${x + 92},${y} ${x + 46},${y + 26} ${x + 46},${y + 80} ${x + 92},${y + 54}" fill="${right}"/>`;
  return `
  <g>
    <rect x="770" y="150" width="358" height="340" rx="22" fill="#ffffff" fill-opacity=".07" stroke="#ffffff" stroke-opacity=".18"/>
    <rect x="790" y="170" width="100" height="34" rx="17" fill="${accent}"/>
    ${t(840, 193, 16, '#062c4f', 'Portal', 'font-weight="800" text-anchor="middle"')}
    <rect x="898" y="170" width="104" height="34" rx="17" fill="#ffffff" fill-opacity=".12"/>
    ${t(950, 193, 16, '#e6f1fb', '3D View', 'font-weight="700" text-anchor="middle"')}
    <rect x="1010" y="170" width="98" height="34" rx="17" fill="#ffffff" fill-opacity=".12"/>
    ${t(1059, 193, 16, '#e6f1fb', 'Lab', 'font-weight="700" text-anchor="middle"')}
    ${cube(902, 256, '#c9e7ff', '#4aa3f0', '#2479cf')}
    ${cube(856, 282, '#7cc4ff', '#2f8ae0', '#1660b0')}
    ${cube(948, 282, '#a5d8ff', '#3b95e8', '#1d6dc2')}
    <rect x="790" y="388" width="318" height="82" rx="14" fill="#ffffff" fill-opacity=".10"/>
    <circle cx="824" cy="429" r="16" fill="#3ecf8e"/>
    <path d="M816 429 l6 6 l11 -12" stroke="#062c4f" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${t(852, 422, 18, '#ffffff', 'Quiz passed', 'font-weight="700"')}
    <rect x="852" y="436" width="236" height="10" rx="5" fill="#ffffff" fill-opacity=".18"/>
    <rect x="852" y="436" width="200" height="10" rx="5" fill="#3ecf8e"/>
  </g>`;
}

export async function renderCard({ eyebrow, title, text = '', accent = '#ffd75e', badge, stats = [], cta = 'Start learning free' }: Card): Promise<Buffer> {
  // Left column is ~640px wide; bold glyphs average ~0.56em.
  // Biggest size that fits in two lines, else in three, else the smallest (with an ellipsis).
  const fit = (size: number) => ({ size, lines: wrap(title, Math.floor(640 / (size * 0.56)), 3) });
  const tries = [62, 52, 44].map(fit);
  const whole = (f: { lines: string[] }) => !f.lines.some((l) => l.endsWith('…'));
  const { size, lines: titleLines } = tries.find((f) => f.lines.length <= 2 && whole(f)) ?? tries.find(whole) ?? tries[2];
  const lh = Math.round(size * 1.14);
  const titleTop = 222 + size * 0.8;
  const afterTitle = titleTop + (titleLines.length - 1) * lh;
  if (!stats.length && badge) stats = [badge];
  const textLines = wrap(text, 48, titleLines.length > 2 ? 1 : 2);
  const chipY = afterTitle + (textLines.length ? 56 + textLines.length * 38 - 10 : 34);
  const eyebrowW = Math.min(640, 40 + eyebrow.length * 13.2);
  let chipX = 72;
  const chips = stats.slice(0, 3).map((st, i) => {
    const w = 34 + st.length * 11.5;
    const out = `<rect x="${chipX}" y="${chipY}" width="${w}" height="44" rx="22" fill="#ffffff" fill-opacity=".12" stroke="#ffffff" stroke-opacity=".22"/>
    ${t(chipX + w / 2, chipY + 29, 20, i === 0 && st === badge ? accent : '#ffffff', xml(st), 'font-weight="700" text-anchor="middle"')}`;
    chipX += w + 12;
    return out;
  }).join('');
  const ctaW = 60 + cta.length * 11.5;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#062142"/><stop offset=".55" stop-color="#0a4f95"/><stop offset="1" stop-color="#0b6fd0"/></linearGradient>
    <radialGradient id="glow" cx=".85" cy=".2" r=".6"><stop offset="0" stop-color="#5fb4ff" stop-opacity=".45"/><stop offset="1" stop-color="#5fb4ff" stop-opacity="0"/></radialGradient>
    <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="#ffffff" fill-opacity=".07"/></pattern>
    <clipPath id="c"><circle cx="100" cy="572" r="28"/></clipPath>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <rect width="1200" height="630" fill="url(#dots)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <rect x="0" y="0" width="1200" height="6" fill="${accent}"/>

  <rect x="72" y="52" width="46" height="46" rx="12" fill="#ffffff"/>
  ${t(95, 84, 22, '#0a4f95', 'MS', 'font-weight="900" text-anchor="middle"')}
  ${t(132, 76, 26, '#ffffff', '<tspan fill="#8fcbf7">MS</tspan>DEVBUILD', 'font-weight="800" letter-spacing=".5"')}
  ${t(132, 98, 17, '#b9d8f5', xml(SITE.orgFull))}
  ${t(1128, 84, 20, '#b9d8f5', xml(SITE.url.replace(/^https?:\/\//, '')), 'font-weight="600" text-anchor="end"')}

  <rect x="72" y="150" width="${eyebrowW}" height="38" rx="19" fill="${accent}"/>
  ${t(92, 176, 18, '#062c4f', xml(eyebrow.toUpperCase()), 'font-weight="800" letter-spacing="1.4"')}
  ${titleLines.map((l, i) => t(72, titleTop + i * lh, size, '#ffffff', xml(l), 'font-weight="800" letter-spacing="-.5"')).join('')}
  ${textLines.map((l, i) => t(72, afterTitle + 56 + i * 38, 26, '#d6e8fa', xml(l))).join('')}
  ${chips}
  ${productPanel(accent)}

  <rect x="0" y="526" width="1200" height="104" fill="#020f22" fill-opacity=".45"/>
  <circle cx="100" cy="572" r="31" fill="#ffffff"/>
  <image href="${authorPhoto()}" xlink:href="${authorPhoto()}" x="72" y="544" width="56" height="56" clip-path="url(#c)" preserveAspectRatio="xMidYMid slice"/>
  ${t(146, 566, 21, '#ffffff', xml(SITE.author), 'font-weight="700"')}
  ${t(146, 592, 17, '#b9d8f5', xml(SITE.authorTitle))}
  <rect x="${1128 - ctaW}" y="548" width="${ctaW}" height="50" rx="25" fill="${accent}"/>
  ${t(1128 - ctaW / 2, 580, 20, '#062c4f', `${xml(cta)}  →`, 'font-weight="800" text-anchor="middle"')}
</svg>`;
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true, quality: 90 }).toBuffer();
}
