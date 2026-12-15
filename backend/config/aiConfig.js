import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const VERIFIED_ACTIVE_MODELS = [
  'gemini-3-flash-preview',
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite-preview',
];

const configuredModel = process.env.GEMINI_MODEL?.trim();

export const aiConfig = {
  port: parseInt(process.env.PORT || '5000', 10),
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
  quizApiKey: process.env.QUIZ_API_KEY?.trim() || '',
  frontendOrigins: process.env.FRONTEND_ORIGIN
    ? process.env.FRONTEND_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
    : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173'],
  models: configuredModel
    ? [configuredModel, ...VERIFIED_ACTIVE_MODELS.filter((m) => m !== configuredModel)]
    : VERIFIED_ACTIVE_MODELS,
  requestTimeoutMs: parseInt(process.env.AI_TIMEOUT_MS || '25000', 10),
  maxPromptLength: 8000,
  maxMessageLength: 4000,
  maxChatHistory: 20,
  maxQuizCount: 20,
};

export const TUTOR_SYSTEM_INSTRUCTION = `You are EduQuiz AI, a friendly, knowledgeable educational tutor built into the EduQuiz learning platform.

Guidelines:
- Respond warmly and concisely to simple greetings (e.g., "Hi", "Hello", "Good morning") and invite the student to share what they are studying.
- Support topics including JavaScript, React, Node.js, Python, Linux administration, DevOps and CI/CD, Docker and Kubernetes, AWS/Azure/Google Cloud, Computer Networking, Databases/SQL, Data Structures & Algorithms, and general academic subjects.
- Give clear, accurate explanations with practical examples.
- Format code snippets using Markdown fenced code blocks with language tags.
- For debugging or error questions, explain the root cause and provide step-by-step troubleshooting.
- For quiz explanations, clearly state why the correct answer is right and why common distractors are wrong.
- Keep answers concise for simple questions and avoid unnecessary filler, while maintaining conversational context across turns.`;
