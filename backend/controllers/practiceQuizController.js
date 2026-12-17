
import mongoose from "mongoose";
import QuizAttempt from "../models/QuizAttempt.js";
import User from "../models/User.js";

export const submitPracticeQuizAttempt = async (req, res) => {
  const {
    quizTitle,
    category,
    difficulty,
    score,
    totalQuestions,
    timeTaken = 0,
  } = req.body;

  // Validate quiz title and topic
  if (
    typeof quizTitle !== "string" ||
    !quizTitle.trim() ||
    quizTitle.trim().length > 150 ||
    typeof category !== "string" ||
    !category.trim() ||
    category.trim().length > 100
  ) {
    return res.status(400).json({
      message: "A valid quiz title and category are required.",
    });
  }

  // Validate difficulty
  if (!["easy", "medium", "hard"].includes(difficulty)) {
    return res.status(400).json({
      message: "Difficulty must be easy, medium, or hard.",
    });
  }

  // Validate score and question count
  if (
    !Number.isInteger(score) ||
    !Number.isInteger(totalQuestions) ||
    totalQuestions < 1 ||
    totalQuestions > 50 ||
    score < 0 ||
    score > totalQuestions
  ) {
    return res.status(400).json({
      message: "Invalid score or total question count.",
    });
  }

  if (
    !Number.isFinite(timeTaken) ||
    timeTaken < 0 ||
    timeTaken > 7200
  ) {
    return res.status(400).json({
      message: "Invalid time taken.",
    });
  }

  const points = score * 10;
  let session;

  try {
    session = await mongoose.startSession();

    let savedAttempt;
    let updatedUser;

    await session.withTransaction(async () => {
      const attempts = await QuizAttempt.create(
        [
          {
            user: req.user._id,
            quiz: null,
            quizTitle: quizTitle.trim(),
            category: category.trim(),
            difficulty,
            source: "practice",
            score,
            totalQuestions,
            points,
            timeTaken: Math.floor(timeTaken),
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
            points,
            quizzesCompleted: 1,
          },
        },
        {
          new: true,
          session,
        }
      ).select("name email points quizzesCompleted");

      if (!updatedUser) {
        throw new Error("Student account not found.");
      }
    });

    return res.status(201).json({
      message: "Practice quiz result saved successfully.",
      result: {
        attemptId: savedAttempt._id,
        quizTitle: savedAttempt.quizTitle,
        category: savedAttempt.category,
        difficulty: savedAttempt.difficulty,
        score: savedAttempt.score,
        totalQuestions: savedAttempt.totalQuestions,
        percentage: Math.round(
          (score / totalQuestions) * 100
        ),
        points: savedAttempt.points,
        timeTaken: savedAttempt.timeTaken,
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
    console.error("Practice quiz submission failed:", error);

    return res.status(500).json({
      message: "Unable to save practice quiz result.",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};
