import { GoogleGenAI, Type } from '@google/genai';
import { aiConfig, TUTOR_SYSTEM_INSTRUCTION } from '../config/aiConfig.js';
import { AppError } from '../middleware/errorHandler.js';

const SINGLE_PROMPT_CACHE = new Map();
const CACHE_TTL_MS = 60 * 1000;

function getClient() {
  if (!aiConfig.geminiApiKey) {
    throw new AppError(
      'GEMINI_API_KEY is not configured on the backend server.',
      503,
      'GEMINI_KEY_MISSING',
      'Set GEMINI_API_KEY in backend/.env and restart the backend server.'
    );
  }
  return new GoogleGenAI({ apiKey: aiConfig.geminiApiKey });
}

export function classifyGeminiError(error, modelName = '') {
  const status = error?.status || error?.statusCode || error?.code;
  const rawMessage = error?.message || String(error || 'Unknown Gemini error');
  const lower = rawMessage.toLowerCase();

  if (
    error instanceof AppError &&
    ['GEMINI_KEY_MISSING', 'GEMINI_AUTH_ERROR', 'GEMINI_PERMISSION_DENIED'].includes(error.code)
  ) {
    return error;
  }

  if (error?.name === 'AbortError' || lower.includes('aborted') || lower.includes('timeout')) {
    return new AppError(
      'Gemini API request timed out. Please try again.',
      504,
      'GEMINI_TIMEOUT'
    );
  }

  if (
    status === 401 ||
    lower.includes('api key not valid') ||
    lower.includes('api_key_invalid') ||
    lower.includes('invalid api key')
  ) {
    return new AppError(
      'Invalid Gemini API key. Verify GEMINI_API_KEY in backend/.env.',
      401,
      'GEMINI_AUTH_ERROR',
      rawMessage
    );
  }

  if (
    status === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('permission denied') ||
    lower.includes('access_denied') ||
    lower.includes('api_key_service_blocked') ||
    lower.includes('has not been used in project')
  ) {
    return new AppError(
      'Gemini API access denied (403). Enable the Generative Language API on the Google Cloud project, check API key restrictions, or verify project billing/access.',
      403,
      'GEMINI_PERMISSION_DENIED',
      rawMessage
    );
  }

  if (
    status === 404 ||
    lower.includes('not found') ||
    lower.includes('is not supported for generatecontent')
  ) {
    return new AppError(
      `Gemini model "${modelName}" is unavailable or unsupported (404).`,
      404,
      'GEMINI_MODEL_NOT_FOUND',
      rawMessage
    );
  }

  if (status === 429 || lower.includes('quota') || lower.includes('resource_exhausted')) {
    return new AppError(
      'Gemini API rate limit or quota exceeded (429). Please wait and try again.',
      429,
      'GEMINI_QUOTA_EXCEEDED',
      rawMessage
    );
  }

  if (status === 503 || lower.includes('unavailable') || lower.includes('high demand')) {
    return new AppError(
      `Gemini model "${modelName}" is temporarily overloaded (503).`,
      503,
      'GEMINI_SERVICE_UNAVAILABLE',
      rawMessage
    );
  }

  return new AppError(
    `Gemini API error: ${rawMessage}`,
    typeof status === 'number' && status >= 400 ? status : 502,
    'GEMINI_UPSTREAM_ERROR',
    rawMessage
  );
}

async function withTimeout(fn) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), aiConfig.requestTimeoutMs);
  try {
    return await fn(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

async function runAcrossModels(executor) {
  const ai = getClient();
  let lastError = null;

  for (const modelName of aiConfig.models) {
    try {
      const result = await withTimeout((signal) => executor(ai, modelName, signal));
      return { result, model: modelName };
    } catch (error) {
      const classified = classifyGeminiError(error, modelName);
      lastError = classified;

      // Try next model when the model ID is unavailable (404), temporarily overloaded (503), or timed out.
      // Never retry invalid keys (401), permission denied (403), or quota (429) across models.
      if (
        classified.code !== 'GEMINI_MODEL_NOT_FOUND' &&
        classified.code !== 'GEMINI_SERVICE_UNAVAILABLE' &&
        classified.code !== 'GEMINI_TIMEOUT'
      ) {
        throw classified;
      }
    }
  }

  throw lastError || new AppError('No configured Gemini models succeeded.', 502, 'GEMINI_UNAVAILABLE');
}

export async function generateSingleContent({ prompt, systemInstruction }) {
  const cacheKey = `${systemInstruction || ''}::${prompt}`;
  const cached = SINGLE_PROMPT_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  const { result, model } = await runAcrossModels(async (ai, modelName, signal) => {
    return ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        ...(systemInstruction ? { systemInstruction } : {}),
        abortSignal: signal,
      },
    });
  });

  const text = result?.text?.trim();
  if (!text) {
    throw new AppError('Gemini returned an empty response.', 502, 'GEMINI_EMPTY_RESPONSE');
  }

  const data = { text, model };
  SINGLE_PROMPT_CACHE.set(cacheKey, { ts: Date.now(), data });
  if (SINGLE_PROMPT_CACHE.size > 100) {
    const oldestKey = SINGLE_PROMPT_CACHE.keys().next().value;
    SINGLE_PROMPT_CACHE.delete(oldestKey);
  }
  return data;
}

