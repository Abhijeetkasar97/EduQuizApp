import { aiConfig } from '../config/aiConfig.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  generateSingleContent,
  generateChatResponse,
  generateQuizQuestions,
  verifyGeminiConnectivity,
} from '../services/geminiService.js';
import {
  fetchQuizApiQuestions,
  getFallbackQuestions,
} from '../services/quizApiService.js';

export async function handleGenerate(req, res, next) {
  try {
    const { prompt, systemInstruction } = req.body || {};

    if (typeof prompt !== 'string' || !prompt.trim()) {
      throw new AppError('Field "prompt" must be a non-empty string.', 400, 'VALIDATION_ERROR');
    }

    if (prompt.length > aiConfig.maxPromptLength) {
      throw new AppError(
        `Prompt exceeds maximum length of ${aiConfig.maxPromptLength} characters.`,
        400,
        'PROMPT_TOO_LONG'
      );
    }

    if (systemInstruction !== undefined && typeof systemInstruction !== 'string') {
      throw new AppError('Field "systemInstruction" must be a string.', 400, 'VALIDATION_ERROR');
    }

    const result = await generateSingleContent({
      prompt: prompt.trim(),
      systemInstruction: systemInstruction?.trim(),
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function handleChat(req, res, next) {
  try {
    const { messages } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      throw new AppError('Field "messages" must be a non-empty array.', 400, 'VALIDATION_ERROR');
    }

    const sanitized = messages
      .filter(
        (m) =>
          m &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .map((m) => ({
        role: m.role,
        text: m.text.trim(),
      }));

    if (sanitized.length === 0) {
      throw new AppError('At least one valid message is required.', 400, 'VALIDATION_ERROR');
    }

    const lastMessage = sanitized[sanitized.length - 1];
    if (lastMessage.role !== 'user') {
      throw new AppError('The final message in "messages" must be from the user.', 400, 'VALIDATION_ERROR');
    }

    if (lastMessage.text.length > aiConfig.maxMessageLength) {
      throw new AppError(
        `Message exceeds maximum length of ${aiConfig.maxMessageLength} characters.`,
        400,
        'MESSAGE_TOO_LONG'
      );
    }

    const result = await generateChatResponse({ messages: sanitized });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function handleQuiz(req, res, next) {
  try {
    const {
      category = 'Code',
      difficulty = 'easy',
      count = 10,
      preferAI = false,
    } = req.body || {};

    if (typeof category !== 'string' || !category.trim()) {
      throw new AppError('Field "category" must be a non-empty string.', 400, 'VALIDATION_ERROR');
    }

    const normalizedCategory = category.trim();
    const normalizedDifficulty = ['easy', 'medium', 'hard'].includes(String(difficulty).toLowerCase())
      ? String(difficulty).toLowerCase()
      : 'easy';

    const parsedCount = Number.isInteger(count) ? count : parseInt(count, 10);
    const safeCount =
      Number.isNaN(parsedCount) || parsedCount < 1
        ? 10
        : Math.min(parsedCount, aiConfig.maxQuizCount);

    const warnings = [];

    // 1. Try QuizAPI unless AI generation is explicitly preferred
    if (!preferAI && aiConfig.quizApiKey) {
      try {
        const quizApiResult = await fetchQuizApiQuestions({
          category: normalizedCategory,
          difficulty: normalizedDifficulty,
          count: safeCount,
        });
        return res.json({
          questions: quizApiResult.questions,
          source: quizApiResult.source,
          category: normalizedCategory,
          difficulty: normalizedDifficulty,
        });
      } catch (quizApiErr) {
        warnings.push(`QuizAPI: ${quizApiErr.message}`);
      }
    }

    // 2. Try Gemini AI quiz generation
    if (aiConfig.geminiApiKey) {
      try {
        const aiResult = await generateQuizQuestions({
          category: normalizedCategory,
          difficulty: normalizedDifficulty,
          count: safeCount,
        });
        return res.json({
          questions: aiResult.questions,
          source: aiResult.source,
          model: aiResult.model,
          category: normalizedCategory,
          difficulty: normalizedDifficulty,
          ...(warnings.length ? { warning: warnings.join(' | ') } : {}),
        });
      } catch (aiErr) {
        warnings.push(`Gemini AI: ${aiErr.message}`);
      }
    } else {
      warnings.push('Gemini AI: GEMINI_API_KEY is not configured.');
    }

    // 3. Built-in fallback question bank
    const fallbackResult = getFallbackQuestions({
      category: normalizedCategory,
      count: safeCount,
    });

    return res.json({
      questions: fallbackResult.questions,
      source: fallbackResult.source,
      category: normalizedCategory,
      difficulty: normalizedDifficulty,
      warning: warnings.join(' | '),
    });
  } catch (error) {
    next(error);
  }
}

export async function handleHealth(req, res, next) {
  try {
    const base = {
      status: 'ok',
      geminiConfigured: Boolean(aiConfig.geminiApiKey),
      quizApiConfigured: Boolean(aiConfig.quizApiKey),
      models: aiConfig.models,
    };

    if (req.query.checkGemini === 'true') {
      const connectivity = await verifyGeminiConnectivity();
      return res.json({ ...base, gemini: connectivity });
    }

    return res.json(base);
  } catch (error) {
    next(error);
  }
}
