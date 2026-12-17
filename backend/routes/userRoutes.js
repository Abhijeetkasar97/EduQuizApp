
import express from "express";

import {
  getMyProfile,
  updateMyProfile,
  getMyProgress,
  getLeaderboard,
} from "../controllers/userController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/leaderboard", protect, getLeaderboard);
router.get("/me", protect, getMyProfile);
router.put("/me/profile", protect, updateMyProfile);
router.get("/me/progress", protect, getMyProgress);

export default router;
