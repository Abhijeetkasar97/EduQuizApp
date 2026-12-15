import axios from "axios";
import { generateContent, parseJsonFromAI } from "../services/generateContent";

const FIREBASE_DB_URL = import.meta.env.VITE_DATABASE_URL;
const MAX_RETRIES = 3;
const INITIAL_BACKOFF = 1000;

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

      if (newWordData && newWordData.word && newWordData.meaning) {
        if (FIREBASE_DB_URL) {
          await axios.post(`${FIREBASE_DB_URL}/vocabularyWords.json`, newWordData);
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

  return { word: "Error", meaning: "Could not fetch word after multiple retries" };
}

async function fetchExistingWord() {
  if (!FIREBASE_DB_URL) return [];
  try {
    const response = await axios.get(`${FIREBASE_DB_URL}/vocabularyWords.json`);
    return response.data ? Object.values(response.data).map((w) => w.word) : [];
  } catch (error) {
    console.error("Error fetching words from Firebase:", error);
    return [];
  }
}
