---
name: msdevbuild-azure
description: House rules for azure.msdevbuild.com (MSDEVBUILD Azure certification site). Use for ANY change in this repo - writing or editing lessons, questions, comparisons, services, simulations, pages, components, styles, SEO/AEO/GEO, the installable app, or adding a new exam such as AI-901. Covers product decisions, lesson flow, brand line, human-sounding writing, SEO/AEO/GEO, visual style, phone/iPad/PWA support, accessibility and the verification commands that must pass before work is done.
---

# MSDEVBUILD Azure: how we build

Astro 5 static site (MDX content collections, Tailwind 4), deployed to GitHub Pages at https://azure.msdevbuild.com.
Owner and author: **Suthahar Jegatheesan**. Brand: **MSDEVBUILD · Multi-Stack Dev Build**.
Promise to learners: *feel Azure without an Azure account*, then pass the exam and the interview.

Read the reference file for the area you are touching before you start:

| Working on | Read |
| --- | --- |
| Creating or rewriting a lesson (the fixed pattern + 3D View / Azure Portal / Practice Lab checklist) | [references/lesson-pattern.md](references/lesson-pattern.md), or hand it to the `lesson-agent` (`.claude/agents/lesson-agent.md`) |
| A lesson, quiz questions, comparisons, services, what-ifs | [references/content.md](references/content.md) |
| Any wording a learner or search engine will see | [references/voice.md](references/voice.md) |
| Titles, descriptions, schema, llms.txt, sitemap, share images | [references/seo-aeo-geo.md](references/seo-aeo-geo.md) |
| Components, CSS, layout, phone/iPad, installable app, accessibility | [references/style-and-ux.md](references/style-and-ux.md) |
| Adding or changing an exam (AI-901 next) | [references/new-exam.md](references/new-exam.md) |

## Non-negotiables

**Product decisions (made by the owner; do not change without asking)**
- Free, and **no account required**. Progress, XP, streak, certificate, currency and lab state live in the browser (localStorage) and everything works signed out.
- **Optional Google sign-in** (owner's decision, 17 Nov 2026; Firebase project `msdevbuild-azure`, config `FIREBASE` in `src/config.ts`). `src/lib/cloud/`: `firebase.ts` lazy-loads the SDK (Auth + Firestore Lite, only on sign-in or for a returning signed-in learner); `account.ts` handles sign-in, sign-out and delete-my-data and sets `<html data-auth="in|out">`; `sync.ts` merges local ⇄ `users/<uid>` (union lessons, best scores, newer review card, better certificate), then pushes on `progress-change` / `review-change` / `msdb-data-change`. A new localStorage key that should follow the learner goes in `KEYS` in `sync.ts` with a merge rule, and in the shared rules (`msdevbuild-admin/firebase/firestore.rules`, `── azure ──` section).
- **Anonymous usage counts** (`src/lib/cloud/track.ts`): `stats/<day|total>__<event>`, +1 only, no cookies or IDs, skipped for Do Not Track / GPC and on any host except the live site. `npm run stats` prints them. Don't add other per-person analytics without asking. **Google Analytics 4** (owner's request, 20 Nov 2026): `ANALYTICS.measurementId` in `src/config.ts` (empty = off), loaded by `src/components/AnalyticsHead.astro` on the live host only, skipped for DNT/GPC, Consent Mode v2 denied by default in EEA/UK/CH, sends the path only (never query or hash: certificate links carry names), Google signals off. AdSense (same date) is the only ad tracker.
- **Updates bell + "online now"** (`<SiteBell site="azure" />` in the header, `<SiteLive />` on home; shared `msdevbuild-config` `src/activity.ts` + `src/engage.ts`): country-only presence counts and announcements from `siteConfig/azure`. Every Firestore read and write runs only on the live host (`onLiveHost()`; writes also skip DNT/GPC) and starts after the page settles, so localhost/QA make no Firebase calls (layout QA enforces this). To see live data locally: `localStorage['msdb-live-preview']='1'`. The bell button hides under 400px so the header fits small phones (decided 1 Dec 2026).
- Sign-in runs on our own domain on the live site: `public/__/auth/*` and `public/__/firebase/init.json` are Firebase's self-hosted sign-in helper (refresh with `npm run auth-helper`; never hand-edit). `AUTH_HOST` in `src/config.ts` switches `authDomain` only on azure.msdevbuild.com; the service worker, robots.txt and the SEO audit all skip `/__/`.
- Firestore rules are the security boundary. Project `msdevbuild-azure` is shared with the blog (and future sites), so the only rules file is `firebase/firestore.rules` in the private `msdevbuild-admin` repo (`── azure ──` section). Never add a rules file or `firebase.json` back to this repo: a deploy from here would wipe the blog's rules. Change them there with `tests/rules/azure.mjs`, run `npm run test:rules`, then `npm run rules:deploy` (outward-facing: ask first).
- Currency defaults to **INR** and the learner can change it (every picker stays in sync).
- The certificate is an MSDEVBUILD **practice** certificate, shareable by link, stored in the browser. Never imply it is a Microsoft credential.
- **Only original practice questions.** Never real, recalled or leaked Microsoft exam questions, even if asked. Say so on exam pages.
- The Azure portal simulator and labs are **for education only** and say so; never claim affiliation with Microsoft.
- Do not run `npm run indexnow` (it pings search engines) and do not commit or push unless the owner asks.

