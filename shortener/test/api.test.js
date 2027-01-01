import assert from "node:assert/strict";
import { test } from "node:test";
import { environment, memoryKV, request } from "./support.js";

const HOUR = 36e5;

function setup(options) {
  const kv = memoryKV(options), env = environment(kv);
  const call = async (method, path, body) => {
    const answer = await request(env, `/l/api/links${path}`, { method, body });
    return { status: answer.status, ...(answer.status === 204 ? {} : await answer.json()) };
  };
  const create = (name, url = "https://example.com/one", more = { hours: 24 }) => call("POST", "", { name, url, ...more });
  const put = (name, link) => call("PUT", `/${name}`, {
    name: link.name, url: link.url, expiresAt: link.expiresAt, createdAt: link.createdAt
  });
  const remove = link => call("DELETE", `/${link.name}?createdAt=${link.createdAt}`);
  const stored = name => JSON.parse(kv.data.get(name) ?? "null");
  const opens = async name => (await request(env, `/l/${name}`, { auth: null })).headers.get("Location");
  return { kv, env, call, create, put, remove, stored, opens };
}

const nextMillisecond = () => new Promise(resolve => setTimeout(resolve, 2));

test("create is refused for a used name without the replacement flag, and the stored link does not change", async () => {
  const { create, stored } = setup();
  await create("talk");
  const before = stored("talk");
  const answer = await create("talk", "https://example.com/two");
  assert.equal(answer.status, 409);
  assert.equal(answer.error, "name_in_use");
  assert.equal(answer.link.url, "https://example.com/one");
  assert.deepEqual(stored("talk"), before);
});

test("create with the replacement flag replaces it, and can keep the current expiry", async () => {
  const { create, stored } = setup();
  const { link } = await create("talk");
  const answer = await create("talk", "https://example.com/two", { expiresAt: link.expiresAt, replace: true });
  assert.equal(answer.status, 200);
  assert.equal(stored("talk").url, "https://example.com/two");
  assert.equal(stored("talk").expiresAt, link.expiresAt);
});

test("names are not case sensitive, when saving and when opening", async () => {
  const { create, opens } = setup();
  assert.equal((await create("Talk")).link.name, "talk");
  assert.equal((await create("TALK")).status, 409);
  assert.equal(await opens("tALK"), "https://example.com/one");
});

test("reserved names are refused on create and on rename", async () => {
  const { create, put } = setup();
  assert.deepEqual((await create("API")).errors, ["reserved_name"]);
  const { link } = await create("talk");
  assert.deepEqual((await put("talk", { ...link, name: "create" })).errors, ["reserved_name"]);
});

test("each invalid link, name or expiry reports its own problem, and several are reported together", async () => {
  const { create, kv } = setup();
  const errors = async (...input) => (await create(...input)).errors;
  assert.deepEqual(await errors("talk", "ftp://example.com"), ["invalid_url"]);
  assert.deepEqual(await errors("a b"), ["invalid_name"]);
  for (const expiry of [{}, { hours: 0 }, { hours: 1e6 }, { hours: "24" }, { expiresAt: 1 }, { hours: 1, expiresAt: null }]) {
    assert.deepEqual(await errors("talk", undefined, expiry), ["invalid_expiry"], JSON.stringify(expiry));
  }
  assert.deepEqual(await errors("a b", "nope", { hours: -1 }), ["invalid_url", "invalid_name", "invalid_expiry"]);
  assert.equal(kv.data.size, 0);
});

test("an expired link does not count as in use", async () => {
  const { create, kv } = setup();
  kv.data.set("talk", JSON.stringify({ url: "https://example.com/old", createdAt: 1, expiresAt: Date.now() - 1 }));
  assert.equal((await create("talk")).status, 201);
});

for (const [when, hours] of [["", 24], [", also with less than 60 seconds left", 20 / 3600]]) {
  test(`undo restores the destination and the same expiry${when}`, async () => {
    const { create, put, remove, stored } = setup();
    const { link } = await create("talk", undefined, { hours });
    await remove(link);
    assert.equal(stored("talk"), null);
    assert.equal((await put("talk", link)).status, 200);
    assert.deepEqual(stored("talk"), { url: link.url, createdAt: link.createdAt, expiresAt: link.expiresAt });
  });
}

test("undo works when the store still returns the deleted link", async () => {
  const { create, put, remove, stored, kv } = setup();
  const { link } = await create("talk");
  const old = kv.data.get("talk");
  await remove(link);
  kv.stale.set("talk", old);
  assert.equal((await put("talk", link)).status, 200);
  assert.equal(stored("talk").url, link.url);
});

test("undo, edit and delete are refused when a newer link has the name", async () => {
  const { create, put, remove, stored } = setup();
  const { link } = await create("talk");
  await remove(link);
  await nextMillisecond();
  await create("talk", "https://example.com/two");
  for (const answer of [await put("talk", link), await remove(link)]) {
    assert.equal(answer.status, 409);
    assert.equal(answer.error, "changed_elsewhere");
    assert.equal(answer.link.url, "https://example.com/two");
  }
  assert.equal(stored("talk").url, "https://example.com/two");
});

test("rename moves the link and refuses a name used by another link", async () => {
  const { create, put, stored } = setup();
  const { link } = await create("talk");
  await nextMillisecond();
  await create("notes", "https://example.com/two");
  const refused = await put("talk", { ...link, name: "notes" });
  assert.equal(refused.error, "name_in_use");
  assert.equal(stored("notes").url, "https://example.com/two");
  assert.equal((await put("talk", { ...link, name: "slides" })).status, 200);
  assert.equal(stored("talk"), null);
  assert.equal(stored("slides").url, link.url);
  assert.equal(stored("slides").createdAt, link.createdAt);
});

test("a quick second write is tried again after the store's limit", async () => {
  const { create, remove, kv, stored } = setup();
  const { link } = await create("talk");
  kv.limited = 1;
  assert.equal((await remove(link)).status, 204);
  assert.equal(stored("talk"), null);
});

test("the list returns more than one page and leaves out expired links", async () => {
  const { call, create, kv } = setup({ pageSize: 2 });
  for (const name of ["a", "b", "c", "d", "e"]) {
    await create(name);
    await nextMillisecond();
  }
  kv.data.set("old", JSON.stringify({ url: "https://example.com/old", createdAt: Date.now(), expiresAt: Date.now() - HOUR }));
  const { links } = await call("GET", "");
  assert.deepEqual(links.map(link => link.name), ["e", "d", "c", "b", "a"]);
});

test("an API call without the X-Requested-With header is refused", async () => {
  const { env, kv } = setup();
  const answer = await request(env, "/l/api/links", {
    method: "POST", body: { name: "talk", url: "https://example.com", hours: 1 }, headers: { "X-Requested-With": "" }
  });
  assert.equal(answer.status, 400);
  assert.equal(kv.data.size, 0);
});
