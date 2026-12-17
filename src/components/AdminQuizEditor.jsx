
import React, { useState, useEffect, useCallback } from "react";
import {
  Clock,
  HelpCircle,
  Plus,
  Trash2,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const INITIAL_QUESTION = {
  question: "",
  options: ["", "", "", ""],
  correctAnswer: 0,
  timeLimit: 30,
};

function AdminQuizEditor({ quizId, onClose }) {
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState({
    ...INITIAL_QUESTION,
    options: [...INITIAL_QUESTION.options],
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem("eduquiz_token");

    if (!token) {
      throw new Error("Authentication required. Please log in again.");
    }

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  }, []);

  // Load questions from MongoDB
  const loadQuizQuestions = useCallback(async () => {
    if (!quizId) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/managed-quizzes/${quizId}/questions`,
        {
          method: "GET",
          headers: getAuthHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load questions.");
      }

      setQuestions(data.questions || []);
    } catch (err) {
      console.error("Error loading questions:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [quizId, getAuthHeaders]);

  useEffect(() => {
    loadQuizQuestions();
  }, [loadQuizQuestions]);

  const handleQuestionChange = (e) => {
    setCurrentQuestion((previous) => ({
      ...previous,
      question: e.target.value,
    }));
  };

  const handleOptionChange = (index, value) => {
    setCurrentQuestion((previous) => {
      const newOptions = [...previous.options];
      newOptions[index] = value;

      return {
        ...previous,
        options: newOptions,
      };
    });
  };

  const saveQuestions = async (updatedQuestions) => {
    const response = await fetch(
      `${API_URL}/api/managed-quizzes/${quizId}/questions`,
      {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          questions: updatedQuestions,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to save questions.");
    }

    setQuestions(data.questions || updatedQuestions);
  };

  // Add a question to MongoDB
  const handleAddQuestion = async () => {
    if (
      !currentQuestion.question.trim() ||
      currentQuestion.options.some((option) => !option.trim())
    ) {
      setError("Please fill in the question and all four options.");
      return;
    }

    if (
      currentQuestion.timeLimit < 10 ||
      currentQuestion.timeLimit > 300
    ) {
      setError("Time limit must be between 10 and 300 seconds.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const newQuestion = {
        question: currentQuestion.question.trim(),
        options: currentQuestion.options.map((option) => option.trim()),
        correctAnswer: currentQuestion.correctAnswer,
        timeLimit: currentQuestion.timeLimit,
      };

      await saveQuestions([...questions, newQuestion]);

      setCurrentQuestion({
        ...INITIAL_QUESTION,
        options: [...INITIAL_QUESTION.options],
      });
    } catch (err) {
      console.error("Error adding question:", err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Delete a question from MongoDB
  const handleDeleteQuestion = async (index) => {
    if (!window.confirm("Are you sure you want to delete this question?")) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      const updatedQuestions = questions.filter(
        (_, questionIndex) => questionIndex !== index
      );

      await saveQuestions(updatedQuestions);
    } catch (err) {
      console.error("Error deleting question:", err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-white flex items-center">
          <HelpCircle className="h-6 w-6 text-teal-400 mr-2" />
          Quiz Questions Editor
        </h3>

        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-300 hover:text-white"
          >
            Close
          </button>
        )}
      </div>

      {error && (
        <div className="mb-5 rounded-lg border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-gray-300 py-6 text-center">
          Loading questions...
        </p>
      ) : (
        <div className="space-y-6">
          {/* Question Input */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Question
            </label>

            <textarea
              value={currentQuestion.question}
              onChange={handleQuestionChange}
              className="w-full px-4 py-3 rounded-lg border border-white/20 bg-black/60 text-white resize-none"
              rows="3"
              placeholder="Enter your question"
            />
          </div>

          {/* Options */}
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-300">
              Options (Select the correct answer)
            </label>

            {currentQuestion.options.map((option, index) => (
              <div key={index} className="flex items-center space-x-4">
                <input
                  type="radio"
                  name="correctAnswer"
                  checked={currentQuestion.correctAnswer === index}
                  onChange={() =>
                    setCurrentQuestion((previous) => ({
                      ...previous,
                      correctAnswer: index,
                    }))
                  }
                  className="text-teal-500 focus:ring-teal-500"
                />

                <input
                  type="text"
                  value={option}
                  onChange={(e) =>
                    handleOptionChange(index, e.target.value)
                  }
                  placeholder={`Option ${index + 1}`}
                  className="flex-1 px-4 py-2 rounded-lg border border-white/20 bg-black/60 text-white"
                />
              </div>
            ))}
          </div>

          {/* Time Limit */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center">
              <Clock className="h-4 w-4 mr-2" />
              Time Limit (seconds)
            </label>

            <input
              type="number"
              value={currentQuestion.timeLimit}
              onChange={(e) =>
                setCurrentQuestion((previous) => ({
                  ...previous,
                  timeLimit: Number(e.target.value),
                }))
              }
              min="10"
              max="300"
              className="w-full px-4 py-2 rounded-lg border border-white/20 bg-black/60 text-white"
            />
          </div>

          <button
            onClick={handleAddQuestion}
            disabled={saving}
            className="w-full bg-teal-500 text-white py-3 px-4 rounded-lg hover:bg-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 transform transition-all duration-200 disabled:opacity-50 flex items-center justify-center"
          >
            <Plus className="h-5 w-5 mr-2" />
            {saving ? "Saving..." : "Add Question"}
          </button>
        </div>
      )}

      {/* Questions List */}
      <div className="mt-8">
        <h4 className="text-lg font-semibold text-white mb-4">
          Added Questions ({questions.length})
        </h4>

        <div className="space-y-4">
          {questions.map((question, index) => (
            <div
              key={question._id || index}
              className="bg-black/40 rounded-lg p-4 border border-white/10"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="text-white font-medium mb-2">
                    {question.question}
                  </p>

                  <div className="space-y-1">
                    {question.options.map((option, optionIndex) => (
                      <p
                        key={optionIndex}
                        className={`text-sm ${
                          optionIndex === question.correctAnswer
                            ? "text-teal-400 font-medium"
                            : "text-gray-400"
                        }`}
                      >
                        {optionIndex + 1}. {option}
                      </p>
                    ))}
                  </div>

                  <p className="text-sm text-gray-400 mt-2">
                    Time limit: {question.timeLimit} seconds
                  </p>
                </div>

                <button
                  onClick={() => handleDeleteQuestion(index)}
                  disabled={saving}
                  className="text-red-400 hover:text-red-300 p-2 disabled:opacity-50"
                  title="Delete question"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            </div>
          ))}

          {!loading && questions.length === 0 && (
            <p className="text-gray-400 text-center py-5">
              No questions added yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminQuizEditor;
