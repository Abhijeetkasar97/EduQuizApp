const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const REQUEST_TIMEOUT_MS = 30000;

async function postJson(endpoint, payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Request timed out while waiting for the backend server.');
      timeoutErr.code = 'BACKEND_TIMEOUT';
      throw timeoutErr;
    }
    const netErr = new Error(
      `Cannot connect to backend server at ${API_BASE_URL}. Ensure the Node.js backend is running.`
    );
    netErr.code = 'BACKEND_UNREACHABLE';
    throw netErr;
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.code = data?.code || 'API_ERROR';
    error.details = data?.details || null;
    throw error;
  }

  return data;
}

export async function generateContent(prompt, options = {}) {
  const data = await postJson('/api/ai/generate', {
    prompt,
    ...(options.systemInstruction ? { systemInstruction: options.systemInstruction } : {}),
  });
  return data.text;
}

export async function generateChatReply(messages) {
  const data = await postJson('/api/ai/chat', {
    messages: messages.map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      text: m.text,
    })),
  });
  return data.reply;
}

export async function fetchQuizQuestions({
  category,
  difficulty = 'easy',
  count = 10,
  preferAI = false,
}) {
  return postJson('/api/ai/quiz', {
    category,
    difficulty,
    count,
    preferAI,
  });
}

export function parseJsonFromAI(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const objectMatch = cleaned.match(/\{[\s\S]*\}/);
    const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
    const candidate = arrayMatch?.[0] || objectMatch?.[0];
    if (!candidate) {
      throw new Error('AI returned an invalid JSON format.');
    }
    return JSON.parse(candidate);
  }
}
