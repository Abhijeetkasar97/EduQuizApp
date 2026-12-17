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


function getQuestionKey(question) {
  return String(question?.question || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function isValidQuizQuestion(question) {
  return (
    question &&
    typeof question.question === "string" &&
    question.question.trim().length > 0 &&
    Array.isArray(question.options) &&
    question.options.length >= 2 &&
    Number.isInteger(question.correctAnswer) &&
    question.correctAnswer >= 0 &&
    question.correctAnswer < question.options.length
  );
}

export async function handleQuiz(req, res, next) {
  try {
    const {
      category = "Code",
      difficulty = "easy",
      count = 10,
      preferAI = false,
    } = req.body || {};

    if (typeof category !== "string" || !category.trim()) {
      throw new AppError(
        'Field "category" must be a non-empty string.',
        400,
        "VALIDATION_ERROR"
      );
    }

    if (typeof preferAI !== "boolean") {
      throw new AppError(
        'Field "preferAI" must be a boolean.',
        400,
        "VALIDATION_ERROR"
      );
    }

    const normalizedCategory = category.trim();
    const normalizedDifficulty = String(difficulty).toLowerCase();

    if (!["easy", "medium", "hard"].includes(normalizedDifficulty)) {
      throw new AppError(
        "Difficulty must be easy, medium, or hard.",
        400,
        "VALIDATION_ERROR"
      );
    }

    const parsedCount = Number.isInteger(count)
      ? count
      : parseInt(count, 10);

    const safeCount =
      Number.isNaN(parsedCount) || parsedCount < 1
        ? 10
        : Math.min(parsedCount, aiConfig.maxQuizCount);

    const questions = [];
    const seenQuestions = new Set();
    const sourceBreakdown = {
      quizapi: 0,
      gemini: 0,
      fallback: 0,
    };
    const warnings = [];

    // Add valid, unique questions without exceeding the requested count.
    const addQuestions = (items, source) => {
      if (!Array.isArray(items)) return;

      for (const item of items) {
        if (questions.length >= safeCount) break;
        if (!isValidQuizQuestion(item)) continue;

        const key = getQuestionKey(item);

        if (!key || seenQuestions.has(key)) continue;

        seenQuestions.add(key);
        questions.push(item);
        sourceBreakdown[source]++;
      }
    };

    // 1. Fetch QuizAPI questions unless AI is explicitly preferred.
    if (!preferAI && aiConfig.quizApiKey) {
      try {
        const quizApiResult = await fetchQuizApiQuestions({
          category: normalizedCategory,
          difficulty: normalizedDifficulty,
          count: safeCount,
        });

        addQuestions(quizApiResult.questions, "quizapi");

        console.log(
          `[QuizAPI] Added ${sourceBreakdown.quizapi}/${safeCount} questions.`
        );

        if (questions.length < safeCount) {
          warnings.push(
            `QuizAPI provided ${sourceBreakdown.quizapi} valid questions. Generating the remaining ${safeCount - questions.length}.`
          );
        }
      } catch (quizApiErr) {
        console.error("[QuizAPI Integration Error]", {
          message: quizApiErr.message,
          code: quizApiErr.code,
          status: quizApiErr.statusCode,
        });

        warnings.push(`QuizAPI: ${quizApiErr.message}`);
      }
    }
  let model;
    // 2. Ask Gemini only for the questions still missing.
    if (questions.length < safeCount && aiConfig.geminiApiKey) {
      const missingCount = safeCount - questions.length;

      try {
        const aiResult = await generateQuizQuestions({
          category: normalizedCategory,
          difficulty: normalizedDifficulty,
          count: missingCount,
        });
        model = aiResult.model;
        addQuestions(aiResult.questions, "gemini");

        console.log(
          `[Gemini] Added ${sourceBreakdown.gemini}/${missingCount} requested questions.`
        );

        if (questions.length < safeCount) {
          warnings.push(
            `Gemini generated ${sourceBreakdown.gemini} questions. Filling the remaining ${safeCount - questions.length} from the fallback bank.`
          );
        }
      } catch (aiErr) {
        console.error("[Gemini Quiz Error]", aiErr.message);
        warnings.push(`Gemini AI: ${aiErr.message}`);
      }
    } else if (
      questions.length < safeCount &&
      !aiConfig.geminiApiKey
    ) {
      warnings.push("Gemini AI: GEMINI_API_KEY is not configured.");
    }

    // 3. Use the local bank only if questions are still missing.
    if (questions.length < safeCount) {
      const missingCount = safeCount - questions.length;

      const fallbackResult = getFallbackQuestions({
        category: normalizedCategory,
        count: missingCount,
      });

      addQuestions(fallbackResult.questions, "fallback");
    }

    // Build accurate source metadata.
    const activeSources = Object.entries(sourceBreakdown)
      .filter(([, total]) => total > 0)
      .map(([source]) => source);

    const source =
      activeSources.length > 0
        ? activeSources.join("+")
        : "fallback";

    const response = {
      questions: questions.slice(0, safeCount),
      source,
      sourceBreakdown,
      category: normalizedCategory,
      difficulty: normalizedDifficulty,
    };

    if (sourceBreakdown.gemini > 0) {
      response.model = model;
    }

    if (warnings.length > 0) {
      response.warning = warnings.join(" | ");
    }

    return res.json(response);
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
