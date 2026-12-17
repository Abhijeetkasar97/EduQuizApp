
import dotenv from "dotenv";
dotenv.config();

import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/authRoutes.js";
import { aiConfig } from "./config/aiConfig.js";
import aiRoutes from "./routes/aiRoutes.js";
import quizRoutes from "./routes/quizRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import managedQuizRoutes from "./routes/managedQuizRoutes.js";
import practiceQuizRoutes from "./routes/practiceQuizRoutes.js";
import vocabularyRoutes from "./routes/vocabularyRoutes.js";
import connectDB from "./config/db.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/errorHandler.js";

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);

      const isLocalhost =
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

      if (
        aiConfig.frontendOrigins.includes(origin) ||
        (process.env.NODE_ENV !== "production" && isLocalhost)
      ) {
        return callback(null, true);
      }

      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "100kb" }));

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    database: "application-running",
  });
});

// Application authentication
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/managed-quizzes", managedQuizRoutes);
app.use("/api/practice-quizzes", practiceQuizRoutes);
app.use("/api/vocabulary", vocabularyRoutes);

// External QuizAPI integration
app.use("/api/quizzes", quizRoutes);

// Existing AI rate limiter
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many AI requests from this client. Please wait a few minutes and try again.",
    code: "RATE_LIMITED",
  },
});

app.use("/api/ai", aiLimiter, aiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const currentFilePath = fileURLToPath(import.meta.url);

if (process.argv[1] && path.resolve(process.argv[1]) === currentFilePath) {
  const startServer = async () => {
    try {
      await connectDB();

      const PORT = process.env.PORT || aiConfig.port || 5000;

      app.listen(PORT, "0.0.0.0", () => {
        console.log(`EduQuiz backend listening on port ${PORT}`);
      });
    } catch (error) {
      console.error("Backend startup failed:", error.message);
      process.exit(1);
    }
  };

  startServer();
}

export default app;


