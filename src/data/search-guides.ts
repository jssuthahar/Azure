/**
 * Short guides that answer what people search for (keyword research, 2 Jan 2027). One page each, drawn by
 * components/SearchGuide.astro. To add one: an entry here plus a two-line page file with the same path.
 * It joins the sitemap, site map, search, llms.txt, share images and footer by itself.
 * Every fact comes from `sources`. Re-read them before you change `updated`. Text may hold simple <a> and <strong> tags.
 */
export interface Guide {
  path: string; updated: string; eyebrow: string; crumb: string; title: string; description: string; h1: string; answer: string;
  /** One line for the share image and llms.txt. */
  card: string;
  table: { h: string; head: string[]; rows: string[][] };
  sections: { h: string; p?: string[]; steps?: [string, string][] }[];
  cta: { h: string; p: string; links: [string, string][] };
  faq: { q: string; a: string }[];
  sources: [string, string][];
}
const FREE: [string, string] = ['Azure free account', 'https://azure.microsoft.com/en-us/pricing/purchase-options/azure-account'];
const STUDENT: [string, string] = ['Azure for Students', 'https://learn.microsoft.com/en-us/azure/education-hub/about-azure-for-students'];
const CARD: [string, string] = ['Troubleshoot a declined card', 'https://learn.microsoft.com/en-us/azure/cost-management-billing/troubleshoot-billing/troubleshoot-declined-card'];
const SERVICES: [string, string] = ['Services in the Azure free account', 'https://learn.microsoft.com/en-us/azure/cost-management-billing/manage/create-free-services'];

