import { Router } from 'express';
import {
  handleGenerate,
  handleChat,
  handleQuiz,
  handleHealth,
} from '../controllers/aiController.js';

const router = Router();

router.get('/health', handleHealth);
router.post('/generate', handleGenerate);
router.post('/chat', handleChat);
router.post('/quiz', handleQuiz);

export default router;
