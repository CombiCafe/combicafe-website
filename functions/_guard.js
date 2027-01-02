import { json } from "./_auth.js";

export function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}

export function assertSameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return json({ error: "Blocked." }, 403);
  let host = "";
  try {
    host = new URL(origin).host;
  } catch {
    return json({ error: "Blocked." }, 403);
  }
  const requestHost = new URL(request.url).host;
  if (host === requestHost || host === "combicafe.com" || host === "www.combicafe.com") return null;
  return json({ error: "Blocked." }, 403);
}

export async function rateLimit(id, bucket, limit, seconds) {
  const safe = String(id || "unknown").replace(/[^a-zA-Z0-9:._@+-]/g, "").slice(0, 120) || "unknown";
  const key = new Request(`https://combicafe.internal/rl/${bucket}/${safe}`);
  let count = 0;
  try {
    const hit = await caches.default.match(key);
    if (hit) count = Number(await hit.text()) || 0;
    if (count >= limit) {
      return json({ error: "Too many attempts. Wait a bit and try again." }, 429);
    }
    await caches.default.put(
      key,
      new Response(String(count + 1), {
        headers: { "Cache-Control": `max-age=${seconds}` },
      })
    );
  } catch {
    return null;
  }
  return null;
}

export async function verifyTurnstile(request, env, token) {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) return { ok: true, skipped: true };
  if (!token || String(token).length > 2048) return { ok: false };
  const body = new FormData();
  body.set("secret", secret);
  body.set("response", String(token));
  const ip = clientIp(request);
  if (ip !== "unknown") body.set("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
  });
  const data = await res.json().catch(() => null);
  return { ok: !!(data && data.success) };
}
