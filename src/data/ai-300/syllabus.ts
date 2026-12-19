/**
 * AI-300 syllabus: the single source of truth for navigation, the syllabus
 * page, the mock exam's domain weights and objective coverage.
 *
 * Source: "Study guide for Exam AI-300: Operationalizing Machine Learning and
 * Generative AI Solutions" (checked on Microsoft Learn 18 Dec 2026). The guide
 * gives no "skills measured as of" date; the certification page was last
 * updated 7 Oct 2026.
 * https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-300
 *
 * Earns Microsoft Certified: Machine Learning Operations Engineer Associate.
 * Candidates work with Azure Machine Learning, Microsoft Foundry, GitHub
 * Actions, MLflow, Bicep and the Azure CLI, in Python.
 *
 * Objective ids are ours (domain.group.bullet), numbered in the order the
 * study guide lists the bullets. A topic is published when
 * src/content/tutorials/ai-300/<module>/<slug>.mdx exists. Lesson slugs must
 * not repeat any other exam's slugs (labsForTopic looks up by slug).
 */
import type { ObjectiveGroup, SyllabusTopic, SyllabusModule, ExamFacts } from '../types';
export type { ObjectiveGroup, SyllabusTopic, SyllabusModule, ExamFacts };

/** The study guide gives no date, so this is the day we checked it. */
export const SKILLS_MEASURED_AS_OF = 'December 18, 2026';
export const SYLLABUS_VERIFIED_ON = '2026-12-18';
export const STUDY_GUIDE_URL = 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-300';
export const EXAM_FACTS: ExamFacts = { passingScore: 700, scoreScale: '1–1000', durationMinutes: 100, practiceAssessmentUrl: 'https://aka.ms/AI300-PA' };
// Microsoft doesn't publish AI-300's length; 100 minutes is the usual associate exam time.

const o = (id: string, text: string) => ({ id, text });

