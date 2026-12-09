/**
 * AI-500 syllabus: the single source of truth for navigation, the syllabus
 * page, the mock exam's domain weights and objective coverage.
 *
 * Source: "Study guide for Exam AI-500: Designing and Implementing Multi-Agent
 * AI Solutions" (checked on Microsoft Learn 9 Dec 2026). The guide gives no
 * "skills measured as of" date and the exam page lists no practice assessment
 * yet. https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-500
 *
 * Earns Microsoft Certified: Multi-Agent AI Solutions Expert, together with
 * AI-103 (the retired AI-102 does not count). Candidates build with Python,
 * Microsoft Foundry, Microsoft Agent Framework, MCP, A2A and LangGraph.
 *
 * Objective ids are ours (domain.group.bullet), numbered in the order the
 * study guide lists the bullets. A topic is published when
 * src/content/tutorials/ai-500/<module>/<slug>.mdx exists. Lesson slugs must
 * not repeat any other exam's slugs (labsForTopic looks up by slug).
 */
import type { ObjectiveGroup, SyllabusTopic, SyllabusModule, ExamFacts } from '../types';
export type { ObjectiveGroup, SyllabusTopic, SyllabusModule, ExamFacts };

/** The study guide gives no date, so this is the day we checked it. */
export const SKILLS_MEASURED_AS_OF = 'December 9, 2026';
export const SYLLABUS_VERIFIED_ON = '2026-12-09';
export const STUDY_GUIDE_URL = 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-500';
export const EXAM_FACTS: ExamFacts = { passingScore: 700, scoreScale: '1–1000', durationMinutes: 120, practiceAssessmentUrl: '' };
// Microsoft doesn't publish AI-500's length yet; 120 minutes is the usual expert exam time. No practice assessment exists yet ('' hides the link).

const o = (id: string, text: string) => ({ id, text });

