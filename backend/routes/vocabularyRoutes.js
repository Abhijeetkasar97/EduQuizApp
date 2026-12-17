import express from "express";

import {
  getExistingWords,
  saveVocabularyWord,
} from "../controllers/vocabularyController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/words", protect, getExistingWords);
router.post("/words", protect, saveVocabularyWord);

export default router;
