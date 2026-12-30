/* Glass-Studio auth — Path A: local accounts done properly.
 * No server, but behaves like a real auth system:
 * - SHA-256(salt + password) via Web Crypto, never plain text
 * - session token with expiry, remember-me extends it
 * - projects/layout/keybinds keyed per user
 * Honest label: "Local account — lives in this browser."
 */

const USERS_KEY = "flux_users_v2";
const SESSION_KEY = "flux_session_v2";

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function makeSalt() {
  const buf = new Uint8Array(16);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + "::" + password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest));
}

function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function makeToken() {
  const buf = new Uint8Array(24);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

/* Migrate legacy flux_users {name: plainPass} once, then drop it. */
async function migrateLegacyUsers() {
  let legacy = null;
  try {
    legacy = JSON.parse(localStorage.getItem("flux_users") || "null");
  } catch {
    legacy = null;
  }
  if (!legacy || typeof legacy !== "object") {
    return;
  }
  const users = loadUsers();
  let changed = false;
  for (const [name, plain] of Object.entries(legacy)) {
    if (!users[name] && typeof plain === "string" && plain.length > 0) {
      const salt = makeSalt();
      const hash = await hashPassword(plain, salt);
      users[name] = { salt, hash, display: name, createdAt: Date.now() };
      changed = true;
    }
  }
  if (changed) {
    saveUsers(users);
  }
  localStorage.removeItem("flux_users");
}

async function createAccount(username, password, display) {
  const user = String(username || "").trim();
  if (!user || !password) {
    throw new Error("Username and password are required.");
  }
  if (password.length < 4) {
    throw new Error("Password needs at least 4 characters.");
  }
  const users = loadUsers();
  if (users[user]) {
    throw new Error("That username is taken.");
  }
  const salt = makeSalt();
  const hash = await hashPassword(password, salt);
  users[user] = {
    salt,
    hash,
    display: String(display || user).trim() || user,
    createdAt: Date.now(),
  };
  saveUsers(users);
  return user;
}

async function verifyLogin(username, password) {
  await migrateLegacyUsers();
  const user = String(username || "").trim();
  const users = loadUsers();
  const record = users[user];
  if (!record || !record.salt || !record.hash) {
    throw new Error("No account with that username on this device.");
  }
  const hash = await hashPassword(password, record.salt);
  if (hash !== record.hash) {
    throw new Error("Wrong password.");
  }
  return user;
}

function startSession(username, rememberMe) {
  const ttl = rememberMe ? 30 * 24 * 3600 * 1000 : 12 * 3600 * 1000;
  const session = {
    user: username,
    token: makeToken(),
    expiresAt: Date.now() + ttl,
    rememberMe: Boolean(rememberMe),
  };
  // Back-compat flag checked by index.html.
  sessionStorage.setItem("flux_auth", "1");
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  localStorage.setItem("flux_last_user", username);
  return session;
}

function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (!session || !session.user || !session.expiresAt) {
      return null;
    }
    if (session.expiresAt < Date.now()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem("flux_auth");
}

/* Per-user storage namespace: switch user = switch studio. */
function userKey(username, name) {
  return "flux_" + username + "_" + name;
}