export const MODULES: SyllabusModule[] = [
  {
    slug: 'mlops-infrastructure', domain: 1, title: 'Design and implement an MLOps infrastructure', shortTitle: 'MLOps infrastructure', weight: '15–20%', weightMid: 17.5,
    summary: 'Set up an Azure Machine Learning workspace with its datastores, compute and access, manage data assets, environments, components and registries, then deploy it all as code with Bicep, the Azure CLI, GitHub Actions and Git behind a private network.',
    groups: [
      { title: 'Create and manage resources in a Machine Learning workspace', objectives: [
        o('1.1.1', 'Create and manage a workspace'),
        o('1.1.2', 'Create and manage datastores'),
        o('1.1.3', 'Create and manage compute targets'),
        o('1.1.4', 'Configure identity and access management for workspaces'),
      ] },
      { title: 'Create and manage assets in a Machine Learning workspace', objectives: [
        o('1.2.1', 'Create and manage data assets'),
        o('1.2.2', 'Create and manage environments'),
        o('1.2.3', 'Create and manage components'),
        o('1.2.4', 'Share assets across workspaces by using registries'),
      ] },
      { title: 'Implement IaC for Machine Learning', objectives: [
        o('1.3.1', 'Configure GitHub integration with Machine Learning to enable secure access'),
        o('1.3.2', 'Deploy Machine Learning workspaces and resources by using Bicep and Azure CLI'),
        o('1.3.3', 'Automate resource provisioning by using GitHub Actions workflows'),
        o('1.3.4', 'Restrict network access to Machine Learning workspaces'),
        o('1.3.5', 'Manage source control for machine learning projects by using Git'),
      ] },
    ],
    topics: [
      { slug: 'azure-ml-workspaces-and-datastores', title: 'Azure Machine Learning Workspaces and Datastores', objectives: ['1.1.1', '1.1.2'] },
      { slug: 'azure-ml-compute-targets', title: 'Compute Targets: Instances, Clusters, Serverless and Attached Compute', objectives: ['1.1.3'] },
      { slug: 'azure-ml-workspace-identity-and-access', title: 'Workspace Identity and Access: Managed Identities and RBAC', objectives: ['1.1.4'] },
      { slug: 'azure-ml-data-assets-and-environments', title: 'Data Assets and Environments in Azure Machine Learning', objectives: ['1.2.1', '1.2.2'] },
      { slug: 'azure-ml-components-and-registries', title: 'Components and Registries: Reuse and Share ML Assets', objectives: ['1.2.3', '1.2.4'] },
      { slug: 'deploy-azure-ml-with-bicep-and-cli', title: 'Deploy Azure Machine Learning with Bicep and the Azure CLI', objectives: ['1.3.2'] },
      { slug: 'azure-ml-github-actions-and-git', title: 'GitHub Actions, Git and Secure GitHub Access for ML Projects', objectives: ['1.3.1', '1.3.3', '1.3.5'] },
      { slug: 'azure-ml-network-isolation', title: 'Restrict Network Access to an Azure Machine Learning Workspace', objectives: ['1.3.4'] },
    ],
  },
  {
    slug: 'ml-model-lifecycle-and-operations', domain: 2, title: 'Implement machine learning model lifecycle and operations', shortTitle: 'Model lifecycle', weight: '25–30%', weightMid: 27.5,
    summary: 'Track experiments with MLflow, train with automated ML, notebooks, scripts, sweeps, distributed jobs and pipelines, register and evaluate models, deploy them to online and batch endpoints with safe rollout, then catch drift and trigger retraining.',
    groups: [
      { title: 'Orchestrate model training', objectives: [
        o('2.1.1', 'Configure experiment tracking with MLflow'),
        o('2.1.2', 'Use automated machine learning to explore optimal models'),
        o('2.1.3', 'Use notebooks for experimentation and exploration'),
        o('2.1.4', 'Automate hyperparameter tuning'),
        o('2.1.5', 'Run model training scripts'),
        o('2.1.6', 'Manage distributed training for large and deep learning models'),
        o('2.1.7', 'Implement training pipelines'),
        o('2.1.8', 'Compare model performance across jobs'),
      ] },
      { title: 'Implement model registration and versioning', objectives: [
        o('2.2.1', 'Package a feature retrieval specification with the model artifact'),
        o('2.2.2', 'Register an MLflow model'),
        o('2.2.3', 'Evaluate a model by using responsible AI principles'),
        o('2.2.4', 'Manage model lifecycle, including archiving models'),
      ] },
      { title: 'Deploy machine learning models for production environments', objectives: [
        o('2.3.1', 'Deploy models as real-time or batch endpoints with managed inference options'),
        o('2.3.2', 'Test and troubleshoot model endpoints'),
        o('2.3.3', 'Implement progressive rollout and safe rollback strategies'),
      ] },
      { title: 'Monitor and maintain machine learning models in production', objectives: [
        o('2.4.1', 'Detect and analyze data drift'),
        o('2.4.2', 'Monitor performance metrics of models deployed to production'),
        o('2.4.3', 'Configure retraining or alert triggers when thresholds are exceeded'),
      ] },
    ],
    topics: [
      { slug: 'mlflow-experiment-tracking-and-job-comparison', title: 'MLflow Experiment Tracking and Comparing Jobs', objectives: ['2.1.1', '2.1.8'] },
      { slug: 'notebooks-and-training-script-jobs', title: 'Notebooks for Exploration and Command Jobs for Training Scripts', objectives: ['2.1.3', '2.1.5'] },
      { slug: 'automated-ml-in-azure-ml', title: 'Automated ML: Let Azure Find the Best Model', objectives: ['2.1.2'] },
      { slug: 'hyperparameter-tuning-with-sweep-jobs', title: 'Hyperparameter Tuning with Sweep Jobs', objectives: ['2.1.4'] },
      { slug: 'distributed-training-for-deep-learning', title: 'Distributed Training for Large and Deep Learning Models', objectives: ['2.1.6'] },
      { slug: 'azure-ml-training-pipelines', title: 'Training Pipelines Built from Components', objectives: ['2.1.7'] },
      { slug: 'register-mlflow-models-with-feature-specs', title: 'Register MLflow Models with a Feature Retrieval Specification', objectives: ['2.2.1', '2.2.2'] },
      { slug: 'responsible-ai-dashboard-and-model-lifecycle', title: 'Responsible AI Evaluation and the Model Lifecycle', objectives: ['2.2.3', '2.2.4'] },
      { slug: 'managed-online-and-batch-endpoints', title: 'Managed Online Endpoints and Batch Endpoints', objectives: ['2.3.1'] },
      { slug: 'test-and-troubleshoot-ml-endpoints', title: 'Test and Troubleshoot Model Endpoints', objectives: ['2.3.2'] },
      { slug: 'safe-rollout-and-rollback-for-ml-endpoints', title: 'Safe Rollout: Blue/Green Traffic, Mirroring and Rollback', objectives: ['2.3.3'] },
      { slug: 'ml-data-drift-and-model-monitoring', title: 'Data Drift and Model Monitoring in Production', objectives: ['2.4.1', '2.4.2'] },
      { slug: 'retraining-triggers-and-alerts', title: 'Retraining Triggers and Alerts When Thresholds Are Crossed', objectives: ['2.4.3'] },
    ],
  },
  {
    slug: 'genaiops-infrastructure', domain: 3, title: 'Design and implement a GenAIOps infrastructure', shortTitle: 'GenAIOps infrastructure', weight: '20–25%', weightMid: 22.5,
    summary: 'Stand up Foundry resources and projects with managed identities, RBAC and private networking, deploy them with Bicep and the CLI, choose and deploy foundation models on serverless or managed compute with provisioned throughput, and keep prompts and their variants in Git.',
    groups: [
      { title: 'Implement Foundry environments and platform configuration', objectives: [
        o('3.1.1', 'Create and configure Foundry resources and project environments'),
        o('3.1.2', 'Configure identity and access management with managed identities and role-based access control (RBAC)'),
        o('3.1.3', 'Implement network security and private networking configurations'),
        o('3.1.4', 'Deploy infrastructure using Bicep templates and Azure CLI'),
      ] },
      { title: 'Deploy and manage foundation models for production workloads', objectives: [
        o('3.2.1', 'Deploy foundation models by using serverless API endpoints and managed compute options'),
        o('3.2.2', 'Select appropriate models for specific use cases'),
        o('3.2.3', 'Implement model versioning and production deployment strategies'),
        o('3.2.4', 'Configure provisioned throughput units for high-volume workloads'),
      ] },
      { title: 'Implement prompt versioning and management with source control', objectives: [
        o('3.3.1', 'Design and develop prompts'),
        o('3.3.2', 'Create prompt variants and compare performance across different prompts'),
        o('3.3.3', 'Implement version control for prompts by using Git repositories'),
      ] },
    ],
    topics: [
      { slug: 'foundry-resources-and-project-environments', title: 'Foundry Resources and Project Environments for Dev, Test and Prod', objectives: ['3.1.1'] },
      { slug: 'foundry-managed-identity-and-rbac', title: 'Foundry Identity and Access: Managed Identities and RBAC', objectives: ['3.1.2'] },
      { slug: 'foundry-private-networking', title: 'Foundry Network Security and Private Networking', objectives: ['3.1.3'] },
      { slug: 'deploy-foundry-with-bicep-and-cli', title: 'Deploy Foundry Infrastructure with Bicep and the Azure CLI', objectives: ['3.1.4'] },
      { slug: 'foundation-model-deployment-options', title: 'Choose and Deploy Foundation Models: Serverless API or Managed Compute', objectives: ['3.2.1', '3.2.2'] },
      { slug: 'foundation-model-versioning-and-ptu', title: 'Model Versions, Upgrade Policies and Provisioned Throughput Units', objectives: ['3.2.3', '3.2.4'] },
      { slug: 'prompt-design-and-variants', title: 'Design Prompts and Compare Prompt Variants', objectives: ['3.3.1', '3.3.2'] },
      { slug: 'prompt-version-control-with-git', title: 'Version Control for Prompts with Git', objectives: ['3.3.3'] },
    ],
  },
  {
    slug: 'genai-quality-and-observability', domain: 4, title: 'Implement generative AI quality assurance and observability', shortTitle: 'Quality and observability', weight: '10–15%', weightMid: 12.5,
    summary: 'Build test datasets, score groundedness, relevance, coherence and fluency, run risk and safety evaluations and automate them, then watch latency, throughput, tokens and cost, with tracing and logs for production troubleshooting.',
    groups: [
      { title: 'Configure evaluation and validation for generative AI applications and agents', objectives: [
        o('4.1.1', 'Create test datasets and data mapping for comprehensive model evaluation'),
        o('4.1.2', 'Implement AI quality metrics, including groundedness, relevance, coherence and fluency'),
        o('4.1.3', 'Configure risk and safety evaluations for harmful content detection'),
        o('4.1.4', 'Set up automated evaluation workflows by using built-in and custom evaluation metrics'),
      ] },
      { title: 'Implement observability for generative AI applications and agents', objectives: [
        o('4.2.1', 'Examine continuous monitoring in Foundry'),
        o('4.2.2', 'Monitor performance metrics, including latency, throughput and response times'),
        o('4.2.3', 'Track and optimize cost metrics, including token consumption and resource usage'),
        o('4.2.4', 'Configure detailed logging, tracing and debugging capabilities for production troubleshooting'),
      ] },
    ],
    topics: [
      { slug: 'genai-test-datasets-and-quality-metrics', title: 'Test Datasets and Quality Metrics: Groundedness, Relevance, Coherence, Fluency', objectives: ['4.1.1', '4.1.2'] },
      { slug: 'genai-risk-and-safety-evaluations', title: 'Risk and Safety Evaluations for Harmful Content', objectives: ['4.1.3'] },
      { slug: 'automated-genai-evaluation-workflows', title: 'Automated Evaluation Workflows with Built-in and Custom Evaluators', objectives: ['4.1.4'] },
      { slug: 'genai-continuous-monitoring-and-performance', title: 'Continuous Monitoring in Foundry: Latency, Throughput and Response Times', objectives: ['4.2.1', '4.2.2'] },
      { slug: 'genai-token-and-cost-tracking', title: 'Track and Cut Token Consumption and Cost', objectives: ['4.2.3'] },
      { slug: 'genai-logging-tracing-and-debugging', title: 'Logging, Tracing and Debugging Generative AI in Production', objectives: ['4.2.4'] },
    ],
  },
  {
    slug: 'optimize-genai-systems', domain: 5, title: 'Optimize generative AI systems and model performance', shortTitle: 'Optimize GenAI', weight: '10–15%', weightMid: 12.5,
    summary: 'Tune RAG retrieval with chunk sizes, similarity thresholds, embedding models and hybrid search, measure it with relevance metrics and A/B tests, then fine-tune models with advanced methods and synthetic data and take them from development to production.',
    groups: [
      { title: 'Optimize retrieval-augmented generation (RAG) performance and accuracy', objectives: [
        o('5.1.1', 'Optimize retrieval performance by tuning similarity thresholds, chunk sizes and retrieval strategies'),
        o('5.1.2', 'Select and fine-tune embedding models for domain-specific use cases and accuracy improvements'),
        o('5.1.3', 'Implement and optimize hybrid search approaches combining semantic and keyword-based retrieval'),
        o('5.1.4', 'Evaluate and improve RAG system performance by using relevance metrics and A/B testing frameworks'),
      ] },
      { title: 'Implement advanced fine-tuning and model customization', objectives: [
        o('5.2.1', 'Design and implement advanced fine-tuning methods'),
        o('5.2.2', 'Create and manage synthetic data for fine-tuning'),
        o('5.2.3', 'Monitor and optimize fine-tuned model performance'),
        o('5.2.4', 'Manage a fine-tuned model from development through production deployment'),
      ] },
    ],
    topics: [
      { slug: 'rag-chunking-thresholds-and-retrieval-tuning', title: 'Tune RAG Retrieval: Chunk Sizes, Similarity Thresholds and Strategies', objectives: ['5.1.1'] },
      { slug: 'embedding-model-selection-and-tuning', title: 'Choose and Fine-Tune Embedding Models for Your Domain', objectives: ['5.1.2'] },
      { slug: 'hybrid-search-for-rag-accuracy', title: 'Hybrid Search: Combine Keyword and Semantic Retrieval', objectives: ['5.1.3'] },
      { slug: 'rag-relevance-metrics-and-ab-testing', title: 'Measure RAG with Relevance Metrics and A/B Tests', objectives: ['5.1.4'] },
      { slug: 'advanced-fine-tuning-methods', title: 'Advanced Fine-Tuning: Supervised, Preference and Reinforcement Methods', objectives: ['5.2.1'] },
      { slug: 'synthetic-data-for-fine-tuning', title: 'Create and Manage Synthetic Data for Fine-Tuning', objectives: ['5.2.2'] },
      { slug: 'fine-tuned-model-monitoring-and-promotion', title: 'Monitor a Fine-Tuned Model and Promote It to Production', objectives: ['5.2.3', '5.2.4'] },
    ],
  },
];
