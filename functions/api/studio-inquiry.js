// Cloudflare Pages Function: POST /api/studio-inquiry
// Sends one email to the cafe via Resend. Nothing is sent to the visitor.

import { assertSameOrigin, clientIp, rateLimit, verifyTurnstile } from "../_guard.js";

const PROJECTS = new Set([
  "Portrait",
  "Product",
  "Family",
  "Headshots",
  "Content or brand",
  "Music or video",
  "Other",
]);

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateInquiry(body) {
  const name = clean(body.name, 80);
  const email = clean(body.email, 120).toLowerCase();
  const phone = clean(body.phone, 30);
  const date = clean(body.date, 10);
  const project = clean(body.project, 40);
  const occasion = clean(body.occasion, 600);
  const hours = Number(body.hours);
  const company = clean(body.company, 200);

  if (company) return { error: "Could not send that request." };
  if (name.length < 2) return { error: "Enter your name." };
  if (!EMAIL_OK.test(email)) return { error: "Enter a valid email address." };
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return { error: "Enter a phone number with an area code." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !futureEnough(date)) return { error: "Choose today or a later date." };
  if (!Number.isInteger(hours) || hours < 1 || hours > 12) return { error: "Enter 1 to 12 hours." };
  if (!PROJECTS.has(project)) return { error: "Choose a project type." };

  return { value: { name, email, phone, date, hours, project, occasion } };
}

function clean(value, max) {
  return String(value || "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function futureEnough(date) {
  const today = new Date();
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const picked = Date.parse(date + "T00:00:00Z");
  if (Number.isNaN(picked)) return false;
  const latest = start + 366 * 2 * 24 * 60 * 60 * 1000;
  return picked >= start - 24 * 60 * 60 * 1000 && picked <= latest;
}

export async function onRequestGet(context) {
  return Response.json(
    { siteKey: context.env.TURNSTILE_SITE_KEY || "" },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const limited = await rateLimit(clientIp(request), "inquiry-ip", 5, 60 * 60);
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const turnstile = await verifyTurnstile(request, env, body.turnstile);
  if (!turnstile.ok) {
    return Response.json({ error: "The spam check did not pass. Try again." }, { status: 400 });
  }

  const parsed = validateInquiry(body);
  if (parsed.error) return Response.json({ error: parsed.error }, { status: 400 });
  const { name, email, phone, date, hours, project, occasion } = parsed.value;

  const emailLimited = await rateLimit(email, "inquiry-email", 3, 24 * 60 * 60);
  if (emailLimited) return emailLimited;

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

              <p style="margin:28px 0 0;text-align:center;">
                <a href="${calendar.googleUrl}" target="_blank" style="display:inline-block;background:#aa1110;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:15px;font-weight:500;">Add to calendar</a>
              </p>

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
