import form from "./create.html";
import { page } from "./page.js";

const headers = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" };
const slugPattern = /^[a-z0-9_-]{1,512}$/i;
const json = (body, status) => Response.json(body, { status, headers });
const error = (message, status = 400) => json({ error: message }, status);

async function save(request, links) {
  if (!request.headers.get("Cf-Access-Jwt-Assertion")) return error("Sign in to create a link.", 403);
  let data;
  try {
    data = await request.json();
  } catch {
    return error("Invalid link data.");
  }
  const { url, slug, hours } = data ?? {};
  if (typeof url !== "string" || !/^https?:\/\//i.test(url) || !URL.canParse(url)) {
    return error("Enter a valid http:// or https:// URL.");
  }
  if (typeof slug !== "string" || !slugPattern.test(slug)) {
    return error("Use 1–512 letters, numbers, hyphens or underscores for the slug.");
  }
  const key = slug.toLowerCase();
  if (key === "create" || key === "api") return error("That slug is reserved.");
  const createdAt = Date.now();
  let expiresAt = null;
  let options;
  if (hours != null && hours !== "") {
    if ((typeof hours !== "string" && typeof hours !== "number") || !(Number(hours) > 0)) {
      return error("Enter positive hours or leave the field empty.");
    }
    const duration = Math.ceil(Number(hours) * 3600000);
    expiresAt = createdAt + duration;
    if (!Number.isSafeInteger(expiresAt)) return error("Expiration is too far in the future.");
    options = { expirationTtl: Math.max(60, Math.ceil(duration / 1000)) };
  }
  const existing = await links.get(key, "json");
  const updated = existing !== null && (existing.expiresAt === null || existing.expiresAt > createdAt);
  await links.put(key, JSON.stringify({ url: new URL(url).href, createdAt, expiresAt }), options);
  return json({ shortUrl: "https://guilatrova.dev/l/" + key, updated }, updated ? 200 : 201);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const read = request.method === "GET" || request.method === "HEAD";
    function html(title, content, status = 200) {
      return new Response(request.method === "HEAD" ? null : page(title, content), {
        status, headers: { ...headers, "Content-Type": "text/html; charset=utf-8" }
      });
    }
    try {
      if (pathname === "/l/api/links" && request.method === "POST") return await save(request, env.LINKS);
      if (read && pathname === "/l/create") return html("Create a short link", form);
      const key = pathname.slice(3);
      if (read && pathname.startsWith("/l/") && slugPattern.test(key) && key !== "api") {
        const link = await env.LINKS.get(key, "json");
        if (link && (link.expiresAt === null || link.expiresAt > Date.now())) {
          return new Response(null, { status: 302, headers: { ...headers, Location: link.url } });
        }
      }
      return html("Link not found or expired", "<h1>Link not found or expired</h1>", 404);
    } catch (cause) {
      console.error("Short link request failed", cause);
      return error("The service is unavailable. Try again.", 503);
    }
  }
};
