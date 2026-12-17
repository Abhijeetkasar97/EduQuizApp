
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

import User from "../models/User.js";

dotenv.config();

const rl = readline.createInterface({ input, output });

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const email = (
    await rl.question("Enter student email: ")
  ).trim().toLowerCase();

  const password = await rl.question("Enter new password (minimum 12 characters): ");

  if (password.length < 12) {
    throw new Error("Password must contain at least 12 characters.");
  }

  const user = await User.findOne({ email });

  if (!user) {
    throw new Error("Student account not found.");
  }

  if (user.role !== "student") {
    throw new Error("This account is not a student account.");
  }

  user.password = await bcrypt.hash(password, 12);
  await user.save();

  console.log("Student password reset successfully.");
  console.log("Email:", user.email);
} catch (error) {
  console.error("Password reset failed:", error.message);
} finally {
  rl.close();
  await mongoose.disconnect();
}

