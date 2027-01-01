/** Copy for /portal/for-education/ and /portal/for-companies/. Only claims that are true today: no customers, numbers, certificates or Microsoft partnership. */
import type { Faq } from './portal-pages';
export interface OrgPage { path: string; updated: string; title: string; description: string; h1: string; short: string; answer: string; packs: string[]; uses: [string, string][]; steps: string[]; limits: string[]; faqs: Faq[] }
export const ORG_PAGES: OrgPage[] = [
  {
    path: '/portal/for-education/',
    updated: '2027-01-01',
    title: 'Azure Labs for Schools and Colleges, Free',
    description: 'Teach Azure without student accounts or cloud bills. Assign browser labs with one link, collect result files and print a teacher guide. Free.',
    h1: 'Free Azure labs for schools and colleges', short: 'For education',
    answer: 'You can teach Azure with the free practice portal without student accounts, credit cards or a cloud bill. Choose labs, send the class one link, and collect a small result file from each learner. Everything runs in the browser and nothing is created in Azure. Teacher guides with answers are ready to print.',
    packs: ['semester', 'az-900', 'az-104', 'ai-200', 'sc-500'],
    uses: [['In the lesson', 'Presenter mode shows the portal in large text, and one button resets it for the next group.'], ['As homework', 'One link holds the labs, the mode and the due date. Learners start at once.'], ['As a class test', 'Test mode hides the hints, runs a clock and shows a score at the end.'], ['On shared computers', 'Learners save unfinished work to a file, press Clear this device, and the next person starts clean.']],
    steps: ['Open the assignment page and start from a pack, or choose your own labs.', 'Pick Practice or Test, add a due date and copy the link.', 'Share the link in your learning platform, by email or on the board.', 'Learners do the labs and send you the result file they download.', 'Open all files on the results page and save one CSV.'],
    limits: ['Results are self-reported. Use them to see who needs help, not as an official grade.', 'There are no class accounts or live dashboards. Files move between you and your learners.', 'Work stays in one browser on one computer. To carry on somewhere else, a learner saves it to a file and opens it there.', 'It is a simulator with the most common options, not all of Azure.'],
    faqs: [
      { q: 'Do students need an Azure or Microsoft account?', a: 'No. They need a browser and your link. There is nothing to install and no account to make.' },
      { q: 'What student data do you collect?', a: 'None through the assignment pages. Work and nicknames stay in the student’s browser until they send you the file. Those pages load no ads and no analytics.' },
      { q: 'Can I use my own learning platform?', a: 'Yes. Paste the assignment link into it, and let learners upload their result file there. There is no automatic grade transfer.' },
      { q: 'Does it work on school tablets?', a: 'Yes. The portal works in a current browser on phones, tablets and computers. A larger screen is more comfortable for longer labs.' },
    ],
  },
  {
    path: '/portal/for-companies/',
    updated: '2027-01-01',
    title: 'Azure Training Labs for Teams: Free, No Cloud Bill',
    description: 'Give new colleagues hands-on Azure practice without a subscription to clean up. Ready lab packs, one link per team and labs for your intranet.',
    h1: 'Free Azure training labs for your team', short: 'For companies',
    answer: 'Your team can practice Azure in the browser, without a subscription, a budget request or anything to clean up afterwards. Choose a ready lab pack, such as the new joiner pack, send one link and collect the results as a CSV. Mistakes are safe, because nothing is created in Azure.',
    packs: ['new-joiners', 'az-104', 'sc-500', 'ai-200', 'az-900'],
    uses: [['First weeks', 'The new joiner pack covers resource groups, tags, locks, billing and secrets.'], ['Before an exam', 'Packs for AZ-900, AZ-104, AI-200 and SC-500 add practice to your study plan.'], ['After an incident', 'Assign one break-fix lab, such as a failing health probe or a denied secret.'], ['On your intranet', 'Copy the embed code of any practice portal lab into your own page.']],
    steps: ['Choose a pack, or the two or three labs your team needs.', 'Copy the assignment link and post it in your team channel.', 'Colleagues do the labs when it suits them.', 'Collect the result files if you want an overview, and save one CSV.'],
    limits: ['It is a simulator. It teaches ideas and the order of steps, and it doesn’t replace a real test subscription.', 'Results are self-reported, so don’t use them for appraisals or access decisions.', 'There is no company account, single sign-on or contract. Each person works in their own browser.', 'Never type real names of systems, passwords or keys. Dummy values work just as well.'],
    faqs: [
      { q: 'Is it really free for companies?', a: 'Yes. Every lab and tool is free, also for commercial teams. Other pages of the site carry ads, which pay for it.' },
      { q: 'Can anything reach our Azure subscription?', a: 'No. The practice portal has no connection to Azure and never asks you to sign in to it.' },
      { q: 'What does our IT team need to allow?', a: 'For the classroom and portal pages, one domain: azure.msdevbuild.com. The IT page lists the details and is still a draft.' },
      { q: 'Is this an official Microsoft training?', a: 'No. MSDEVBUILD is independent and not affiliated with Microsoft. For official courses, use Microsoft Learn.' },
    ],
  },
];
