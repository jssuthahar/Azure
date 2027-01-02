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
  {
    path: '/azure-for-students/',
    updated: '2027-01-02',
    eyebrow: 'Free Azure access', crumb: 'Azure for Students',
    title: 'Azure for Students: $100 Credit, Eligibility and Fixes',
    description: 'Azure for Students gives $100 of credit with no card. See who is eligible, how to sign up from India, how to renew, and what to do if your college email fails.',
    h1: 'Azure for Students: who gets it, how to sign up, and how to fix it',
    answer: 'Azure for Students gives you $100 of Azure credit for 12 months, plus free services, and it doesn’t ask for a credit card. You must be 18 or older, study full time at an accredited college or university that grants degrees, and confirm it with your college email. You can renew each year while you’re still a student.',
    card: '$100 of credit, no card. Who is eligible, and what to do when your college email is refused.',
    table: { h: 'Student offers compared', head: ['Option', 'Who it’s for', 'What you get', 'Card needed?'], rows: [
      ['Azure for Students', 'Full-time college students, 18 or older', '$100 credit for 12 months, and free services', 'No'],
      ['Azure for Students Starter', 'Verified school (K-12) students', 'A small set of free services, no credit', 'No'],
      ['Azure free account', 'New Azure customers', '$200 credit for 30 days, then limited free amounts', 'Yes'],
      ['<a href="/portal/">MSDEVBUILD practice portal</a>', 'Anyone', 'A simulated portal and labs, not real Azure', 'No'],
    ] },
    sections: [
      { h: 'How do I sign up?', steps: [
        ['Get your college email working', 'Microsoft sends a message to it, so check that it can receive mail from outside the college.'],
        ['Open the Azure for Students page', 'Choose the student offer. The normal free account is a different page, and it asks for a card.'],
        ['Sign in and confirm your student status', 'Enter your college email when the form asks for it, then open the link in the message.'],
        ['Check your subscription', 'In the Azure portal, search for <strong>Subscriptions</strong>. You should see Azure for Students in the list.'],
      ] },
      { h: 'Why does it say my college email isn’t registered?', p: ['“Your email domain is not currently registered with us” means Microsoft’s check doesn’t recognize your college’s domain. Students at Indian colleges report it on Microsoft’s forum too. It doesn’t mean you did something wrong.'], steps: [
        ['Check the address', 'Use the exact email your college gave you. A personal Gmail or Outlook address won’t prove that you’re a student.'],
        ['Ask your college IT team', 'They can find out whether the college is verified with Microsoft as an academic institution. You can’t register the domain yourself.'],
        ['Contact Microsoft’s student support', 'Use <a href="https://aka.ms/studentsupport" target="_blank" rel="noopener">aka.ms/studentsupport</a> and include a screenshot of the error.'],
        ['Look at the GitHub Student Developer Pack', 'GitHub checks students in its own way, and the pack links to Azure for Students. Some students still get the same refusal from Microsoft, so it isn’t a sure fix.'],
      ] },
      { h: 'How do I make $100 last a year?', p: ['Delete the whole resource group when you finish a lab. Stop virtual machines from the Azure portal, not only from inside the machine, or Azure keeps charging for them. Practice the steps in a <a href="/portal/">free simulator</a> first, and spend credit only on the real run.', 'You can see what’s left, and the end date, on Microsoft’s Azure Sponsorships site. Sign in there with your student account.'] },
      { h: 'What happens when the credit or the year ends?', p: ['Azure turns the subscription off when you use up the $100 or reach 12 months. Nothing is charged to you. You also lose access to what you built, so copy anything you want to keep before the end date.', 'If you’re still a student after 12 months, sign up for the offer again. Microsoft sends reminder emails just before the date. If you’ve finished college, you have 90 days to move to pay-as-you-go.'] },
    ],
    cta: { h: 'Waiting for your student check?', p: 'Start learning today in the simulator. It needs no college email and no card.', links: [['Open the practice portal', '/portal/app/'], ['Start the free AZ-900 course', '/az-900/']] },
    faq: [
      { q: 'Is Azure for Students available in India?', a: 'Indian students do use it, but your own college must pass Microsoft’s check. The rules are the same: 18 or older, full time, at an accredited college that grants degrees, with a college email.' },
      { q: 'Can I get it with a student ID card and no college email?', a: 'Microsoft’s pages describe only the college email check. Ask your college for an email address first, then try Microsoft’s student support.' },
      { q: 'Can I renew Azure for Students every year?', a: 'Yes, while you’re still an eligible student. Microsoft checks your status again when you renew.' },
      { q: 'Why did I get an invoice from Microsoft?', a: 'It can be a monthly record of what you used. Microsoft says you don’t have to pay it, because the student credit covers it.' },
      { q: 'I’m on an online course. Am I eligible?', a: 'Not through the course alone. Microsoft says the offer isn’t for open online courses (MOOCs) or for-profit training.' },
      { q: 'Can I use a friend’s student account?', a: 'No. It’s one per person and not for sharing. If Microsoft closes the account, you lose the work in it.' },
    ],
    sources: [STUDENT, ['Azure Education Hub FAQ', 'https://learn.microsoft.com/en-us/azure/education-hub/faq'], ['Azure for Students is disabled', 'https://learn.microsoft.com/en-us/azure/cost-management-billing/manage/azurestudents-subscription-disabled'], ['Microsoft Q&A: college domain not registered', 'https://learn.microsoft.com/en-us/answers/a/12854450']],
  },
  {
    path: '/azure-free-credits/',
    updated: '2027-01-02',
    eyebrow: 'Free Azure access', crumb: 'Azure free credits',
    title: 'Azure Free Credits: $200, $100 and Every Real Way to Get Them',
    description: 'Every official way to get free Azure credits: $200 for new accounts, $100 for students, and startup and Visual Studio credits. Includes expiry rules and fixes.',
    h1: 'Azure free credits: how to get them and how long they last',
    answer: 'New customers get $200 of Azure credit for 30 days with the free account. Eligible students get $100 for 12 months, with no card. Startups and many Visual Studio subscribers have their own credits. Credit you don’t use before the end date is lost, so learn the steps first and start the clock later.',
    card: '$200 for new accounts, $100 for students, plus startup and Visual Studio credits.',
    table: { h: 'Official Azure credits', head: ['Offer', 'Credit', 'How long it lasts', 'Who can get it'], rows: [
      ['Azure free account', '$200', '30 days', 'New Azure customers with a card'],
      ['<a href="/azure-for-students/">Azure for Students</a>', '$100', '12 months, renewable', 'Full-time college students, 18 or older'],
      ['Microsoft for Startups', '$200, then $4,800 more', '90 days, then 180 days', 'Startups that are new to Azure. The second part needs a business check'],
      ['Visual Studio Enterprise', '$150', 'Every month', 'Standard subscribers, often through work'],
      ['Visual Studio Professional', '$50', 'Every month', 'Standard subscribers, often through work'],
    ] },
    sections: [
      { h: 'How do I get the $200 credit?', steps: [
        ['Check that you’re new to Azure', 'The offer is for new customers, once per person. An older trial or pay-as-you-go account usually rules you out.'],
        ['Have a card ready', 'India supports Visa and Mastercard, credit or debit. No card? See <a href="/azure-without-credit-card/">Azure without a credit card</a>.'],
        ['Plan your 30 days', 'The clock starts when you sign up, not when you build something. Do a few <a href="/portal/">simulated labs</a> first.'],
        ['Sign up and set a budget', 'Create a budget alert in Cost Management on the first day, so it’s there if you move to pay-as-you-go later.'],
      ] },
      { h: 'How do I check my remaining credit?', p: ['In the Azure portal, search for <strong>Cost Management + Billing</strong>. Under Billing, open <strong>Payment methods</strong> and then the <strong>Azure credits</strong> tab. It shows the balance and the end date. For Azure for Students, Microsoft shows the balance and end date on its Azure Sponsorships site.'] },
      { h: 'Why aren’t my credits showing?', p: ['New credit can take up to 24 hours to appear. After that, check that you’re signed in with the account you signed up with, and in the right directory. You can switch directories from your profile picture in the Azure portal. Then look at the subscription: if it’s called <strong>Pay-As-You-Go</strong> and you never had a trial, there may be no credit on it.', 'Also check the date. A $200 credit that’s more than 30 days old has ended, even if you didn’t use any of it.'] },
      { h: 'What happens when the credit runs out?', p: ['A free account has a <strong>spending limit</strong>. When the credit is used up, or 30 days pass, Azure turns your services off and doesn’t bill you. To go on, move to pay-as-you-go. You keep the free monthly amounts, and you pay for anything above them.', 'If you move early, the rest of the $200 still works until day 30. Before you move, delete what you don’t need, because those resources start running again and cost money.', '<strong>Startup credits work differently.</strong> When they’re used up, the subscription moves to pay-as-you-go by itself, and the card you gave can be charged. Set a budget alert early.'] },
      { h: 'Should I buy cheap Azure credits?', p: ['No. Sellers on Telegram and marketplaces may offer accounts opened with someone else’s card or student email. Microsoft can close them, and your work goes with them.'] },
    ],
    cta: { h: 'Save your credit for the real run', p: 'Make your first mistakes in the simulator, where nothing costs money.', links: [['Open the practice portal', '/portal/app/'], ['See all free labs', '/portal/']] },
    faq: [
      { q: 'Can I get the $200 Azure credit twice?', a: 'No. It’s for new customers, once per person. Opening extra accounts to get it again breaks the terms.' },
      { q: 'Is the $200 credit paid in rupees in India?', a: 'Microsoft gives $200 of credit in your billing currency. If your account is billed in rupees, you’ll see a rupee amount.' },
      { q: 'Can I use the credit for anything?', a: 'For almost any Azure service. It doesn’t cover products from other companies in the Marketplace.' },
      { q: 'Does unused credit carry over?', a: 'No. What’s left of the $200 is lost after 30 days. Visual Studio credit is set again each month.' },
      { q: 'Do I need credits to pass AZ-900?', a: 'No. AZ-900 tests ideas, not admin work. Free lessons and simulated labs are enough to practice what it covers.' },
    ],
    sources: [SERVICES, ['Azure spending limit', 'https://learn.microsoft.com/en-us/azure/cost-management-billing/manage/spending-limit'], ['Check your credit balance', 'https://learn.microsoft.com/en-us/azure/cost-management-billing/benefits/credits/mca-check-azure-credits-balance'], ['Reactivate a subscription', 'https://learn.microsoft.com/en-us/azure/cost-management-billing/manage/subscription-disabled'], STUDENT, ['Microsoft for Startups FAQ', 'https://learn.microsoft.com/en-us/startups/microsoft-for-startups/mfs-faqs'], ['Visual Studio credits', 'https://learn.microsoft.com/en-us/visualstudio/subscriptions/vs-azure-eligibility'], CARD],
  },
  {
    path: '/azure-exam-vouchers/',
    updated: '2027-01-02',
    eyebrow: 'Exam cost', crumb: 'Azure exam vouchers',
    title: 'Azure Exam Vouchers in India: Free and Discount Offers',
    description: 'Is there a free AZ-900 voucher? See which Azure exam discounts are real in January 2027, what applies in India, and how to avoid voucher scams.',
    h1: 'Azure exam vouchers in India: what’s real and what isn’t',
    answer: 'There’s no permanent free voucher for Azure exams. Microsoft gives vouchers or discounts through some events and challenges, each with its own rules and end date. The student discount doesn’t apply in India. Look at the offers on Microsoft’s own pages, ask your employer or college, and be ready to pay the normal fee.',
    card: 'No permanent free voucher exists. Which discounts are real, and which don’t apply in India.',
    table: { h: 'Exam discounts, checked on 2 January 2027', head: ['Offer', 'What it gives', 'Does it work in India?'], rows: [
      ['Microsoft events and challenges', 'Sometimes a free or cheaper exam', 'It depends on each event’s terms'],
      ['Virtual Training Days', '50% off selected exams in past events', 'We found no open AZ-900 date. Check the events page'],
      ['Student discount', 'A lower price for verified students', 'No. Microsoft excludes India and China'],
      ['Exam Replay', 'One exam and one retake, paid together', 'Check the price and terms before you pay'],
      ['Your employer or college', 'They may pay, or have vouchers', 'Yes, if yours takes part. Ask HR or the training office'],
    ] },
    sections: [
      { h: 'Can I still get 50% off AZ-900 from a Virtual Training Day?', p: ['Don’t count on it. Many older posts and videos describe this offer. In December 2026 a learner from India asked about it on Microsoft’s forum. A long-time contributor answered that AZ-900 dates no longer seem to be scheduled. Microsoft hasn’t announced that the program has ended, and it hasn’t announced new dates.', 'If a date does appear, read the event page. It should name the exam, the discount and the last day to use it.'] },
      { h: 'How do I use a discount when I have one?', steps: [
        ['Use one email address', 'Register for the event and sign in to Microsoft Learn with the same email. An event discount is linked to that email.'],
        ['Wait a few working days', 'Learners say a Training Day discount takes about five working days to appear. Attend every part of the event.'],
        ['Start from the exam page', 'On Microsoft Learn, open the exam, choose India and select <strong>Schedule exam</strong>.'],
        ['Look before you pay', 'An event discount shows at checkout by itself. A voucher code goes into <strong>Add Voucher or Promo Code</strong> on the payment page. If the price is still full, stop and contact support.'],
      ] },
      { h: 'How much does an Azure exam cost in India?', p: ['The price depends on the exam, and Microsoft can change it. Posts we found put AZ-900 at about ₹3,700 before tax, but that isn’t an official figure. For today’s price, open the exam on Microsoft Learn and choose India.'] },
      { h: 'How do I spot a fake voucher?', p: ['Be careful if someone sells a “100% voucher” on Telegram, WhatsApp or a marketplace, asks for your Microsoft password, or offers to sit the exam for you. Microsoft’s event vouchers usually can’t be sold or passed on. A bought code can be cancelled, and cheating can get you banned from Microsoft exams.'] },
      { h: 'What’s the cheapest way to get certified?', p: ['Pass the first time, because a retake normally costs the full fee again. Study free, take a full <a href="/az-900/mock-exam/">mock exam</a>, and book when you score 80% or more twice. The <a href="/az-900/exam-day/">exam day guide</a> covers booking, ID and the retake rules.'] },
    ],
    cta: { h: 'Get ready before you pay', p: 'The course, the labs and the mock exams are free. Spend money only on the real exam.', links: [['Take a free AZ-900 mock exam', '/az-900/mock-exam/'], ['Start the free AZ-900 course', '/az-900/']] },
    faq: [
      { q: 'How can I get a free AZ-900 voucher in 2027?', a: 'We found no open offer that gives everyone one. Watch Microsoft’s events page and Microsoft Learn for challenges, and ask your college or employer.' },
      { q: 'Is there a student discount for Azure exams in India?', a: 'No. Microsoft’s student discount covers most countries, but its page names India and China as exceptions.' },
      { q: 'Does Azure for Students include a free exam?', a: 'No. Its $100 credit pays for Azure services. It doesn’t pay for an exam.' },
      { q: 'Does MSDEVBUILD give away vouchers?', a: 'No. We don’t sell or give away vouchers. If someone offers one in our name, don’t send them money.' },
      { q: 'If I fail, can I use my voucher again?', a: 'Normally not. One voucher covers one attempt. Exam Replay is different, because it includes one retake.' },
    ],
    sources: [['Microsoft exam offers', 'https://learn.microsoft.com/en-us/credentials/certifications/deals'], ['Student discounts', 'https://learn.microsoft.com/en-us/credentials/certifications/student-discounts'], ['Redeem a voucher or discount', 'https://learn.microsoft.com/en-us/credentials/support/redeem-discounts'], ['Exam retake policy', 'https://learn.microsoft.com/en-us/credentials/support/retake-policy'], ['Microsoft Q&A: Training Days and AZ-900', 'https://learn.microsoft.com/en-us/answers/questions/6107115/how-can-i-register-for-microsoft-azure-virtual-tra']],
  },
];
export const guide = (path: string) => GUIDES.find((g) => g.path === path)!;
