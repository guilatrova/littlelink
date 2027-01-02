import assert from "node:assert/strict";
import { test } from "node:test";
import { environment, request } from "./support.js";

const anonymous = (env, path, options) => request(env, path, { auth: null, ...options });
const stored = (url, expiresAt) => JSON.stringify({ url, createdAt: 1, expiresAt });

function assertPrivate(answer) {
  assert.equal(answer.headers.get("Cache-Control"), "no-store");
  assert.equal(answer.headers.get("X-Robots-Tag"), "noindex, nofollow");
}

test("a link redirects with 302, no-store and noindex; missing and expired links give the 404 page", async () => {
  const env = environment();
  env.LINKS.data.set("talk", stored("https://example.com/talk", null));
  env.LINKS.data.set("old", stored("https://example.com/old", Date.now() - 1));
  const found = await anonymous(env, "/l/talk");
  assert.equal(found.status, 302);
  assert.equal(found.headers.get("Location"), "https://example.com/talk");
  assertPrivate(found);
  for (const path of ["/l/nothing", "/l/old"]) {
    const missing = await anonymous(env, path);
    assert.equal(missing.status, 404, path);
    assert.match(await missing.text(), /<h1>Link not found or expired<\/h1>/);
    assertPrivate(missing);
  }
});

test("/l leads to the page; the apex and www lead to guilatrova.dev; www/l/... keeps path and query", async () => {
  const env = environment();
  const leads = async (host, path) => {
    const answer = await anonymous(env, path, { host });
    assert.equal(answer.status, 302, `${host}${path}`);
    return answer.headers.get("Location");
  };
  assert.equal(await leads("guilatrova.com", "/l"), "/l/create");
  assert.equal(await leads("guilatrova.com", "/l/"), "/l/create");
  assert.equal(await leads("guilatrova.com", "/"), "https://guilatrova.dev/");
  assert.equal(await leads("guilatrova.com", "/create.html"), "https://guilatrova.dev/create.html");
  assert.equal(await leads("www.guilatrova.com", "/?a=1"), "https://guilatrova.dev/?a=1");
  assert.equal(await leads("www.guilatrova.com", "/l/abc?x=1"), "https://guilatrova.com/l/abc?x=1");
});

test("another host gets the missing page, also for a live link", async () => {
  const env = environment();
  env.LINKS.data.set("talk", stored("https://example.com/talk", null));
  const answer = await anonymous(env, "/l/talk", { host: "littlelink-shortener.example.workers.dev" });
  assert.equal(answer.status, 404);
  assert.equal(answer.headers.get("Location"), null);
});
