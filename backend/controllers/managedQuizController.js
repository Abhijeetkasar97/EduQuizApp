
import mongoose from "mongoose";
import ManagedQuiz from "../models/ManagedQuiz.js";
import QuizAttempt from "../models/QuizAttempt.js";
import User from "../models/User.js";

// Admin: Get all managed quizzes
export const getManagedQuizzes = async (req, res) => {
  try {
    const quizzes = await ManagedQuiz.find()
      .select("-questions.correctAnswer")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ quizzes });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch quizzes",
      error: error.message,
    });
  }
};

// Admin: Create a quiz
export const createManagedQuiz = async (req, res) => {
  try {
    const {
      title,
      category,
      points,
      numberOfQuestions,
      timeLimit,
      description,
    } = req.body;

    if (
      !title?.trim() ||
      !category?.trim() ||
      !Number.isFinite(Number(points)) ||
      Number(points) < 0 ||
      !Number.isFinite(Number(timeLimit)) ||
      Number(timeLimit) < 1
    ) {
      return res.status(400).json({
        message: "Please provide valid quiz details.",
      });
    }

    const quiz = await ManagedQuiz.create({
      title: title.trim(),
      category: category.trim(),
      points: Number(points),
      numberOfQuestions: Math.max(
        0,
        Number(numberOfQuestions) || 0
      ),
      timeLimit: Number(timeLimit),
      description: description?.trim() || "",
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: "Quiz created successfully",
      quiz,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to create quiz",
      error: error.message,
    });
  }
};

// Admin: Delete a quiz and its associated attempts
export const deleteManagedQuiz = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    const quiz = await ManagedQuiz.findByIdAndDelete(id);

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    await QuizAttempt.deleteMany({ quiz: quiz._id });

    res.status(200).json({
      message: "Quiz and associated results deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to delete quiz",
      error: error.message,
    });
  }
};

// Admin: Get questions, including correct answers
export const getManagedQuizQuestions = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    const quiz = await ManagedQuiz.findById(id).select("questions");

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    res.status(200).json({ questions: quiz.questions });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch quiz questions",
      error: error.message,
    });
  }
};

// Admin: Replace quiz questions
export const updateManagedQuizQuestions = async (req, res) => {
  try {
    const { id } = req.params;
    const { questions } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    if (!Array.isArray(questions)) {
      return res.status(400).json({
        message: "Questions must be an array",
      });
    }

    for (const question of questions) {
      if (
        typeof question.question !== "string" ||
        !question.question.trim() ||
        !Array.isArray(question.options) ||
        question.options.length !== 4 ||
        question.options.some(
          (option) =>
            typeof option !== "string" || !option.trim()
        ) ||
        !Number.isInteger(Number(question.correctAnswer)) ||
        Number(question.correctAnswer) < 0 ||
        Number(question.correctAnswer) > 3 ||
        !Number.isFinite(Number(question.timeLimit ?? 30)) ||
        Number(question.timeLimit ?? 30) < 10 ||
        Number(question.timeLimit ?? 30) > 300
      ) {
        return res.status(400).json({
          message: "Every question needs text, four options, a valid correct answer (0-3), and a time limit between 10 and 300 seconds.",
        });
      }
    }

    const quiz = await ManagedQuiz.findById(id);

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    quiz.questions = questions.map((question) => ({
      question: question.question.trim(),
      options: question.options.map((option) => option.trim()),
      correctAnswer: Number(question.correctAnswer),
      timeLimit: Number(question.timeLimit ?? 30),
    }));

    quiz.numberOfQuestions = quiz.questions.length;

    await quiz.save();

    res.status(200).json({
      message: "Quiz questions saved successfully",
      questions: quiz.questions,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to save quiz questions",
      error: error.message,
    });
  }
};

// Admin: Get results for a managed quiz
export const getManagedQuizResults = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    const quiz = await ManagedQuiz.findById(id).select("_id");

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    const attempts = await QuizAttempt.find({
      quiz: quiz._id,
      source: "managed",
    })
      .populate("user", "name email")
      .sort({ score: -1, completedAt: -1 })
      .lean();

    const results = attempts.map((attempt) => ({
      id: attempt._id,
      userId: attempt.user?._id || null,
      studentName: attempt.user?.name || "Unknown Student",
      score: attempt.score,
      totalQuestions: attempt.totalQuestions,
      points: attempt.points,
      timeTaken: attempt.timeTaken,
      completedAt: attempt.completedAt,
    }));

    res.status(200).json({ results });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch quiz results",
      error: error.message,
    });
  }
};


// Student: List active quizzes without exposing correct answers
export const getAvailableManagedQuizzes = async (_req, res) => {
  try {
    const quizzes = await ManagedQuiz.find({ active: true })
      .sort({ createdAt: -1 })
      .lean();

    const safeQuizzes = quizzes.map((quiz) => ({
      _id: quiz._id,
      title: quiz.title,
      category: quiz.category,
      points: quiz.points,
      numberOfQuestions: quiz.questions.length,
      timeLimit: quiz.timeLimit,
      description: quiz.description,
      createdAt: quiz.createdAt,
    }));

    res.status(200).json({ quizzes: safeQuizzes });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch available quizzes",
      error: error.message,
    });
  }
};

