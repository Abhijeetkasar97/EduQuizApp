
import React, { useEffect, useState } from "react";
import { Award, Clock, BarChart, AlertTriangle } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function QuizResults({ quizId }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchResults = async () => {
      if (!quizId) {
        setResults([]);
        setError("Quiz ID is missing.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("eduquiz_token");

        if (!token) {
          throw new Error("Please log in to view quiz results.");
        }

        const response = await fetch(
          `${API_URL}/api/managed-quizzes/${quizId}/results`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch quiz results.");
        }

        const formattedResults = Array.isArray(data.results)
          ? data.results
          : [];

        if (!cancelled) {
          setResults(
            formattedResults.sort(
              (a, b) =>
                b.score - a.score ||
                new Date(b.completedAt) - new Date(a.completedAt)
            )
          );
        }
      } catch (err) {
        console.error("Error fetching quiz results:", err);

        if (!cancelled) {
          setError(err.message || "Something went wrong.");
          setResults([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchResults();

    return () => {
      cancelled = true;
    };
  }, [quizId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
        <div className="flex flex-col items-center justify-center py-8 text-red-400">
          <AlertTriangle className="h-8 w-8 mb-3" />
          <p className="text-sm text-center">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
      <h3 className="text-xl font-bold text-white mb-6 flex items-center">
        <Award className="h-6 w-6 text-teal-400 mr-2" />
        Quiz Results
      </h3>

      {results.length === 0 ? (
        <p className="text-gray-400 text-center py-8">No results yet</p>
      ) : (
        <div className="space-y-4">
          {results.map((result, index) => (
            <div
              key={result.id || result.userId || index}
              className="bg-black/40 rounded-lg p-4 border border-white/10"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center">
                      <span className="text-white font-bold">
                        #{index + 1}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-white font-medium">
                      {result.studentName || "Unknown Student"}
                    </h4>

                    <div className="flex items-center space-x-4 text-sm text-gray-400">
                      <span className="flex items-center">
                        <BarChart className="h-4 w-4 mr-1" />
                        Score: {result.score}/{result.totalQuestions}
                      </span>

                      <span className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        Time: {Math.round(result.timeTaken || 0)}s
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-2xl font-bold text-teal-400">
                    {result.totalQuestions
                      ? Math.round(
                          (result.score / result.totalQuestions) * 100
                        )
                      : 0}
                    %
                  </div>

                  <div className="text-sm text-gray-400">
                    {result.completedAt
                      ? new Date(result.completedAt).toLocaleDateString()
                      : "N/A"}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default QuizResults;
