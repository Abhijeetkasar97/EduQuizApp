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
    } = req.body || {};

    if (typeof category !== "string" || !category.trim()) {
      throw new AppError(
        'Field "category" must be a non-empty string.',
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
    let model = null;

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

    // PRIORITY 1: QuizAPI
    if (aiConfig.quizApiKey) {
      try {
        const quizApiResult = await fetchQuizApiQuestions({
          category: normalizedCategory,
          difficulty: normalizedDifficulty,
          count: safeCount,
        });

        addQuestions(quizApiResult.questions, "quizapi");

        console.log(
          `[QuizAPI] ${sourceBreakdown.quizapi}/${safeCount} questions added.`
        );
      } catch (error) {
        console.error("[QuizAPI Error]", error.message);
        warnings.push(`QuizAPI: ${error.message}`);
      }
    } else {
      warnings.push("QuizAPI API key is not configured.");
    }

    // PRIORITY 2: Gemini fills only the missing questions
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
          `[Gemini] ${sourceBreakdown.gemini}/${missingCount} questions added.`
        );
      } catch (error) {
        console.error("[Gemini Error]", error.message);
        warnings.push(`Gemini: ${error.message}`);
      }
    } else if (questions.length < safeCount) {
      warnings.push("Gemini API key is not configured.");
    }

    // PRIORITY 3: Local fallback fills anything still missing
    if (questions.length < safeCount) {
      const missingCount = safeCount - questions.length;

      try {
        const fallbackResult = getFallbackQuestions({
          category: normalizedCategory,
          count: missingCount,
        });

        addQuestions(fallbackResult.questions, "fallback");
      } catch (error) {
        console.error("[Fallback Error]", error.message);
        warnings.push(`Fallback: ${error.message}`);
      }
    }

    const activeSources = Object.entries(sourceBreakdown)
      .filter(([, total]) => total > 0)
      .map(([source]) => source);

    const response = {
      success: questions.length > 0,
      questions: questions.slice(0, safeCount),
      source: activeSources.join("+") || "none",
      sourceBreakdown,
      category: normalizedCategory,
      difficulty: normalizedDifficulty,
      requestedCount: safeCount,
      returnedCount: questions.length,
    };

    if (model && sourceBreakdown.gemini > 0) {
      response.model = model;
    }

    if (warnings.length > 0) {
      response.warning = warnings.join(" | ");
    }

    if (questions.length === 0) {
      return res.status(503).json({
        ...response,
        message: "All question providers failed to generate questions.",
      });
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
