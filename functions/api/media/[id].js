import { json, requireAuth } from "../../_auth.js";
import { assertSameOrigin } from "../../_guard.js";

export async function onRequestGet(context) {
  const id = context.params.id || "";
  if (!/^[a-z0-9]+$/i.test(id)) return json({ error: "Not found" }, 404);
  const kv = context.env.SITE;
  if (!kv) return json({ error: "Not found" }, 404);

  const obj = await kv.getWithMetadata(`media:${id}`, { type: "arrayBuffer" });
  if (!obj || !obj.value) return json({ error: "Not found" }, 404);
  const type = (obj.metadata && obj.metadata.type) || "image/jpeg";
  return new Response(obj.value, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=86400",
    },
  });
}

export async function onRequestDelete(context) {
  const blocked = assertSameOrigin(context.request);
  if (blocked) return blocked;
  const denied = await requireAuth(context);
  if (denied) return denied;
  const id = context.params.id || "";
  if (!/^[a-z0-9]+$/i.test(id)) return json({ error: "Not found" }, 404);
  const kv = context.env.SITE;
  if (!kv) return json({ error: "Storage is not connected yet." }, 503);
  await kv.delete(`media:${id}`);
  await kv.delete(`media-meta:${id}`);
  return json({ ok: true });
}
