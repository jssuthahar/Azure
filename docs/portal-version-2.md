# Practice portal, Version 2: design

Status: design only, nothing is built. Written 2 January 2027 for the site owner.

## What it adds

| Part | What people get |
| --- | --- |
| Teacher dashboard | Classes, assignments and results in one place, instead of files sent by learners |
| Roles | Organisation admin, teacher, learner |
| Verified results | The server checks a finished lab again, so a changed file no longer counts |
| LMS connection | LTI 1.3 first, SCORM as a simple fallback |
| Microsoft sign-in | Work and school accounts through Entra ID, next to Google |
| Custom labs and branding | A form to write a lab, and a school's own name and logo on its pages |

Everything that works today stays free and works signed out. Version 2 is an extra for groups.

## How it works

**Use what you have.** The site stays static on GitHub Pages. The Firebase project you already use gets a few server functions and new collections. The rules stay in `msdevbuild-admin`.

```text
Browser (portal, teacher pages)
   | sign-in token
   v
Cloud Functions: join class, submit lab, LTI launch, Entra sign-in
   |
   v
Firestore: orgs, classes, assignments, results
```

**Verified results.** The engine and the lab checks have no screen code, so they also run on a server. The browser sends the finished environment in the same packed form that share links use. The server rebuilds it, which refuses anything the engine would refuse, runs the lab's checks and stores the result itself. Learners can't write results directly.

This proves that the final state is right. It doesn't prove who did the work, or that nobody helped. Call it "checked by the server", not "proctored".

**Data model**

| Path | Fields |
| --- | --- |
| `orgs/{org}` | name, logo, sign-in domains, days to keep results |
| `orgs/{org}/members/{uid}` | role, joined |
| `orgs/{org}/classes/{class}` | name, join code, teacher ids |
| `.../assignments/{id}` | labs, mode, due date (the format used in links today) |
| `.../results/{uid_lab}` | done, score, minutes, checked at |
| `orgs/{org}/labs/{id}` | custom lab in the same JSON as built-in labs |

Each rule checks the member's role in that organisation. Results are written by the server only.

**LTI 1.3.** Four endpoints: login, launch, keys and deep linking. Launch signs the learner in, deep linking lets a teacher pick a lab, and the grade service returns the score. To be listed as certified, 1EdTech asks for a paid membership. I found no public price. It works without certification, but some universities ask for it, and we must not claim it.

**SCORM.** A small package with one page that opens the lab in a frame and reports "finished" to the LMS. The score comes from the browser, so it isn't verified.

**Entra sign-in.** A multitenant app that asks only for basic sign-in (`openid`, `profile`), not for mail or files. Microsoft shows unverified publishers as such, and some organisations then need an admin to agree. Publisher verification needs a verified Microsoft partner account.

**Custom lab builder.** The teacher builds the start state in the portal, builds the end state, and picks which differences count as tasks. The result goes through the same validation as built-in labs. Text only: no scripts and no outside images.

**Branding.** Name, logo and one colour, checked for contrast. The line "for education only, not affiliated with Microsoft" and the MSDEVBUILD line always stay.

## Cost per month

Assumptions: 5 labs per learner per month; 10 writes, 30 reads and 10 function calls per lab. US dollar list prices, before tax.

| Learners per month | Database | Functions | Total |
| --- | --- | --- | --- |
| 1,000 | 0 | 0 | about $0 |
| 10,000 | 0 to 1 | 0 | about $1 |
| 100,000 | about 8 | about 1 | about $10, plus sign-in |

Prices used, looked up on 2 January 2027:

- [Firestore](https://firebase.google.com/pricing): $0.03 per 100,000 reads, $0.09 per 100,000 writes. Free each day: 50,000 reads and 20,000 writes.
- [Functions](https://firebase.google.com/pricing): 2 million calls a month free, then $0.40 per million.
- [Sign-in](https://cloud.google.com/identity-platform/pricing): free to 50,000 users a month for Google or email accounts.

**Watch out for company sign-in.** Through Google's SAML or OIDC federation, only the first 50 users a month are free, and each further one costs $0.015. That is about $150 for 10,000 learners. To avoid it, our own function can check the Microsoft token and issue a Firebase token. Confirm how that is billed before you build it.

These figures come from search results of Google's pricing pages, and prices differ by region. Check them in the Google Cloud calculator first. Functions need the pay-as-you-go plan, so set a budget alert on day one. The larger cost is support time, not servers.

## Privacy risks

| Risk | What to do |
| --- | --- |
| **Children's data.** Today a result file stays with the learner. Version 2 stores names and scores. | Start with learners aged 18 and over. Get legal advice before you accept schools. |
| **India's data protection rules.** They were notified in November 2025. Commentators expect the main duties, including a parent's consent for children, from about May 2027, and describe the exception for schools in different ways. | Ask a lawyer to read the official text. |
| **You become a data processor for schools and companies.** They will ask for a contract. | Prepare a data processing agreement, a list of services used and a contact for incidents. |
| **One organisation sees another's data.** | Role checks in the rules, with a test for every path, as you do now. |
| **Results kept for ever.** | Delete after a set time, 12 months at first. Export and delete buttons for learners and admins. |
| **Ads next to class pages.** | No ads and no personal analytics on any signed-in class page. |
| **Custom labs or logos with bad content.** | Report button, and only members of the organisation can see them. |
| **Where data is stored.** | The project has one region. Name it in the contract. |

## Build order

1. Classes, join codes, server-checked results, teacher dashboard (18 and over, Google sign-in).
2. Entra sign-in.
3. LTI 1.3, tested with Moodle first because it is free to install.
4. Custom labs, then branding, then SCORM if anyone asks.

Talk to three teachers and one company before step 1. If today's links and result files are enough for them, wait.

## Your decisions

1. Only adults at first, or schools too?
2. Who answers support and privacy questions?
3. Free for every organisation, or a fee that covers support? Labs stay free either way.
4. Do you have, or want, a Microsoft partner account for the verified badge?

## Sources

- [LTI Advantage certification guide](https://standards.1edtech.org/lti/specifications/guides/conformance/conformance-guide)
- [Publisher verification, Microsoft Learn](https://learn.microsoft.com/entra/identity-platform/publisher-verification-overview)
- [DPDP Rules 2025 highlights, SCC Online](https://www.scconline.com/blog/post/2025/12/26/digital-personal-data-protection-rules-2025-key-highlights/)
