import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ref, get, update } from 'firebase/database';
import { database, auth } from '../firebase';
import { Timer, AlertCircle, CheckCircle, XCircle, Trophy, ArrowRight, Home, RotateCcw } from 'lucide-react';

function QuizGame() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [totalTimeLeft, setTotalTimeLeft] = useState(null);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [loading, setLoading] = useState(true);
  const [answeredQuestions, setAnsweredQuestions] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);

  const scoreRef = useRef(0);
  const answeredRef = useRef([]);
  const totalTimeLeftRef = useRef(0);
  const completedRef = useRef(false);
  const nextTimerRef = useRef(null);

  const clearNextTimer = () => {
    if (nextTimerRef.current) {
      clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  };

  const resetAndStartQuiz = useCallback((quizData, quizQuestions) => {
    clearNextTimer();
    completedRef.current = false;
    scoreRef.current = 0;
    answeredRef.current = [];
    const totalSeconds = (parseInt(quizData.timeLimit, 10) || 10) * 60;
    totalTimeLeftRef.current = totalSeconds;

    setScore(0);
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setFeedback(null);
    setAnsweredQuestions([]);
    setShowResult(false);
    setTimeLeft(parseInt(quizQuestions[0]?.timeLimit, 10) || 30);
    setTotalTimeLeft(totalSeconds);
  }, []);

  useEffect(() => {
    const loadQuiz = async () => {
      try {
        setLoading(true);
        setError(null);

        const [quizSnapshot, questionsSnapshot] = await Promise.all([
          get(ref(database, `quizzes/${quizId}`)),
          get(ref(database, `quizQuestions/${quizId}`)),
        ]);

        if (!quizSnapshot.exists()) {
          throw new Error('Quiz not found');
        }

        const quizData = quizSnapshot.val();
        setQuiz(quizData);

        if (!questionsSnapshot.exists()) {
          throw new Error('No questions found for this quiz');
        }

        const rawQuestions = questionsSnapshot.val();
        const quizQuestions = (Array.isArray(rawQuestions) ? rawQuestions : Object.values(rawQuestions))
          .filter((q) => q && q.question && Array.isArray(q.options) && q.options.length > 0);

        if (!quizQuestions.length) {
          throw new Error('No questions found for this quiz');
        }

        setQuestions(quizQuestions);
        resetAndStartQuiz(quizData, quizQuestions);
        setLoading(false);
      } catch (err) {
        console.error('Error loading quiz:', err);
        setError(err.message);
        setLoading(false);
      }
    };

    loadQuiz();
    return () => clearNextTimer();
  }, [quizId, resetAndStartQuiz]);

  const handleQuizComplete = useCallback(async () => {
    if (completedRef.current) return;
    completedRef.current = true;
    clearNextTimer();

    const finalScore = scoreRef.current;
    const totalQuestions = questions.length;
    setShowResult(true);

    const user = auth.currentUser;
    if (!user || !quiz || totalQuestions === 0) return;

    const studentRef = ref(database, `students/${user.uid}`);
    const quizResultRef = ref(database, `quizResults/${quizId}/${user.uid}`);

    const pointsPerQuestion = parseInt(quiz.points, 10) || 0;
    const earnedPoints = finalScore * pointsPerQuestion;
    const totalAllocated = (parseInt(quiz.timeLimit, 10) || 10) * 60;
    const timeTaken = Math.max(0, totalAllocated - totalTimeLeftRef.current);

    try {
      const studentSnapshot = await get(studentRef);
      const studentData = studentSnapshot.val() || {};

      const existingHistory = Array.isArray(studentData.quizHistory)
        ? [...studentData.quizHistory]
        : studentData.quizHistory
        ? Object.values(studentData.quizHistory)
        : [];

      const result = {
        score: finalScore,
        totalQuestions,
        points: earnedPoints,
        category: quiz.category || quiz.title || 'Live Quiz',
        date: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        studentName: studentData.name || user.displayName || 'Anonymous',
        timeTaken,
      };

      existingHistory.push(result);

      await Promise.all([
        update(studentRef, {
          name: studentData.name || user.displayName || user.email?.split('@')[0] || 'Student',
          email: studentData.email || user.email || '',
          points: (studentData.points || 0) + earnedPoints,
          quizzesCompleted: (studentData.quizzesCompleted || 0) + 1,
          quizHistory: existingHistory,
          [`completedQuizzes/${quizId}`]: result,
        }),
        update(quizResultRef, result),
      ]);
    } catch (err) {
      console.error('Error saving results:', err);
    }
  }, [questions.length, quiz, quizId]);

  // Overall quiz countdown
  useEffect(() => {
    if (loading || showResult || questions.length === 0 || totalTimeLeft === null) return;

    if (totalTimeLeft <= 0) {
      handleQuizComplete();
      return;
    }

    const timer = setTimeout(() => {
      setTotalTimeLeft((prev) => {
        const next = Math.max(0, (prev || 0) - 1);
        totalTimeLeftRef.current = next;
        return next;
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, [loading, showResult, questions.length, totalTimeLeft, handleQuizComplete]);

  const handleNextQuestion = useCallback(
    (indexAtCall) => {
      clearNextTimer();
      if (indexAtCall >= questions.length - 1) {
        handleQuizComplete();
      } else {
        const nextIndex = indexAtCall + 1;
        setCurrentQuestionIndex(nextIndex);
        setSelectedAnswer(null);
        setTimeLeft(parseInt(questions[nextIndex]?.timeLimit, 10) || 30);
        setFeedback(null);
      }
    },
    [questions, handleQuizComplete]
  );

  // Per-question countdown
  useEffect(() => {
    if (loading || showResult || selectedAnswer !== null || feedback || timeLeft === null) return;

    if (timeLeft <= 0) {
      const activeQ = questions[currentQuestionIndex];
      if (!activeQ) return;

      const correctText = activeQ.options?.[activeQ.correctAnswer] ?? '';
      setFeedback({
        type: 'timeout',
        message: `Time's up! Correct answer: ${correctText}`,
      });

      const record = {
        question: activeQ.question,
        selectedAnswer: null,
        selectedText: null,
        correctAnswer: activeQ.correctAnswer,
        correctText,
        isCorrect: false,
        timeout: true,
      };
      const updated = [...answeredRef.current, record];
      answeredRef.current = updated;
      setAnsweredQuestions(updated);

      nextTimerRef.current = setTimeout(() => {
        handleNextQuestion(currentQuestionIndex);
      }, 1500);
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft, loading, showResult, selectedAnswer, feedback, questions, currentQuestionIndex, handleNextQuestion]);

  const handleAnswerSelect = (answerIndex) => {
    if (selectedAnswer !== null || feedback || !questions[currentQuestionIndex]) return;

    const activeQ = questions[currentQuestionIndex];
    setSelectedAnswer(answerIndex);

    const isCorrect = answerIndex === activeQ.correctAnswer;
    const correctText = activeQ.options?.[activeQ.correctAnswer] ?? '';

    if (isCorrect) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      setFeedback({
        type: 'correct',
        message: 'Correct! Well done!',
      });
    } else {
      setFeedback({
        type: 'incorrect',
        message: `Incorrect! Correct answer: ${correctText}`,
      });
    }

    const record = {
      question: activeQ.question,
      selectedAnswer: answerIndex,
      selectedText: activeQ.options?.[answerIndex] ?? '',
      correctAnswer: activeQ.correctAnswer,
      correctText,
      isCorrect,
      timeout: false,
    };
    const updated = [...answeredRef.current, record];
    answeredRef.current = updated;
    setAnsweredQuestions(updated);

    nextTimerRef.current = setTimeout(() => {
      handleNextQuestion(currentQuestionIndex);
    }, 1800);
  };

  const formatTime = (seconds) => {
    const safeSeconds = Math.max(0, seconds || 0);
    const mins = Math.floor(safeSeconds / 60);
    const secs = safeSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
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
          <h2 className="text-xl font-bold text-white mb-4">Error Loading Quiz</h2>
          <p className="text-gray-300 mb-6">{error}</p>
          <button
            onClick={() => navigate('/student-dashboard')}
            className="bg-gray-700 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-colors inline-flex items-center"
          >
            <Home className="h-5 w-5 mr-2" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (showResult) {
    const percentage = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
    const earnedPoints = score * (parseInt(quiz?.points, 10) || 0);

    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="relative z-10 bg-gray-800/90 backdrop-blur-sm rounded-xl p-8 max-w-3xl w-full shadow-xl border border-teal-500/20 my-8">
          <div className="text-center mb-8">
            <Trophy className="h-16 w-16 text-yellow-400 mx-auto mb-4" />
            <h2 className="text-3xl font-bold text-white mb-2">Quiz Complete!</h2>
            <div className="flex items-center justify-center space-x-8 mt-6">
              <div className="text-center">
                <p className="text-5xl font-bold text-teal-400 mb-1">{percentage}%</p>
                <p className="text-gray-400">Score ({score}/{questions.length})</p>
              </div>
              <div className="text-center">
                <p className="text-5xl font-bold text-yellow-400 mb-1">{earnedPoints}</p>
                <p className="text-gray-400">Points Earned</p>
              </div>
            </div>
          </div>

          <div className="space-y-4 mb-8 max-h-[380px] overflow-y-auto pr-1">
            {answeredQuestions.map((answer, index) => (
              <div key={index} className="bg-gray-700/50 rounded-lg p-4">
                <p className="text-white mb-2">
                  <span className="text-gray-400">Q{index + 1}.</span> {answer.question}
                </p>
                <div className="flex items-center mb-1">
                  {answer.timeout ? (
                    <Timer className="h-5 w-5 text-yellow-400 mr-2" />
                  ) : answer.isCorrect ? (
                    <CheckCircle className="h-5 w-5 text-green-400 mr-2" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-400 mr-2" />
                  )}
                  <p
                    className={`text-sm font-medium ${
                      answer.timeout
                        ? 'text-yellow-400'
                        : answer.isCorrect
                        ? 'text-green-400'
                        : 'text-red-400'
                    }`}
                  >
                    {answer.timeout ? 'Time Out' : answer.isCorrect ? 'Correct' : 'Incorrect'}
                  </p>
                </div>
                {!answer.timeout && (
                  <p className="text-xs text-gray-300">
                    Your answer: <span className={answer.isCorrect ? 'text-green-300' : 'text-red-300'}>{answer.selectedText}</span>
                  </p>
                )}
                {!answer.isCorrect && answer.correctText && (
                  <p className="text-xs text-teal-300 mt-1">
                    Correct answer: {answer.correctText}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-center space-x-4">
            <button
              onClick={() => navigate('/student-dashboard')}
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
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  if (!currentQuestion) return null;

  const isRevealed = selectedAnswer !== null || feedback !== null;

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="relative z-10 bg-gray-800/90 backdrop-blur-sm rounded-xl p-8 max-w-3xl w-full shadow-xl border border-teal-500/20">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white">{quiz?.title}</h2>
            <p className="text-gray-400">Question {currentQuestionIndex + 1} of {questions.length}</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center bg-gray-700 px-4 py-2 rounded-lg">
              <Timer className="h-5 w-5 text-yellow-400 mr-2" />
              <span className="text-white font-mono">{formatTime(totalTimeLeft)}</span>
            </div>
            <div className="flex items-center bg-gray-700 px-4 py-2 rounded-lg">
              <Trophy className="h-5 w-5 text-teal-400 mr-2" />
              <span className="text-white font-mono">{score}/{questions.length}</span>
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className={`mb-6 p-4 rounded-lg flex flex-wrap items-center justify-between gap-3 ${
              feedback.type === 'correct'
                ? 'bg-green-500/20 text-green-400'
                : feedback.type === 'incorrect'
                ? 'bg-red-500/20 text-red-400'
                : 'bg-yellow-500/20 text-yellow-400'
            }`}
          >
            <span>{feedback.message}</span>
            <button
              onClick={() => handleNextQuestion(currentQuestionIndex)}
              className="inline-flex items-center px-3 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition-colors"
            >
              {currentQuestionIndex < questions.length - 1 ? 'Next' : 'Finish'}
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
        )}

        <div className="mb-8">
          <div className="flex items-center justify-between gap-4 mb-4">
            <p className="text-xl text-white">{currentQuestion.question}</p>
            <div className="flex items-center bg-gray-700 px-3 py-1 rounded-lg shrink-0">
              <Timer className="h-4 w-4 text-teal-400 mr-2" />
              <span className="text-white font-mono">{timeLeft}s</span>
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
                    ? 'bg-gray-700 hover:bg-gray-600 text-white hover:scale-[1.02]'
                    : index === currentQuestion.correctAnswer
                    ? 'bg-green-500 text-white scale-[1.02]'
                    : selectedAnswer === index
                    ? 'bg-red-500 text-white'
                    : 'bg-gray-700 text-white opacity-50'
                }`}
              >
                <span className="text-sm text-gray-300 block mb-1">Option {index + 1}</span>
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-yellow-400 mr-2" />
            <p className="text-gray-400 text-sm">Select your answer before time runs out</p>
          </div>
          <div className="flex items-center space-x-2">
            <p className="text-gray-400 text-sm">Points per question:</p>
            <span className="text-teal-400 font-bold">{quiz?.points || 0}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QuizGame;
