import { useEffect, useState } from "react";
import { Brain, Loader2, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { ref, get } from "firebase/database";
import { database } from "../firebase";
import { generateContent, parseJsonFromAI } from "../services/generateContent";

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
      "Recommendations": [
        "Start with a category quiz from your dashboard to establish your baseline score.",
        "Use the AI Assistant in the bottom-right corner whenever you want a concept explained.",
      ],
    };
  }

  const byCategory = {};
  let totalPct = 0;

  for (const item of history) {
    if (!item?.totalQuestions) continue;
    const pct = (item.score / item.totalQuestions) * 100;
    totalPct += pct;
    const cat = item.category || "General";
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(pct);
  }

  const avg = history.length ? totalPct / history.length : 0;
  const categoryAvgs = Object.entries(byCategory).map(([cat, scores]) => ({
    cat,
    avg: scores.reduce((a, b) => a + b, 0) / scores.length,
  }));

  const strengths = categoryAvgs
    .filter((c) => c.avg >= 70)
    .map((c) => `Strong performance in ${c.cat} with an average score of ${c.avg.toFixed(0)}%.`);

  const improvements = categoryAvgs
    .filter((c) => c.avg < 70)
    .map((c) => `Review core concepts in ${c.cat} (current average: ${c.avg.toFixed(0)}%).`);

  return {
    "Overall Progress": [
      `Completed ${history.length} quiz${history.length === 1 ? "" : "zes"} with an average accuracy of ${avg.toFixed(1)}%.`,
      `Total accumulated points: ${studentData?.points || 0}.`,
    ],
    "Strengths":
      strengths.length > 0
        ? strengths
        : ["Consistent quiz participation—keep practicing to push categories above 70%."],
    "Areas for Improvement":
      improvements.length > 0
        ? improvements
        : ["Challenge yourself with harder topics or live quizzes to expand your range."],
    "Recommendations": [
      "Revisit questions you missed in the post-quiz review and ask the AI Assistant for deeper explanations.",
    ],
  };
}

const AiGenReport = ({ studentId }) => {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const snapshot = await get(ref(database, `students/${studentId}`));
        if (!snapshot.exists()) {
          setReport(null);
          return;
        }

        const studentData = snapshot.val();
        const rawHistory = studentData?.quizHistory;
        const historyList = Array.isArray(rawHistory)
          ? rawHistory
          : rawHistory
          ? Object.values(rawHistory)
          : [];

        if (historyList.length === 0) {
          setReport(buildLocalFallbackReport(studentData));
          return;
        }

        const summaryPayload = {
          name: studentData.name,
          points: studentData.points || 0,
          quizzesCompleted: studentData.quizzesCompleted || 0,
          interests: studentData.profile?.interests || [],
          recentQuizzes: historyList.slice(-10),
        };

        const prompt = `Analyze the student's past performance and generate a concise progress report with areas of improvement: ${JSON.stringify(
          summaryPayload
        )}. Return ONLY a JSON object where each key is a section title (e.g., "Strengths", "Areas for Improvement", "Overall Progress", "Recommendations") and each value is an array of strings. Do not include markdown backticks or extra text.`;

        try {
          const aiResponse = await generateContent(prompt);
          const parsed = parseJsonFromAI(aiResponse);
          const normalized = Object.fromEntries(
            Object.entries(parsed).map(([k, v]) => [k, Array.isArray(v) ? v : [String(v)]])
          );
          setReport(normalized);
        } catch (aiErr) {
          console.warn("Falling back to local progress summary:", aiErr);
          setReport(buildLocalFallbackReport(studentData));
        }
      } catch (err) {
        console.error("Error generating AI report:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (studentId) {
      fetchData();
    } else {
      setLoading(false);
    }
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
        <p className="text-sm">No progress data available. Keep engaging with quizzes to get insights!</p>
      </div>
    );
  }

  const sectionIcons = {
    "Strengths": "✨",
    "Areas for Improvement": "🎯",
    "Overall Progress": "📈",
    "Recommendations": "💡",
    "Learning Path": "🛣️",
    "Next Steps": "👣",
  };

  const sectionColors = {
    "Strengths": "text-green-400",
    "Areas for Improvement": "text-yellow-400",
    "Overall Progress": "text-blue-400",
    "Recommendations": "text-purple-400",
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
              {sectionIcons[title] || "📝"}
            </span>
            <h3 className={`text-lg font-semibold ${sectionColors[title] || "text-white"}`}>
              {title}
            </h3>
          </div>
          <ul className="space-y-3">
            {points.map((point, idx) => (
              <motion.li
                key={idx}
                className="flex items-start gap-3 text-gray-300 hover:text-white transition-colors duration-200"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, delay: index * 0.1 + idx * 0.05 }}
              >
                <div className="min-w-[24px] h-6 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-purple-400" />
                </div>
                <span className="text-sm leading-6">{point}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      ))}
    </motion.div>
  );
};

export default AiGenReport;
