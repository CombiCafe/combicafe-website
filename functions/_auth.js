// Shared admin auth for Pages Functions. Not a route (underscore prefix).

const ADMIN_EMAIL = "combicafergv@gmail.com";

export function adminEmail(env) {
  return env.ADMIN_EMAIL || ADMIN_EMAIL;
}

export function json(data, status = 200, headers = {}) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return new Uint8Array(sig);
}

function b64url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

export async function makePin(secret, bucket) {
  const sig = await hmac(secret, `combi-pin:${bucket}`);
  const n = ((sig[0] << 16) | (sig[1] << 8) | sig[2]) % 900000 + 100000;
  return String(n);
}

export async function pinMatches(secret, pin) {
  const bucket = Math.floor(Date.now() / (15 * 60 * 1000));
  const current = await makePin(secret, bucket);
  const previous = await makePin(secret, bucket - 1);
  return safeEqual(pin, current) || safeEqual(pin, previous);
}

export async function signSession(secret, exp) {
  const sig = await hmac(secret, `combi-session:${exp}`);
  return `${exp}.${b64url(sig)}`;
}

export async function readSession(request, secret) {
  if (!secret) return false;
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|;\s*)combi_admin=([^;]+)/);
  if (!match) return false;
  const raw = decodeURIComponent(match[1]);
  const dot = raw.indexOf(".");
  if (dot < 1) return false;
  const exp = raw.slice(0, dot);
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expected = await signSession(secret, exp);
  return safeEqual(raw, expected);
}

export function sessionCookie(value, maxAge) {
  return `combi_admin=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

export function clearCookie() {
  return "combi_admin=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";
}

export async function requireAuth(context) {
  const secret = context.env.RESEND_API_KEY;
  if (!secret) return json({ error: "Email is not configured yet." }, 500);
  const ok = await readSession(context.request, secret);
  if (!ok) return json({ error: "Enter the PIN from your email first." }, 401);
  return null;
}
