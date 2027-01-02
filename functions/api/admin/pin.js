import { adminEmail, json, makePin } from "../../_auth.js";
import { assertSameOrigin, clientIp, rateLimit } from "../../_guard.js";

async function recentlySent() {
  try {
    const key = new Request("https://combicafe.internal/admin-pin-limit");
    if (await caches.default.match(key)) return true;
    return false;
  } catch {
    return false;
  }
}

async function markSent() {
  try {
    const key = new Request("https://combicafe.internal/admin-pin-limit");
    await caches.default.put(
      key,
      new Response("1", { headers: { "Cache-Control": "max-age=60" } })
    );
  } catch {
    /* cache optional */
  }
}

export async function onRequestPost(context) {
  const { env, request } = context;
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const limited = await rateLimit(clientIp(request), "admin-pin", 3, 60 * 60);
  if (limited) return limited;
  const secret = env.RESEND_API_KEY;
  if (!secret) return json({ error: "Email is not configured yet." }, 500);

  if (await recentlySent()) {
    return json({ error: "A PIN was just sent. Check your inbox, or wait a minute and try again." }, 429);
  }

  const bucket = Math.floor(Date.now() / (15 * 60 * 1000));
  const pin = await makePin(secret, bucket);
  const to = adminEmail(env);
  const from = env.RESEND_FROM || "Combi Cafe <onboarding@resend.dev>";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Your Combi Cafe admin PIN",
      text: `Your admin PIN is ${pin}.\n\nIt works for about 15 minutes.\nIf you did not ask for this, you can ignore the email.\n`,
    }),
  });

  if (!res.ok) {
    console.error("Admin PIN email failed", await res.text());
    return json({ error: "The PIN email did not send. Try again in a minute." }, 502);
  }

  await markSent();
  return json({ ok: true, sentTo: to });
}
