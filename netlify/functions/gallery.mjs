import { getStore } from "@netlify/blobs";

const OWNER_UID = "7BDHZiBp4LZPznCkwaQ6dDRSLlT2";
const OWNER_EMAIL = "akbusinessenterprisess@gmail.com";
const FIREBASE_API_KEY = "AIzaSyB-pmHqEOQfoWqIwzPPCvB5Gun5_mT5Hic";
const STORE_NAME = "amol-kamble-gallery";
const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

function response(data, status = 200, origin = "") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin"
  };
  if (origin && new URL(origin).hostname.endsWith(".netlify.app")) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function originOf(req) {
  return req.headers.get("origin") || "";
}

async function verifyOwner(req) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return false;
  const check = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: token })
  });
  if (!check.ok) return false;
  const data = await check.json();
  const user = data.users?.[0];
  return Boolean(user && user.localId === OWNER_UID && (user.email || "").toLowerCase() === OWNER_EMAIL);
}

function safeName(name) {
  return String(name || "artist-photo").replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 90);
}

function validImage(bytes, type) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (type === "image/webp") return String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP";
  if (type === "image/avif") return String.fromCharCode(...bytes.slice(4,12)).includes("ftypavif");
  return false;
}

async function getItems(store, includeUnpublished = false) {
  const { blobs } = await store.list({ prefix: "photos/" });
  const items = await Promise.all(blobs.map(async ({ key }) => {
    const meta = await store.getMetadata(key);
    if (!meta) return null;
    const m = meta.metadata || {};
    if (!includeUnpublished && !m.published) return null;
    return {
      id: key,
      name: m.name || "Amol Kamble",
      caption: m.caption || "",
      published: Boolean(m.published),
      createdAt: m.createdAt || 0,
      url: `/.netlify/functions/gallery?image=${encodeURIComponent(key)}`
    };
  }));
  return items.filter(Boolean).sort((a,b) => b.createdAt - a.createdAt);
}

export default async (req) => {
  const origin = originOf(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Vary": "Origin"
    }});
  }

  try {
    const store = getStore({ name: STORE_NAME, region: "ap-southeast-1" });
    const url = new URL(req.url);

    if (req.method === "GET" && url.searchParams.has("image")) {
      const key = url.searchParams.get("image") || "";
      if (!/^photos\/[a-f0-9-]{36}$/.test(key)) return new Response("Not found", { status: 404 });
      const meta = await store.getMetadata(key);
      if (!meta || !meta.metadata?.published) return new Response("Not found", { status: 404 });
      const data = await store.get(key, { type: "arrayBuffer" });
      if (!data) return new Response("Not found", { status: 404 });
      return new Response(data, {
        headers: {
          "Content-Type": meta.metadata.contentType || "application/octet-stream",
          "Cache-Control": "public, max-age=300",
          "X-Content-Type-Options": "nosniff"
        }
      });
    }

    if (req.method === "GET") {
      const admin = url.searchParams.get("admin") === "1";
      if (admin && !(await verifyOwner(req))) return response({ error: "Owner sign-in required." }, 401, origin);
      return response({ photos: await getItems(store, admin) }, 200, origin);
    }

    if (req.method !== "POST") return response({ error: "Method not allowed." }, 405, origin);
    if (!(await verifyOwner(req))) return response({ error: "Owner sign-in required." }, 401, origin);

    const form = await req.formData();
    const action = String(form.get("action") || "");

    if (action === "upload") {
      const file = form.get("file");
      if (!(file instanceof File) || !ALLOWED.has(file.type) || file.size < 1 || file.size > MAX_BYTES) {
        return response({ error: "Choose a JPG, PNG, WEBP or AVIF image up to 8 MB." }, 400, origin);
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!validImage(bytes, file.type)) return response({ error: "The selected file is not a valid supported image." }, 400, origin);
      const id = crypto.randomUUID();
      const key = `photos/${id}`;
      const caption = String(form.get("caption") || "").trim().slice(0, 140);
      await store.set(key, bytes.buffer, {
        metadata: {
          name: safeName(file.name),
          caption,
          contentType: file.type,
          published: true,
          createdAt: Date.now()
        },
        onlyIfNew: true
      });
      return response({ ok: true, message: "Photo uploaded and published.", id }, 200, origin);
    }

    if (action === "visibility") {
      const id = String(form.get("id") || "");
      const key = `photos/${id}`;
      if (!/^photos\/[a-f0-9-]{36}$/.test(key)) return response({ error: "Invalid photo." }, 400, origin);
      const entry = await store.getWithMetadata(key, { type: "arrayBuffer" });
      if (!entry) return response({ error: "Photo not found." }, 404, origin);
      const published = String(form.get("published")) === "true";
      await store.set(key, entry.data, { metadata: { ...entry.metadata, published } });
      return response({ ok: true, message: published ? "Photo published." : "Photo hidden." }, 200, origin);
    }

    if (action === "delete") {
      const id = String(form.get("id") || "");
      const key = `photos/${id}`;
      if (!/^photos\/[a-f0-9-]{36}$/.test(key)) return response({ error: "Invalid photo." }, 400, origin);
      await store.delete(key);
      return response({ ok: true, message: "Photo deleted." }, 200, origin);
    }

    return response({ error: "Unknown action." }, 400, origin);
  } catch (error) {
    console.error("Gallery function error:", error);
    return response({ error: "Gallery service is temporarily unavailable. Please try again." }, 500, origin);
  }
};
