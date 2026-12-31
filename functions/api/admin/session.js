import { clearCookie, json, readSession } from "../../_auth.js";

export async function onRequestGet(context) {
  const secret = context.env.RESEND_API_KEY;
  const ok = secret ? await readSession(context.request, secret) : false;
  return json({ ok });
}

export async function onRequestDelete() {
  return json({ ok: true }, 200, { "Set-Cookie": clearCookie() });
}
