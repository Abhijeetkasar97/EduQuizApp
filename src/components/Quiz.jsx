import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ref, update, get } from 'firebase/database';
import { database, auth } from '../firebase';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import Confetti from 'react-confetti';
import {
  Trophy,
  Clock,
  AlertCircle,
  Loader2,
  ArrowLeft,
  CheckCircle,
  XCircle,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchQuizQuestions } from '../services/generateContent';

const EMERGENCY_FALLBACK_QUESTIONS = {
  linux: [
    {
      question: 'Which command is used to list all files including hidden files in a directory?',
      options: ['ls -a', 'ls -l', 'dir -h', 'show -all'],
      correctAnswer: 0,
      explanation: 'The -a (all) flag tells ls to include entries starting with a dot (hidden files).',
    },
    {
      question: 'Which command displays the current working directory?',
      options: ['pwd', 'cwd', 'cd .', 'whoami'],
      correctAnswer: 0,
      explanation: 'pwd stands for Print Working Directory.',
    },
    {
      question: 'Which command changes file permissions in Linux?',
      options: ['chmod', 'chown', 'chgrp', 'perm'],
      correctAnswer: 0,
      explanation: 'chmod (change mode) modifies read, write, and execute permissions.',
    },
    {
      question: 'Which signal is sent by default by the kill command?',
      options: ['SIGTERM (15)', 'SIGKILL (9)', 'SIGINT (2)', 'SIGHUP (1)'],
      correctAnswer: 0,
      explanation: 'kill sends SIGTERM (15) by default to allow graceful termination.',
    },
    {
      question: 'Which file stores user account information such as usernames and UIDs?',
      options: ['/etc/passwd', '/etc/shadow', '/etc/users', '/var/log/auth'],
      correctAnswer: 0,
      explanation: '/etc/passwd stores user account metadata; /etc/shadow stores hashed passwords.',
    },
  ],
  devops: [
    {
      question: 'What does CI/CD stand for in DevOps?',
      options: [
        'Continuous Integration / Continuous Delivery',
        'Central Integration / Code Deployment',
        'Container Isolation / Cloud Distribution',
        'Continuous Inspection / Continuous Debugging',
      ],
      correctAnswer: 0,
      explanation: 'CI/CD automates building, testing, and delivering software changes.',
    },
    {
      question: 'Which file defines the instructions to build a Docker image?',
      options: ['Dockerfile', 'docker-compose.yml', 'Container.json', 'Makefile'],
      correctAnswer: 0,
      explanation: 'A Dockerfile contains sequential instructions used by docker build.',
    },
    {
      question: 'Which tool is commonly used for Infrastructure as Code (IaC)?',
      options: ['Terraform', 'Webpack', 'ESLint', 'Postman'],
      correctAnswer: 0,
      explanation: 'Terraform provisions and manages cloud infrastructure declaratively.',
    },
    {
      question: 'In Kubernetes, what is the smallest deployable unit?',
      options: ['Pod', 'Node', 'Cluster', 'Namespace'],
      correctAnswer: 0,
      explanation: 'A Pod wraps one or more tightly coupled containers in Kubernetes.',
    },
    {
      question: 'Which Git command combines commits from another branch into the current branch?',
      options: ['git merge', 'git fetch', 'git clone', 'git status'],
      correctAnswer: 0,
      explanation: 'git merge integrates changes from a target branch into the active branch.',
    },
  ],
  cloud: [
    {
      question: 'Which cloud model provides virtualized computing resources over the internet?',
      options: ['IaaS', 'SaaS', 'PaaS', 'FaaS'],
      correctAnswer: 0,
      explanation: 'Infrastructure as a Service (IaaS) provides VMs, storage, and networking.',
    },
    {
      question: 'What is the primary purpose of a Load Balancer in cloud architecture?',
      options: [
        'Distribute incoming traffic across multiple servers',
        'Encrypt database backups',
        'Compile frontend assets',
        'Replace DNS servers',
      ],
      correctAnswer: 0,
      explanation: 'Load balancers improve availability and fault tolerance by spreading traffic.',
    },
    {
      question: 'Which AWS service is designed for scalable object storage?',
      options: ['Amazon S3', 'Amazon EC2', 'Amazon RDS', 'Amazon VPC'],
      correctAnswer: 0,
      explanation: 'Amazon S3 (Simple Storage Service) provides durable object storage.',
    },
    {
      question: 'What does "auto-scaling" achieve in cloud computing?',
      options: [
        'Automatically adjusts compute capacity based on demand',
        'Automatically translates code between languages',
        'Compresses images in the browser',
        'Removes SSL certificates',
      ],
      correctAnswer: 0,
      explanation: 'Auto-scaling adds or removes instances as traffic fluctuates.',
    },
    {
      question: 'What is a CDN primarily used for?',
      options: [
        'Delivering content from edge locations close to users',
        'Running relational SQL queries',
        'Managing Git branches',
        'Scheduling cron jobs',
      ],
      correctAnswer: 0,
      explanation: 'A Content Delivery Network caches assets near users to reduce latency.',
    },
  ],
  code: [
    {
      question: 'What is the time complexity of binary search on a sorted array of n elements?',
      options: ['O(log n)', 'O(n)', 'O(n log n)', 'O(1)'],
      correctAnswer: 0,
      explanation: 'Binary search halves the search space on each comparison.',
    },
    {
      question: 'Which data structure follows the LIFO (Last In, First Out) principle?',
      options: ['Stack', 'Queue', 'Linked List', 'Hash Table'],
      correctAnswer: 0,
      explanation: 'The last element pushed onto a stack is the first one popped off.',
    },
    {
      question: 'In JavaScript, which method creates a new array with elements that pass a test?',
      options: ['Array.prototype.filter', 'Array.prototype.forEach', 'Array.prototype.push', 'Array.prototype.join'],
      correctAnswer: 0,
      explanation: 'filter() returns a shallow copy containing elements for which the predicate is truthy.',
    },
    {
      question: 'What does HTTP status code 404 indicate?',
      options: ['Resource Not Found', 'Internal Server Error', 'Unauthorized', 'Created'],
      correctAnswer: 0,
      explanation: '404 means the server could not find the requested resource.',
    },
    {
      question: 'Which keyword declares a block-scoped constant in JavaScript?',
      options: ['const', 'var', 'static', 'define'],
      correctAnswer: 0,
      explanation: 'const creates a block-scoped binding whose reference cannot be reassigned.',
    },
  ],
  networking: [
    {
      question: 'Which protocol translates domain names into IP addresses?',
      options: ['DNS', 'HTTP', 'SMTP', 'ARP'],
      correctAnswer: 0,
      explanation: 'The Domain Name System (DNS) resolves human-readable domains to IPs.',
    },
    {
      question: 'Which default port does HTTPS use?',
      options: ['443', '80', '22', '25'],
      correctAnswer: 0,
      explanation: 'HTTPS runs over TLS on TCP port 443 (HTTP uses port 80).',
    },
    {
      question: 'At which OSI layer does IP routing occur?',
      options: ['Network Layer (Layer 3)', 'Transport Layer (Layer 4)', 'Data Link Layer (Layer 2)', 'Application Layer (Layer 7)'],
      correctAnswer: 0,
      explanation: 'Layer 3 handles logical addressing (IP) and packet routing.',
    },
    {
      question: 'Which protocol provides reliable, ordered, connection-oriented delivery?',
      options: ['TCP', 'UDP', 'ICMP', 'ARP'],
      correctAnswer: 0,
      explanation: 'TCP uses handshakes, acknowledgments, and sequence numbers for reliability.',
    },
    {
      question: 'What does CIDR notation /24 represent in IPv4?',
      options: ['255.255.255.0', '255.255.0.0', '255.0.0.0', '255.255.255.255'],
      correctAnswer: 0,
      explanation: '24 leading 1-bits correspond to 255.255.255.0 (256 addresses).',
    },
  ],
};

