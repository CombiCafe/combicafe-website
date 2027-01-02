import { json, requireAuth } from "../_auth.js";
import { assertSameOrigin } from "../_guard.js";

const CARD_KEYS = ["coffee", "thrift", "studio", "about"];
const PAGES = new Set(["index.html", "coffee.html", "thrift.html", "studio-rental.html", "about.html"]);
const SRC_OK = /^(?:images\/[a-z0-9._-]+|\/api\/media\/[a-z0-9]+)$/i;

function cleanLine(value, max) {
  return String(value || "")
    .replace(/[<>]/g, "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function readStrip(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 12) {
    return "The red stripe needs between 1 and 12 lines.";
  }
  const strip = value.map((item) => {
    const en = cleanLine(item && item.en, 80);
    const es = cleanLine(item && item.es, 80) || en;
    return { en, es };
  });
  if (strip.some((item) => !item.en)) return "Every stripe line needs English text.";
  return strip;
}

function readCards(value) {
  const cards = {};
  for (const key of CARD_KEYS) {
    const list = value && value[key];
    if (!Array.isArray(list) || list.length < 1 || list.length > 8) {
      return "Each photo group needs between 1 and 8 photos.";
    }
    const srcs = list.map((src) => String(src || "").trim());
    if (srcs.some((src) => !SRC_OK.test(src))) return "A photo path was not recognized.";
    cards[key] = srcs;
  }
  return cards;
}

function mergePage(existing, body) {
  const content = existing && typeof existing === "object" ? { ...existing } : {};
  if (!content.pages || typeof content.pages !== "object") content.pages = {};
  if (!PAGES.has(body.page)) return "Unknown page.";

  const texts = {};
  const incomingTexts = body.texts && typeof body.texts === "object" ? body.texts : {};
  const textKeys = Object.keys(incomingTexts).slice(0, 250);
  for (const key of textKeys) {
    if (!/^t\d+$/.test(key)) continue;
    const item = incomingTexts[key] || {};
    const en = cleanLine(item.en, 600);
    const es = cleanLine(item.es, 600);
    if (!en && !es) continue;
    texts[key] = { en: en || es, es: es || en };
  }

  const images = {};
  const incomingImages = body.images && typeof body.images === "object" ? body.images : {};
  const imageKeys = Object.keys(incomingImages).slice(0, 80);
  for (const key of imageKeys) {
    if (!/^i\d+$/.test(key)) continue;
    const src = String(incomingImages[key] || "").trim();
    if (!SRC_OK.test(src)) return "A photo path was not recognized.";
    images[key] = src;
  }

  content.pages = { ...content.pages, [body.page]: { texts, images } };

  if (body.page === "index.html" && body.strip) {
    const strip = readStrip(body.strip);
    if (typeof strip === "string") return strip;
    content.strip = strip;
  }
  if (body.page === "index.html" && body.cards) {
    const cards = readCards(body.cards);
    if (typeof cards === "string") return cards;
    content.cards = cards;
  }
  return content;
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
  const blocked = assertSameOrigin(context.request);
  if (blocked) return blocked;
  const denied = await requireAuth(context);
  if (denied) return denied;
  const kv = context.env.SITE;
  if (!kv) {
    return json({
      error: "Saving needs the SITE storage binding. Open the admin page for the steps.",
      needsKv: true,
    }, 503);
  }

  let body;
  try {
    body = await context.request.json();
  } catch {
    return json({ error: "Could not read what you saved." }, 400);
  }

  const existing = (await kv.get("content", "json")) || {};
  const content = body.page ? mergePage(existing, body) : null;
  if (!body.page) return json({ error: "Open a page and use Edit this page." }, 400);
  if (typeof content === "string") return json({ error: content }, 400);
  await kv.put("content", JSON.stringify(content));
  return json({ ok: true });
}