// Student: Get one quiz without its answer key
export const getManagedQuizForStudent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    const quiz = await ManagedQuiz.findOne({
      _id: id,
      active: true,
    }).lean();

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found or is no longer available",
      });
    }

    const safeQuiz = {
      _id: quiz._id,
      title: quiz.title,
      category: quiz.category,
      points: quiz.points,
      numberOfQuestions: quiz.questions.length,
      timeLimit: quiz.timeLimit,
      description: quiz.description,
      questions: quiz.questions.map((question) => ({
        _id: question._id,
        question: question.question,
        options: question.options,
        timeLimit: question.timeLimit,
      })),
    };

    res.status(200).json({ quiz: safeQuiz });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load quiz",
      error: error.message,
    });
  }
};

// Student: Submit answers; calculate score and points on the server
export const submitManagedQuizAttempt = async (req, res) => {
  const { id } = req.params;
  const { answers, timeTaken = 0 } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid quiz ID" });
  }

  if (!Array.isArray(answers)) {
    return res.status(400).json({
      message: "Answers must be provided as an array",
    });
  }

  if (
    !Number.isFinite(Number(timeTaken)) ||
    Number(timeTaken) < 0
  ) {
    return res.status(400).json({
      message: "Invalid time taken",
    });
  }

  let session;

  try {
    const quiz = await ManagedQuiz.findOne({
      _id: id,
      active: true,
    });

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found or is no longer available",
      });
    }

    const questions = quiz.questions;

    if (!questions.length) {
      return res.status(400).json({
        message: "This quiz does not have any questions yet",
      });
    }

    // Require one answer entry per question.
    if (answers.length !== questions.length) {
      return res.status(400).json({
        message: "Please submit an answer entry for every question",
      });
    }

    const questionMap = new Map(
      questions.map((question) => [
        question._id.toString(),
        question,
      ])
    );

    const submittedQuestionIds = new Set();

    for (const answer of answers) {
      const questionId = String(answer?.questionId || "");

      if (
        !mongoose.isValidObjectId(questionId) ||
        !questionMap.has(questionId) ||
        submittedQuestionIds.has(questionId)
      ) {
        return res.status(400).json({
          message: "Invalid or duplicate question in submitted answers",
        });
      }

      const selectedOption = answer.selectedOption;

      if (
        selectedOption !== null &&
        (!Number.isInteger(selectedOption) ||
          selectedOption < 0 ||
          selectedOption > 3)
      ) {
        return res.status(400).json({
          message: "Each selected option must be between 0 and 3, or null",
        });
      }

      submittedQuestionIds.add(questionId);
    }

    const correctCount = answers.reduce((total, answer) => {
      const question = questionMap.get(
        String(answer.questionId)
      );

      return total +
        (answer.selectedOption === question.correctAnswer ? 1 : 0);
    }, 0);

    const totalQuestions = questions.length;

    // Award points proportionally to the quiz's configured maximum.
    const earnedPoints = Math.round(
      (correctCount / totalQuestions) * quiz.points
    );

    session = await mongoose.startSession();

    let savedAttempt;
    let updatedUser;

    await session.withTransaction(async () => {
      const attempts = await QuizAttempt.create(
        [
          {
            user: req.user._id,
            quiz: quiz._id,
            quizTitle: quiz.title,
            category: quiz.category,
            difficulty: "custom",
            source: "managed",
            score: correctCount,
            totalQuestions,
            points: earnedPoints,
            timeTaken: Math.floor(Number(timeTaken)),
            completedAt: new Date(),
          },
        ],
        { session }
      );

      savedAttempt = attempts[0];

      updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        {
          $inc: {
            points: earnedPoints,
            quizzesCompleted: 1,
          },
        },
        {
          new: true,
          session,
        }
      ).select("name email points quizzesCompleted");

      if (!updatedUser) {
        throw new Error("Student account not found");
      }
    });

    return res.status(201).json({
      message: "Quiz submitted successfully",
      result: {
        attemptId: savedAttempt._id,
        quizTitle: quiz.title,
        score: correctCount,
        totalQuestions,
        percentage: Math.round(
          (correctCount / totalQuestions) * 100
        ),
        points: earnedPoints,
        timeTaken: Math.floor(Number(timeTaken)),
        completedAt: savedAttempt.completedAt,
      },
      student: {
        id: updatedUser._id,
        name: updatedUser.name,
        points: updatedUser.points,
        quizzesCompleted: updatedUser.quizzesCompleted,
      },
    });
  } catch (error) {
    console.error("Managed quiz submission failed:", error);

    return res.status(500).json({
      message: "Unable to submit quiz attempt",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};
