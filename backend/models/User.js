
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },
    points: {
      type: Number,
      default: 0,
      min: 0,
    },
    quizzesCompleted: {
      type: Number,
      default: 0,
      min: 0,
    },
    profile: {
      phone: {
        type: String,
        default: "",
        trim: true,
      },
      institution: {
        type: String,
        default: "",
        trim: true,
      },
      qualification: {
        type: String,
        default: "",
        trim: true,
      },
      yearOfPassing: {
        type: String,
        default: "",
      },
      education: {
        type: String,
        default: "",
        trim: true,
      },
      interests: {
        type: [String],
        default: [],
      },
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;
