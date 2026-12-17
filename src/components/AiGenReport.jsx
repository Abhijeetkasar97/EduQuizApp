
import { useEffect, useState } from "react";
import { Brain, Loader2, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { generateContent, parseJsonFromAI } from "../services/generateContent";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function buildLocalFallbackReport(studentData) {
  const rawHistory = studentData?.quizHistory;
  const history = Array.isArray(rawHistory)
    ? rawHistory
    : rawHistory
    ? Object.values(rawHistory)
    : [];

  if (history.length === 0) {
    return {
      "Overall Progress": [
        `Welcome ${studentData?.name || "Student"}! You currently have ${studentData?.points || 0} points.`,
        "Complete a few quizzes across your chosen interests to unlock personalized performance insights.",
      ],
      Recommendations: [
        "Start with a category quiz from your dashboard to establish your baseline score.",
        "Use the AI Assistant in the bottom-right corner whenever you want a concept explained.",
      ],
    };
  }

  const byCategory = {};
  let totalPct = 0;
  let validAttempts = 0;

  for (const item of history) {
    if (!item?.totalQuestions || item.totalQuestions <= 0) continue;

    const pct = (item.score / item.totalQuestions) * 100;
    totalPct += pct;
    validAttempts++;

    const cat = item.category || "General";

    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(pct);
  }

  const avg = validAttempts ? totalPct / validAttempts : 0;

  const categoryAvgs = Object.entries(byCategory).map(([cat, scores]) => ({
    cat,
    avg: scores.reduce((a, b) => a + b, 0) / scores.length,
  }));

  const strengths = categoryAvgs
    .filter((c) => c.avg >= 70)
    .map(
      (c) =>
        `Strong performance in ${c.cat} with an average score of ${c.avg.toFixed(0)}%.`
    );

  const improvements = categoryAvgs
    .filter((c) => c.avg < 70)
    .map(
      (c) =>
        `Review core concepts in ${c.cat} (current average: ${c.avg.toFixed(0)}%).`
    );

  return {
    "Overall Progress": [
      `Completed ${history.length} quiz${history.length === 1 ? "" : "zes"} with an average accuracy of ${avg.toFixed(1)}%.`,
      `Total accumulated points: ${studentData?.points || 0}.`,
    ],
    Strengths:
      strengths.length > 0
        ? strengths
        : ["Consistent quiz participation—keep practicing to push categories above 70%."],
    "Areas for Improvement":
      improvements.length > 0
        ? improvements
        : ["Challenge yourself with harder topics or live quizzes to expand your range."],
    Recommendations: [
      "Revisit questions you missed in the post-quiz review and ask the AI Assistant for deeper explanations.",
    ],
  };
}

const AiGenReport = ({ studentId }) => {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        setReport(null);

        const token = localStorage.getItem("eduquiz_token");

        if (!token) {
          throw new Error("Please log in to view your progress report.");
        }

        const response = await fetch(`${API_URL}/api/users/me/progress`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch student progress.");
        }

        const student = data.student;

        if (!student) {
          throw new Error("Student profile not found.");
        }

        const historyList = Array.isArray(data.quizHistory)
          ? data.quizHistory
          : [];

        const studentData = {
          name: student.name,
          points: student.points || 0,
          quizzesCompleted: student.quizzesCompleted || 0,
          profile: student.profile || {},
          quizHistory: historyList,
        };

        if (historyList.length === 0) {
          if (!cancelled) {
            setReport(buildLocalFallbackReport(studentData));
          }
          return;
        }

        const summaryPayload = {
          name: studentData.name,
          points: studentData.points,
          quizzesCompleted: studentData.quizzesCompleted,
          interests: studentData.profile?.interests || [],
          recentQuizzes: historyList.slice(-10),
        };

        const prompt = `Analyze the student's past performance and generate a concise progress report with areas of improvement: ${JSON.stringify(
          summaryPayload
        )}. Return ONLY a JSON object where each key is a section title (e.g., "Strengths", "Areas for Improvement", "Overall Progress", "Recommendations") and each value is an array of strings. Do not include markdown backticks or extra text.`;

        try {
          const aiResponse = await generateContent(prompt);
          const parsed = parseJsonFromAI(aiResponse);

          if (
            !parsed ||
            typeof parsed !== "object" ||
            Array.isArray(parsed)
          ) {
            throw new Error("Invalid AI report response.");
          }

          const normalized = Object.fromEntries(
            Object.entries(parsed).map(([key, value]) => [
              key,
              Array.isArray(value) ? value.map(String) : [String(value)],
            ])
          );

          if (!cancelled) setReport(normalized);
        } catch (aiErr) {
          console.warn("Falling back to local progress summary:", aiErr);

          if (!cancelled) {
            setReport(buildLocalFallbackReport(studentData));
          }
        }
      } catch (err) {
        console.error("Error generating AI report:", err);

        if (!cancelled) {
          setError(err.message || "Failed to generate progress report.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [studentId]);

  if (loading) {
    return (
      <div className="min-h-[200px] flex flex-col items-center justify-center text-gray-400">
        <Loader2 className="h-8 w-8 animate-spin mb-4" />
        <p className="text-sm">Analyzing your progress...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[200px] flex flex-col items-center justify-center text-red-400">
        <AlertTriangle className="h-8 w-8 mb-4" />
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-[200px] flex flex-col items-center justify-center text-gray-400">
        <Brain className="h-8 w-8 mb-4" />
        <p className="text-sm">
          No progress data available. Keep engaging with quizzes to get insights!
        </p>
      </div>
    );
  }

  const sectionIcons = {
    Strengths: "✨",
    "Areas for Improvement": "🎯",
    "Overall Progress": "📈",
    Recommendations: "💡",
    "Learning Path": "🛣️",
    "Next Steps": "👣",
  };

  const sectionColors = {
    Strengths: "text-green-400",
    "Areas for Improvement": "text-yellow-400",
    "Overall Progress": "text-blue-400",
    Recommendations: "text-purple-400",
    "Learning Path": "text-teal-400",
    "Next Steps": "text-pink-400",
  };

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {Object.entries(report).map(([title, points], index) => (
        <motion.div
          key={title}
          className="bg-gray-800/30 backdrop-blur-sm rounded-xl p-6 border border-purple-500/10 hover:border-purple-500/30 transition-colors duration-300"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: index * 0.1 }}
        >
          <div className="flex items-center gap-3 mb-4">
            <span className="text-2xl" role="img" aria-label={title}>
              {sectionIcons[title] || "📊"}
            </span>
            <h3 className={`text-lg font-semibold ${sectionColors[title] || "text-white"}`}>
              {title}
            </h3>
          </div>

          <ul className="space-y-3">
            {points.map((point, pointIndex) => (
              <li
                key={pointIndex}
                className="text-gray-300 text-sm leading-relaxed flex items-start gap-2"
              >
                <span className="text-purple-400 mt-1">•</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      ))}
    </motion.div>
  );
};

export default AiGenReport;
