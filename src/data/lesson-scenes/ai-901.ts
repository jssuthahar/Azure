import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AI-901: one scene per lesson (see az-900.ts for how they are shown). */
const AC = 'ai-901/ai-concepts/';
const FO = 'ai-901/foundry/';

export const AI901_SCENES: Record<string, SceneSpec> = {
  /* ------------------------------------------------------- AI concepts */
  [`${AC}what-is-ai`]: { scene: 'ai901-a/ai901-learn-mangoes', caption: 'Machine learning learns from examples, then recognises new things on its own.' },
  [`${AC}ai-workloads`]: { scene: 'ai901-a/ai901-workload-helpers', caption: 'AI helpers that write, read mood, type speech, look at pictures, and get jobs done.' },
  [`${AC}choosing-an-ai-model`]: { scene: 'ai901-a/ai901-toolbox-models', caption: 'A big multi-tool for many jobs, a small screwdriver for one quick job.' },
  [`${AC}computer-vision-and-image-generation`]: { scene: 'ai901-a/ai901-vision-vs-gen', caption: 'Vision turns pictures into words; generation turns words into pictures.' },
  [`${AC}fairness-and-inclusiveness`]: { scene: 'ai901-a/ai901-fairness-rows', caption: 'Train on the whole class, not just the front row, so everyone is treated fairly.' },
  [`${AC}generative-and-agentic-ai`]: { scene: 'ai901-a/ai901-storyteller-backpack', caption: 'Generative AI creates; an agent also uses tools to get things done.' },
  [`${AC}how-generative-ai-works`]: { scene: 'ai901-a/ai901-next-word', caption: 'A language model writes one likely next token at a time.' },
  [`${AC}information-extraction`]: { scene: 'ai901-a/ai901-treasure-hunt', caption: 'Find just the facts you need in a messy document: name, date, total.' },
  [`${AC}model-deployment-and-parameters`]: { scene: 'ai901-a/ai901-deploy-knobs', caption: 'Deploy a model under a name, then tune its knobs: temperature and max tokens.' },
  [`${AC}reliability-safety-privacy-security`]: { scene: 'ai901-a/ai901-bus-driver', caption: 'Like a good bus driver: reliable, safe, private and secure.' },
  [`${AC}responsible-ai-principles`]: { scene: 'ai901-a/ai901-robot-referee', caption: 'Six principles for AI people can trust.' },
  [`${AC}speech-recognition-and-synthesis`]: { scene: 'ai901-a/ai901-typist-reader', caption: 'Recognition types what you say; synthesis reads text aloud.' },
  [`${AC}text-analysis`]: { scene: 'ai901-a/ai901-highlighters', caption: 'Highlighters for key phrases and entities, plus a face for the mood.' },
  [`${AC}transparency-and-accountability`]: { scene: 'ai901-a/ai901-show-working', caption: 'Show how the decision was made, and name the person who owns it.' },

  /* ---------------------------------------------------------- Foundry */
  [`${FO}what-is-microsoft-foundry`]: { scene: 'ai901-b/ai901-foundry-school', caption: 'One Foundry resource like a school building; each project is a classroom where a team builds.' },
  [`${FO}deploy-and-chat-in-foundry`]: { scene: 'ai901-b/ai901-deploy-buddy', caption: 'Pick a model from the catalog, deploy it under a name, and chat with it in the playground.' },
  [`${FO}prompt-engineering`]: { scene: 'ai901-b/ai901-sweetshop-prompt', caption: 'The system prompt is the owner\'s rules; the user prompt is the customer\'s question.' },
  [`${FO}chat-app-with-foundry-sdk`]: { scene: 'ai901-b/ai901-sdk-call', caption: 'Endpoint, credential, then send the chat: like phoning a friend.' },
  [`${FO}build-an-agent-in-foundry`]: { scene: 'ai901-b/ai901-agent-backpack', caption: 'Model for a brain, instructions on its arm, tools in its backpack, then test it.' },
  [`${FO}agent-client-app`]: { scene: 'ai901-b/ai901-agent-window', caption: 'Your app is the window: pass the message in, get the agent\'s answer back.' },
  [`${FO}image-generation`]: { scene: 'ai901-b/ai901-draw-rocket', caption: 'Describe the picture you want and the image model draws it.' },
  [`${FO}visual-prompts-multimodal`]: { scene: 'ai901-b/ai901-photo-envelope', caption: 'Put a photo in the envelope with your question; a multimodal model answers about it.' },
  [`${FO}vision-app`]: { scene: 'ai901-b/ai901-pen-pal', caption: 'Encode the image as a data URL, send it with the question, read the reply.' },
  [`${FO}spoken-prompts-multimodal`]: { scene: 'ai901-b/ai901-spoken-direct', caption: 'An audio-capable model hears the question directly instead of three separate hops.' },
  [`${FO}text-analysis-app`]: { scene: 'ai901-b/ai901-text-app', caption: 'Azure Language finds the mood and entities, and redacts personal data.' },
  [`${FO}azure-speech-app`]: { scene: 'ai901-b/ai901-speech-tricks', caption: 'Azure Speech listens and writes, or reads text aloud.' },
  [`${FO}content-understanding-documents`]: { scene: 'ai901-b/ai901-cu-worksheets', caption: 'Wherever the boxes are on each form, the analyzer finds the same fields.' },
  [`${FO}content-understanding-images`]: { scene: 'ai901-b/ai901-cu-image-quiz', caption: 'Ask the same set questions of every image and get the same fields back.' },
  [`${FO}content-understanding-audio-video`]: { scene: 'ai901-b/ai901-cu-school-play', caption: 'Recordings become chapters with speakers and times.' },
  [`${FO}content-understanding-app`]: { scene: 'ai901-b/ai901-cu-token', caption: 'Start the analysis, keep the operation id, poll until done, then read the fields.' },
};
