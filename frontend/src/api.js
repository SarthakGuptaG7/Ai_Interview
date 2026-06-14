const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

async function parseJson(response, fallbackMessage) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || fallbackMessage);
  }
  return data;
}

export async function signup(payload) {
  const response = await fetch(`${API_BASE}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseJson(response, "Signup failed");
}

export async function login(payload) {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseJson(response, "Login failed");
}

export async function signupWithGoogle(credential) {
  const response = await fetch(`${API_BASE}/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ credential }),
  });

  return parseJson(response, "Google signup failed");
}

export async function uploadTextFile(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE}/interview/upload`, {
    method: "POST",
    body: formData,
  });

  return parseJson(response, "Failed to upload file");
}

export async function createSession(payload) {
  const response = await fetch(`${API_BASE}/interview/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseJson(response, "Failed to create interview session");
}

export async function submitAnswer(payload) {
  const response = await fetch(`${API_BASE}/interview/answer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseJson(response, "Failed to submit answer");
}

export async function terminateSession(payload) {
  const response = await fetch(`${API_BASE}/interview/terminate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseJson(response, "Failed to terminate session");
}

export function reportPdfUrl(sessionId) {
  return `${API_BASE}/interview/report/${sessionId}/pdf`;
}
