
import express from "express";

import { submitPracticeQuizAttempt } from "../controllers/practiceQuizController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("student"));

router.post("/attempts", submitPracticeQuizAttempt);

export default router;
