/**
 * AI-300 course details copy: the "understand before you start" page at /ai-300/.
 * Exam facts come from syllabus.ts; this file holds the course's own promise.
 */
import type { CourseInfo } from '../types';

export const COURSE: CourseInfo = {
  title: 'Microsoft AI-300: Machine Learning Operations Engineer Associate',
  subtitle: 'Run machine learning and generative AI in production on Azure: Azure Machine Learning, Microsoft Foundry, MLflow, GitHub Actions and Bicep. No Azure account needed.',
  intro: [
    'AI-300 (Operationalizing Machine Learning and Generative AI Solutions) is the exam for the people who keep models working after the notebook. Microsoft calls the job AI operations: MLOps for classic models in Azure Machine Learning, and GenAIOps for generative AI apps and agents in Microsoft Foundry. Pass it and you earn Microsoft Certified: Machine Learning Operations Engineer Associate.',
    'This course follows the official skills outline topic by topic. Every lesson starts with a 30-second answer, then lets you try the idea in a portal walkthrough, a 3D scene and a practice lab with a simulated Azure Machine Learning studio, Foundry and Cloud Shell. A quiz closes each lesson. It assumes you can read Python and have trained a model before.',
  ],
  audience: [
    { icon: '🛠️', title: 'MLOps and platform engineers', text: 'You build the pipelines, endpoints and monitoring that data scientists hand their models to.' },
    { icon: '🧪', title: 'Data scientists going to production', text: 'You train good models and want to own tracking, deployment, rollback and retraining too.' },
    { icon: '🤖', title: 'GenAI app teams', text: 'You ship Foundry apps or agents and need evaluations, tracing, cost control, RAG tuning and fine-tuning done properly.' },
    { icon: '⚙️', title: 'DevOps engineers moving into AI', text: 'You know GitHub Actions, Bicep and the CLI and want to apply them to models and prompts.' },
  ],
  outcomes: [
    'Set up an Azure Machine Learning workspace with datastores, compute targets, managed identities and RBAC',
    'Manage data assets, environments, components and registries, and share them across workspaces',
    'Deploy ML and Foundry infrastructure with Bicep, the Azure CLI and GitHub Actions, behind private networking',
    'Track experiments with MLflow, and train with automated ML, sweep jobs, distributed training and pipelines',
    'Register and version models, evaluate them with the responsible AI dashboard and archive old versions',
    'Deploy to managed online and batch endpoints, test them, roll out safely and roll back',
    'Detect data drift, monitor production models and trigger retraining when a threshold is crossed',
    'Deploy foundation models on serverless or managed compute, plan provisioned throughput and version prompts in Git',
    'Evaluate GenAI apps for quality and safety, and monitor latency, tokens and cost with tracing in Foundry',
    'Tune RAG with chunking, thresholds, embeddings and hybrid search, and fine-tune models with synthetic data',
  ],
  requirements: [
    'Python at a working level: pandas, scikit-learn or PyTorch, and reading SDK samples',
    'You have trained a model before and know what a training set, a metric and overfitting are',
    'Basic Git, YAML and command line. GitHub Actions or Bicep experience helps but isn’t required',
    'No Azure subscription or credit card: every lab runs in a simulator in your browser',
  ],
  roadmap: [
    { title: 'Week 1: MLOps infrastructure', text: 'Workspaces, datastores, compute targets, identity and access, data assets, environments, components and registries, then Bicep, CLI, GitHub Actions, Git and network isolation.' },
    { title: 'Week 2: Train', text: 'MLflow tracking, notebooks and command jobs, automated ML, sweep jobs, distributed training and training pipelines.' },
    { title: 'Week 3: Deploy and monitor', text: 'Register MLflow models, responsible AI evaluation, online and batch endpoints, testing, safe rollout and rollback, data drift and retraining triggers.' },
    { title: 'Week 4: GenAIOps infrastructure', text: 'Foundry resources and environments, managed identities, private networking, Bicep, model deployment options, versions and PTUs, prompt variants and prompts in Git.' },
    { title: 'Week 5: Quality, observability and optimization', text: 'Test datasets, quality and safety evaluations, automated evaluation, monitoring, tokens and cost, tracing, RAG tuning, hybrid search and fine-tuning with synthetic data.' },
    { title: 'Exam week: Mock exams and revision', text: 'Take full mock exams until you score 80% or more twice, read the cheat sheet and the exam day guide, then book.' },
  ],
  faq: [
    { q: 'Is AI-300 about classic ML or generative AI?', a: 'Both. About half the exam is MLOps with Azure Machine Learning (workspaces, training, endpoints, drift). The other half is GenAIOps with Microsoft Foundry (model deployment, prompts, evaluation, monitoring, RAG and fine-tuning).' },
    { q: 'Is this AI-300 course free?', a: 'Yes. Every lesson, simulation, lab, quiz, mock exam and the practice certificate is free. Signing in is optional and only syncs your progress.' },
    { q: 'Do I need another certification first?', a: 'No. AI-300 has no prerequisite certification. AI-103 or AI-901 helps with the Foundry half, but you can start here.' },
    { q: 'Do I need an Azure account?', a: 'No. The studio and portal walkthroughs, 3D scenes and Cloud Shell are simulations in your browser, so there is no bill and no sign-up.' },
    { q: 'Are these real AI-300 exam questions?', a: 'No. Every question here is original and written to practise the skills in the official outline. We never publish real, recalled or leaked exam questions.' },
    { q: 'Is the practice certificate a Microsoft certification?', a: 'No. It is an MSDEVBUILD practice certificate that shows you passed our mock exam. To become Microsoft certified you sit AI-300 with Microsoft.' },
  ],
  hubs: {
    compare: 'AI-300 comparisons: online vs batch endpoints, serverless API vs managed compute, standard vs provisioned throughput, AutoML vs sweep jobs, keyword vs hybrid search.',
    games: 'Learn AI-300 the fun way: sort compute targets, endpoint types and evaluators, Who Am I riddles and a daily challenge, with XP.',
    servicesTitle: 'MLOps and GenAIOps Services Reference',
    services: 'Every AI-300 service in 60 seconds: Azure Machine Learning, MLflow, managed endpoints, Microsoft Foundry, Azure AI Search, GitHub Actions, Bicep and more.',
    sandboxTitle: 'AI-300 Sandbox: Free MLOps and Foundry Simulator | MSDEVBUILD',
    whoAmI: 'Who Am I? AI-300 MLOps Service Game | MSDEVBUILD',
  },
  labs: {
    title: 'AI-300 Practice Labs: Free MLOps Simulator | MSDEVBUILD',
    description: 'Free AI-300 labs: create an ML workspace, track runs with MLflow, deploy and roll back endpoints, catch drift, evaluate and trace a Foundry app, tune RAG.',
    h1: 'AI-300 Practice Labs',
    intro: 'A safe, simulated Azure Machine Learning studio, Foundry and Cloud Shell in your browser. Create a workspace, run a sweep job, shift traffic between two deployments, catch data drift and score a GenAI app for groundedness.',
    shell: [
      ['az ml online-endpoint invoke -n churn-ep --request-file sample.json', '[0.82] · deployment blue · 41 ms'],
      ['az ml online-endpoint update -n churn-ep --traffic "blue=90 green=10"', 'traffic: blue 90% · green 10%'],
    ],
  },
};
