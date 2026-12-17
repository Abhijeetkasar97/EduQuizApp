
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const TOKEN_KEY = "eduquiz_token";

async function request(endpoint, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || data.error || "Request failed");
  }

  return data;
}

export async function registerUser(userData) {
  const data = await request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });

  if (data.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
  }

  return data;
}

export async function loginUser(credentials) {
  const data = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });

  if (data.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
  }

  return data;
}

export async function getCurrentUser() {
  return request("/api/auth/me");
}

export function logoutUser() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
