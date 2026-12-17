
import User from "../models/User.js";
import QuizAttempt from "../models/QuizAttempt.js";


const ALLOWED_INTERESTS = [
  // Web & Software Development
  'Web Development',
  'Frontend Development',
  'Backend Development',
  'Full Stack Development',
  'API Development',
  'Software Engineering',
  'Software Architecture',
  'Microservices',

  // Programming
  'Programming Languages',
  'JavaScript',
  'Python',
  'Java',
  'C / C++',
  'TypeScript',

  // Mobile & Design
  'Mobile Development',
  'Android Development',
  'iOS Development',
  'UI/UX Design',
  'Game Development',

  // AI & Data
  'Artificial Intelligence',
  'Machine Learning',
  'Deep Learning',
  'Generative AI',
  'Natural Language Processing',
  'Data Science',
  'Data Analytics',

  // Cloud & DevOps
  'Cloud Computing',
  'DevOps',
  'Cloud Architecture',
  'Docker & Kubernetes',
  'CI/CD Automation',

  // Security & Infrastructure
  'Cybersecurity',
  'Networking',
  'Linux',
  'System Administration',
  'Database Management',
  'Software Testing',
  'Blockchain Technology',
  'Internet of Things (IoT)',
  'Embedded Systems'
];


// GET /api/users/me
export const getMyProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

// PUT /api/users/me/profile
export const updateMyProfile = async (req, res, next) => {
  try {
    const { phone, institution, qualification, yearOfPassing, education, interests } =
      req.body;

    if (
      interests !== undefined &&
      (!Array.isArray(interests) ||
        interests.some(
          (interest) => !ALLOWED_INTERESTS.includes(interest)
        ))
    ) {
      return res.status(400).json({ message: "Invalid interests provided" });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (phone !== undefined) user.profile.phone = String(phone).trim();
    if (institution !== undefined)
      user.profile.institution = String(institution).trim();
    if (qualification !== undefined)
      user.profile.qualification = String(qualification).trim();
    if (yearOfPassing !== undefined)
      user.profile.yearOfPassing = String(yearOfPassing);
    if (education !== undefined)
      user.profile.education = String(education).trim();
    if (interests !== undefined) user.profile.interests = interests;

    await user.save();

    res.json({
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profile: user.profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/me/progress
export const getMyProgress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select(
      "name email points quizzesCompleted profile"
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const quizHistory = await QuizAttempt.find({ user: user._id })
      .sort({ completedAt: 1 })
      .lean();

    res.json({
      student: user,
      quizHistory: quizHistory.map((attempt) => ({
        id: attempt._id,
        quizTitle: attempt.quizTitle,
        category: attempt.category,
        difficulty: attempt.difficulty,
        source: attempt.source,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        points: attempt.points,
        timeTaken: attempt.timeTaken,
        completedAt: attempt.completedAt,
        date: attempt.completedAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/leaderboard
export const getLeaderboard = async (req, res, next) => {
  try {
    const students = await User.find({ role: "student" })
      .select("name points quizzesCompleted")
      .sort({ points: -1, quizzesCompleted: -1 })
      .limit(10)
      .lean();

    res.json({ leaderboard: students });
  } catch (error) {
    next(error);
  }
};
