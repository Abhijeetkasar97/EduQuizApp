
import VocabularyWord from "../models/VocabularyWord.js";

// GET /api/vocabulary/words
export const getExistingWords = async (_req, res, next) => {
  try {
    const words = await VocabularyWord.find()
      .select("word -_id")
      .lean();

    res.status(200).json({
      success: true,
      words: words.map((item) => item.word),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/vocabulary/words
export const saveVocabularyWord = async (req, res, next) => {
  try {
    const word = req.body.word?.trim().toLowerCase();
    const meaning = req.body.meaning?.trim();

    if (!word || !meaning) {
      return res.status(400).json({
        success: false,
        message: "Word and meaning are required.",
      });
    }

    const savedWord = await VocabularyWord.findOneAndUpdate(
      { word },
      { $setOnInsert: { word, meaning } },
      { returnDocument: "after", upsert: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      word: savedWord,
    });
  } catch (error) {
    next(error);
  }
};
