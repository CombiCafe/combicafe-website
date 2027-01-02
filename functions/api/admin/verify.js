import { json, pinMatches, sessionCookie, signSession } from "../../_auth.js";
import { assertSameOrigin, clientIp, rateLimit } from "../../_guard.js";

const SESSION_SECONDS = 4 * 60 * 60;

export async function onRequestPost(context) {
  const blocked = assertSameOrigin(context.request);
  if (blocked) return blocked;
  const limited = await rateLimit(clientIp(context.request), "admin-guess", 8, 15 * 60);
  if (limited) return limited;
  const secret = context.env.RESEND_API_KEY;
  if (!secret) return json({ error: "Email is not configured yet." }, 500);

  let body;
  try {
    body = await context.request.json();
  } catch {
    return json({ error: "Enter the 6-digit PIN." }, 400);
  }

  const pin = String(body.pin || "").trim();
  if (!/^\d{6}$/.test(pin)) return json({ error: "Enter the 6-digit PIN from the email." }, 400);
  if (!(await pinMatches(secret, pin))) {
    return json({ error: "That PIN does not match. Request a new one and use the newest email." }, 401);
  }

  const exp = String(Date.now() + SESSION_SECONDS * 1000);
  const token = await signSession(secret, exp);
  return json({ ok: true }, 200, {
    "Set-Cookie": sessionCookie(token, SESSION_SECONDS),
  });
}
