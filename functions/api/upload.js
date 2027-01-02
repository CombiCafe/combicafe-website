import { json, requireAuth } from "../_auth.js";
import { assertSameOrigin } from "../_guard.js";

const MAX_BYTES = 3500000;

function sniff(bytes) {
  if (bytes.length < 12) return "";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return "image/gif";
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return "image/webp";
  return "";
}

function safeName(value) {
  const name = String(value || "photo")
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[^a-z0-9]+/gi, " ")
    .trim()
    .slice(0, 40);
  return name || "photo";
}

export async function onRequestPost(context) {
  const blocked = assertSameOrigin(context.request);
  if (blocked) return blocked;
  const denied = await requireAuth(context);
  if (denied) return denied;
  const kv = context.env.SITE;
  if (!kv) {
    return json({
      error: "Uploading needs the SITE storage binding first. The note on this page explains it.",
      needsKv: true,
    }, 503);
  }

  const bytes = new Uint8Array(await context.request.arrayBuffer());
  if (!bytes.byteLength || bytes.byteLength > MAX_BYTES) {
    return json({ error: "Use a photo under 3.5 MB." }, 400);
  }
  const type = sniff(bytes);
  if (!type) return json({ error: "Use a JPG, PNG, WEBP, or GIF." }, 400);

  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  const name = safeName(context.request.headers.get("X-Filename"));
  await kv.put(`media:${id}`, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), {
    metadata: { type },
  });
  await kv.put(`media-meta:${id}`, JSON.stringify({ name, type, created: Date.now() }));
  return json({ ok: true, id, name, url: `/api/media/${id}` });
}
