import { createRemoteJWKSet } from "jose";
import { isOwner } from "./access.js";
import { api } from "./api.js";
import { NAME_PATTERN } from "./assets/create/rules.js";
import { kvLinks } from "./kv-links.js";
import { createPage, missingPage } from "./page.js";

const APEX = "guilatrova.com";
const WWW = "www.guilatrova.com";
const SITE = "https://guilatrova.dev";
const PRIVATE = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" };
const SCRIPT = /^\/l\/create\/[a-z-]+\.js$/;

const redirect = location => new Response(null, { status: 302, headers: { Location: location } });
const isUnderL = pathname => pathname === "/l" || pathname.startsWith("/l/");
const isRead = request => request.method === "GET" || request.method === "HEAD";

/** Public: a short link redirects, everything else is the missing page. */
async function open(request, env, pathname) {
  const name = pathname.slice("/l/".length).toLowerCase();
  if (isRead(request) && pathname.startsWith("/l/") && NAME_PATTERN.test(name)) {
    const link = await kvLinks(env.LINKS).get(name);
    if (link) return redirect(link.url);
  }
  return missingPage(env.ASSETS, request);
}

async function script(request, env, pathname) {
  const file = await env.ASSETS.fetch(new URL(pathname.slice("/l".length), request.url));
  return file.ok ? file : missingPage(env.ASSETS, request);
}

async function route(request, env, keys) {
  const { hostname, pathname, search } = new URL(request.url);
  if (hostname === WWW) return redirect((isUnderL(pathname) ? "https://" + APEX : SITE) + pathname + search);
  // Any other host (workers.dev) only opens public links: never the page or API.
  if (hostname !== APEX) return open(request, env, pathname);
  if (!isUnderL(pathname)) return redirect(SITE + pathname + search);
  if (pathname === "/l" || pathname === "/l/") return redirect("/l/create");

  const page = isRead(request) && (pathname === "/l/create" || pathname.startsWith("/l/create/"));
  const call = pathname === "/l/api/links" || pathname.startsWith("/l/api/links/");
  if (!page && !call) return open(request, env, pathname);

  const owner = await isOwner(request, {
    issuer: env.ACCESS_ISSUER, audience: env.ACCESS_AUD, owner: env.OWNER_EMAIL, keys
  });
  if (!owner) {
    return call ? Response.json({ error: "signed_out" }, { status: 401 }) : new Response("Sign in is required.", { status: 401 });
  }
  if (call) return api(request, kvLinks(env.LINKS));
  if (pathname === "/l/create") return createPage(env.ASSETS, request);
  return SCRIPT.test(pathname) ? script(request, env, pathname) : missingPage(env.ASSETS, request);
}

export async function handle(request, env, keys) {
  let response;
  try {
    response = await route(request, env, keys);
  } catch (cause) {
    console.error("Short link request failed", cause);
    response = Response.json({ error: "unavailable" }, { status: 503 });
  }
  const { pathname } = new URL(request.url);
  if (request.method !== "HEAD" && !isUnderL(pathname)) return response;
  const answer = new Response(request.method === "HEAD" ? null : response.body, response);
  if (isUnderL(pathname)) for (const [header, value] of Object.entries(PRIVATE)) answer.headers.set(header, value);
  return answer;
}

// Kept between requests so Access keys are cached and rotation still works.
let accessKeys;

export default {
  fetch(request, env) {
    accessKeys ??= createRemoteJWKSet(new URL("/cdn-cgi/access/certs", env.ACCESS_ISSUER));
    return handle(request, env, accessKeys);
  }
};
