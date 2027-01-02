// Test doubles: an in-memory KV, the static assets from disk and a local Access key.
import { readFile } from "node:fs/promises";
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { handle } from "../worker.js";

/** `stale` answers reads with old values; `limited` rejects that many writes with KV's 429. */
export function memoryKV({ pageSize = 1000 } = {}) {
  const data = new Map();
  const kv = {
    data,
    stale: new Map(),
    limited: 0,
    async get(key, type) {
      if (Array.isArray(key)) {
        if (key.length > 100) throw new Error("KV GET failed: 400 too many keys");
        return new Map(await Promise.all(key.map(async one => [one, await kv.get(one, type)])));
      }
      const value = kv.stale.has(key) ? kv.stale.get(key) : data.get(key) ?? null;
      return value !== null && type === "json" ? JSON.parse(value) : value;
    },
    async put(key, value, options = {}) {
      write("PUT");
      if (options.expiration && options.expiration * 1000 < Date.now() + 60_000) {
        throw new Error("KV PUT failed: 400 Invalid expiration");
      }
      data.set(key, value);
    },
    async delete(key) {
      write("DELETE");
      data.delete(key);
    },
    async list({ cursor } = {}) {
      const names = [...data.keys()].sort();
      const start = Number(cursor ?? 0), end = start + pageSize;
      const page = { keys: names.slice(start, end).map(name => ({ name })), list_complete: end >= names.length };
      return page.list_complete ? page : { ...page, cursor: String(end) };
    }
  };
  function write(verb) {
    if (kv.limited > 0) {
      kv.limited--;
      throw new Error(`KV ${verb} failed: 429 Too Many Requests`);
    }
  }
  return kv;
}

const assets = {
  async fetch(url) {
    try {
      const body = await readFile(new URL(`../assets${new URL(url).pathname}`, import.meta.url));
      return new Response(body, { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  }
};

export const ISSUER = "https://team.cloudflareaccess.test";
export const AUDIENCE = "test-audience";
export const OWNER = "owner@example.com";

const { publicKey, privateKey } = await generateKeyPair("RS256");
export const keys = createLocalJWKSet({ keys: [{ ...await exportJWK(publicKey), kid: "test", alg: "RS256" }] });

export function token({ issuer = ISSUER, audience = AUDIENCE, email = OWNER, expires = "1h", key = privateKey } = {}) {
  return new SignJWT({ email }).setProtectedHeader({ alg: "RS256", kid: "test" })
    .setIssuer(issuer).setAudience(audience).setExpirationTime(expires).sign(key);
}

export const environment = (kv = memoryKV()) => ({
  LINKS: kv, ASSETS: assets, ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUDIENCE, OWNER_EMAIL: OWNER
});

const ownerToken = await token();

/** One request as the Worker receives it. `auth: null` sends no Access token. */
export function request(env, path, { method = "GET", body, auth = ownerToken, host = "guilatrova.com", headers = {}, jwks = keys } = {}) {
  return handle(new Request(`https://${host}${path}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { "X-Requested-With": "XMLHttpRequest", ...(auth && { "Cf-Access-Jwt-Assertion": auth }), ...headers }
  }), env, jwks);
}
