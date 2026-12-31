// Cloudflare Pages Function: POST /api/studio-inquiry
// Sends a formatted HTML email via Resend with calendar link + .ics attachment.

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
  const hoursNum = Number(hours) || 1;
  const calendar = buildCalendar({ name, email, phone, date, hours: hoursNum, project, occasion });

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
    "Add to calendar: " + calendar.googleUrl,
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

              <p style="margin:28px 0 12px;text-align:center;">
                <a href="${calendar.googleUrl}" target="_blank" style="display:inline-block;background:#aa1110;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:15px;font-weight:500;margin:4px;">Add to Google Calendar</a>
              </p>
              <p style="margin:0 0 8px;font-size:14px;color:#444;text-align:center;">
                <strong>iPhone / Apple Calendar or Android:</strong> tap the attached <em>studio-booking.ics</em> file below.
              </p>
              <p style="margin:0;font-size:13px;color:#888;text-align:center;">The .ics file opens Apple Calendar on iOS and the default calendar app on Android.</p>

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

  const icsBase64 = btoa(unescape(encodeURIComponent(calendar.ics)));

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
      attachments: [
        {
          filename: "studio-booking.ics",
          content: icsBase64,
        },
      ],
    }),
  });

  if (!resendRes.ok) {
    const errText = await resendRes.text();
    console.error("Resend error:", errText);
    return Response.json({ error: "Failed to send email" }, { status: 502 });
  }

  return Response.json({ ok: true });
}

function buildCalendar({ name, email, phone, date, hours, project, occasion }) {
  const [y, m, d] = date.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d, 16, 0, 0));
  const end = new Date(start.getTime() + hours * 60 * 60 * 1000);

  const fmt = (dt) => dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const startStr = fmt(start);
  const endStr = fmt(end);
  const title = `Studio: ${name} (${project})`;
  const details = [
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone || "—"}`,
    `Hours: ${hours}`,
    `Project: ${project}`,
    `Occasion: ${occasion || "—"}`,
  ].join("\n");
  const location = "Combi Cafe, 1622 Pecan Blvd, McAllen, TX 78501";

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Combi Cafe//Studio Inquiry//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${Date.now()}-${Math.random().toString(36).slice(2)}@combicafe.com`,
    `DTST&amp;:${fmt(new Date())}`,
    `DTSTART:${startStr}`,
    `DTEND:${endStr}`,
    `SUMMARY:${escapeIcs(title)}`,
    `DESCRIPTION:${escapeIcs(details)}`,
    `LOCATION:${escapeIcs(location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const googleUrl =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent(title)}` +
    `&dates=${startStr}/${endStr}` +
    `&details=${encodeURIComponent(details.replace(/\\n/g, "\n"))}` +
    `&location=${encodeURIComponent(location)}`;

  return { ics, googleUrl };
}

function escapeIcs(str) {
  return String(str)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
