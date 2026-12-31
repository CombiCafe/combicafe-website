// Cloudflare Pages Function: POST /api/studio-inquiry
// Sends a formatted HTML email via Resend.

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { name, email, phone, date, hours, project, occasion, company } = body;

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

  const subject = `Studio booking request — ${escapeHtml(name)} on ${escapeHtml(date)}`;

  const text = [
    "New studio inquiry from the Combi Cafe website",
    "",
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone || "—"}`,
    `Preferred date: ${date}`,
    `Hours needed: ${hours}`,
    `Project type: ${project}`,
    `Occasion: ${occasion || "—"}`,
    "",
    "Reply directly to this email to reach the customer.",
  ].join("\n");

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f7f1e4;font-family:Georgia,serif;color:#1e1a16;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f7f1e4;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.06);">
          <tr>
            <td style="background:#aa1110;padding:24px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:500;letter-spacing:0.5px;">Combi Cafe</h1>
              <p style="margin:6px 0 0;color:#f7f1e4;font-size:14px;">Studio booking request</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 20px;font-size:16px;line-height:1.5;">A new studio inquiry just came in from the website.</p>

              <table width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;line-height:1.6;">
                <tr><td style="padding:8px 0;border-bottom:1px solid #eee;width:140px;color:#666;">Name</td><td style="padding:8px 0;border-bottom:1px solid #eee;"><strong>${escapeHtml(name)}</strong></td></tr>
                <tr><td style="padding:8px 0;border-bottom:1px solid #eee;color:#666;">Email</td><td style="padding:8px 0;border-bottom:1px solid #eee;"><a href="mailto:${escapeHtml(email)}" style="color:#aa1110;">${escapeHtml(email)}</a></td></tr>
                <tr><td style="padding:8px 0;border-bottom:1px solid #eee;color:#666;">Phone</td><td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(phone || "—")}</td></tr>
                <tr><td style="padding:8px 0;border-bottom:1px solid #eee;color:#666;">Preferred date</td><td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(date)}</td></tr>
                <tr><td style="padding:8px 0;border-bottom:1px solid #eee;color:#666;">Hours needed</td><td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(String(hours))}</td></tr>
                <tr><td style="padding:8px 0;border-bottom:1px solid #eee;color:#666;">Project type</td><td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(project)}</td></tr>
                <tr><td style="padding:8px 0;color:#666;vertical-align:top;">Occasion</td><td style="padding:8px 0;white-space:pre-wrap;">${escapeHtml(occasion || "—")}</td></tr>
              </table>

              <p style="margin:28px 0 0;font-size:14px;color:#666;">Reply directly to this email to reach the customer.</p>
            </td>
          </tr>
          <tr>
            <td style="background:#f7f1e4;padding:16px 32px;text-align:center;font-size:12px;color:#888;">
              Combi Cafe · McAllen, Texas
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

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
      html,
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

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
