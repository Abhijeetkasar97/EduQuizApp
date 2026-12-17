
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const savePracticeQuizAttempt = async (payload) => {
  const token = localStorage.getItem('eduquiz_token');

  if (!token) {
    throw new Error('You must be logged in to save quiz results.');
  }

  const response = await fetch(`${API_URL}/api/practice-quizzes/attempts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Failed to save quiz result.');
  }

  return data;
};
