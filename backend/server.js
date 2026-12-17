import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { aiConfig } from './config/aiConfig.js';
import aiRoutes from './routes/aiRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import quizRoutes from "./routes/quizRoutes.js";

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
      if (aiConfig.frontendOrigins.includes(origin) || (process.env.NODE_ENV !== 'production' && isLocalhost)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use("/api/quizzes", quizRoutes);
app.use(express.json({ limit: '100kb' }));

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many AI requests from this client. Please wait a few minutes and try again.',
    code: 'RATE_LIMITED',
  },
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/ai', aiLimiter, aiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const currentFilePath = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFilePath) {
  app.listen(aiConfig.port, () => {
    console.log(`EduQuiz backend listening on http://localhost:${aiConfig.port}`);
  });
}

export default app;
