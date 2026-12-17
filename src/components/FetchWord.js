import { generateContent, parseJsonFromAI } from "../services/generateContent";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const MAX_RETRIES = 3;
const INITIAL_BACKOFF = 1000;

function getAuthHeaders() {
  const token = localStorage.getItem("eduquiz_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function fetchUniqueWord() {
  let retries = 0;
  let backoff = INITIAL_BACKOFF;

  while (retries < MAX_RETRIES) {
    try {
      const existingWords = await fetchExistingWord();

      const prompt = `
        Return ONLY valid JSON without markdown fences.
        Generate a random English word commonly used in daily life or helpful for vocabulary enhancement.
        Ensure that the word is NOT one of the following words: ${existingWords.join(", ")}
        Provide the result in JSON format: {"word": "word", "meaning": "meaning"}.
      `;

      const rawText = await generateContent(prompt);
      const newWordData = parseJsonFromAI(rawText);

      if (newWordData?.word && newWordData?.meaning) {
        const response = await fetch(`${API_URL}/api/vocabulary/words`, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify(newWordData),
        });

        if (!response.ok) {
          throw new Error(`Failed to save vocabulary word (${response.status})`);
        }

        return newWordData;
      }

      return { word: "Error", meaning: "Invalid word data from API" };
    } catch (error) {
      console.error("Error generating word:", error);

      if (error?.status === 429) {
        retries++;
        await new Promise((resolve) => setTimeout(resolve, backoff));
        backoff *= 2;
      } else {
        return { word: "Error", meaning: "Could not fetch word" };
      }
    }
  }

  return {
    word: "Error",
    meaning: "Could not fetch word after multiple retries",
  };
}

async function fetchExistingWord() {
  try {
    const response = await fetch(`${API_URL}/api/vocabulary/words`, {
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch vocabulary words (${response.status})`);
    }

    const data = await response.json();
    return Array.isArray(data.words) ? data.words : [];
  } catch (error) {
    console.error("Error fetching existing vocabulary words:", error);
    return [];
  }
}

