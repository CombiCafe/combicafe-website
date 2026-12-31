import { json, requireAuth } from "../_auth.js";

const CARD_KEYS = ["coffee", "thrift", "studio", "about"];
const SRC_OK = /^(?:images\/[a-z0-9._-]+|\/api\/media\/[a-z0-9]+)$/i;

function cleanLine(value) {
  return String(value || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function validate(body) {
  if (!body || typeof body !== "object") return "Nothing to save.";
  if (!Array.isArray(body.strip) || body.strip.length < 1 || body.strip.length > 12) {
    return "The red stripe needs between 1 and 12 lines.";
  }
  const strip = body.strip.map((item) => {
    const en = cleanLine(item && item.en);
    const es = cleanLine(item && item.es) || en;
    return { en, es };
  });
  if (strip.some((item) => !item.en)) return "Every stripe line needs English text.";

  const cards = {};
  for (const key of CARD_KEYS) {
    const list = body.cards && body.cards[key];
    if (!Array.isArray(list) || list.length < 1 || list.length > 8) {
      return "Each photo group needs between 1 and 8 photos.";
    }
    const srcs = list.map((src) => String(src || "").trim());
    if (srcs.some((src) => !SRC_OK.test(src))) return "A photo path was not recognized.";
    cards[key] = srcs;
  }
  return { strip, cards };
}

async function listUploads(kv) {
  const listed = await kv.list({ prefix: "media-meta:" });
  const uploads = [];
  for (const key of listed.keys) {
    const meta = await kv.get(key.name, "json");
    const id = key.name.slice("media-meta:".length);
    if (!/^[a-z0-9]+$/i.test(id)) continue;
    uploads.push({
      id,
      name: (meta && meta.name) || "photo",
      url: `/api/media/${id}`,
    });
  }
  return uploads;
}

export async function onRequestGet(context) {
  const kv = context.env.SITE;
  if (!kv) return json({ ok: true, ready: false, content: null, uploads: [] });
  const content = await kv.get("content", "json");
  const authed = !(await requireAuth(context));
  const uploads = authed ? await listUploads(kv) : [];
  return json({ ok: true, ready: true, content, uploads });
}

export async function onRequestPut(context) {
  const denied = await requireAuth(context);
  if (denied) return denied;
  const kv = context.env.SITE;
  if (!kv) {
    return json({
      error: "Saving needs one free Cloudflare step: add a KV binding named SITE. The note on this page explains it.",
      needsKv: true,
    }, 503);
  }

  let body;
  try {
    body = await context.request.json();
  } catch {
    return json({ error: "Could not read what you saved." }, 400);
  }

  const content = validate(body);
  if (typeof content === "string") return json({ error: content }, 400);
  await kv.put("content", JSON.stringify(content));
  return json({ ok: true });
}
