import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AI-103: one scene per lesson (see az-900.ts for how they are shown). */
const CV = 'ai-103/computer-vision/';
const GA = 'ai-103/generative-ai-and-agents/';
const IE = 'ai-103/information-extraction/';
const PM = 'ai-103/plan-and-manage/';
const TA = 'ai-103/text-analysis/';

export const AI103_SCENES: Record<string, SceneSpec> = {
  /* --------------------------------------------------- computer vision */
  [`${CV}content-understanding-for-images-and-video`]: { scene: 'ai103-a/ai103-cu-form', caption: 'The analyzer fills the same fields from every photo: what is damaged, and a one-line summary.' },
  [`${CV}image-generation-and-editing`]: { scene: 'ai103-a/ai103-inpaint-mask', caption: 'Only the masked area changes; everything else stays exactly the same.' },
  [`${CV}multimodal-image-understanding`]: { scene: 'ai103-a/ai103-multimodal-qa', caption: 'A multimodal model reads the picture and your question together, then answers.' },
  [`${CV}responsible-ai-for-visual-content`]: { scene: 'ai103-a/ai103-shield-parcel', caption: 'Prompt Shields catches instructions hidden inside images before the model acts on them.' },
  [`${CV}video-generation-and-editing`]: { scene: 'ai103-a/ai103-video-ticket', caption: 'Submit the job, keep the ticket, poll until it is ready, then download the video.' },

  /* ------------------------------------------- generative AI and agents */
  [`${GA}agents-with-retrieval-functions-and-memory`]: { scene: 'ai103-b/ai103-agent-gadgets', caption: 'The agent picks the right gadget: a function call, file search, or its memory of you.' },
  [`${GA}autonomous-workflows-with-approvals`]: { scene: 'ai103-b/ai103-approval-till', caption: 'Safe actions run freely; anything that moves money waits for a person to approve.' },
  [`${GA}deploy-and-consume-models`]: { scene: 'ai103-b/ai103-big-small-model', caption: 'Send easy jobs to a small, fast model and hard ones to a large model.' },
  [`${GA}design-agents-roles-goals-and-tools`]: { scene: 'ai103-b/ai103-agent-jobcard', caption: 'An agent is a model with a job card: role, goal, rules and tools.' },
  [`${GA}evaluate-models-and-apps`]: { scene: 'ai103-b/ai103-eval-report', caption: 'Check each answer: is it in the sources, does it answer the question, is it safe?' },
  [`${GA}foundry-sdks-and-connectors`]: { scene: 'ai103-b/ai103-sdk-door', caption: 'One SDK client, the project endpoint and a credential open the door to everything inside.' },
  [`${GA}monitor-and-evaluate-agents`]: { scene: 'ai103-b/ai103-agent-shoe', caption: 'Did the agent understand the request, use the right tool, and finish the job?' },
  [`${GA}multi-agent-orchestration`]: { scene: 'ai103-b/ai103-multi-agent', caption: 'Sequential passes the work along; concurrent has every agent work at once.' },
  [`${GA}orchestrate-multiple-models`]: { scene: 'ai103-b/ai103-model-router', caption: 'A router sends each question to rules, a small model or a reasoning model.' },
  [`${GA}prompt-engineering-and-parameters`]: { scene: 'ai103-b/ai103-temperature-dial', caption: 'Low temperature repeats the book; high temperature invents new twists.' },
  [`${GA}rag-in-an-application`]: { scene: 'ai103-b/ai103-rag-openbook', caption: 'Find the right page first, then answer from it and cite the page.' },
  [`${GA}tracing-and-token-analytics`]: { scene: 'ai103-b/ai103-trace-diary', caption: 'A trace times every step, so you can see exactly which one was slow.' },
  [`${GA}workflows-and-tool-augmented-flows`]: { scene: 'ai103-b/ai103-relay-workflow', caption: 'A workflow is a relay: each step does one job and passes the baton on.' },

  /* ------------------------------------------- information extraction */
  [`${IE}connect-retrieval-to-agents`]: { scene: 'ai103-c/ai103-agent-library', caption: 'Give the agent a library card: it looks things up before it answers, and cites the source.' },
  [`${IE}content-understanding-document-extraction`]: { scene: 'ai103-c/ai103-doc-extract', caption: 'A messy page becomes clean, named fields: vendor, date, total.' },
  [`${IE}ingest-and-index-content`]: { scene: 'ai103-c/ai103-chunk-index', caption: 'The indexer reads each document, cuts it into chunks and files them in the index.' },
  [`${IE}search-enrichment-skills`]: { scene: 'ai103-c/ai103-enrich-album', caption: 'Skills add captions from text, hide private details, and add your own fields.' },
  [`${IE}semantic-hybrid-and-vector-search`]: { scene: 'ai103-c/ai103-vector-cards', caption: 'Keywords match words, vectors match meaning; hybrid uses both and ranks the best.' },

  /* ------------------------------------------------- plan and manage */
  [`${PM}choose-models-and-foundry-tools`]: { scene: 'ai103-c/ai103-choose-helpers', caption: 'Pick the helper that fits: reasoning for hard puzzles, small for simple jobs, multimodal for pictures.' },
  [`${PM}configure-model-and-agent-deployments`]: { scene: 'ai103-c/ai103-deployment-sign', caption: 'Apps ask for the deployment name; you change the model version behind it.' },
  [`${PM}content-safety-filters-and-guardrails`]: { scene: 'ai103-c/ai103-guardrail-checkpoints', caption: 'Checkpoints on input, tool calls and output stop harmful requests and actions.' },
  [`${PM}foundry-cicd-pipelines`]: { scene: 'ai103-c/ai103-cicd-cake', caption: 'Only changes that pass the evaluation gate reach production.' },
  [`${PM}foundry-infrastructure-and-deployment-options`]: { scene: 'ai103-c/ai103-foundry-rooms', caption: 'One Foundry resource, one project per team.' },
  [`${PM}govern-agent-behavior`]: { scene: 'ai103-c/ai103-govern-toolbox', caption: 'Give an agent only the tools its job needs, with approvals for anything risky.' },
  [`${PM}monitor-models-agents-and-search`]: { scene: 'ai103-c/ai103-monitor-canteen', caption: 'Watch speed, logs and quality, and alert when quality drifts.' },
  [`${PM}quotas-rate-limits-and-cost`]: { scene: 'ai103-c/ai103-quota-slide', caption: 'Over the quota you get 429: wait for Retry-After, then try again.' },
  [`${PM}responsible-ai-evaluations-and-auditing`]: { scene: 'ai103-c/ai103-safety-driving-test', caption: 'Mark each safety skill, try to break it on purpose, and keep the record.' },
  [`${PM}retrieval-indexing-and-agent-memory`]: { scene: 'ai103-c/ai103-library-notebook', caption: 'An index for shared knowledge; memory for what each user told you.' },
  [`${PM}secure-foundry-identity-and-networking`]: { scene: 'ai103-c/ai103-keyless-guard', caption: 'A managed identity has no key to steal; private networking keeps the path private.' },

  /* ------------------------------------------------------ text analysis */
  [`${TA}extract-entities-summaries-and-json`]: { scene: 'ai103-a/ai103-entities-json', caption: 'Highlight the name, date and problem in the text and return them as clean JSON.' },
  [`${TA}sentiment-safety-and-sensitive-content`]: { scene: 'ai103-a/ai103-sentiment-faces', caption: 'Each review gets a label: positive, neutral or negative.' },
  [`${TA}speech-to-text-and-text-to-speech`]: { scene: 'ai103-a/ai103-voice-agent', caption: 'Ears (speech to text), brain (the model), voice (text to speech).' },
  [`${TA}speech-translation-and-audio-reasoning`]: { scene: 'ai103-a/ai103-speech-translate', caption: 'One spoken sentence, written in several languages at once.' },
  [`${TA}translate-text-with-foundry`]: { scene: 'ai103-a/ai103-translator-vs-llm', caption: 'Translator for speed and scale; a language model when tone and context matter.' },
};