const SOURCE_LABELS = {
  quizapi: 'QuizAPI',
  gemini: 'AI Generated (Gemini)',
  fallback: 'Built-in Practice Bank',
  "quizapi+gemini": "QuizAPI + Gemini AI",
  "quizapi+gemini+fallback": "QuizAPI + Gemini AI + Fallback",
  "quizapi+fallback": "QuizAPI + Fallback",
  "gemini+fallback": "Gemini AI + Fallback",
};

const QUESTION_TIME_LIMIT = 30;

function normalizeQuestionItem(q) {
  const options = Array.isArray(q?.options) ? q.options : [];
  let correctAnswers = Array.isArray(q?.correctAnswers) ? q.correctAnswers : [];

  if (
    correctAnswers.length === 0 &&
    typeof q?.correctAnswer === 'number' &&
    options[q.correctAnswer] !== undefined
  ) {
    correctAnswers = [options[q.correctAnswer]];
  }

  return {
    question: q.question,
    options,
    correctAnswers,
    explanation: q.explanation || '',
  };
}

const Quiz = () => {
  const { category } = useParams();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [difficulty, setDifficulty] = useState('easy');
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME_LIMIT);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [answeredQuestions, setAnsweredQuestions] = useState([]);
  const [showConfetti, setShowConfetti] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quizTitle, setQuizTitle] = useState('');
  const [questionSource, setQuestionSource] = useState('');
  const [sourceWarning, setSourceWarning] = useState('');

  const scoreRef = useRef(0);
  const answeredRef = useRef([]);
  const quizEndedRef = useRef(false);
  const advanceTimerRef = useRef(null);

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const fetchQuestions = useCallback(async () => {
    clearAdvanceTimer();
    quizEndedRef.current = false;
    scoreRef.current = 0;
    answeredRef.current = [];
    setScore(0);
    setCurrentQuestion(0);
    setShowResult(false);
    setShowConfetti(false);
    setSelectedAnswer(null);
    setFeedback(null);
    setAnsweredQuestions([]);
    setTimeLeft(QUESTION_TIME_LIMIT);
    setSourceWarning('');

    const safeCategory = (category || 'Code').trim();
    const title = safeCategory.charAt(0).toUpperCase() + safeCategory.slice(1);
    setQuizTitle(title);

    try {
      setLoading(true);
      setError(null);

      try {
        const result = await fetchQuizQuestions({
          category: safeCategory,
          difficulty,
          count: 10,
        });
        
        const formatted = (result?.questions || [])
          .map(normalizeQuestionItem)
          .filter((q) => q.question && q.options.length >= 2 && q.correctAnswers.length > 0);

        if (formatted.length > 0) {
          setQuestions(formatted);
          setQuestionSource(SOURCE_LABELS[result.source] || result.source || 'Quiz');
          if (result.source === 'fallback' && result.warning) {
            setSourceWarning('Using built-in fallback questions because live quiz providers were unavailable.');
          }
          setLoading(false);
          return;
        }
      } catch (backendErr) {
        console.warn('Backend quiz endpoint unavailable, using local fallback:', backendErr);
        setSourceWarning('Backend unavailable—loaded built-in practice questions.');
      }

      const key = safeCategory.toLowerCase();
      const bank = (EMERGENCY_FALLBACK_QUESTIONS[key] || EMERGENCY_FALLBACK_QUESTIONS.code).map(
        normalizeQuestionItem
      );
      setQuestions(bank);
      setQuestionSource(SOURCE_LABELS.fallback);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching questions:', err);
      setError(err.message || 'Failed to load quiz questions.');
      setLoading(false);
    }
  }, [category, difficulty]);

  useEffect(() => {
    fetchQuestions();
    return () => clearAdvanceTimer();
  }, [fetchQuestions]);

  const handleQuizEnd = useCallback(async () => {
    if (quizEndedRef.current) return;
    quizEndedRef.current = true;
    clearAdvanceTimer();

    const finalScore = scoreRef.current;
    const totalQuestions = questions.length;
    setShowResult(true);
    setShowConfetti(finalScore > 0);

    if (auth.currentUser && totalQuestions > 0) {
      try {
        const userRef = ref(database, `students/${auth.currentUser.uid}`);
        const snapshot = await get(userRef);
        const userData = snapshot.val() || {};

        const points = finalScore * 10;
        const updatedQuizzes = (userData.quizzesCompleted || 0) + 1;
        const updatedPoints = (userData.points || 0) + points;

        const existingHistory = Array.isArray(userData.quizHistory)
          ? [...userData.quizHistory]
          : userData.quizHistory
            ? Object.values(userData.quizHistory)
            : [];

        const quizResult = {
          date: new Date().toISOString(),
          score: finalScore,
          totalQuestions,
          points,
          category: quizTitle,
          difficulty,
        };
        existingHistory.push(quizResult);

        const completedQuizzes = { ...(userData.completedQuizzes || {}) };
        const categoryAttempts = Array.isArray(completedQuizzes[category])
          ? [...completedQuizzes[category]]
          : completedQuizzes[category]
            ? Object.values(completedQuizzes[category])
            : [];
        categoryAttempts.push(quizResult);
        completedQuizzes[category] = categoryAttempts;

        await update(userRef, {
          name:
            userData.name ||
            auth.currentUser.displayName ||
            auth.currentUser.email?.split('@')[0] ||
            'Student',
          email: userData.email || auth.currentUser.email || '',
          points: updatedPoints,
          quizzesCompleted: updatedQuizzes,
          quizHistory: existingHistory,
          completedQuizzes,
        });
      } catch (saveErr) {
        console.error('Error saving quiz results:', saveErr);
      }
    }
  }, [questions.length, quizTitle, category, difficulty]);

  const goToNextStep = useCallback(
    (currentIdx) => {
      clearAdvanceTimer();
      setSelectedAnswer(null);
      setFeedback(null);
      if (currentIdx < questions.length - 1) {
        setCurrentQuestion(currentIdx + 1);
        setTimeLeft(QUESTION_TIME_LIMIT);
      } else {
        handleQuizEnd();
      }
    },
    [questions.length, handleQuizEnd]
  );

  // Per-question countdown timer
  useEffect(() => {
    if (loading || showResult || questions.length === 0 || selectedAnswer !== null || feedback) {
      return;
    }

    if (timeLeft <= 0) {
      const activeQ = questions[currentQuestion];
      if (!activeQ) return;

      const record = {
        question: activeQ.question,
        selectedAnswer: null,
        correctAnswers: activeQ.correctAnswers,
        isCorrect: false,
        timeout: true,
        explanation: activeQ.explanation || '',
      };

      const updatedAnswers = [...answeredRef.current, record];
      answeredRef.current = updatedAnswers;
      setAnsweredQuestions(updatedAnswers);

      setFeedback({
        type: 'timeout',
        message: `Time's up! Correct answer: ${activeQ.correctAnswers.join(', ')}`,
        explanation: activeQ.explanation || '',
      });

      advanceTimerRef.current = setTimeout(() => {
        goToNextStep(currentQuestion);
      }, 1800);
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft, loading, showResult, questions, currentQuestion, selectedAnswer, feedback, goToNextStep]);

  const handleAnswer = (selectedOption) => {
    if (selectedAnswer !== null || feedback || !questions[currentQuestion]) return;

    const activeQ = questions[currentQuestion];
    const isCorrect = activeQ.correctAnswers.includes(selectedOption);

    setSelectedAnswer(selectedOption);

    if (isCorrect) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      setFeedback({
        type: 'correct',
        message: 'Correct! Well done! (+10 points)',
        explanation: activeQ.explanation || '',
      });
    } else {
      setFeedback({
        type: 'incorrect',
        message: `Incorrect! Correct answer: ${activeQ.correctAnswers.join(', ')}`,
        explanation: activeQ.explanation || '',
      });
    }

    const record = {
      question: activeQ.question,
      selectedAnswer: selectedOption,
      correctAnswers: activeQ.correctAnswers,
      isCorrect,
      timeout: false,
      explanation: activeQ.explanation || '',
    };

    const updatedAnswers = [...answeredRef.current, record];
    answeredRef.current = updatedAnswers;
    setAnsweredQuestions(updatedAnswers);

    advanceTimerRef.current = setTimeout(() => {
      goToNextStep(currentQuestion);
    }, 1800);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 flex items-center justify-center p-4">
        <div className="relative z-10 min-h-[320px] w-full max-w-md bg-gray-800/90 p-8 rounded-xl shadow-xl flex items-center justify-center border border-purple-500/20">
          <div className="text-center">
            <Loader2 className="w-12 h-12 text-teal-400 animate-spin mx-auto mb-4" />
            <p className="text-white text-lg">Loading {quizTitle} ({difficulty}) quiz...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 flex items-center justify-center p-4">
        <div className="relative z-10 min-h-[320px] w-full max-w-md bg-gray-800/90 p-8 rounded-xl shadow-xl flex items-center justify-center border border-red-500/20">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <p className="text-white text-lg mb-2">Error loading quiz</p>
            <p className="text-gray-300 text-sm mb-6">{error}</p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => navigate('/student-dashboard')}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
              >
                Dashboard
              </button>
              <button
                onClick={fetchQuestions}
                className="px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 flex items-center justify-center p-4">
        <div className="relative z-10 text-center text-white bg-gray-800/90 p-8 rounded-xl">
          <p className="mb-4">No questions available for this category. Please try another.</p>
          <button
            onClick={() => navigate('/student-dashboard')}
            className="px-4 py-2 bg-teal-500 rounded-lg hover:bg-teal-600"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (showResult) {
    const percentage = Math.round((score / questions.length) * 100);
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 flex items-center justify-center p-4">
        {showConfetti && <Confetti recycle={false} numberOfPieces={200} />}
        <div className="relative z-10 w-full max-w-3xl bg-gray-800/90 backdrop-blur-md p-8 rounded-xl shadow-xl border border-teal-500/20 my-8">
          <div className="text-center mb-8">
            <Trophy className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
            <h2 className="text-3xl font-bold text-white mb-2">{quizTitle} Quiz Completed!</h2>
            <p className="text-gray-400 text-sm mb-6">
              Accuracy: <span className="text-teal-400 font-semibold">{percentage}%</span> • Earned{' '}
              <span className="text-yellow-400 font-semibold">{score * 10} points</span>
            </p>
            <div className="w-36 h-36 mx-auto mb-4">
              <CircularProgressbar
                value={percentage}
                text={`${score}/${questions.length}`}
                styles={buildStyles({
                  pathColor: score === questions.length ? '#10B981' : '#14B8A6',
                  textColor: '#fff',
                  trailColor: '#2e3748',
                })}
              />
            </div>
          </div>

          <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1 mb-8">
            {answeredQuestions.map((item, idx) => (
              <div
                key={idx}
                className="bg-gray-900/60 border border-white/10 rounded-lg p-4 text-left"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <p className="text-white text-sm font-medium">
                    <span className="text-gray-400 mr-1">Q{idx + 1}.</span>
                    <span>{item.question}</span>
                  </p>
                  {item.timeout ? (
                    <span className="shrink-0 inline-flex items-center text-xs text-yellow-400 bg-yellow-500/10 px-2 py-1 rounded">
                      <Clock className="w-3.5 h-3.5 mr-1" /> Time Out
                    </span>
                  ) : item.isCorrect ? (
                    <span className="shrink-0 inline-flex items-center text-xs text-green-400 bg-green-500/10 px-2 py-1 rounded">
                      <CheckCircle className="w-3.5 h-3.5 mr-1" /> Correct
                    </span>
                  ) : (
                    <span className="shrink-0 inline-flex items-center text-xs text-red-400 bg-red-500/10 px-2 py-1 rounded">
                      <XCircle className="w-3.5 h-3.5 mr-1" /> Incorrect
                    </span>
                  )}
                </div>
                {!item.timeout && (
                  <p className="text-xs text-gray-300">
                    Your answer:{' '}
                    <span className={item.isCorrect ? 'text-green-400' : 'text-red-400'}>
                      {item.selectedAnswer}
                    </span>
                  </p>
                )}
                {!item.isCorrect && (
                  <p className="text-xs text-teal-300 mt-1">
                    Correct answer: <span>{item.correctAnswers.join(', ')}</span>
                  </p>
                )}
                {item.explanation && (
                  <p className="text-xs text-gray-400 mt-1.5">{item.explanation}</p>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-center gap-4">
            <button
              onClick={() => navigate('/student-dashboard')}
              className="flex items-center px-6 py-2.5 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </button>
            <button
              onClick={fetchQuestions}
              className="flex items-center px-6 py-2.5 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Retake Quiz
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeQuestion = questions[currentQuestion];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 py-8 px-4">
      <div className="max-w-4xl mx-auto relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <button
            onClick={() => navigate('/student-dashboard')}
            className="flex items-center text-white hover:text-teal-400 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Dashboard
          </button>

          <div className="flex items-center gap-2 bg-gray-800/80 p-1 rounded-lg border border-white/10">
            {['easy', 'medium', 'hard'].map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficulty(level)}
                className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors ${difficulty === level
                    ? 'bg-teal-500 text-white'
                    : 'text-gray-300 hover:text-white'
                  }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-gray-800/90 backdrop-blur-sm p-8 rounded-xl shadow-xl border border-purple-500/20">
          {sourceWarning && (
            <div className="mb-4 px-3 py-2 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 text-xs">
              {sourceWarning}
            </div>
          )}

          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white">{quizTitle} Quiz</h2>
              {questionSource && (
                <span className="text-xs text-teal-400">
                  Source: {questionSource} • Difficulty: {difficulty}
                </span>
              )}
            </div>
            <div className="flex items-center space-x-6">
              <div className="flex items-center">
                <Clock className={`w-5 h-5 mr-2 ${timeLeft <= 5 ? 'text-red-400' : 'text-white'}`} />
                <span className="text-white font-medium">
                  Time Left:{' '}
                  <span className={timeLeft <= 5 ? 'text-red-400' : 'text-teal-400'}>{timeLeft}s</span>
                </span>
              </div>
              <div className="text-white font-medium">
                Question <span className="text-teal-400">{currentQuestion + 1}</span>/{questions.length}
              </div>
              <div className="text-white font-medium">
                Score: <span className="text-yellow-400">{score}</span>
              </div>
            </div>
          </div>

          {feedback && (
            <div
              className={`mb-6 p-4 rounded-lg border ${feedback.type === 'correct'
                  ? 'bg-green-500/20 border-green-500/40 text-green-300'
                  : feedback.type === 'incorrect'
                    ? 'bg-red-500/20 border-red-500/40 text-red-300'
                    : 'bg-yellow-500/20 border-yellow-500/40 text-yellow-300'
                }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{feedback.message}</p>
                  {feedback.explanation && (
                    <p className="text-xs text-gray-200/90 mt-1">{feedback.explanation}</p>
                  )}
                </div>
                <button
                  onClick={() => goToNextStep(currentQuestion)}
                  className="inline-flex items-center px-3 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition-colors"
                >
                  {currentQuestion < questions.length - 1 ? 'Next' : 'Finish'}
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </button>
              </div>
            </div>
          )}

          <div className="mb-8">
            <h3 className="text-xl text-white font-medium mb-6 leading-relaxed">
              {activeQuestion.question}
            </h3>
            <div className="grid grid-cols-1 gap-4">
              {activeQuestion.options.map((option, index) => {
                const isOptionCorrect = activeQuestion.correctAnswers.includes(option);
                const isSelected = selectedAnswer === option;
                const isRevealed = selectedAnswer !== null || feedback !== null;

                let btnStyle = 'bg-gray-700 text-white hover:bg-gray-600 hover:scale-[1.01]';
                if (isRevealed) {
                  if (isOptionCorrect) {
                    btnStyle = 'bg-green-500 text-white';
                  } else if (isSelected) {
                    btnStyle = 'bg-red-500 text-white';
                  } else {
                    btnStyle = 'bg-gray-700/60 text-gray-300';
                  }
                }

                return (
                  <button
                    key={index}
                    onClick={() => handleAnswer(option)}
                    disabled={isRevealed}
                    className={`p-4 rounded-lg text-left transition-all ${btnStyle}`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="w-full bg-gray-700 h-2 rounded-full overflow-hidden">
            <div
              className="bg-teal-500 h-full transition-all duration-300"
              style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Quiz;
