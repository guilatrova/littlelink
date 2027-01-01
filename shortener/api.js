import { HOUR, NAME_PATTERN, isReserved, parseUrl, validHours } from "./assets/create/rules.js";

const text = value => typeof value === "string" ? value : "";

function validExpiry(input) {
  const hours = "hours" in input, exact = "expiresAt" in input;
  if (hours === exact) return false;
  if (hours) return input.hours === null || (typeof input.hours === "number" && validHours(input.hours));
  return input.expiresAt === null || (Number.isSafeInteger(input.expiresAt) && input.expiresAt > Date.now());
}

const CHECKS = {
  invalid_url: input => parseUrl(text(input.url)) !== null,
  invalid_name: input => NAME_PATTERN.test(text(input.name)),
  reserved_name: input => !isReserved(text(input.name)),
  invalid_expiry: validExpiry
};

const violations = input => Object.keys(CHECKS).filter(code => !CHECKS[code](input));

function linkFrom(input, createdAt) {
  const expiresAt = "expiresAt" in input ? input.expiresAt
    : input.hours === null ? null : Date.now() + Math.ceil(input.hours * HOUR);
  return { name: input.name.toLowerCase(), url: parseUrl(input.url), createdAt, expiresAt };
}

const badRequest = () => Response.json({ error: "bad_request" }, { status: 400 });
const conflict = (error, link) => Response.json({ error, link }, { status: 409 });
/** True when the stored link is a newer one than the caller knows. */
const replacedSince = (current, createdAt) => current !== null && current.createdAt > createdAt;

async function body(request) {
  try {
    const input = await request.json();
    return input !== null && typeof input === "object" ? input : null;
  } catch {
    return null;
  }
}

async function create(request, links) {
  const input = await body(request);
  if (!input) return badRequest();
  const errors = violations(input);
  if (errors.length) return Response.json({ errors }, { status: 400 });
  const link = linkFrom(input, Date.now());
  const current = await links.get(link.name);
  if (current && input.replace !== true) return conflict("name_in_use", current);
  await links.put(link.name, link);
  return Response.json({ link }, { status: current ? 200 : 201 });
}

// Edit, rename and Undo. It writes even when nothing is stored: Undo needs that.
async function update(request, links, name) {
  const input = await body(request);
  if (!input || !Number.isSafeInteger(input.createdAt)) return badRequest();
  const errors = violations(input);
  if (errors.length) return Response.json({ errors }, { status: 400 });
  const link = linkFrom(input, input.createdAt);
  const renamed = link.name !== name;
  const [current, target] = await Promise.all([links.get(name), renamed ? links.get(link.name) : null]);
  if (replacedSince(current, input.createdAt)) return conflict("changed_elsewhere", current);
  if (target && target.createdAt !== input.createdAt) return conflict("name_in_use", target);
  await links.put(link.name, link);
  if (renamed) await links.remove(name);
  return Response.json({ link });
}

async function remove(url, links, name) {
  const createdAt = Number(url.searchParams.get("createdAt") ?? NaN);
  if (!Number.isSafeInteger(createdAt)) return badRequest();
  const current = await links.get(name);
  if (replacedSince(current, createdAt)) return conflict("changed_elsewhere", current);
  await links.remove(name);
  return new Response(null, { status: 204 });
}

/** The owner's JSON API. The caller has already checked who is asking. */
export async function api(request, links) {
  // Another website cannot set this header, so it cannot post with the owner's cookie.
  if (request.headers.get("X-Requested-With") !== "XMLHttpRequest") return badRequest();
  const url = new URL(request.url);
  const path = url.pathname.slice("/l/api/links".length);
  if (path === "") {
    if (request.method === "GET") return Response.json({ links: (await links.list()).sort((a, b) => b.createdAt - a.createdAt) });
    if (request.method === "POST") return create(request, links);
  }
  const name = path.slice(1).toLowerCase();
  if (path.startsWith("/") && NAME_PATTERN.test(name)) {
    if (request.method === "PUT") return update(request, links, name);
    if (request.method === "DELETE") return remove(url, links, name);
  }
  return Response.json({ error: "not_found" }, { status: 404 });
}
