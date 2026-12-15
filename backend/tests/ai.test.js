import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../server.js';
import {
  classifyGeminiError,
  parseAndValidateQuizPayload,
} from '../services/geminiService.js';
import { getFallbackQuestions } from '../services/quizApiService.js';

function requestJson(server, method, path, body = null) {
  return new Promise((resolve, reject) => {
    const address = server.address();
    const payload = body ? JSON.stringify(body) : null;

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: address.port,
        path,
        method,
        headers: payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload),
            }
          : {},
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('classifyGeminiError provides diagnostic messages for 401, 403, 404, 429', () => {
  const err401 = classifyGeminiError({ status: 401, message: 'API_KEY_INVALID' });
  assert.equal(err401.statusCode, 401);
  assert.equal(err401.code, 'GEMINI_AUTH_ERROR');

  const err403 = classifyGeminiError({
    status: 403,
    message: '403 ACCESS_DENIED - Permission denied on service generativelanguage.googleapis.com',
  });
  assert.equal(err403.statusCode, 403);
  assert.equal(err403.code, 'GEMINI_PERMISSION_DENIED');

  const err404 = classifyGeminiError(
    { status: 404, message: 'models/gemini-1.5-flash is not found for API version v1beta' },
    'gemini-1.5-flash'
  );
  assert.equal(err404.statusCode, 404);
  assert.equal(err404.code, 'GEMINI_MODEL_NOT_FOUND');

  const err429 = classifyGeminiError({ status: 429, message: 'RESOURCE_EXHAUSTED quota' });
  assert.equal(err429.statusCode, 429);
  assert.equal(err429.code, 'GEMINI_QUOTA_EXCEEDED');
});

test('parseAndValidateQuizPayload validates 4-option questions and deduplicates', () => {
  const raw = JSON.stringify({
    questions: [
      {
        question: 'What is React?',
        options: ['A JavaScript library', 'A database', 'An OS', 'A protocol'],
        correctAnswer: 0,
        explanation: 'React builds UIs.',
      },
      {
        question: 'What is React?',
        options: ['A JavaScript library', 'A database', 'An OS', 'A protocol'],
        correctAnswer: 0,
        explanation: 'Duplicate should be removed.',
      },
      {
        question: 'Invalid options count',
        options: ['Only one'],
        correctAnswer: 0,
        explanation: 'Should be skipped.',
      },
    ],
  });

  const validated = parseAndValidateQuizPayload(raw, 5);
  assert.equal(validated.length, 1);
  assert.equal(validated[0].question, 'What is React?');
  assert.equal(validated[0].options.length, 4);
  assert.equal(validated[0].correctAnswer, 0);
});

test('getFallbackQuestions returns non-empty 4-option questions for categories', () => {
  for (const cat of ['linux', 'devops', 'cloud', 'code', 'networking', 'sql', 'unknown']) {
    const result = getFallbackQuestions({ category: cat, count: 5 });
    assert.equal(result.source, 'fallback');
    assert.equal(result.questions.length, 5);
    for (const q of result.questions) {
      assert.equal(q.options.length, 4);
      assert.ok(q.correctAnswer >= 0 && q.correctAnswer < 4);
      assert.ok(q.explanation.length > 0);
    }
  }
});

test('Express API endpoints validate input and serve fallback quizzes', async () => {
  const server = app.listen(0);
  try {
    const health = await requestJson(server, 'GET', '/api/ai/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.status, 'ok');
    assert.ok(Array.isArray(health.body.models));

    const badGen = await requestJson(server, 'POST', '/api/ai/generate', { prompt: '' });
    assert.equal(badGen.status, 400);
    assert.equal(badGen.body.code, 'VALIDATION_ERROR');

    const badChat = await requestJson(server, 'POST', '/api/ai/chat', {
      messages: [{ role: 'assistant', text: 'Only assistant' }],
    });
    assert.equal(badChat.status, 400);

    const quizRes = await requestJson(server, 'POST', '/api/ai/quiz', {
      category: 'Linux',
      difficulty: 'easy',
      count: 5,
    });
    assert.equal(quizRes.status, 200);
    assert.ok(['quizapi', 'gemini', 'fallback'].includes(quizRes.body.source));
    assert.equal(quizRes.body.questions.length, 5);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
