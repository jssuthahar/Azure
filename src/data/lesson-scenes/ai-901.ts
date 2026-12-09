import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AI-901: one scene per lesson (see az-900.ts for how they are shown). */
const AC = 'ai-901/ai-concepts/';
const FO = 'ai-901/foundry/';

export const AI901_SCENES: Record<string, SceneSpec> = {
  /* ------------------------------------------------------- AI concepts */
  [`${AC}what-is-ai`]: { template: 'flow', data: { steps: ['Examples', 'Learn patterns', 'Predict'], item: 'mango photos' }, caption: 'Machine learning learns from examples instead of hand-written rules.' },
  [`${AC}ai-workloads`]: { template: 'checklist', data: { title: 'AI workloads', items: ['Generate text and images', 'Understand text', 'Speech and vision', 'Agents that act'] }, caption: 'Common AI jobs: create, understand language, see, hear and act.' },
  [`${AC}choosing-an-ai-model`]: { template: 'compare', data: { a: { title: 'Large model (LLM)', note: 'Does a lot. Slower, costs more.' }, b: { title: 'Small model (SLM)', note: 'Fast and cheap for simple jobs.' }, pick: 'none' }, caption: 'Pick the smallest model that does the job well.' },
  [`${AC}computer-vision-and-image-generation`]: { template: 'compare', data: { a: { title: 'Computer vision', note: 'Looks at a picture and describes it.' }, b: { title: 'Image generation', note: 'Makes a new picture from words.' }, pick: 'none' }, caption: 'Vision understands images; image generation creates them.' },
  [`${AC}fairness-and-inclusiveness`]: { template: 'gate', data: { gate: 'Fairness check', good: 'Same rule for all', bad: 'Biased by postcode', target: 'Loan decision' }, caption: 'Check that the model treats similar people the same, whoever they are.' },
  [`${AC}generative-and-agentic-ai`]: { template: 'compare', data: { a: { title: 'Generative AI', note: 'Writes an answer when asked.' }, b: { title: 'AI agent', note: 'Plans and uses tools to finish a task.' }, pick: 'none' }, caption: 'Generative AI creates content; an agent also takes actions with tools.' },
  [`${AC}how-generative-ai-works`]: { template: 'belt', data: { items: ['Once', 'upon', 'a'], code: 'predict next token', var: 'token', out: '+ {x}' }, caption: 'A language model writes one token at a time, each time picking the likely next one.' },
  [`${AC}information-extraction`]: { template: 'flow', data: { steps: ['Messy document', 'Extract', 'Name, date, total'], item: 'receipt' }, caption: 'Information extraction pulls the few facts you need out of text, images or audio.' },
  [`${AC}model-deployment-and-parameters`]: { template: 'lever', data: { machine: 'Deployment: chat', from: 'temperature 0.2', to: 'temperature 0.9' }, caption: 'Deploy a model under a name, then tune parameters like temperature.' },
  [`${AC}reliability-safety-privacy-security`]: { template: 'gate', data: { gate: 'Prompt Shields', good: 'Normal question', bad: 'Jailbreak prompt', target: 'Model' }, caption: 'Guardrails block harmful and jailbreak prompts before they reach the model.' },
  [`${AC}responsible-ai-principles`]: { template: 'checklist', data: { title: 'Responsible AI', items: ['Fair and inclusive', 'Reliable and safe', 'Private and secure', 'Transparent, accountable'] }, caption: 'Six principles guide AI that people can trust.' },
  [`${AC}speech-recognition-and-synthesis`]: { template: 'compare', data: { a: { title: 'Speech to text', note: 'Listens and writes it down.' }, b: { title: 'Text to speech', note: 'Reads text aloud in a voice.' }, pick: 'both' }, caption: 'Recognition turns speech into text; synthesis turns text into speech.' },
  [`${AC}text-analysis`]: { template: 'router', data: { hub: 'Text analysis', targets: ['Key phrases', 'Entities', 'Sentiment'], tags: ['ideas', 'names', 'mood'] }, caption: 'One review, several highlighters: key ideas, names and places, and mood.' },
  [`${AC}transparency-and-accountability`]: { template: 'checklist', data: { title: 'Show your working', items: ['Explain how it decides', 'Name who is responsible', 'Let people appeal'] }, caption: 'Be open about how the AI works, and keep a person accountable for it.' },

  /* ---------------------------------------------------------- Foundry */
  [`${FO}what-is-microsoft-foundry`]: { template: 'stack', data: { title: 'Microsoft Foundry', layers: ['Projects (your work)', 'Foundry resource', 'Azure subscription'] }, caption: 'A Foundry resource holds projects, where you build with models and agents.' },
  [`${FO}deploy-and-chat-in-foundry`]: { template: 'flow', data: { steps: ['Pick a model', 'Deploy it', 'Chat in playground'], item: 'gpt-4.1' }, caption: 'Pick a model from the catalog, deploy it with a name, then chat with it.' },
  [`${FO}prompt-engineering`]: { template: 'stack', data: { title: 'What the model reads', layers: ['User prompt: the question', 'Examples (few-shot)', 'System prompt: the rules'] }, caption: 'The system prompt sets the rules; the user prompt asks the question.' },
  [`${FO}chat-app-with-foundry-sdk`]: { template: 'flow', data: { steps: ['Endpoint', 'Sign in (credential)', 'Send chat'], item: 'my app' }, caption: 'Your app needs the endpoint and a credential, then sends chat messages.' },
  [`${FO}build-an-agent-in-foundry`]: { template: 'checklist', data: { title: 'Build an agent', items: ['Pick a model', 'Write instructions', 'Add tools: file search', 'Test in playground'] }, caption: 'An agent is a model plus instructions plus tools, tested in the playground.' },
  [`${FO}agent-client-app`]: { template: 'flow', data: { steps: ['App sends message', 'Agent runs', 'Reply shown'], item: 'question' }, caption: 'Your app passes messages to the agent and shows its replies.' },
  [`${FO}image-generation`]: { template: 'flow', data: { steps: ['Prompt', 'Image model', 'New image'], item: 'blue rocket' }, caption: 'Describe the picture you want; the image model draws it.' },
  [`${FO}visual-prompts-multimodal`]: { template: 'flow', data: { steps: ['Photo + question', 'Multimodal model', 'Answer'], item: 'dog.jpg' }, caption: 'A multimodal model reads an image and your question together.' },
  [`${FO}vision-app`]: { template: 'flow', data: { steps: ['Encode image', 'Send with prompt', 'Read answer'], item: 'photo' }, caption: 'Send the image as a data URL with your question, then read the answer.' },
  [`${FO}spoken-prompts-multimodal`]: { template: 'flow', data: { steps: ['Voice clip', 'Audio-capable model', 'Answer'], item: 'question.wav' }, caption: 'An audio-capable model answers spoken questions directly.' },
  [`${FO}text-analysis-app`]: { template: 'flow', data: { steps: ['Review text', 'Language client', 'Sentiment + PII hidden'], item: 'review' }, caption: 'Azure Language finds sentiment, entities and PII in your text.' },
  [`${FO}azure-speech-app`]: { template: 'compare', data: { a: { title: 'Recognize', note: 'Microphone to text.' }, b: { title: 'Synthesize', note: 'Text to a spoken voice.' }, pick: 'both' }, caption: 'The Speech SDK listens and writes, or reads text aloud.' },
  [`${FO}content-understanding-documents`]: { template: 'flow', data: { steps: ['Form', 'Analyzer', 'name, score'], item: 'worksheet' }, caption: 'An analyzer finds the same fields on every form, however it is laid out.' },
  [`${FO}content-understanding-images`]: { template: 'flow', data: { steps: ['Image', 'Analyzer', 'colour: red'], item: 'car.jpg' }, caption: 'Ask set questions about every image and get the same fields back.' },
  [`${FO}content-understanding-audio-video`]: { template: 'flow', data: { steps: ['Recording', 'Analyzer', 'Chapters + speakers'], item: 'meeting.mp4' }, caption: 'Content Understanding splits audio and video into labelled segments.' },
  [`${FO}content-understanding-app`]: { template: 'flow', data: { steps: ['Start analyze', 'Poll the job', 'Read fields'], item: 'invoice.pdf' }, caption: 'Start the analysis, poll until it finishes, then read the fields.' },
};
