// Cloudflare Pages Function: POST /api/studio-inquiry
// Expects JSON: { name, email, phone, date, hours, project }
// Requires env var RESEND_API_KEY and optionally STUDIO_INQUIRY_TO (defaults to a placeholder)

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { name, email, phone, date, hours, project, company } = body;

  // Honeypot
  if (company) {
    return Response.json({ ok: true });
  }

  if (!name || !email || !date || !hours || !project) {
    return Response.json({ error: "Missing required fields" }, { status: 400 });
  }

  const to = env.STUDIO_INQUIRY_TO || "studio@combicafe.com";
  const from = env.RESEND_FROM || "Combi Cafe <bookings@combicafe.com>";

  if (!env.RESEND_API_KEY) {
    return Response.json({ error: "Email not configured" }, { status: 500 });
  }

  const subject = `Studio booking request — ${name} on ${date}`;
  const text = [
    `New studio inquiry from the website`,
    ``,
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone || "—"}`,
    `Date: ${date}`,
    `Hours: ${hours}`,
    `Project type: ${project}`,
  ].join("\n");

  const resendRes = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: email,
      subject,
      text,
    }),
  });

  if (!resendRes.ok) {
    const errText = await resendRes.text();
    console.error("Resend error:", errText);
    return Response.json({ error: "Failed to send email" }, { status: 502 });
  }

  return Response.json({ ok: true });
}
