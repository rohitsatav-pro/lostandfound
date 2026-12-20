import { auth } from "./firebase.js";

// Unauthenticated GET (used by the health check).
export async function apiGet(path, token) {
  const res = await fetch(`/api${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

// Authenticated calls: attach the Firebase ID token so Flask can verify who is asking.
async function authed(path, method, body) {
  const token = await auth.currentUser.getIdToken();
  const headers = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  let data = {};
  try { data = await res.json(); } catch { /* non-JSON error page */ }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status}). Is the Flask backend running?`);
  return data;
}

export const authedGet = (path) => authed(path, "GET");
export const authedPost = (path, body) => authed(path, "POST", body);