function buildChatHistory(messages) {
  const prior = messages.slice(0, -1).slice(-aiConfig.maxChatHistory);
  const firstUserIdx = prior.findIndex((m) => m.role === 'user');
  const sliced = firstUserIdx === -1 ? [] : prior.slice(firstUserIdx);

  const history = [];
  for (const msg of sliced) {
    const role = msg.role === 'user' ? 'user' : 'model';
    const text = msg.text.trim();
    if (!text) continue;

    if (history.length > 0 && history[history.length - 1].role === role) {
      history[history.length - 1].parts[0].text += `\n${text}`;
    } else {
      history.push({ role, parts: [{ text }] });
    }
  }

  if (history.length > 0 && history[history.length - 1].role === 'user') {
    history.pop();
  }

  return history;
}

export async function generateChatResponse({ messages }) {
  const latest = messages[messages.length - 1];
  const history = buildChatHistory(messages);

  const { result, model } = await runAcrossModels(async (ai, modelName, signal) => {
    const chat = ai.chats.create({
      model: modelName,
      history,
      config: {
        systemInstruction: TUTOR_SYSTEM_INSTRUCTION,
        abortSignal: signal,
      },
    });
    return chat.sendMessage({ message: latest.text.trim() });
  });

  const reply = result?.text?.trim();
  if (!reply) {
    throw new AppError('Gemini chat returned an empty reply.', 502, 'GEMINI_EMPTY_RESPONSE');
  }

  return { reply, model };
}

export function parseAndValidateQuizPayload(rawText, expectedCount) {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    const arrMatch = cleaned.match(/\[[\s\S]*\]/);
    const candidate = objMatch?.[0] || arrMatch?.[0];
    if (!candidate) {
      throw new AppError('AI returned malformed JSON for quiz questions.', 502, 'INVALID_AI_QUIZ_JSON');
    }
    parsed = JSON.parse(candidate);
  }

  const rawQuestions = Array.isArray(parsed) ? parsed : parsed?.questions;
  if (!Array.isArray(rawQuestions)) {
    throw new AppError('AI quiz response did not contain a questions array.', 502, 'INVALID_AI_QUIZ_FORMAT');
  }

  const seenQuestions = new Set();
  const validated = [];

  for (const item of rawQuestions) {
    const questionText = typeof item?.question === 'string' ? item.question.trim() : '';
    if (!questionText) continue;

    const normalizedKey = questionText.toLowerCase().replace(/\s+/g, ' ');
    if (seenQuestions.has(normalizedKey)) continue;

    const rawOptions = Array.isArray(item.options)
      ? item.options.map((o) => String(o ?? '').trim()).filter(Boolean)
      : [];

    // Ensure 4 distinct options
    const uniqueOptions = [];
    for (const opt of rawOptions) {
      if (!uniqueOptions.includes(opt)) {
        uniqueOptions.push(opt);
      }
    }
    if (uniqueOptions.length !== 4) continue;

    let correctIdx = Number.isInteger(item.correctAnswer)
      ? item.correctAnswer
      : parseInt(item.correctAnswer, 10);

    if (Number.isNaN(correctIdx) || correctIdx < 0 || correctIdx >= 4) {
      if (Array.isArray(item.correctAnswers) && item.correctAnswers.length > 0) {
        correctIdx = uniqueOptions.indexOf(String(item.correctAnswers[0]).trim());
      }
    }

    if (correctIdx < 0 || correctIdx >= 4) continue;

    const explanation =
      typeof item.explanation === 'string' && item.explanation.trim()
        ? item.explanation.trim()
        : `The correct answer is "${uniqueOptions[correctIdx]}".`;

    seenQuestions.add(normalizedKey);
    validated.push({
      question: questionText,
      options: uniqueOptions,
      correctAnswer: correctIdx,
      explanation,
    });

    if (validated.length >= expectedCount) break;
  }

  if (validated.length === 0) {
    throw new AppError('AI returned no valid 4-option quiz questions.', 502, 'INVALID_AI_QUIZ_QUESTIONS');
  }

  return validated;
}

export async function generateQuizQuestions({ category, difficulty = 'easy', count = 10 }) {
  const prompt = `Generate ${count} unique multiple-choice quiz questions for the category "${category}" at "${difficulty}" difficulty.
Requirements:
- Every question must directly match the category "${category}" and difficulty "${difficulty}".
- Every question must have exactly 4 distinct options.
- "correctAnswer" must be the 0-based index (0, 1, 2, or 3) of the single correct option in "options".
- Include a clear, concise 1-2 sentence "explanation" for each question.
- Do not repeat questions.`;

  const quizSchema = {
    type: Type.OBJECT,
    properties: {
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            correctAnswer: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
          },
          required: ['question', 'options', 'correctAnswer', 'explanation'],
        },
      },
    },
    required: ['questions'],
  };

  const { result, model } = await runAcrossModels(async (ai, modelName, signal) => {
    return ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: quizSchema,
        abortSignal: signal,
      },
    });
  });

  const text = result?.text?.trim();
  if (!text) {
    throw new AppError('Gemini returned an empty quiz payload.', 502, 'GEMINI_EMPTY_RESPONSE');
  }

  const questions = parseAndValidateQuizPayload(text, count);
  return { questions, model, source: 'gemini' };
}

export async function verifyGeminiConnectivity() {
  const ai = getClient();
  try {
    const pager = await withTimeout((signal) =>
      ai.models.list({ config: { pageSize: 10, abortSignal: signal } })
    );
    const availableModels = [];
    for await (const model of pager) {
      if (model?.name) {
        availableModels.push(model.name.replace(/^models\//, ''));
      }
      if (availableModels.length >= 15) break;
    }
    return {
      ok: true,
      availableModels,
      configuredModels: aiConfig.models,
    };
  } catch (error) {
    throw classifyGeminiError(error, aiConfig.models[0]);
  }
}
