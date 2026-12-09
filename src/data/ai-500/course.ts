/**
 * AI-500 course details copy: the "understand before you start" page at /ai-500/.
 * Exam facts come from syllabus.ts; this file holds the course's own promise.
 */
import type { CourseInfo } from '../types';

export const COURSE: CourseInfo = {
  title: 'Microsoft AI-500: Multi-Agent AI Solutions Expert',
  subtitle: 'Design, build, evaluate and secure production multi-agent systems on Azure with Microsoft Foundry, Agent Framework, MCP, A2A and LangGraph. No Azure account needed.',
  intro: [
    'AI-500 (Designing and Implementing Multi-Agent AI Solutions) is the expert exam for people who take agent teams from a whiteboard to production. Pass it and hold AI-103, and you earn Microsoft Certified: Multi-Agent AI Solutions Expert. The retired AI-102 doesn’t count as the prerequisite.',
    'This course follows the official skills outline topic by topic. Every lesson starts with a 30-second answer, then lets you try the idea in a Foundry portal walkthrough, a 3D scene and a practice lab with a simulated Foundry and Cloud Shell. A quiz closes each lesson. It assumes you already build single agents; if you don’t, start with our free AI-103 course.',
  ],
  audience: [
    { icon: '🧭', title: 'AI solution architects', text: 'You design agent systems and need to defend the choice of agents, tools, protocols, memory and compute in a review.' },
    { icon: '🤖', title: 'AI-103 developers', text: 'You already build Foundry agents in Python and want the expert badge for orchestrating many of them.' },
    { icon: '🛠️', title: 'Platform and MLOps engineers', text: 'You run agents in production and own tracing, evaluation, cost, security and releases.' },
    { icon: '🔗', title: 'Framework users', text: 'You know LangChain, LangGraph or Semantic Kernel and want to see how Agent Framework, MCP and A2A fit together on Azure.' },
  ],
  outcomes: [
    'Break a business goal into workflows, agents, subagents and tools, with the right autonomy and human-in-the-loop points',
    'Choose protocols (MCP, A2A), memory tiers, state stores, compute and Zero Trust controls for an agent team',
    'Write prompts that hold up across agents, manage and compact context, and build multi-agent RAG',
    'Build MCP servers and clients on Azure Functions, Logic Apps and API Management, with tool fallbacks and result checks',
    'Orchestrate agents with hub-and-spoke, sequential, parallel, peer-to-peer and orchestrator-subagent patterns in Agent Framework and LangGraph',
    'Add approvals, caching, concurrency limits and middleware for logging, authorization and errors',
    'Evaluate memory, knowledge, tools and prompts, diagnose context window failures and run LLM-as-a-judge improvement loops',
    'Trace, monitor and budget a multi-agent system in Foundry, with drift alerts, SLAs and chargebacks',
    'Secure agents with per-agent identities, on-behalf-of flows, Key Vault and red teaming, layer guardrails, and release with DTAP, blue/green or canary',
  ],
  requirements: [
    'Python at a confident level: async code, packages, virtual environments and reading framework samples',
    'Hands-on agent experience at about AI-103 level. Our AI-103 course covers it free',
    'Comfort with Azure compute, networking, storage and identity basics (AZ-104 or similar helps)',
    'No Azure subscription or credit card: every lab runs in a simulator in your browser',
  ],
  roadmap: [
    { title: 'Week 1: Architect', text: 'Decompose goals into agents and tools, personas and autonomy, protocols, HAX, memory tiers, model choice, then the integration, Zero Trust, state, compute and observability components.' },
    { title: 'Week 2: Prompts, context and knowledge', text: 'Advanced prompting, context-aware agents and fine-tuning strategy, context compaction, memory strategies, multi-agent RAG and knowledge integration.' },
    { title: 'Week 3: Tools and orchestration', text: 'Function calling, MCP servers and clients, tool fallbacks and validation, orchestration patterns, approvals, caching, spawning, A2A, Agent Framework and LangGraph, Hugging Face and middleware.' },
    { title: 'Week 4: Evaluate, optimize and monitor', text: 'Human review, evaluations, task duration, context window failures, LLM-as-a-judge loops, reliability and SLA monitoring, token and cost control, and tracing in Foundry.' },
    { title: 'Week 5: Secure, govern and deploy', text: 'Identity, networks and RBAC, authentication flows, Key Vault, red teaming, guardrails at every intervention point, release strategies, testing and CI/CD with infrastructure as code.' },
    { title: 'Exam week: Mock exams and revision', text: 'Take full mock exams until you score 80% or more twice, read the cheat sheet and the exam day guide, then book.' },
  ],
  faq: [
    { q: 'Do I need AI-103 before AI-500?', a: 'To earn the certification, yes: you need the AI-103 certification as well as a pass in AI-500, in either order. The retired AI-102 doesn’t count. You can sit AI-500 first if you like.' },
    { q: 'Is this AI-500 course free?', a: 'Yes. Every lesson, simulation, lab, quiz, mock exam and the practice certificate is free. Signing in is optional and only syncs your progress.' },
    { q: 'How is AI-500 different from AI-103?', a: 'AI-103 is about building one AI app or agent well. AI-500 is about many agents working together in production: architecture, protocols, orchestration, evaluation, monitoring, security and releases.' },
    { q: 'Do I need an Azure account?', a: 'No. The portal walkthroughs, 3D scenes and Cloud Shell are simulations in your browser, so there is no bill and no sign-up.' },
    { q: 'Are these real AI-500 exam questions?', a: 'No. Every question here is original and written to practise the skills in the official outline. We never publish real, recalled or leaked exam questions.' },
    { q: 'Is the practice certificate a Microsoft certification?', a: 'No. It is an MSDEVBUILD practice certificate that shows you passed our mock exam. To become Microsoft certified you sit AI-500 with Microsoft and hold AI-103.' },
  ],
  hubs: {
    compare: 'AI-500 comparisons: MCP vs A2A, sequential vs parallel orchestration, prompt vs semantic caching, blue/green vs canary, on-behalf-of vs managed identity.',
    games: 'Learn AI-500 the fun way: sort orchestration patterns, guardrail points and release strategies, Who Am I riddles and a daily challenge, with XP.',
    servicesTitle: 'Multi-Agent AI Services Reference',
    services: 'Every AI-500 service in 60 seconds: Foundry Agent Service, Agent Framework, MCP on Functions and API Management, Key Vault, Application Insights and more.',
    sandboxTitle: 'AI-500 Sandbox: Free Multi-Agent Foundry Simulator | MSDEVBUILD',
    whoAmI: 'Who Am I? AI-500 Multi-Agent Service Game | MSDEVBUILD',
  },
  labs: {
    title: 'AI-500 Practice Labs: Free Multi-Agent Simulator | MSDEVBUILD',
    description: 'Free AI-500 hands-on labs: design agent teams, build MCP tools, orchestrate agents, trace and evaluate runs, and secure and release them in a simulated Foundry.',
    h1: 'AI-500 Practice Labs',
    intro: 'A safe, simulated Microsoft Foundry and Cloud Shell in your browser. Wire agents into a team, give them tools over MCP, watch a trace across every hop, block an injected instruction and ship a canary release.',
    shell: [
      ['python run_team.py --pattern sequential --task "refund order 1042"', 'triage → policy → refunds · 3 agents · 4.2 s'],
      ['python run_team.py --pattern parallel --task "refund order 1042"', 'triage → [policy | fraud] → refunds · 3 agents · 2.6 s'],
    ],
  },
};
