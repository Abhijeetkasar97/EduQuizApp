import express from "express";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { count = 10, category, difficulty = "Easy" } = req.query;

    const url = new URL("https://quizapi.io/api/v1/quizzes");

    url.searchParams.set(
      "limit",
      String(Math.min(Math.max(Number(count) || 10, 1), 20))
    );

    if (category) url.searchParams.set("category", category);

    url.searchParams.set("difficulty", difficulty);

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${process.env.QUIZ_API_KEY}`,
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({
        message: "Quiz provider request failed",
      });
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch quizzes",
    });
  }
});

export default router;