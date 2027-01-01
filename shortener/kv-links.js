import { isActive } from "./assets/create/rules.js";

// KV allows one write per second per key.
const WRITE_RETRY_MS = 1100;
const WRITE_RETRIES = 2;
// KV refuses an expiry under 60 seconds ahead. The margin covers the retries.
// `expiresAt` in the value is the truth, so a later KV cleanup changes nothing.
const MIN_KV_LIFE_MS = 120_000;
const BULK_GET = 100;

async function write(run) {
  for (let retry = 0; ; retry++) {
    try {
      return await run();
    } catch (error) {
      if (retry === WRITE_RETRIES || !/\b429\b/.test(error.message)) throw error;
      await new Promise(resolve => setTimeout(resolve, WRITE_RETRY_MS));
    }
  }
}

/** Links stored in KV. Expired links are never returned. */
export function kvLinks(kv) {
  const active = (name, value) => value && isActive(value) ? { name, ...value } : null;
  return {
    async list() {
      const names = [];
      let cursor;
      // A page can be empty and still not be the last one.
      do {
        const page = await kv.list({ cursor });
        names.push(...page.keys.map(key => key.name));
        cursor = page.list_complete ? undefined : page.cursor;
      } while (cursor);
      const groups = [];
      for (let i = 0; i < names.length; i += BULK_GET) groups.push(names.slice(i, i + BULK_GET));
      const values = await Promise.all(groups.map(group => kv.get(group, "json")));
      return values.flatMap(found => [...found].map(([name, value]) => active(name, value))).filter(Boolean);
    },
    async get(name) {
      return active(name, await kv.get(name, "json"));
    },
    async put(name, { url, createdAt, expiresAt }) {
      const options = expiresAt === null ? {} : { expiration: Math.ceil(Math.max(expiresAt, Date.now() + MIN_KV_LIFE_MS) / 1000) };
      await write(() => kv.put(name, JSON.stringify({ url, createdAt, expiresAt }), options));
    },
    async remove(name) {
      await write(() => kv.delete(name));
    }
  };
}
