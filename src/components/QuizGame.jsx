
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import {
  Timer,
  AlertCircle,
  CheckCircle,
  XCircle,
  Trophy,
  ArrowRight,
  Home,
  RotateCcw,
} from "lucide-react";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

async function quizRequest(endpoint, options = {}) {
  const token = localStorage.getItem("eduquiz_token");

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Unable to complete quiz request");
  }

  return data;
}

function QuizGame() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const { user, authLoading } = useAuth();

  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);

  const [timeLeft, setTimeLeft] = useState(null);
  const [totalTimeLeft, setTotalTimeLeft] = useState(null);

  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [answeredQuestions, setAnsweredQuestions] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);
  const [submissionError, setSubmissionError] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);

  const answeredRef = useRef([]);
  const totalTimeLeftRef = useRef(0);
  const completedRef = useRef(false);
  const nextTimerRef = useRef(null);

  const clearNextTimer = useCallback(() => {
    if (nextTimerRef.current) {
      clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, []);

  const resetAndStartQuiz = useCallback(
    (quizData, quizQuestions) => {
      clearNextTimer();

      completedRef.current = false;
      answeredRef.current = [];
      totalTimeLeftRef.current =
        (parseInt(quizData.timeLimit, 10) || 10) * 60;

      setScore(0);
      setCurrentQuestionIndex(0);
      setSelectedAnswer(null);
      setFeedback(null);
      setAnsweredQuestions([]);
      setShowResult(false);
      setSubmitting(false);
      setSubmissionError(null);
      setSubmissionResult(null);

      setTimeLeft(
        parseInt(quizQuestions[0]?.timeLimit, 10) || 30
      );

      setTotalTimeLeft(totalTimeLeftRef.current);
    },
    [clearNextTimer]
  );

  // Load quiz from MongoDB
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate("/auth", { replace: true });
      return;
    }

    let cancelled = false;

    const loadQuiz = async () => {
      try {
        setLoading(true);
        setError(null);

        const data = await quizRequest(
          `/api/managed-quizzes/${quizId}/play`
        );

        if (cancelled) return;

        const quizData = data.quiz;

        if (!quizData || !Array.isArray(quizData.questions)) {
          throw new Error("Invalid quiz response");
        }

        if (quizData.questions.length === 0) {
          throw new Error("No questions found for this quiz");
        }

        setQuiz(quizData);
        setQuestions(quizData.questions);

        resetAndStartQuiz(quizData, quizData.questions);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          console.error("Error loading quiz:", err);
          setError(err.message);
          setLoading(false);
        }
      }
    };

    loadQuiz();

    return () => {
      cancelled = true;
      clearNextTimer();
    };
  }, [
    quizId,
    user,
    authLoading,
    navigate,
    resetAndStartQuiz,
    clearNextTimer,
  ]);

  // Submit answers to MongoDB.
  // The backend calculates the actual score and points.
  const handleQuizComplete = useCallback(async () => {
    if (completedRef.current || !quiz || questions.length === 0) {
      return;
    }

    completedRef.current = true;
    clearNextTimer();

    setShowResult(true);
    setSubmitting(true);
    setSubmissionError(null);

    const timeAllocated =
      (parseInt(quiz.timeLimit, 10) || 10) * 60;

    const timeTaken = Math.max(
      0,
      timeAllocated - totalTimeLeftRef.current
    );

    // Include every question. Unanswered questions are submitted as null.
    const answers = questions.map((question) => {
      const recorded = answeredRef.current.find(
        (item) => item.questionId === question._id
      );

      return {
        questionId: question._id,
        selectedOption: recorded
          ? recorded.selectedOption
          : null,
      };
    });

    try {
      const data = await quizRequest(
        `/api/managed-quizzes/${quizId}/attempts`,
        {
          method: "POST",
          body: JSON.stringify({
            answers,
            timeTaken,
          }),
        }
      );

      const result = data.result;

      if (!result) {
        throw new Error("The server did not return a quiz result");
      }

      setSubmissionResult(result);
      setScore(result.score);
    } catch (err) {
      console.error("Error submitting quiz:", err);
      setSubmissionError(err.message);
      completedRef.current = false;
    } finally {
      setSubmitting(false);
    }
  }, [quiz, questions, quizId, clearNextTimer]);

  // Overall quiz countdown
  useEffect(() => {
    if (
      loading ||
      showResult ||
      questions.length === 0 ||
      totalTimeLeft === null
    ) {
      return;
    }

    if (totalTimeLeft <= 0) {
      handleQuizComplete();
      return;
    }

    const timer = setTimeout(() => {
      setTotalTimeLeft((previous) => {
        const next = Math.max(0, (previous || 0) - 1);
        totalTimeLeftRef.current = next;
        return next;
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, [
    loading,
    showResult,
    questions.length,
    totalTimeLeft,
    handleQuizComplete,
  ]);

  const handleNextQuestion = useCallback(
    (indexAtCall) => {
      clearNextTimer();

      if (indexAtCall >= questions.length - 1) {
        handleQuizComplete();
        return;
      }

      const nextIndex = indexAtCall + 1;

      setCurrentQuestionIndex(nextIndex);
      setSelectedAnswer(null);

      setTimeLeft(
        parseInt(questions[nextIndex]?.timeLimit, 10) || 30
      );

      setFeedback(null);
    },
    [questions, handleQuizComplete, clearNextTimer]
  );

  // Per-question countdown
  useEffect(() => {
    if (
      loading ||
      showResult ||
      selectedAnswer !== null ||
      feedback ||
      timeLeft === null
    ) {
      return;
    }

    if (timeLeft <= 0) {
      const activeQuestion = questions[currentQuestionIndex];

      if (!activeQuestion) return;

      const record = {
        questionId: activeQuestion._id,
        question: activeQuestion.question,
        selectedOption: null,
        selectedText: null,
        timeout: true,
      };

      const updated = [
        ...answeredRef.current.filter(
          (item) => item.questionId !== activeQuestion._id
        ),
        record,
      ];

      answeredRef.current = updated;
      setAnsweredQuestions(updated);

      setFeedback({
        type: "timeout",
        message: "Time's up! Moving to the next question.",
      });

      nextTimerRef.current = setTimeout(() => {
        handleNextQuestion(currentQuestionIndex);
      }, 1500);

      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft((previous) =>
        previous !== null ? previous - 1 : null
      );
    }, 1000);

    return () => clearTimeout(timer);
  }, [
    timeLeft,
    loading,
    showResult,
    selectedAnswer,
    feedback,
    questions,
    currentQuestionIndex,
    handleNextQuestion,
  ]);

  // Record selected answers locally. Correctness is checked by the backend.
  const handleAnswerSelect = (answerIndex) => {
    if (
      selectedAnswer !== null ||
      feedback ||
      !questions[currentQuestionIndex]
    ) {
      return;
    }

    const activeQuestion = questions[currentQuestionIndex];

    setSelectedAnswer(answerIndex);

    const record = {
      questionId: activeQuestion._id,
      question: activeQuestion.question,
      selectedOption: answerIndex,
      selectedText: activeQuestion.options?.[answerIndex] ?? "",
      timeout: false,
    };

    const updated = [
      ...answeredRef.current.filter(
        (item) => item.questionId !== activeQuestion._id
      ),
      record,
    ];

    answeredRef.current = updated;
    setAnsweredQuestions(updated);

    setFeedback({
      type: "recorded",
      message: "Answer recorded!",
    });

    nextTimerRef.current = setTimeout(() => {
      handleNextQuestion(currentQuestionIndex);
    }, 1200);
  };

  const formatTime = (seconds) => {
    const safeSeconds = Math.max(0, seconds || 0);
    const mins = Math.floor(safeSeconds / 60);
    const secs = safeSeconds % 60;

    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="relative z-10 bg-gray-800/90 backdrop-blur-sm rounded-xl p-8 max-w-md w-full shadow-xl border border-red-500/20 text-center">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />

          <h2 className="text-xl font-bold text-white mb-4">
            Error Loading Quiz
          </h2>

          <p className="text-gray-300 mb-6">{error}</p>

          <button
            onClick={() => navigate("/student-dashboard")}
            className="bg-gray-700 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-colors inline-flex items-center"
          >
            <Home className="h-5 w-5 mr-2" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Result screen
  if (showResult) {
    const percentage = submissionResult?.percentage ?? 0;
    const earnedPoints = submissionResult?.points ?? 0;

    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="relative z-10 bg-gray-800/90 backdrop-blur-sm rounded-xl p-8 max-w-3xl w-full shadow-xl border border-teal-500/20 my-8">
          <div className="text-center mb-8">
            <Trophy className="h-16 w-16 text-yellow-400 mx-auto mb-4" />

            <h2 className="text-3xl font-bold text-white mb-2">
              {submitting ? "Submitting Quiz..." : "Quiz Complete!"}
            </h2>

            {submitting && (
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-500 mx-auto mt-5" />
            )}

            {submissionError && (
              <div className="mt-5 p-4 rounded-lg bg-red-500/20 text-red-300">
                <p className="font-medium">Submission failed</p>
                <p className="text-sm mt-1">{submissionError}</p>

                <button
                  onClick={() => handleQuizComplete()}
                  disabled={submitting}
                  className="mt-4 bg-red-500 text-white px-5 py-2 rounded-lg hover:bg-red-600 disabled:opacity-50"
                >
                  Retry Submission
                </button>
              </div>
            )}

            {submissionResult && (
              <div className="flex items-center justify-center space-x-8 mt-6">
                <div className="text-center">
                  <p className="text-5xl font-bold text-teal-400 mb-1">
                    {percentage}%
                  </p>
                  <p className="text-gray-400">
                    Score ({score}/{questions.length})
                  </p>
                </div>

                <div className="text-center">
                  <p className="text-5xl font-bold text-yellow-400 mb-1">
                    {earnedPoints}
                  </p>
                  <p className="text-gray-400">Points Earned</p>
                </div>
              </div>
            )}
          </div>

          {submissionResult && (
            <>
              <div className="space-y-4 mb-8 max-h-[380px] overflow-y-auto pr-1">
                {questions.map((question, index) => {
                  const answer = answeredQuestions.find(
                    (item) => item.questionId === question._id
                  );

                  return (
                    <div
                      key={question._id}
                      className="bg-gray-700/50 rounded-lg p-4"
                    >
                      <p className="text-white mb-2">
                        <span className="text-gray-400">
                          Q{index + 1}.
                        </span>{" "}
                        {question.question}
                      </p>

                      <div className="flex items-center mb-1">
                        {answer?.timeout || !answer ? (
                          <Timer className="h-5 w-5 text-yellow-400 mr-2" />
                        ) : (
                          <CheckCircle className="h-5 w-5 text-teal-400 mr-2" />
                        )}

                        <p className="text-sm font-medium text-gray-300">
                          {answer?.timeout || !answer
                            ? "Not answered"
                            : "Answer submitted"}
                        </p>
                      </div>

                      <p className="text-xs text-gray-300">
                        Your answer:{" "}
                        <span className="text-teal-300">
                          {answer?.selectedText || "No answer"}
                        </span>
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-center space-x-4">
                <button
                  onClick={() => navigate("/student-dashboard")}
                  className="flex items-center bg-gray-700 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  <Home className="h-5 w-5 mr-2" />
                  Dashboard
                </button>

                <button
                  onClick={() => resetAndStartQuiz(quiz, questions)}
                  className="flex items-center bg-teal-500 text-white px-6 py-3 rounded-lg hover:bg-teal-600 transition-colors"
                >
                  <RotateCcw className="h-5 w-5 mr-2" />
                  Try Again
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  if (!currentQuestion) return null;

  const isRevealed =
    selectedAnswer !== null || feedback !== null;

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="relative z-10 bg-gray-800/90 backdrop-blur-sm rounded-xl p-8 max-w-3xl w-full shadow-xl border border-teal-500/20">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white">
              {quiz?.title}
            </h2>

            <p className="text-gray-400">
              Question {currentQuestionIndex + 1} of {questions.length}
            </p>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center bg-gray-700 px-4 py-2 rounded-lg">
              <Timer className="h-5 w-5 text-yellow-400 mr-2" />
              <span className="text-white font-mono">
                {formatTime(totalTimeLeft)}
              </span>
            </div>

            <div className="flex items-center bg-gray-700 px-4 py-2 rounded-lg">
              <Trophy className="h-5 w-5 text-teal-400 mr-2" />
              <span className="text-white font-mono">
                {currentQuestionIndex + 1}/{questions.length}
              </span>
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className={`mb-6 p-4 rounded-lg flex flex-wrap items-center justify-between gap-3 ${
              feedback.type === "recorded"
                ? "bg-teal-500/20 text-teal-400"
                : "bg-yellow-500/20 text-yellow-400"
            }`}
          >
            <span>{feedback.message}</span>

            <button
              onClick={() =>
                handleNextQuestion(currentQuestionIndex)
              }
              className="inline-flex items-center px-3 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition-colors"
            >
              {currentQuestionIndex < questions.length - 1
                ? "Next"
                : "Finish"}

              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
        )}

        <div className="mb-8">
          <div className="flex items-center justify-between gap-4 mb-4">
            <p className="text-xl text-white">
              {currentQuestion.question}
            </p>

            <div className="flex items-center bg-gray-700 px-3 py-1 rounded-lg shrink-0">
              <Timer className="h-4 w-4 text-teal-400 mr-2" />
              <span className="text-white font-mono">
                {timeLeft}s
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentQuestion.options.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswerSelect(index)}
                disabled={isRevealed}
                className={`p-4 rounded-lg text-left transition-all ${
                  !isRevealed
                    ? "bg-gray-700 hover:bg-gray-600 text-white hover:scale-[1.02]"
                    : selectedAnswer === index
                    ? "bg-teal-500 text-white"
                    : "bg-gray-700 text-white opacity-50"
                }`}
              >
                <span className="text-sm text-gray-300 block mb-1">
                  Option {index + 1}
                </span>

                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-yellow-400 mr-2" />

            <p className="text-gray-400 text-sm">
              Select your answer before time runs out
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <p className="text-gray-400 text-sm">
              Maximum quiz points:
            </p>

            <span className="text-teal-400 font-bold">
              {quiz?.points || 0}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QuizGame;
