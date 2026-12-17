
import mongoose from "mongoose";

const vocabularyWordSchema = new mongoose.Schema(
  {
    word: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    meaning: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);


const VocabularyWord = mongoose.model(
  "VocabularyWord",
  vocabularyWordSchema
);

export default VocabularyWord;

