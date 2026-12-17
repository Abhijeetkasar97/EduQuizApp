
import express from "express";

import {
  getManagedQuizzes,
  createManagedQuiz,
  deleteManagedQuiz,
  getManagedQuizQuestions,
  updateManagedQuizQuestions,
  getManagedQuizResults,
  getAvailableManagedQuizzes,
  getManagedQuizForStudent,
  submitManagedQuizAttempt,
} from "../controllers/managedQuizController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Student routes
router.get(
  "/available",
  authorizeRoles("student"),
  getAvailableManagedQuizzes
);

router.get(
  "/:id/play",
  authorizeRoles("student"),
  getManagedQuizForStudent
);

router.post(
  "/:id/attempts",
  authorizeRoles("student"),
  submitManagedQuizAttempt
);

// Admin-only routes
router.use(authorizeRoles("admin"));

router.get("/", getManagedQuizzes);
router.post("/", createManagedQuiz);

router.get("/:id/questions", getManagedQuizQuestions);
router.put("/:id/questions", updateManagedQuizQuestions);

router.get("/:id/results", getManagedQuizResults);
router.delete("/:id", deleteManagedQuiz);

export default router;