export const GUIDES: Guide[] = [
  {
    path: '/azure-sandbox/',
    updated: '2027-01-02',
    eyebrow: 'Practice Azure', crumb: 'Azure sandbox',
    title: 'Azure Sandbox Retired: Free Ways to Practice Azure Now',
    description: 'The Microsoft Learn sandbox is no longer available. See what you can use instead to practice Azure for free, with or without an Azure account.',
    h1: 'Azure sandbox: what happened, and where to practice for free',
    answer: 'The free Azure sandbox in Microsoft Learn is no longer available. Microsoft now asks you to use your own Azure subscription for its exercises. If you want to practice without an account or a bill, use a simulator such as our free practice portal. If you want real Azure, use the free account or Azure for Students.',
    card: 'Microsoft closed the Learn sandbox. Practice in a free portal simulator, or use a free account.',
    table: { h: 'Azure sandbox alternatives', head: ['Option', 'What you need', 'What it costs', 'Good for'], rows: [
      ['<a href="/portal/">MSDEVBUILD practice portal</a>', 'A browser', 'Free, with no time limit', 'First steps, exam labs, and breaking things safely'],
      ['Azure for Students', 'To be an eligible student, 18 or older', 'Free: $100 credit for 12 months', 'Real projects at college'],
      ['Azure free account', 'A credit or debit card', '$200 credit for 30 days, then limited free amounts', 'Real Azure after you know the basics'],
      ['Microsoft Learn sandbox', 'Not applicable', 'No longer available', 'Older tutorials still mention it'],
    ] },
    sections: [
      { h: 'What was the Azure sandbox?', p: ['It was a temporary Azure environment inside some Microsoft Learn exercises. You pressed a button, got a short-lived subscription and created real resources for free. Older videos and blog posts may still tell you to activate it, so you aren’t doing anything wrong if you can’t find the button.'] },
      { h: 'How do I practice without the sandbox?', steps: [
        ['Read the exercise on Microsoft Learn', 'The training modules are still free. Only the temporary subscription has gone.'],
        ['Do the same task in a simulator', 'In the <a href="/portal/">practice portal</a> you create a <a href="/portal/labs/create-your-first-web-server/">web server</a> or <a href="/portal/labs/publish-an-image-from-blob-storage/">publish an image from Blob Storage</a>. Nothing is created in Azure.'],
        ['Fix something broken', 'Try a <a href="/portal/labs/nsg-allow-rule-not-working/">network rule that doesn’t work</a>. You learn more from one fault than from five clean setups.'],
        ['Move to real Azure once', 'When you know the steps, repeat them in a free account. Delete the resource group when you finish.'],
      ] },
      { h: 'Is a simulator as good as real Azure?', p: ['No, and it doesn’t try to be. A simulator is safer for learning where things are, what the settings mean and why an error appears. Real Azure shows you real waiting times, real limits and real bills. Use the simulator for the first ten tries and Azure for the last one.'] },
    ],
    cta: { h: 'Start practicing now', p: 'It opens in your browser. You don’t need an Azure account, a card or a sign-in.', links: [['Open the practice portal', '/portal/app/'], ['See all free labs', '/portal/']] },
    faq: [
      { q: 'Is the Azure sandbox still available?', a: 'No. Microsoft’s training FAQ says sandboxes are no longer available and that you need an Azure subscription for the exercises.' },
      { q: 'Why can’t I see the Activate sandbox button?', a: 'Because the sandbox was closed. Clearing cookies or changing browsers won’t bring the button back, whatever older posts say.' },
      { q: 'Is the exam sandbox the same thing?', a: 'No. Microsoft’s exam sandbox is a demo of the exam screen. It shows you the question types and buttons, and it’s still there. You can’t create Azure resources in it.' },
      { q: 'Can I prepare for AZ-900 or AZ-104 without the sandbox?', a: 'Yes. For AZ-900, lessons and simulated labs are enough to understand the ideas. For AZ-104, add some hours in real Azure, because the exam expects admin experience.' },
    ],
    sources: [['Microsoft Learn training FAQ', 'https://learn.microsoft.com/en-us/training/support/faq'], STUDENT, FREE],
  },
  {
    path: '/azure-without-credit-card/',
    updated: '2027-01-02',
    eyebrow: 'Free Azure access', crumb: 'Azure without a credit card',
    title: 'Azure Without a Credit Card: What Works and What Doesn’t',
    description: 'Can you use Azure for free without a credit card? Yes, as a student or in a simulator. See what each option gives you and which cards Azure accepts in India.',
    h1: 'How to use Azure without a credit card',
    answer: 'You can use Azure without a credit card in two ways. Azure for Students gives eligible students $100 of credit and asks for no card. A simulator, such as our free practice portal, needs no Azure account at all. The normal Azure free account asks for a card, but in India a Visa or Mastercard debit card can work too.',
    card: 'Students need no card. A simulator needs no account. The free account takes some debit cards.',
    table: { h: 'Which option asks for a card?', head: ['Option', 'Card needed?', 'What you get', 'Who it’s for'], rows: [
      ['<a href="/portal/">MSDEVBUILD practice portal</a>', 'No', 'A simulated portal, Cloud Shell and labs', 'Anyone who wants to learn'],
      ['Azure for Students', 'No', '$100 credit for 12 months, and free services', 'Full-time college students, 18 or older'],
      ['Azure for Students Starter', 'No', 'A small set of free services', 'Verified school (K-12) students'],
      ['Azure free account', 'Yes, credit or debit', '$200 credit for 30 days, then limited free amounts', 'New Azure customers'],
    ] },
    sections: [
      { h: 'I’m a student. How do I sign up without a card?', steps: [
        ['Check that you’re eligible', 'You must be 18 or older and a full-time student at a college or university that grants degrees.'],
        ['Use your college email', 'Microsoft checks your student status through your institution’s email address.'],
        ['Sign up for Azure for Students', 'Not the normal free account: that one asks for a card.'],
        ['Renew every year', 'You can renew the $100 credit each year while you’re still a student.'],
      ] },
      { h: 'I’m not a student. What can I do?', p: ['Start in a simulator. In the <a href="/portal/">practice portal</a> you can create virtual machines, web apps, storage and networks, and do labs that check your work. That covers a lot of what a beginner needs before paying for anything.', 'When you need real Azure, you do need a card. Be careful with videos that offer shared accounts, card number generators or a borrowed student email. They break Microsoft’s terms, and you can lose the account with your work in it.'] },
      { h: 'Which cards does Azure accept in India?', p: ['Microsoft says India supports <strong>credit and debit cards through Visa and Mastercard</strong>. Prepaid and virtual cards aren’t accepted, and American Express credit cards aren’t supported in India.', 'If a good card is declined, check that it’s enabled for international transactions, and that the name and address match what your bank has.'] },
      { h: 'Will Azure charge my card?', p: ['During sign-up you may see a small temporary hold. Microsoft says it’s there to verify the card and is normally removed. Trial users aren’t charged for Azure services unless they move to pay-as-you-go. After you move, you pay for what you use above the free amounts, so delete resources you don’t need.'] },
    ],
    cta: { h: 'Learn Azure today, with no card', p: 'Create your first virtual machine in the simulator. It takes about ten minutes.', links: [['Open the practice portal', '/portal/app/'], ['Start the free AZ-900 course', '/az-900/']] },
    faq: [
      { q: 'Can I create an Azure free account without a credit card?', a: 'Not the normal free account. It asks for a credit or debit card. Azure for Students is the real Azure offer without a card, if you’re eligible.' },
      { q: 'Can I use a debit card for the Azure free account?', a: 'In most countries, yes. Microsoft says India supports Visa and Mastercard debit cards. Prepaid and virtual cards are not accepted.' },
      { q: 'Does Azure accept UPI or RuPay for the free account?', a: 'The Microsoft page we checked names only Visa and Mastercard cards for India. Look at the payment options on the sign-up page, because they can change.' },
      { q: 'What happens after the 30 days?', a: 'The $200 credit ends, even if you didn’t use it all. To keep using Azure, including the free monthly amounts, move to pay-as-you-go.' },
      { q: 'Is the practice portal real Azure?', a: 'No. It’s a simulation for education, made by MSDEVBUILD and not affiliated with Microsoft. Nothing is created in Azure, so there’s no bill.' },
    ],
    sources: [STUDENT, ['Azure for Students Starter', 'https://learn.microsoft.com/en-us/azure/education-hub/about-azure-for-students-starter'], SERVICES, CARD, ['Azure sign-up help', 'https://learn.microsoft.com/en-us/azure/cost-management-billing/troubleshoot-subscription/troubleshoot-azure-sign-up']],
  },
  {
    path: '/az-400-retirement/',
    updated: '2027-01-02',
    eyebrow: 'Exam changes', crumb: 'AZ-400 retirement',
    title: 'AZ-400 Retirement on 1 February 2027: What to Do Now',
    description: 'Microsoft retires AZ-400 and the DevOps Engineer Expert certification on 1 February 2027. See whether to take it, renew it or move to AZ-401.',
    h1: 'AZ-400 retires on 1 February 2027: what should you do?',
    answer: 'Microsoft retires exam AZ-400 and the DevOps Engineer Expert certification on 1 February 2027. After that date you can’t earn or renew it. Its successor is AZ-401, for the Agentic DevOps Engineer Expert certification. If you’re ready, finish AZ-400 before the date. If you’re only starting, study for AZ-401.',
    card: 'AZ-400 ends on 1 February 2027. AZ-401 takes over, with more AI-assisted DevOps.',
    table: { h: 'AZ-400 and AZ-401 side by side', head: ['Skill area', 'AZ-400', 'AZ-401'], rows: [
      ['Certification', 'DevOps Engineer Expert', 'Agentic DevOps Engineer Expert'],
      ['Processes and communications', '10–15%', '15–20%'],
      ['Source control strategy', '10–15%', '10–15%'],
      ['Build and release pipelines', '50–55%', '35–40%'],
      ['Security and compliance', '10–15%', '15–20%'],
      ['Instrumentation', '5–10%', '15–20%'],
    ] },
    sections: [
      { h: 'Which one is right for you?', steps: [
        ['You’ve studied and your practice scores are good', 'Take AZ-400 before 1 February 2027. Book early, because you need time for a retake if the first try goes wrong.'],
        ['You’ve passed AZ-400 but still need the other certification', 'DevOps Engineer Expert also needs an associate certification, such as Azure Administrator. Finish everything before the date.'],
        ['You already hold DevOps Engineer Expert', 'It stays on your transcript. If your renewal is open, do it before 1 February. You can’t renew after that.'],
        ['You’re just starting', 'Go for AZ-401. A few weeks is short for an Expert exam, and the new one will last longer.'],
      ] },
      { h: 'What’s new in AZ-401?', p: ['Pipelines are still the biggest part, but they take up less of the exam. Monitoring grows the most. The new outline adds work with <strong>GitHub Copilot, MCP servers, GitHub Agentic Workflows and Azure SRE Agent</strong>. You’re also expected to read YAML, KQL and Bicep.', 'So most of your AZ-400 study isn’t wasted: Git branching, pipelines, secrets and deployment strategies are all still there.'] },
      { h: 'What can I study now?', p: ['We don’t have an AZ-400 or AZ-401 course. These free ones cover skills you’ll use: <a href="/az-104/">AZ-104</a> for Azure administration, <a href="/gh-300/">GH-300</a> for GitHub Copilot, and <a href="/ai-200/">AI-200</a> if you come from development.', 'Check the prerequisites on Microsoft’s certification page before you book, because the accepted certifications can change.'] },
    ],
    cta: { h: 'Build the skills both exams share', p: 'Start with administration or GitHub Copilot. Both courses are free, with labs and a mock exam.', links: [['Start AZ-104 free', '/az-104/'], ['See GH-300: GitHub Copilot', '/gh-300/']] },
    faq: [
      { q: 'When does AZ-400 retire?', a: 'On 1 February 2027. The exam, the DevOps Engineer Expert certification and its renewal assessment all end on that date.' },
      { q: 'What replaces AZ-400?', a: 'Exam AZ-401, Designing and Implementing Microsoft Agentic DevOps Solutions. It leads to the Agentic DevOps Engineer Expert certification.' },
      { q: 'Will my DevOps Engineer Expert certification disappear?', a: 'No. Microsoft says a certification you earned before the retirement stays on your transcript. It moves to the historical section once it expires.' },
      { q: 'Does AZ-400 turn into AZ-401 automatically?', a: 'We found nothing from Microsoft that says so. AZ-401 is a separate exam for a separate certification, so plan to take it.' },
      { q: 'Is Azure DevOps going away too?', a: 'No. Only the exam is retiring. Azure Boards, Repos and Pipelines are still part of the new exam’s outline, next to GitHub.' },
    ],
    sources: [['Microsoft credential retirement list', 'https://learn.microsoft.com/en-us/credentials/support/credential-retirement'], ['AZ-400 exam page', 'https://learn.microsoft.com/en-us/credentials/certifications/exams/az-400/'], ['AZ-401 exam page', 'https://learn.microsoft.com/en-us/credentials/certifications/exams/az-401/'], ['AZ-401 study guide', 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-401']],
  },
];
export const guide = (path: string) => GUIDES.find((g) => g.path === path)!;
