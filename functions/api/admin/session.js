import { clearCookie, json, readSession } from "../../_auth.js";
import { assertSameOrigin } from "../../_guard.js";

export async function onRequestGet(context) {
  const secret = context.env.RESEND_API_KEY;
  const ok = secret ? await readSession(context.request, secret) : false;
  return json({ ok });
}

export async function onRequestDelete(context) {
  const blocked = assertSameOrigin(context.request);
  if (blocked) return blocked;
  return json({ ok: true }, 200, { "Set-Cookie": clearCookie() });
}