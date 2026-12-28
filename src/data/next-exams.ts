/**
 * Nimbus Coach: what to study after each exam. Only live exams are offered
 * (coach.json filters the list), so a planned exam here simply stays hidden
 * until its course goes live. Order matters: the first entry is the suggestion
 * most learners take. Keep each `why` to one short line.
 */
export interface NextExam { slug: string; why: string }

export const NEXT_EXAMS: Record<string, NextExam[]> = {
  'az-900': [
    { slug: 'az-104', why: 'Run Azure day to day: users, networks, storage and VMs.' },
    { slug: 'ai-901', why: 'Learn how AI works on Azure before you build with it.' },
    { slug: 'ai-200', why: 'Build the apps and backends that run on Azure.' },
  ],
  'ai-901': [
    { slug: 'ai-103', why: 'Build real AI apps and agents with Microsoft Foundry.' },
    { slug: 'az-900', why: 'Fill in the cloud basics that every Azure role expects.' },
    { slug: 'gh-300', why: 'Get faster at coding with GitHub Copilot.' },
  ],
  'ai-200': [
    { slug: 'ai-103', why: 'Put AI features on top of the backends you can now build.' },
    { slug: 'az-104', why: 'Learn to run and secure what you deploy.' },
    { slug: 'gh-300', why: 'Ship code faster with GitHub Copilot.' },
  ],
  'az-104': [
    { slug: 'ai-200', why: 'Move from running Azure to building on it.' },
    { slug: 'ai-103', why: 'Add AI apps and agents to the platform you manage.' },
    { slug: 'sc-500', why: 'Secure the identities, networks and workloads you run.' },
    { slug: 'az-305', why: 'Go expert: design the solutions you now know how to run.' },
  ],
  'ai-103': [
    { slug: 'ai-500', why: 'Go expert: design and run whole teams of agents.' },
    { slug: 'ai-200', why: 'Build the cloud backend your agents run on.' },
    { slug: 'ai-300', why: 'Run models and GenAI apps in production: deploy, evaluate, monitor.' },
    { slug: 'gh-300', why: 'Use GitHub Copilot to build agents faster.' },
  ],
  'ai-500': [
    { slug: 'ai-300', why: 'Own evaluation, monitoring and fine-tuning in production.' },
    { slug: 'ai-200', why: 'Build the cloud backend your agent teams run on.' },
    { slug: 'gh-300', why: 'Use GitHub Copilot to build and review agents faster.' },
  ],
  'ai-300': [
    { slug: 'ai-500', why: 'Go expert: design and run whole teams of agents.' },
    { slug: 'ai-103', why: 'Build the AI apps and agents you now know how to run.' },
    { slug: 'gh-300', why: 'Automate more of your pipelines with GitHub Copilot.' },
  ],
  'sc-500': [
    { slug: 'ai-500', why: 'Design the agent systems you now know how to secure.' },
    { slug: 'ai-103', why: 'Build the AI apps and agents you can now protect.' },
    { slug: 'az-104', why: 'Deepen the day-to-day Azure admin skills behind security.' },
  ],
  'az-305': [
    { slug: 'sc-500', why: 'Go deeper on securing the designs you recommend.' },
    { slug: 'ai-103', why: 'Add AI apps and agents to your architecture skills.' },
    { slug: 'ai-200', why: 'Build the cloud apps you now know how to design.' },
  ],
  'gh-300': [
    { slug: 'ai-103', why: 'Go from using AI to building AI apps and agents.' },
    { slug: 'ai-200', why: 'Build and ship cloud apps on Azure.' },
  ],
};
