
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import {
  BookOpen,
  Plus,
  LogOut,
  BookOpenCheck,
  Layers,
  Award,
  Clock,
  AlertCircle
} from 'lucide-react';

import AdminQuizEditor from './AdminQuizEditor';
import QuizResults from './QuizResults';

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '');

const initialQuizData = {
  title: '',
  category: '',
  points: '',
  numberOfQuestions: '',
  timeLimit: '10',
  description: ''
};

// MongoDB API request helper
async function adminRequest(endpoint, options = {}) {
  const token = localStorage.getItem('eduquiz_token');

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token
          ? { Authorization: `Bearer ${token}` }
          : {}),
        ...options.headers
      }
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed with status ${response.status}`
    );
  }

  return data;
}

function AdminPanel() {
  const navigate = useNavigate();

  const { isAdmin, authLoading, logout } = useAuth();

  const [quizData, setQuizData] = useState(initialQuizData);
  const [loading, setLoading] = useState(false);
  const [quizzesLoading, setQuizzesLoading] = useState(true);
  const [activeQuizzes, setActiveQuizzes] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const [error, setError] = useState('');

  // Load managed quizzes from MongoDB
  const loadQuizzes = useCallback(async () => {
    try {
      setQuizzesLoading(true);
      setError('');

      const data = await adminRequest('/api/managed-quizzes');

      setActiveQuizzes(data.quizzes || []);
    } catch (err) {
      console.error('Error loading quizzes:', err);
      setError(err.message || 'Unable to load quizzes.');
    } finally {
      setQuizzesLoading(false);
    }
  }, []);

  // Verify admin using MongoDB JWT authentication
  useEffect(() => {
    if (authLoading) return;

    if (!isAdmin) {
      navigate('/admin-login', { replace: true });
      return;
    }

    loadQuizzes();
  }, [authLoading, isAdmin, navigate, loadQuizzes]);

  // Admin logout
  const handleLogout = () => {
    logout();
    navigate('/admin-login', { replace: true });
  };

  // Create quiz in MongoDB
  const handleCreateQuiz = async (e) => {
    e.preventDefault();

    if (!isAdmin) {
      navigate('/admin-login', { replace: true });
      return;
    }

    setLoading(true);
    setError('');

    try {
      const payload = {
        title: quizData.title.trim(),
        category: quizData.category.trim(),
        points: Number(quizData.points),
        numberOfQuestions: Number(quizData.numberOfQuestions) || 0,
        timeLimit: Number(quizData.timeLimit),
        description: quizData.description.trim()
      };

      const data = await adminRequest('/api/managed-quizzes', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (!data.quiz) {
        throw new Error('Quiz was created but no quiz data was returned.');
      }

      setQuizData(initialQuizData);

      await loadQuizzes();

      setSelectedQuiz(data.quiz._id || data.quiz.id);
      setShowResults(false);

      alert('Quiz created successfully!');
    } catch (err) {
      console.error('Error creating quiz:', err);
      setError(err.message || 'Error creating quiz. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Delete quiz from MongoDB
  const handleDeleteQuiz = async (quizId) => {
    if (!window.confirm('Are you sure you want to delete this quiz?')) {
      return;
    }

    try {
      await adminRequest(`/api/managed-quizzes/${quizId}`, {
        method: 'DELETE'
      });

      setActiveQuizzes((previous) =>
        previous.filter((quiz) => (quiz._id || quiz.id) !== quizId)
      );

      if (selectedQuiz === quizId) {
        setSelectedQuiz(null);
        setShowResults(false);
      }

      alert('Quiz deleted successfully!');
    } catch (err) {
      console.error('Error deleting quiz:', err);
      alert(err.message || 'Error deleting quiz.');
    }
  };

  // Wait for authentication
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500" />
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen relative z-10">

      {/* Background overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 to-blue-900/20 backdrop-blur-sm pointer-events-none" />

      <div className="relative">

        {/* Navigation */}
        <nav className="bg-black/40 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">

              <div className="flex items-center">
                <BookOpenCheck className="h-8 w-8 text-teal-400" />
                <span className="ml-2 text-xl font-semibold text-white">
                  Quiz Master Admin
                </span>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center px-4 py-2 text-gray-300 hover:text-white transition-colors duration-200"
              >
                <LogOut className="h-5 w-5 mr-2" />
                Logout
              </button>

            </div>
          </div>
        </nav>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

          {!selectedQuiz ? (
            <>

              {/* Create Quiz Form */}
              <div className="bg-black/20 backdrop-blur-md rounded-xl shadow-2xl p-6 mb-8 border border-white/20 hover:border-teal-500/30 transition-all duration-300">

                <div className="flex items-center mb-6">
                  <Plus className="h-6 w-6 text-teal-400 mr-2" />
                  <h2 className="text-2xl font-bold text-white">
                    Create New Quiz
                  </h2>
                </div>

                <form onSubmit={handleCreateQuiz} className="space-y-6">

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                    {/* Quiz Title */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        Quiz Title
                      </label>

                      <input
                        type="text"
                        required
                        maxLength={120}
                        className="w-full px-4 py-3 rounded-lg border border-white/20 bg-black/40 text-white placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all duration-200"
                        value={quizData.title}
                        onChange={(e) =>
                          setQuizData({
                            ...quizData,
                            title: e.target.value
                          })
                        }
                        placeholder="Enter quiz title"
                      />
                    </div>

                    {/* Category */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        Category
                      </label>

                      <input
                        type="text"
                        required
                        maxLength={80}
                        className="w-full px-4 py-3 rounded-lg border border-white/20 bg-black/40 text-white placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all duration-200"
                        value={quizData.category}
                        onChange={(e) =>
                          setQuizData({
                            ...quizData,
                            category: e.target.value
                          })
                        }
                        placeholder="Enter category"
                      />
                    </div>

                    {/* Points */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        Points
                      </label>

                      <input
                        type="number"
                        required
                        min="1"
                        max="10000"
                        className="w-full px-4 py-3 rounded-lg border border-white/20 bg-black/40 text-white placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all duration-200"
                        value={quizData.points}
                        onChange={(e) =>
                          setQuizData({
                            ...quizData,
                            points: e.target.value
                          })
                        }
                        placeholder="Enter points"
                      />
                    </div>

                    {/* Time Limit */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        Time Limit (minutes)
                      </label>

                      <input
                        type="number"
                        required
                        min="1"
                        max="180"
                        className="w-full px-4 py-3 rounded-lg border border-white/20 bg-black/40 text-white placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all duration-200"
                        value={quizData.timeLimit}
                        onChange={(e) =>
                          setQuizData({
                            ...quizData,
                            timeLimit: e.target.value
                          })
                        }
                        placeholder="Enter time limit in minutes"
                      />
                    </div>

                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Description
                    </label>

                    <textarea
                      required
                      maxLength={1000}
                      className="w-full px-4 py-3 rounded-lg border border-white/20 bg-black/40 text-white placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all duration-200"
                      value={quizData.description}
                      onChange={(e) =>
                        setQuizData({
                          ...quizData,
                          description: e.target.value
                        })
                      }
                      placeholder="Enter quiz description"
                      rows="3"
                    />
                  </div>

                  {error && (
                    <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                      {error}
                    </div>
                  )}

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-teal-500 to-emerald-500 text-white py-3 px-4 rounded-lg hover:from-teal-400 hover:to-emerald-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 transform transition-all duration-200 disabled:opacity-50 hover:scale-[1.02] active:scale-[0.98] disabled:hover:scale-100"
                  >
                    {loading ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                        Creating Quiz...
                      </div>
                    ) : (
                      'Create Quiz'
                    )}
                  </button>

                </form>
              </div>

              {/* Active Quizzes */}
              <div className="bg-black/30 backdrop-blur-md rounded-xl shadow-2xl p-6 border border-white/20 hover:border-teal-500/30 transition-all duration-300">

                <div className="flex items-center mb-6">
                  <Layers className="h-6 w-6 text-teal-400 mr-2" />
                  <h2 className="text-2xl font-bold text-white">
                    Active Quizzes
                  </h2>
                </div>

                {quizzesLoading ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-500" />
                  </div>
                ) : activeQuizzes.length === 0 ? (
                  <p className="text-gray-400 text-sm">
                    No quizzes created yet. Use the form above to create your first quiz.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                    {activeQuizzes.map((quiz) => {
                      const quizId = quiz._id || quiz.id;

                      return (
                        <div
                          key={quizId}
                          className="group bg-black/40 rounded-lg p-6 border border-white/10 hover:border-teal-500/50 transition-all duration-300 hover:transform hover:scale-[1.02]"
                        >

                          <h3 className="text-lg font-semibold text-white mb-3 group-hover:text-teal-400 transition-colors">
                            {quiz.title}
                          </h3>

                          <div className="space-y-2">

                            <p className="text-sm text-gray-300 flex items-center">
                              <BookOpen className="w-4 h-4 mr-2 text-teal-400" />
                              {quiz.category}
                            </p>

                            <p className="text-sm text-gray-300 flex items-center">
                              <Award className="w-4 h-4 mr-2 text-teal-400" />
                              {quiz.points} points
                            </p>

                            <p className="text-sm text-gray-300 flex items-center">
                              <Clock className="w-4 h-4 mr-2 text-teal-400" />
                              {quiz.timeLimit} min
                            </p>

                            <p className="text-sm text-gray-300 flex items-center">
                              <AlertCircle className="w-4 h-4 mr-2 text-teal-400 shrink-0" />
                              {quiz.description}
                            </p>

                          </div>

                          <div className="mt-4 flex space-x-2">

                            <button
                              onClick={() => {
                                setSelectedQuiz(quizId);
                                setShowResults(false);
                              }}
                              className="flex-1 px-4 py-2 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-lg hover:from-teal-400 hover:to-emerald-400 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() => {
                                setSelectedQuiz(quizId);
                                setShowResults(true);
                              }}
                              className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg hover:from-blue-400 hover:to-indigo-400 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
                            >
                              Results
                            </button>

                            <button
                              onClick={() => handleDeleteQuiz(quizId)}
                              className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-lg hover:from-red-400 hover:to-pink-400 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
                            >
                              Delete
                            </button>

                          </div>
                        </div>
                      );
                    })}

                  </div>
                )}

              </div>

            </>
          ) : (

            /* Quiz Editor / Results */
            <div className="bg-black/30 backdrop-blur-md rounded-xl shadow-2xl p-6 border border-white/20">

              <button
                onClick={() => {
                  setSelectedQuiz(null);
                  setShowResults(false);
                }}
                className="mb-6 text-gray-400 hover:text-white flex items-center group transition-all duration-200"
              >
                <span className="transform group-hover:-translate-x-1 transition-transform duration-200">
                  ←
                </span>

                <span className="ml-2">
                  Back to Quizzes
                </span>
              </button>

              {showResults ? (
                <QuizResults quizId={selectedQuiz} />
              ) : (
                <AdminQuizEditor quizId={selectedQuiz} />
              )}

            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default AdminPanel;
