import { auth } from "./firebase";

/**
 * Every call to our own server goes through here so it carries the signed-in
 * user's Firebase ID token. The server verifies that token and looks the plan
 * up itself — the browser never asserts who it is or what it has paid for.
 */
export async function apiPost(path, body = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in again.");

  const token = await user.getIdToken();

  let res;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not reach the server. Check your connection.");
  }

  let data = {};
  try { data = await res.json(); } catch { /* server sent no body */ }

  if (!res.ok) throw new Error(data.error || `Something went wrong (${res.status}).`);
  return data;
}
