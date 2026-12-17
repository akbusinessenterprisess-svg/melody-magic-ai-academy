import { getStore } from "@netlify/blobs";

const OWNER_UID = "7BDHZiBp4LZPznCkwaQ6dDRSLlT2";
const OWNER_EMAIL = "akbusinessenterprisess@gmail.com";
const FIREBASE_API_KEY = "AIzaSyB-pmHqEOQfoWqIwzPPCvB5Gun5_mT5Hic";
const STORE_NAME = "amol-kamble-gallery";
const IMAGE_LIMIT = 8 * 1024 * 1024;
const AUDIO_LIMIT = 25 * 1024 * 1024;

function json(data, status = 200, origin = "") {
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Vary": "Origin" };
  if (origin && new URL(origin).hostname.endsWith(".netlify.app")) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
  }
  return new Response(JSON.stringify(data), { status, headers });
}
async function isOwner(req) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return false;
  const result = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token })
  });
  if (!result.ok) return false;
  const user = (await result.json()).users?.[0];
  return Boolean(user && user.localId === OWNER_UID && (user.email || "").toLowerCase() === OWNER_EMAIL);
}
function safeName(value) { return String(value || "media").replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 90); }
function validImage(b, t) {
  if (t === "image/jpeg") return b[0] === 255 && b[1] === 216 && b[2] === 255;
  if (t === "image/png") return b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71;
  if (t === "image/webp") return String.fromCharCode(...b.slice(0,4)) === "RIFF" && String.fromCharCode(...b.slice(8,12)) === "WEBP";
  if (t === "image/avif") return String.fromCharCode(...b.slice(4,12)).includes("ftypavif");
  return false;
}
function validMp3(b) { return b.length > 3 && (String.fromCharCode(...b.slice(0,3)) === "ID3" || (b[0] === 255 && (b[1] & 224) === 224)); }
async function listMedia(store, all = false) {
  const { blobs } = await store.list({ prefix: "media/" });
  const items = await Promise.all(blobs.map(async ({ key }) => {
    const meta = await store.getMetadata(key);
    if (!meta) return null;
    const m = meta.metadata || {};
    if (!all && !m.published) return null;
    return { id: key.slice(6), kind: m.kind || "photo", name: m.name || "Amol Kamble", caption: m.caption || "", published: Boolean(m.published), createdAt: m.createdAt || 0, url: `/.netlify/functions/gallery?media=${encodeURIComponent(key)}` };
  }));
  return items.filter(Boolean).sort((a,b) => b.createdAt - a.createdAt);
}
export default async (req) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: {
    "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Vary": "Origin"
  }});
  try {
    const store = getStore({ name: STORE_NAME, region: "ap-southeast-1" });
    const url = new URL(req.url);
    if (req.method === "GET" && url.searchParams.has("media")) {
      const key = url.searchParams.get("media") || "";
      if (!/^media\/[a-f0-9-]{36}$/.test(key)) return new Response("Not found", { status: 404 });
      const meta = await store.getMetadata(key);
      if (!meta || !meta.metadata?.published) return new Response("Not found", { status: 404 });
      const data = await store.get(key, { type: "arrayBuffer" });
      if (!data) return new Response("Not found", { status: 404 });
      return new Response(data, { headers: { "Content-Type": meta.metadata.contentType || "application/octet-stream", "Content-Disposition": "inline", "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" } });
    }
    if (req.method === "GET") {
      const admin = url.searchParams.get("admin") === "1";
      if (admin && !(await isOwner(req))) return json({ error: "Please sign in as the website owner." }, 401, origin);
      return json({ media: await listMedia(store, admin) }, 200, origin);
    }
    if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
    if (!(await isOwner(req))) return json({ error: "Owner sign-in required." }, 401, origin);
    const form = await req.formData();
    const action = String(form.get("action") || "");
    if (action === "upload") {
      const file = form.get("file");
      const kind = String(form.get("kind") || "");
      if (!(file instanceof File) || file.size < 1) return json({ error: "Choose a file first." }, 400, origin);
      const bytes = new Uint8Array(await file.arrayBuffer());
      let valid = false;
      if (kind === "photo") valid = file.size <= IMAGE_LIMIT && ["image/jpeg","image/png","image/webp","image/avif"].includes(file.type) && validImage(bytes, file.type);
      if (kind === "audio") valid = file.size <= AUDIO_LIMIT && file.type === "audio/mpeg" && file.name.toLowerCase().endsWith(".mp3") && validMp3(bytes);
      if (!valid) return json({ error: kind === "audio" ? "Choose a valid MP3 audio file up to 25 MB." : "Choose a valid JPG, PNG, WEBP or AVIF photo up to 8 MB." }, 400, origin);
      const id = crypto.randomUUID(), key = `media/${id}`;
      await store.set(key, bytes.buffer, { metadata: {
        kind, name: safeName(file.name), caption: String(form.get("caption") || "").trim().slice(0,140),
        contentType: file.type, published: true, createdAt: Date.now()
      }, onlyIfNew: true });
      return json({ ok: true, message: kind === "audio" ? "Song uploaded and published." : "Photo uploaded and published." }, 200, origin);
    }
    if (action === "visibility") {
      const id = String(form.get("id") || "");
      const key = `media/${id}`;
      if (!/^media\/[a-f0-9-]{36}$/.test(key)) return json({ error: "Invalid item." }, 400, origin);
      const entry = await store.getWithMetadata(key, { type: "arrayBuffer" });
      if (!entry) return json({ error: "Item not found." }, 404, origin);
      const published = String(form.get("published")) === "true";
      await store.set(key, entry.data, { metadata: { ...entry.metadata, published } });
      return json({ ok: true, message: published ? "Published." : "Hidden." }, 200, origin);
    }
    if (action === "delete") {
      const id = String(form.get("id") || "");
      if (!/^[a-f0-9-]{36}$/.test(id)) return json({ error: "Invalid item." }, 400, origin);
      await store.delete(`media/${id}`);
      return json({ ok: true, message: "Deleted." }, 200, origin);
    }
    return json({ error: "Unknown action." }, 400, origin);
  } catch (error) {
    console.error("Artist media function error:", error);
    return json({ error: "Media service is temporarily unavailable. Please try again." }, 500, origin);
  }
};
