
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

async function userRequest(endpoint, options = {}) {
  const token = localStorage.getItem("eduquiz_token");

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
    throw new Error(data.message || "Unable to complete request");
  }

  return data;
}

export async function fetchMyProfile() {
  const data = await userRequest("/api/users/me");
  return data.user;
}

export async function updateMyProfile(profileData) {
  const data = await userRequest("/api/users/me/profile", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });

  return data.user;
}

export async function fetchMyProgress() {
  return userRequest("/api/users/me/progress");
}

export async function fetchLeaderboard() {
  const data = await userRequest("/api/users/leaderboard");
  return data.leaderboard;
}
