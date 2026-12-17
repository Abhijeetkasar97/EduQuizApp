
import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (options) =>
          Array.isArray(options) &&
          options.length === 4 &&
          options.every(
            (option) =>
              typeof option === "string" &&
              option.trim().length > 0
          ),
        message: "Each question must have exactly four non-empty options.",
      },
    },
    correctAnswer: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
    },
    timeLimit: {
      type: Number,
      default: 30,
      min: 10,
      max: 300,
    },
  },
  { _id: true }
);

const managedQuizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    points: {
      type: Number,
      required: true,
      min: 0,
    },
    numberOfQuestions: {
      type: Number,
      default: 0,
      min: 0,
    },
    timeLimit: {
      type: Number,
      required: true,
      min: 1,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    active: {
      type: Boolean,
      default: true,
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

managedQuizSchema.index({ active: 1, createdAt: -1 });

const ManagedQuiz = mongoose.model("ManagedQuiz", managedQuizSchema);

export default ManagedQuiz;
