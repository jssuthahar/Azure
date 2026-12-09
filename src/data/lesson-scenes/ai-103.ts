import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AI-103: one scene per lesson (see az-900.ts for how they are shown). */
const CV = 'ai-103/computer-vision/';
const GA = 'ai-103/generative-ai-and-agents/';
const IE = 'ai-103/information-extraction/';
const PM = 'ai-103/plan-and-manage/';
const TA = 'ai-103/text-analysis/';

export const AI103_SCENES: Record<string, SceneSpec> = {
  /* --------------------------------------------------- computer vision */
  [`${CV}content-understanding-for-images-and-video`]: { template: 'flow', data: { steps: ['Photo', 'Analyzer', 'Fields: damage, summary'], item: 'car.jpg' }, caption: 'An analyzer fills the same fields from every image or video, every time.' },
  [`${CV}image-generation-and-editing`]: { template: 'flow', data: { steps: ['Image + mask', 'Prompt: add a hat', 'Edited image'], item: 'photo' }, caption: 'Inpainting changes only the masked area; everything else stays the same.' },
  [`${CV}multimodal-image-understanding`]: { template: 'flow', data: { steps: ['Image + question', 'Multimodal model', 'Answer / alt text'], item: 'chart.png' }, caption: 'A multimodal model reads the picture and your question together.' },
  [`${CV}responsible-ai-for-visual-content`]: { template: 'gate', data: { gate: 'Prompt Shields', good: 'Normal photo', bad: 'Hidden instructions', target: 'Model' }, caption: 'Shields catch instructions hidden inside images before the model acts on them.' },
  [`${CV}video-generation-and-editing`]: { template: 'flow', data: { steps: ['Submit prompt', 'Job running', 'Download video'], item: 'job id' }, caption: 'Video generation is an async job: submit, poll with the job id, then download.' },

  /* ------------------------------------------- generative AI and agents */
  [`${GA}agents-with-retrieval-functions-and-memory`]: { template: 'router', data: { hub: 'Agent', targets: ['Function: track parcel', 'File search', 'Memory'], tags: ['Where is it?', 'Return policy?', 'My name?'] }, caption: 'An agent calls functions, searches files or uses memory, depending on the question.' },
  [`${GA}autonomous-workflows-with-approvals`]: { template: 'gate', data: { gate: 'Approval required', good: 'Read prices', bad: 'Refund $500', target: 'Done' }, caption: 'Safe actions run freely; risky ones wait for a person to approve.' },
  [`${GA}deploy-and-consume-models`]: { template: 'flow', data: { steps: ['Deploy model', 'Get endpoint', 'Call from app'], item: 'gpt-4.1-mini' }, caption: 'Deploy a model in Foundry, then call its endpoint from your app.' },
  [`${GA}design-agents-roles-goals-and-tools`]: { template: 'checklist', data: { title: 'Agent job card', items: ['Role: parcel helper', 'Goal: find the parcel', 'Tools: track_parcel()'] }, caption: 'An agent is a model with a role, a goal, instructions and tools.' },
  [`${GA}evaluate-models-and-apps`]: { template: 'checklist', data: { title: 'Grade each answer', items: ['Grounded in sources?', 'Relevant to question?', 'Safe?'] }, caption: 'Evaluators score answers for groundedness, relevance and safety.' },
  [`${GA}foundry-sdks-and-connectors`]: { template: 'flow', data: { steps: ['Project endpoint', 'AIProjectClient', 'Models, agents, data'], item: 'your app' }, caption: 'One SDK client and the project endpoint give your app every Foundry service.' },
  [`${GA}monitor-and-evaluate-agents`]: { template: 'checklist', data: { title: 'Did the agent…', items: ['Understand the intent?', 'Call the right tool?', 'Finish the task?'] }, caption: 'Score intent, tool calls and task completion to see where an agent goes wrong.' },
  [`${GA}multi-agent-orchestration`]: { template: 'flow', data: { steps: ['Draft agent', 'Review agent', 'Final agent'], item: 'report' }, caption: 'Sequential orchestration passes the work down a line of specialist agents.' },
  [`${GA}orchestrate-multiple-models`]: { template: 'router', data: { hub: 'Model router', targets: ['Rules', 'Small model', 'Reasoning model'], tags: ['Opening hours?', 'Summarise', 'Plan a trip'] }, caption: 'Easy questions go to rules or a small model; hard ones to a reasoning model.' },
  [`${GA}prompt-engineering-and-parameters`]: { template: 'lever', data: { machine: 'Temperature', from: '0.0: same every time', to: '1.0: more creative' }, caption: 'Low temperature for exact answers, higher for creative ones.' },
  [`${GA}rag-in-an-application`]: { template: 'flow', data: { steps: ['Question', 'Retrieve chunks', 'Answer with sources'], item: 'refund?' }, caption: 'RAG looks up the right passages first, then answers from them.' },
  [`${GA}tracing-and-token-analytics`]: { template: 'flow', data: { steps: ['Agent run', 'Model: 0.6 s', 'Tool: 1.2 s'], item: 'trace' }, caption: 'A trace shows every step with its time and tokens, so you see what is slow.' },
  [`${GA}workflows-and-tool-augmented-flows`]: { template: 'flow', data: { steps: ['Classify', 'Extract', 'Call tool', 'Reply'], item: 'email' }, caption: 'A workflow splits a job into fixed steps, each doing one thing.' },

  /* ------------------------------------------- information extraction */
  [`${IE}connect-retrieval-to-agents`]: { template: 'flow', data: { steps: ['Question', 'Knowledge base', 'Agent answers'], item: 'question' }, caption: 'Give the agent a knowledge base so it answers from your data, not from memory.' },
  [`${IE}content-understanding-document-extraction`]: { template: 'flow', data: { steps: ['Invoice PDF', 'Analyzer', 'name, date, total'], item: 'invoice' }, caption: 'An analyzer turns a messy document into clean, named fields.' },
  [`${IE}ingest-and-index-content`]: { template: 'flow', data: { steps: ['Data source', 'Indexer + skills', 'Search index'], item: 'PDFs' }, caption: 'An indexer reads your files, chunks and enriches them, and fills the index.' },
  [`${IE}search-enrichment-skills`]: { template: 'flow', data: { steps: ['OCR', 'Key phrases', 'Custom skill'], item: 'scan.jpg' }, caption: 'Skills add text, phrases and your own fields to each document as it is indexed.' },
  [`${IE}semantic-hybrid-and-vector-search`]: { template: 'compare', data: { a: { title: 'Keyword', note: '"taxi" only finds "taxi".' }, b: { title: 'Vector', note: '"taxi" also finds "cab".' }, pick: 'both', verdict: 'Hybrid: both' }, caption: 'Hybrid search combines exact keywords with meaning-based vector matches.' },

  /* ------------------------------------------------- plan and manage */
  [`${PM}choose-models-and-foundry-tools`]: { template: 'compare', data: { a: { title: 'Reasoning model', note: 'Hard problems. Slower, costs more.' }, b: { title: 'Small model', note: 'Simple tasks. Fast and cheap.' }, pick: 'none' }, caption: 'Pick the model that fits the task: power for hard problems, speed for simple ones.' },
  [`${PM}configure-model-and-agent-deployments`]: { template: 'lever', data: { machine: 'Deployment: chat', from: 'model v1', to: 'model v2' }, caption: 'Apps call the deployment name; you change the model version behind it.' },
  [`${PM}content-safety-filters-and-guardrails`]: { template: 'gate', data: { gate: 'Guardrail', good: 'Normal question', bad: 'Harmful request', target: 'Model' }, caption: 'Guardrails check prompts and responses and block harmful content.' },
  [`${PM}foundry-cicd-pipelines`]: { template: 'flow', data: { steps: ['Dev', 'Eval gate', 'Test', 'Prod'], item: 'agent v3' }, caption: 'Each change must pass an evaluation gate before it reaches production.' },
  [`${PM}foundry-infrastructure-and-deployment-options`]: { template: 'stack', data: { title: 'Foundry structure', layers: ['Projects (one per team)', 'Foundry resource', 'Subscription'] }, caption: 'A Foundry resource holds projects; each team works in its own project.' },
  [`${PM}govern-agent-behavior`]: { template: 'gate', data: { gate: 'Allowed tools only', good: 'lookup_order', bad: 'delete_account', target: 'Agent action' }, caption: 'Give agents only the tools their job needs, and approvals for risky ones.' },
  [`${PM}monitor-models-agents-and-search`]: { template: 'checklist', data: { title: 'Watch in production', items: ['Metrics: speed, errors', 'Logs: what happened', 'Quality drift'] }, caption: 'Monitor speed, errors and answer quality, and alert when they drift.' },
  [`${PM}quotas-rate-limits-and-cost`]: { template: 'gate', data: { gate: 'Quota: 50k TPM', good: 'Within quota', bad: 'Over: 429', target: 'Model' }, caption: 'Over the quota you get HTTP 429: wait for Retry-After, then try again.' },
  [`${PM}responsible-ai-evaluations-and-auditing`]: { template: 'checklist', data: { title: 'Before release', items: ['Safety evaluations', 'Red teaming', 'Audit trail'] }, caption: 'Test for harm, attack it on purpose, and keep a record of what was checked.' },
  [`${PM}retrieval-indexing-and-agent-memory`]: { template: 'compare', data: { a: { title: 'Search index', note: 'Shared knowledge for everyone.' }, b: { title: 'Agent memory', note: 'What this user said before.' }, pick: 'both' }, caption: 'Use an index for shared knowledge and memory for each user\'s own context.' },
  [`${PM}secure-foundry-identity-and-networking`]: { template: 'compare', data: { a: { title: 'API key', note: 'Anyone who copies it gets in.' }, b: { title: 'Managed identity', note: 'No secret to leak or rotate.' }, pick: 'b', verdict: 'Go keyless' }, caption: 'Managed identity and private networking keep keys and traffic off the internet.' },

  /* ------------------------------------------------------ text analysis */
  [`${TA}extract-entities-summaries-and-json`]: { template: 'flow', data: { steps: ['Text', 'Find entities', 'JSON fields'], item: 'email' }, caption: 'Pull names, dates and PII out of text and return them as clean JSON.' },
  [`${TA}sentiment-safety-and-sensitive-content`]: { template: 'router', data: { hub: 'Sentiment', targets: ['Positive', 'Neutral', 'Negative'], tags: ['Love it!', 'It arrived.', 'Broken again'] }, caption: 'Sentiment analysis labels each review as positive, neutral or negative.' },
  [`${TA}speech-to-text-and-text-to-speech`]: { template: 'flow', data: { steps: ['Speech to text', 'Model replies', 'Text to speech'], item: 'voice' }, caption: 'A voice agent listens, thinks, then speaks back.' },
  [`${TA}speech-translation-and-audio-reasoning`]: { template: 'router', data: { hub: 'Speech translation', targets: ['English', 'Tamil', 'French'] }, caption: 'One spoken sentence, translated into several languages at once.' },
  [`${TA}translate-text-with-foundry`]: { template: 'compare', data: { a: { title: 'Translator', note: 'Fast, cheap, many languages.' }, b: { title: 'Language model', note: 'Follows tone and context.' }, pick: 'none' }, caption: 'Translator for speed and scale; a language model when tone matters.' },
};
