// Thin client for the FastAPI backend.
//
// Auth model (see backend/app/users/router.py):
// - POST /auth/login returns a short-lived access token (kept only in memory here)
//   and sets an httpOnly refresh cookie scoped to /auth.
// - POST /auth/refresh rotates that cookie and returns a new access token.
//   Reusing an old refresh token revokes every session of the user, so refreshes
//   must never run concurrently: they all share one in-flight promise.

// Empty = same origin (Docker nginx proxy, Vite dev proxy). Set VITE_API_URL to
// talk to a backend on another origin.
const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

let accessToken = null;
let refreshPromise = null;

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function errorMessage(status, body) {
  const detail = body?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length) {
    return detail.map((d) => d.msg).join(". ");
  }
  if (status >= 500)
    return "The server ran into a problem. Try again in a moment.";
  return `Request failed (${status})`;
}

async function send(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "include", // send/receive the refresh cookie
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Is the backend running?");
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, errorMessage(res.status, data));
  return data;
}

/** Get a fresh access token from the refresh cookie. Returns null if not logged in. */
export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = send("/auth/refresh", { method: "POST" })
      .then((data) => (accessToken = data.access_token))
      .catch((err) => {
        accessToken = null;
        if (err.status === 401) return null;
        throw err;
      })
      .finally(() => (refreshPromise = null));
  }
  return refreshPromise;
}

/** Authenticated request; refreshes the access token once on 401. */
export async function apiFetch(path, options = {}) {
  if (!accessToken) await refreshSession();
  try {
    return await send(path, { ...options, token: accessToken });
  } catch (err) {
    if (err.status !== 401) throw err;
    if (!(await refreshSession())) throw err;
    return send(path, { ...options, token: accessToken });
  }
}

export async function login(username, password) {
  const data = await send("/auth/login", {
    method: "POST",
    body: { username, password },
  });
  accessToken = data.access_token;
}

export function register(username, password) {
  return send("/auth/register", {
    method: "POST",
    body: { username, password },
  });
}

export async function logout() {
  try {
    await send("/auth/logout", { method: "POST" });
  } finally {
    accessToken = null;
  }
}

export function getMe() {
  return apiFetch("/auth/me");
}

// --- groups & expenses (backend/app/groups/router.py) ---
// Amounts come back as decimal strings ("12.50"); send them the same way.

export function listGroups() {
  return apiFetch("/groups");
}

export function createGroup(name) {
  return apiFetch("/groups", { method: "POST", body: { name } });
}

export function joinGroup(inviteCode) {
  return apiFetch("/groups/join", {
    method: "POST",
    body: { invite_code: inviteCode },
  });
}

/** Group with its members: { id, name, invite_code, members: [{ id, username, joined_at }] } */
export function getGroup(groupId) {
  return apiFetch(`/groups/${groupId}`);
}

export function listExpenses(groupId) {
  return apiFetch(`/groups/${groupId}/expenses`);
}

export function createExpense(groupId, { name, amount }) {
  return apiFetch(`/groups/${groupId}/expenses`, {
    method: "POST",
    body: { name, amount: String(amount) },
  });
}

export function updateExpense(groupId, expenseId, { name, amount }) {
  return apiFetch(`/groups/${groupId}/expenses/${expenseId}`, {
    method: "PATCH",
    body: { name, amount: String(amount) },
  });
}

export function deleteExpense(groupId, expenseId) {
  return apiFetch(`/groups/${groupId}/expenses/${expenseId}`, {
    method: "DELETE",
  });
}