export const MODULES: SyllabusModule[] = [
  {
    slug: 'architect-multi-agent-solutions', domain: 1, title: 'Architect multi-agent solutions', shortTitle: 'Architect', weight: '15–20%', weightMid: 17.5,
    summary: 'Break a goal into workflows, agents and tools, set each agent’s persona, scope and autonomy, choose protocols and memory tiers, then pick the integration, Zero Trust, state, compute, observability and developer components a production system needs.',
    groups: [
      { title: 'Design logical architecture for multi-agent solutions', objectives: [
        o('1.1.1', 'Decompose goals and objectives into workflows, agents and tools'),
        o('1.1.2', 'Design workflows, including agents, subagents, control loops and human-in-the-loop'),
        o('1.1.3', 'Specify agent personas, scopes, boundaries, autonomy levels and behavioral guidelines'),
        o('1.1.4', 'Specify tool scopes, permission boundaries and authentication methods'),
        o('1.1.5', 'Specify appropriate protocols for communication, including between multiple agents and between agents and other components'),
        o('1.1.6', 'Design controls and functionality to support human-AI experience (HAX) and to adhere to responsible AI principles'),
        o('1.1.7', 'Design short-term and long-term memory architectures, including context sharing'),
        o('1.1.8', 'Match task demands to model family capacities'),
      ] },
      { title: 'Specify technology components to include in a multi-agent solution', objectives: [
        o('1.2.1', 'Specify integration components to coordinate agent-to-agent communication, agent-to-tool interactions and agent-to-knowledge-source routing'),
        o('1.2.2', 'Specify components for Zero Trust multi-agent solutions, including per-agent identity scoping, lateral movement prevention and compliance control mapping'),
        o('1.2.3', 'Specify multi-tier state persistence components for session state, shared team state and long-term semantic memory with lifecycle and tenant-isolation policies'),
        o('1.2.4', 'Specify compute components that meet scalability, reliability, operational efficiency, security and cost requirements'),
        o('1.2.5', 'Specify observability components, including cross-service trace correlation, structured logging of agent reasoning paths and agent replay capture'),
        o('1.2.6', 'Specify monitoring components, including cross-agent coordination tracking, behavioral drift and quality regression detection, and automated remediation'),
        o('1.2.7', 'Specify developer tools and environment for the SDLC, including dev containers, Visual Studio Code extensions, CLI, dependency management and AI instructions'),
      ] },
    ],
    topics: [
      { slug: 'decompose-goals-into-agents-and-workflows', title: 'Decompose Goals into Workflows, Agents and Tools', objectives: ['1.1.1', '1.1.2'] },
      { slug: 'agent-personas-scopes-and-autonomy', title: 'Agent Personas, Scopes, Boundaries and Autonomy Levels', objectives: ['1.1.3'] },
      { slug: 'tool-permissions-and-agent-protocols', title: 'Tool Permissions and Agent Communication Protocols', objectives: ['1.1.4', '1.1.5'] },
      { slug: 'human-ai-experience-and-responsible-design', title: 'Human-AI Experience (HAX) and Responsible Multi-Agent Design', objectives: ['1.1.6'] },
      { slug: 'memory-architecture-and-model-fit', title: 'Memory Architecture and Matching Tasks to Model Families', objectives: ['1.1.7', '1.1.8'] },
      { slug: 'integration-and-zero-trust-components', title: 'Integration and Zero Trust Components for Multi-Agent Systems', objectives: ['1.2.1', '1.2.2'] },
      { slug: 'state-persistence-and-compute-components', title: 'State Persistence and Compute Components', objectives: ['1.2.3', '1.2.4'] },
      { slug: 'observability-and-monitoring-components', title: 'Observability and Monitoring Components', objectives: ['1.2.5', '1.2.6'] },
      { slug: 'agent-developer-environment-and-sdlc', title: 'Developer Environment and SDLC for Agent Teams', objectives: ['1.2.7'] },
    ],
  },
  {
    slug: 'develop-multi-agent-solutions', domain: 2, title: 'Develop multi-agent solutions in Azure', shortTitle: 'Develop', weight: '30–35%', weightMid: 32.5,
    summary: 'Write prompts that hold up across many agents, manage context and memory, build multi-agent RAG, give agents tools through function calling and MCP, then orchestrate them with patterns, approvals, caching, A2A, Agent Framework, LangGraph and middleware.',
    groups: [
      { title: 'Design and implement advanced prompt engineering strategies in multi-agent solutions', objectives: [
        o('2.1.1', 'Design and implement advanced prompt engineering techniques, including examples, dynamic context injection, defensive guidelines and prompt lifecycle management'),
        o('2.1.2', 'Design and implement context-aware multi-agent behaviors'),
        o('2.1.3', 'Design and implement a strategy for fine-tuning agents and models, including data and frequency'),
      ] },
      { title: 'Design and implement agent memory, context management and knowledge integration', objectives: [
        o('2.2.1', 'Design and implement context management in single agents and between agents, including context accumulation, retrieval, injection and compaction'),
        o('2.2.2', 'Design and implement single-agent and multi-agent memory strategies, including security, compliance, lifecycle, storage and session management'),
        o('2.2.3', 'Design and implement a multi-agent RAG architecture, including chunking, embedding quality and retrieval precision'),
        o('2.2.4', 'Design and implement knowledge integration for multi-agent consumption, including search, RAG, MCP-available sources and semantic search'),
      ] },
      { title: 'Build and integrate tool ecosystems', objectives: [
        o('2.3.1', 'Integrate external resources, including function calling, specified tool use and dynamic tool use'),
        o('2.3.2', 'Design and build MCP servers and clients, including Azure Functions, Azure Logic Apps and Azure API Management'),
        o('2.3.3', 'Design tool error-handling and fallback mechanisms'),
        o('2.3.4', 'Implement tool result validation and quality checks'),
      ] },
      { title: 'Implement multi-agent orchestration', objectives: [
        o('2.4.1', 'Implement multi-agent orchestration patterns, including hub-and-spoke, sequential, parallel, peer-to-peer and orchestrator-subagent'),
        o('2.4.2', 'Implement human-in-the-loop processes, including approval workflows, overrides and edge case handling'),
        o('2.4.3', 'Design and implement a caching strategy, including prompt caching, semantic caching and response caching'),
        o('2.4.4', 'Implement scaling and control of multi-agent spawning, batching and concurrent execution'),
        o('2.4.5', 'Integrate existing agents into a multi-agent solution securely by using Agent2Agent (A2A) and/or MCP'),
        o('2.4.6', 'Implement multi-agent orchestration frameworks, including Agent Framework, LangChain and LangGraph'),
        o('2.4.7', 'Implement advanced multi-agent capabilities by using Hugging Face Transformers'),
        o('2.4.8', 'Design middleware for reusable capabilities across the solution, including logging, authorization and exception handling'),
      ] },
    ],
    topics: [
      { slug: 'advanced-prompt-engineering-for-agents', title: 'Advanced Prompt Engineering for Agent Teams', objectives: ['2.1.1'] },
      { slug: 'context-aware-agents-and-fine-tuning', title: 'Context-Aware Agents and a Fine-Tuning Strategy', objectives: ['2.1.2', '2.1.3'] },
      { slug: 'context-management-and-compaction', title: 'Context Management: Accumulate, Retrieve, Inject and Compact', objectives: ['2.2.1'] },
      { slug: 'multi-agent-memory-strategies', title: 'Single-Agent and Multi-Agent Memory Strategies', objectives: ['2.2.2'] },
      { slug: 'multi-agent-rag-architecture', title: 'Multi-Agent RAG: Chunking, Embeddings and Retrieval Precision', objectives: ['2.2.3'] },
      { slug: 'knowledge-integration-for-agent-teams', title: 'Knowledge Integration for Agent Teams', objectives: ['2.2.4'] },
      { slug: 'function-calling-and-dynamic-tool-use', title: 'Function Calling, Specified Tools and Dynamic Tool Use', objectives: ['2.3.1'] },
      { slug: 'build-mcp-servers-and-clients', title: 'Build MCP Servers and Clients on Functions, Logic Apps and API Management', objectives: ['2.3.2'] },
      { slug: 'tool-errors-fallbacks-and-validation', title: 'Tool Error Handling, Fallbacks and Result Validation', objectives: ['2.3.3', '2.3.4'] },
      { slug: 'multi-agent-orchestration-patterns', title: 'Orchestration Patterns: Hub-and-Spoke, Sequential, Parallel, Peer-to-Peer', objectives: ['2.4.1'] },
      { slug: 'human-in-the-loop-approvals-and-overrides', title: 'Human-in-the-Loop: Approvals, Overrides and Edge Cases', objectives: ['2.4.2'] },
      { slug: 'prompt-semantic-and-response-caching', title: 'Prompt, Semantic and Response Caching', objectives: ['2.4.3'] },
      { slug: 'agent-spawning-batching-and-concurrency', title: 'Agent Spawning, Batching and Concurrent Execution', objectives: ['2.4.4'] },
      { slug: 'agent2agent-and-mcp-integration', title: 'Bring Existing Agents In with A2A and MCP', objectives: ['2.4.5'] },
      { slug: 'agent-framework-langchain-and-langgraph', title: 'Microsoft Agent Framework, LangChain and LangGraph', objectives: ['2.4.6'] },
      { slug: 'hugging-face-transformers-for-agents', title: 'Hugging Face Transformers in a Multi-Agent Solution', objectives: ['2.4.7'] },
      { slug: 'agent-middleware-logging-auth-and-errors', title: 'Middleware for Logging, Authorization and Exceptions', objectives: ['2.4.8'] },
    ],
  },
  {
    slug: 'evaluate-optimize-and-monitor', domain: 3, title: 'Evaluate, optimize, and monitor multi-agent solutions', shortTitle: 'Evaluate & Monitor', weight: '20–25%', weightMid: 22.5,
    summary: 'Set up human review and evaluations for memory, knowledge, tools and prompts, speed agents up, fix context window failures, build LLM-as-a-judge improvement loops, and trace, monitor and budget a multi-agent system in Foundry.',
    groups: [
      { title: 'Design and implement evaluation and validation strategies for multi-agent solutions', objectives: [
        o('3.1.1', 'Design and implement a human review process to evaluate solutions in Foundry'),
        o('3.1.2', 'Design and implement evaluations for memory, knowledge, tools and prompts'),
      ] },
      { title: 'Optimize prompt and model performance for multi-agent solutions', objectives: [
        o('3.2.1', 'Optimize task duration, including parallelism and rate limits'),
        o('3.2.2', 'Diagnose context window issues, including sliding-window amnesia, summary drift, vector-only recall and entity continuity issues'),
        o('3.2.3', 'Design and implement continuous improvement, including LLM-as-a-judge frameworks, synthetic data generation, semantic optimization loops and user feedback loops'),
      ] },
      { title: 'Design and implement observability and monitoring for multi-agent solutions', objectives: [
        o('3.3.1', 'Design a strategy for monitoring reliability, including agent health, workflow failures, trace correlation, drift detection, quality regression and remediation'),
        o('3.3.2', 'Design a strategy for monitoring solution and platform availability, performance, reliability and SLA adherence'),
        o('3.3.3', 'Design and implement a strategy for optimizing token usage, including token limits, loop controls and tool calls'),
        o('3.3.4', 'Design a strategy for monitoring and managing cost, including usage, quotas, allocations and chargebacks'),
        o('3.3.5', 'Implement tracing in Foundry, including tokens, prompts, correlation IDs, alerting and execution tracking'),
      ] },
    ],
    topics: [
      { slug: 'human-review-of-agents-in-foundry', title: 'Human Review of Agent Output in Foundry', objectives: ['3.1.1'] },
      { slug: 'evaluate-memory-knowledge-tools-and-prompts', title: 'Evaluate Memory, Knowledge, Tools and Prompts', objectives: ['3.1.2'] },
      { slug: 'task-duration-parallelism-and-rate-limits', title: 'Cut Task Duration: Parallelism and Rate Limits', objectives: ['3.2.1'] },
      { slug: 'diagnose-context-window-issues', title: 'Diagnose Context Window Issues: Amnesia, Drift and Recall', objectives: ['3.2.2'] },
      { slug: 'llm-as-a-judge-and-continuous-improvement', title: 'LLM-as-a-Judge, Synthetic Data and Feedback Loops', objectives: ['3.2.3'] },
      { slug: 'reliability-monitoring-drift-and-remediation', title: 'Reliability Monitoring: Agent Health, Drift and Remediation', objectives: ['3.3.1'] },
      { slug: 'availability-performance-and-sla-monitoring', title: 'Availability, Performance and SLA Monitoring', objectives: ['3.3.2'] },
      { slug: 'token-usage-limits-and-loop-controls', title: 'Token Usage: Limits, Loop Controls and Tool Calls', objectives: ['3.3.3'] },
      { slug: 'cost-quotas-allocations-and-chargebacks', title: 'Cost: Quotas, Allocations and Chargebacks', objectives: ['3.3.4'] },
      { slug: 'tracing-multi-agent-runs-in-foundry', title: 'Tracing Multi-Agent Runs in Foundry', objectives: ['3.3.5'] },
    ],
  },
  {
    slug: 'secure-govern-and-deploy', domain: 4, title: 'Secure, govern, and deploy multi-agent solutions', shortTitle: 'Secure & Deploy', weight: '20–25%', weightMid: 22.5,
    summary: 'Lock down identities, networks and secrets for every agent, choose the right authentication flow, red team early, layer guardrails over inputs, tool calls, tool responses and outputs, then release with DTAP, blue/green or canary through tested CI/CD.',
    groups: [
      { title: 'Design and implement security for multi-agent solutions', objectives: [
        o('4.1.1', 'Specify and implement resource access, including identity-based access, network boundaries, access control policies and RBAC'),
        o('4.1.2', 'Design and implement authentication flows, including user impersonation, on-behalf-of, API keys and OAuth 2.0'),
        o('4.1.3', 'Design secrets management and retrieval by using Azure Key Vault, including secrets, certificates, key rotation, role-based access to secrets and encryption'),
        o('4.1.4', 'Implement shift-left security principles, including the AI Red Teaming Agent in Foundry'),
      ] },
      { title: 'Design and implement guardrails for multi-agent solutions', objectives: [
        o('4.2.1', 'Design and implement a multi-intervention guardrail strategy covering user inputs, tool calls, tool responses and outputs'),
        o('4.2.2', 'Design and implement custom guardrails for domain-specific constraints'),
        o('4.2.3', 'Design guardrail testing and validation, including using synthetic data'),
      ] },
      { title: 'Deploy multi-agent solutions to Azure', objectives: [
        o('4.3.1', 'Choose a release methodology, including DTAP, blue/green and canary'),
        o('4.3.2', 'Design and implement multi-environment release strategies, including rollback strategies, release management and rollout'),
        o('4.3.3', 'Design and implement a strategy for testing, including unit tests, regression tests, integration tests and automated evaluations'),
        o('4.3.4', 'Specify CI/CD requirements for integration and release, including infrastructure-as-code deployments and testing'),
      ] },
    ],
    topics: [
      { slug: 'agent-identity-network-and-rbac', title: 'Agent Identity, Network Boundaries and RBAC', objectives: ['4.1.1'] },
      { slug: 'authentication-flows-obo-and-oauth', title: 'Authentication Flows: On-Behalf-Of, OAuth 2.0 and API Keys', objectives: ['4.1.2'] },
      { slug: 'key-vault-secrets-for-agents', title: 'Key Vault Secrets, Certificates and Rotation for Agents', objectives: ['4.1.3'] },
      { slug: 'shift-left-security-and-ai-red-teaming', title: 'Shift-Left Security and the AI Red Teaming Agent', objectives: ['4.1.4'] },
      { slug: 'multi-intervention-guardrails', title: 'Guardrails at Every Intervention Point', objectives: ['4.2.1'] },
      { slug: 'custom-guardrails-and-guardrail-testing', title: 'Custom Guardrails and Testing Them with Synthetic Data', objectives: ['4.2.2', '4.2.3'] },
      { slug: 'release-strategies-dtap-blue-green-canary', title: 'Release Strategies: DTAP, Blue/Green, Canary and Rollback', objectives: ['4.3.1', '4.3.2'] },
      { slug: 'testing-strategy-for-agent-systems', title: 'Testing Strategy: Unit, Regression, Integration and Evaluations', objectives: ['4.3.3'] },
      { slug: 'cicd-and-infrastructure-as-code-for-agents', title: 'CI/CD and Infrastructure as Code for Agent Systems', objectives: ['4.3.4'] },
    ],
  },
];