**Monetization (owner's decision, 20 Nov 2026; spec + status in [MONETIZATION_TODO.md](MONETIZATION_TODO.md))**
- Learning flow always wins over ad revenue. Everything stays free; nothing that teaches is ever gated. Supporters only lose the ads.
- Google AdSense `ca-pub-3425499927549926`. All settings live in `src/lib/monetization/config.ts` (units, `adFreePaths`, 3-per-page cap, supporter, sponsors, affiliates). `public/ads.txt` must stay exactly as it is.
- The script is injected once from `<head>` by `src/components/monetization/AdsHead.astro`, only on the live host, never on `adFreePaths`, never for supporters or offline. It sets `<html data-ads="live|debug|off">` before paint.
- Place ads only with `<AdSlot unit=… />` (`src/components/monetization/AdSlot.astro`); `src/lib/monetization/ads.ts` decides, lazy-loads and reserves space. Never inside a simulation, quiz, game, lab or exam; `guard` keeps 150px from controls. Lessons: in-article after the answer, one mid-explanation if >600 words, multiplex only after the quiz, sidebar ≥1200px. No leaderboard on lessons.
- Any value containing `PLACEHOLDER` or a `SLOT_ID_` slot never reaches learners. Preview with `?ads=debug` (grey boxes, no request to Google). `npm run qa -- ads` checks the rules. Never click live ads.
- Sponsor links `rel="sponsored noopener"` with a visible "Sponsor" label; affiliate cards only on course details pages and mock exam results, each tagged "Affiliate link". Buy Me a Coffee: `SUPPORT` in `src/config.ts`, `<SupportCoffee />`.


- Fixed flow: **30-second answer → Simulations → Explanation → Exam tip → Quiz → Previous / Next**.
- One **Simulations** section with tabs **Azure Portal | 3D View | Practice Lab**. Azure Portal is the first, default tab (owner's decision, 18 Nov 2026). Every lesson has all three.
- The learner never leaves the lesson mid-way: no same-tab links between the answer and the quiz (except `#` anchors, new-tab references).
- Body sections, in order: `## Start with a question` (Story) → `## Explain it like I'm 10` (Eli10) → `## The technical explanation` → `## Real-world business scenario` → `## When to use it and when not to`. These exact headings drive Beginner view.

**Brand line everywhere**
- Wording is always `MSDEVBUILD · Multi-Stack Dev Build`. No author name in the brand line (owner's decision, 13 Nov 2026); the author stays in schema (Person, TechArticle author), the About page and the footer author card. Never retype it: use `SITE.brandLine`, `SITE.tagline`, `SITE.orgFull` from `src/config.ts`, or the `<BrandLine />` component (`variant="byline" | "inline" | "light"`).
- Comparisons and service pages show `<BrandLine variant="byline" />` under the title. **Lessons do not** (owner's decision, 13 Nov 2026): they show an `Updated <date>` chip (`.lesson-updated`) instead; the author stays in the TechArticle schema. The header and footer still carry the brand line.
- It already lives in the header, footer, home hero, share images, certificate, embeds, manifest, llms files and schema. New surfaces get it too.

**Writing sounds like a person** (enforced by `npm run check:human`)
- No stock AI phrasing, few em dashes, contractions in lesson prose, concrete examples. Details in [references/voice.md](references/voice.md).
- Exam questions stay formal, like Microsoft's.

**Works on every screen**
- Phones from 320px, iPad mini to iPad Pro, portrait and landscape: no horizontal scroll, tap targets ≥ 36px, header fits with the Install icon and XP chip showing.
- The site is an installable app (PWA). Don't break the manifest, service worker, offline page or install flow.

**Multi-exam engine**
- Never hard-code `az-900`, `AZ-900` or AZ-900 data in shared code. Get the exam from `src/data/exams.ts`: `getExam(Astro.params.cert)` on exam pages, `examFromPath(Astro.url.pathname)` in shared components, `getExam()` on site-wide pages.
- **Ask Nimbus chatbot** (`src/components/AskBot.astro`, mounted in `Base.astro`): free, in-browser search over `/<exam>/ask-index.json`, built by `src/lib/ask-index.ts` from lesson answers, interview Q&A, quick revision, exam tips, glossary and comparisons; ranked by `src/lib/ask.ts`. A new exam joins automatically once it is live. No AI backend and nothing the learner types leaves the browser (owner's choice, 13 Nov 2026). If answers drift, retune `MIN_SCORE` against real and off-topic questions.
- **What Nimbus understands** (owner's request "make Nimbus more powerful", 1 Jan 2027; still no AI service): `src/lib/ask.ts` repairs spelling against the exam's own words, boosts exact names and refuses questions whose main words the exam never uses (`MIN_SCORE`, `MIN_COVER`). `src/lib/ask-intent.ts` recognises study questions (next, weak spots, ready, pass mark, time, price), quizzes ("quiz me on storage with 5 questions", scored rounds, wrong answers come back first), follow-ups about the last lesson ("simpler", "an example", "why"; kept in sessionStorage `msdb-ask-topic`) and "X vs Y" (side by side from the glossary when no comparison exists). Error codes come from the practice portal. A topic another exam covers links there. Tests: `npm run qa:ask` (after a build, part of verify) and `npm run qa -- tools`. Add real and junk questions there before tuning.
- **Practice portal pages** (approved 1 Jan 2027): `/portal/<service>/` and `/portal/errors/<code>/`, all copy in `src/data/portal-pages.ts`; every command is run by `check:portal`, pages by `npm run qa -- portal-pages`. Exam labs get no page of their own. Publish a page only when its simulator works.
- **Simulation first** (owner's decision, 17 Nov 2026): every Nimbus answer tied to a lesson shows that lesson's **3D View** card, then the **Azure Portal** walkthrough (plus its Practice Lab), then the text explanation. Cards come from the `sims` map in `ask-index.ts` (`lessonSims` + `sims3d` + `tours` + `labsForTopic`); buttons open `<lesson>#sim-3d | #sim-portal | #sim-lab-<id>`, which `LessonSimulations` handles. `npm run qa -- tools` checks the order.

**Study tools (all free, all in the browser; owner's decision, 13 Nov 2026: no paid tier, nothing labelled premium. The optional ad-free supporter perk from 20 Nov 2026 removes ads only and never unlocks learning)**
- **Smart practice** `/<exam>/practice/` + `src/lib/review.ts`: Leitner spaced repetition (`msdb-azure-review-v1`, cards keyed `<exam>:<questionId>`) and the readiness score. Lesson quizzes (`KnowledgeCheck`) and the mock exam record every answer into it, so question ids must stay stable.
- **Study plan** `/<exam>/study-plan/` + `src/lib/plan.ts`: exam date + minutes/day → schedule rebuilt from today; reminders are an `.ics` download (no push server). My Progress shows today's plan.
- **Ask Nimbus chat, four parts** (owner's request, 26 Nov 2026; concepts: https://claude.ai/artifact/8D1uerjq9bGQmc8ZnQSk83): (1) *Home*: on opening, a personal card ("Good evening, <first name>" from the sign-in hint, no name when signed out) with a progress ring, streak, next step (`nextTask` from coach.ts, data from `/coach.json`) and Continue / Quiz me, then four tiles (Ask, Quiz me, My plan `[data-coach-open]`, Show me in 3D or Cheat sheet). Signed out it offers sign-in only to sync. (2) *Quiz me*: one question from `/<exam>/quiz.json` (single-answer questions from the original bank, same ids), recorded with `recordAnswers` like every quiz, +5 XP when right. (3) *Answer Story*: answers with simulations show as one stepper (See it → Try it → Get it → Check) with "Was this helpful?"; the `.ask-head2` labels must stay 3D → portal → explanation (tools QA), other labels use `.ask-kicker`. (4) *Celebrate & Share*: when a module (or the whole exam) becomes complete, the next chat opening celebrates once (`msdb-milestones-v1`), with an editable LinkedIn post (copied, then LinkedIn share-offsite opens) and a coffee card that shares the share/coffee card's weekly clock (`msdb-prompts-v1`), never for supporters.
- **Nimbus companion** (owner's request, 26 Nov 2026; owner: "don't use AI, whatever is there currently continue"): no AI service and no speech recognition, only the browser's own text-to-speech and tap buttons, so nothing leaves the device. *Characters*: `src/lib/nimbus-skins.ts` (cloud, puppy, kitten, panda, bunny, bird, baby, dragon); the pick is `skin` in the coach state (syncs), and NimbusBot swaps `.nb-skin` on every Nimbus at runtime (chat avatars use `miniSvg`). Moods also include `dance` (lesson completed, via `xp-gain` reason) and `listen` (typing in the chat). *Meet my Nimbus!*: `NimbusStage.astro` (mounted in Base), opened by any `[data-nimbus-meet]` (home Today band, chat home card): full-screen entrance once per opening, spoken hello (switchable), four actions (Chat, Listen, Change my Nimbus, Play and learn), Calm mode = `html[data-nimbus-calm]` stops every Nimbus animation. *Listen with Nimbus* (LessonTools): sentence by sentence with the CSS Custom Highlight API (`::highlight(nimbus-reading)`, no DOM changes), Replay / Pause (re-reads the sentence; `speechSynthesis.pause` is unreliable on phones) / speed / Stop, and tap commands that send `nimbus-tutor` {simple|story|quiz|teach} to Ask Nimbus, answered from the lesson's own tutor content.
- **Keep Nimbus light on every page** (26 Nov 2026): heavy Nimbus code loads on demand. The chat logic is `src/lib/ask-chat.ts` (AskBot.astro is a small loader that imports it on the first Ask tap, `[data-tutor-open]`, or a `nimbus-chat` / `nimbus-tutor` event, then replays it); the coach is `src/lib/coach-ui.ts` (loaded after the page settles only on exam pages or with a focus exam, or on `[data-coach-open]`); Meet my Nimbus is `src/lib/nimbus-stage.ts` (first `[data-nimbus-meet]` tap); character art loads only when a non-cloud skin is chosen. The Ask-button Nimbus animates for its hello, then rests (`.is-resting`), waking on hover, focus or XP; never add an always-running animation there (it repaints every page). New Nimbus features follow the same pattern.
- **Ad engine retry** (26 Nov 2026): `ads.ts` re-checks unfilled slots on the first scroll and 1.5 s after boot, because a slot could miss its one visibility check on a cold first visit and never fill. `npm run qa -- ads` waits for each on-screen slot to fill (up to 1.5 s) rather than a fixed pause.
- **Nimbus Coach** (owner's request, 26 Nov 2026): `src/components/NimbusCoach.astro` (mounted in `Base.astro`), state `src/lib/coach.ts`, data `/coach.json` (`src/pages/coach.json.ts`), next-exam suggestions `src/data/next-exams.ts`. **One focus exam at a time, steered gently, never locked**: every page stays open. Cards: first-visit welcome on an exam's course page, learn page or lesson (3 taps → saves a plan via `plan.ts`, .ics reminders; "Just looking" snoozes 3 days); daily "welcome back + today's step"; a one-time nudge per exam per tab on another exam's pages (Back / Just looking / Switch focus, which parks the old exam and keeps its progress); "you're ready" (all lessons or 80%+ full mock) and "how did the exam go?" after the exam date → I passed → pick the next exam. "My plan" opens from any `[data-coach-open]` (🎯 in the Ask Nimbus header). State is stored as `_coach` inside the plan store so it syncs without a rules change; `sync.ts` merges it by `updated`. At most one card per page view; same blocked paths as the share/coffee card, never in slide mode/full screen/quiz/typing, never over the Ask panel or the share/coffee card (and that card waits while the coach is open). Quiet under automation (`navigator.webdriver`) unless `localStorage['msdb-coach-qa']='1'`; `npm run qa -- coach` walks every card. Adding an exam: add its row to `next-exams.ts` (only live exams are offered).
- **Lesson tutor**: Ask Nimbus on a lesson offers "explain it another way" chips from that lesson's own content (`tutor` map in `ask-index.ts`: Eli10, business scenario, mistakes/tips, interview, quick revision, key terms). Opened by any `[data-tutor-open]` button (in `LessonTools`). Still no AI backend. Keep the `## Explain it like I'm 10` and `## Real-world business scenario` headings or the tutor loses text.
- **Cheat sheet** `/<exam>/cheat-sheet/` (printable, per-domain Listen) and **Exam day guide** `/<exam>/exam-day/` (policies checked on Microsoft Learn; re-check the date stamp `VERIFIED` when touching it).
- **Bookmarks, highlights and notes** (`src/lib/notes.ts`, `src/lib/annotate.ts`, `src/components/LessonNotes.astro`, buttons in `LessonTools`): `msdb-azure-notes-v1`, synced as cloud key `notes`. Highlights are stored as quote + surrounding text, so editing a lesson only orphans a note whose exact words changed (the panel says so). Only reading text is highlightable; quizzes, sims, activities and figures are skipped. Listed on My Progress (`/progress/#notes`), links `<lesson>#note-<id>`. The same store holds **flagged questions** (`flags`, keyed `<exam>:<questionId>`; buttons `.q-flag` via `src/lib/flags.ts` on lesson quizzes and Smart practice, which has a "Flagged questions" mode), so flags sync without a rules change and never count toward readiness. Notes also appear on the cheat sheet ("My highlights and notes", printable) and can be read aloud (`src/lib/notes-voice.ts`).
- **Reading settings** (`ReadingSettings.astro`, "Aa Reading" in `LessonTools`): text size, line spacing, easy-read font, stored in `msdb-reading-v1` and applied before paint in `Base.astro` as `html[data-read-size|data-read-lh|data-read-font]`; CSS scales `.lesson` and `.answer-text` via `--read-scale` / `--read-lh`. **Resume reading** (`LessonResume.astro`): `msdb-lesson-pos-v1`, nearest heading + offset, per browser only.
- **Course discussion** (owner's decision, 18 Nov 2026: **Giscus** on GitHub Discussions, **not Firestore**, and **only on the course details page** `/<exam>/#discussion`, never on lessons): `src/components/CourseDiscussion.astro`, settings `GISCUS` in `src/config.ts` (repo `jssuthahar/Azure`, category "General", ids from giscus.app; the section hides if either id is empty). One discussion per exam (`data-mapping="specific"`, term `<exam> course`), reactions on, theme follows the site toggle. Loads only on the live site when scrolled near. `giscus.json` at the repo root limits embedding origins. Moderate in the repo's Discussions tab. QA fakes the widget (`localStorage['msdb-giscus-preview']` + a route for client.js).
- **Quick actions and full screen** (owner's request, 19 Dec 2026): every simulation and practice area is a `[data-fs]` element with `<QuickBar actions={…} />` inside (`src/components/QuickBar.astro`, `src/lib/quickbar.ts`, `src/styles/quickbar.css`). Full screen is built in, and fills the window on iPhone; other buttons fire a `quick` event on the area. Walkthroughs and 3D: Auto play, Restart. Labs: Show me how, Try this step, Reset. Smart practice: Quick 5. Add one to any new interactive type and to `AREAS` in `scripts/qa/quick.mjs` (`npm run qa -- quick`).
- **Practice portal** (`/portal/` intro, `/portal/app/`, `/embed/practice-portal/`; owner's request, 1 Jan 2027; Phase 1 approved, then Key Vault, App Service and Load Balancer built: 24 labs; promoted and open to search since 1 Jan 2027, `/portal/app/` stays `noindex`). Promote it only with `<PortalPromo />` (home band, simulator page, `/<exam>/labs/` for exams its labs cover), never inside a lesson: one engine in `src/lib/portal/`, one JSON file per resource in `src/data/portal/resources/` and per lab in `labs/`, validated at build. Never name a resource inside the engine. Saved in the browser only; "Embed or share" packs a setup into a link. Every prompt (ads on the intro page, plus one small 728×90 banner at the end of Home, All services and Labs on computers only, never in labs, forms or embeds, coffee, break card every 20 active minutes, community profile, Nimbus, embeds) has a switch in `MONETIZATION.portal`. Tests: `npm run check:portal` and `npm run qa -- portal`. How to add a resource or a lab: `docs/portal-add-a-resource.md`. Use the `azureportal-agent` for work on it.
- New labs need every task checkable from simulator events; the Cloud Shell accepts `a && b` chains. `npm run qa -- tools` walks these end to end.

- **Practice portal look** (owner's request, 1 Jan 2027): close to the real Azure portal's layout, colours and font, in `src/styles/portal-look.css`; switch `MONETIZATION.portal.look` (`'azure'` or `'glass'`, the earlier design in `portal-app.css`). Font: Segoe UI from the device, else Selawik (open licence, `public/fonts/selawik/`); never host Segoe UI. It must always look like a simulation: our logo, our own icons, the yellow "Simulation" label at every width and in embeds, and the "for education only" notice in the footer (`npm run qa -- portal-pages` checks both). Never add Microsoft's logo, product icons or artwork.
- **Practice portal menus and names** (same date): resource menus, tabs and property names match the real portal, checked on Microsoft Learn. They live in each resource's JSON: `menu` / `menuLabel` / `views` on an item, `menu {group,label}` on a tab, `nameLabel`. List only pages that work; tools Azure doesn't have go under "Practice tools". Every lab has a Share button (link, WhatsApp, email, embed code) on its card, in the open lab and on `/portal/`.

## Workflow

1. Read the relevant reference file(s) above and look at a neighbouring example (an existing lesson, page or component) before writing.
2. Make the change in the existing patterns: tokens and utility classes, shared components, data in `src/data/<exam>/`.
3. Verify. Work is **not done** until these pass:

```bash
npm run check:all      # meta lengths, question rules, humanizer, full build
npm run qa:seo         # SEO / AEO / GEO audit of dist/ (no browser)
npm run qa             # browser checks on the build: lessons, layout, a11y, pwa (needs Google Chrome)
# or all at once:
npm run verify
```

`npm run qa -- lessons` (or `layout`, `a11y`, `pwa`, `exam`, `architect`, `roadmaps`) runs one check. Never run two `npm run verify` at once: they share the build folder and port 4399, and the overlap shows up as random timeouts. `exam` walks the mock exam room end to end (welcome, agreement, tools, review grid, section 2, score report) for every live exam; run it after any change to `mock-exam.astro` or `src/lib/exam.ts`. Screenshots for a visual check go to the OS temp folder `msdb-qa-shots/`; look at phone and iPad sizes for anything visual you changed.

4. Report what changed and what was verified, plainly. If a check fails, say so and fix it; do not weaken a check to make it pass.

## Repo map

```
src/config.ts                  SITE (name, url, author, brandLine, tagline…), SOCIAL, NAV
src/data/exams.ts              exam registry: getExam, liveExams, examFromPath, examStaticPaths
src/data/types.ts              SyllabusModule, ObjectiveGroup, ExamFacts
src/data/az-900/               syllabus, lesson-sims, portal-tours, sims3d, compare, services, whatifs,
                               exam-items, games, visuals, problem-solution, embeds
src/content/tutorials/<exam>/<module>/<topic>.mdx    lessons (URL = path)
src/content/questions/<exam>/*.json                  original practice questions
src/pages/[cert]/              every exam page (course, module, lesson, compare, services, labs,
                               games, mock-exam, revision, interview, glossary)
src/pages/                     site-wide: home, simulator, progress, certificate, app, offline, embed,
                               sitemap, llms.txt, llms-full.txt, manifest.webmanifest, sw.js, og/
src/components/                Header, Footer, Sidebar, BrandLine, AppInstall, LessonSimulations, mdx/*
src/lib/                       learn, exam (mock exam engine), progress, certificate, currency, pwa, og, sim/*
src/sw/sw.js                   service worker source (stamped with a build version by pages/sw.js.ts)
scripts/                       check-meta, check-questions, check-human, contractions, make-og, make-icons
scripts/qa/                    seo-audit.py, run.mjs, lessons, layout, a11y, pwa
```
