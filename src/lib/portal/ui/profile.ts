/** Invitation to create the free community profile. Same rule as the site's ProfilePromo: signed-out visitors only, and quiet for 30 days once closed anywhere on the site. */
import { html } from './html';
const KEY = 'msdb-pp-closed', DAYS = 30 * 86_400_000;
export const canInvite = () => { let t = 0; try { t = Number(localStorage.getItem(KEY) ?? 0); } catch { /* storage blocked */ } return document.documentElement.dataset.auth !== 'in' && Date.now() - t > DAYS; };
export const closeInvite = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* storage blocked */ } };
export const profileLink = (url: string, primary = false) => html`<a class="pp-btn ${primary ? 'pp-primary' : ''}" data-profile href="${url}" target="_blank" rel="noopener">Create my profile<span class="sr-only"> (opens in a new tab)</span></a>`;
export const invite = (url: string, lead = 'Join the community') => html`<aside class="pp-invite" aria-label="Community profile"><span class="pp-medal" aria-hidden="true">🏅</span><p><strong>${lead}</strong><span>Create your free MSDEVBUILD profile, earn certificates and show them in one place.</span></p>${profileLink(url)}<button type="button" class="pp-ib" data-do="invite-close" aria-label="Hide this for 30 days">✕</button></aside>`;
