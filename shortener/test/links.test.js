import assert from "node:assert/strict";
import { test } from "node:test";
import { createApi } from "../assets/create/api.js";
import { createLinks } from "../assets/create/links.js";

function memoryStorage() {
  const data = new Map();
  return { data, getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
}

const link = (name, createdAt, url = `https://example.com/${name}`) => ({ name, url, createdAt, expiresAt: null });

/** A page over a scripted server: `server.list` is what GET answers, `server.status` fails changes. */
function page({ storage = memoryStorage(), session = memoryStorage(), server = { list: [] }, typed = () => ({}) } = {}) {
  const calls = { signIn: 0 };
  const fetcher = async (path, { method, body }) => {
    const status = method === "GET" ? server.getStatus : server.status;
    if (status) return Response.json({}, { status });
    if (method === "GET") return Response.json({ links: server.list });
    if (method === "DELETE") return new Response(null, { status: 204 });
    const { name, url, createdAt = Date.now() } = JSON.parse(body);
    return Response.json({ link: link(name, createdAt, url) });
  };
  const links = createLinks({
    call: createApi(fetcher), storage, session, typed, signIn: () => calls.signIn++, changed: () => {}
  });
  const shown = () => links.all().filter(l => !l.gone && !l.lost).map(l => `${l.name} ${l.url}`).sort();
  const named = name => links.all().find(l => l.name === name);
  return { links, storage, session, server, calls, shown, named };
}

test("an old server list does not bring back an edited or deleted link, also after a reload", async () => {
  const first = page({ server: { list: [link("talk", 1), link("notes", 2)] } });
  await first.links.load();
  const talk = first.named("talk");
  await first.links.edit(talk, { name: "talk", url: "https://example.com/new", expiresAt: null }, { expiresAt: null });
  await first.links.remove(first.named("notes"));
  await first.links.load();
  assert.deepEqual(first.shown(), ["talk https://example.com/new"]);

  const reloaded = page({ storage: first.storage, server: first.server });
  assert.deepEqual(reloaded.shown(), ["talk https://example.com/new"]);
  await reloaded.links.load();
  assert.deepEqual(reloaded.shown(), ["talk https://example.com/new"]);
});

test("a newer link from the server wins over an own change", async () => {
  const { links, server, shown, named } = page({ server: { list: [link("talk", 1)] } });
  await links.load();
  await links.remove(named("talk"));
  server.list = [link("talk", 2, "https://example.com/theirs")];
  await links.load();
  assert.deepEqual(shown(), ["talk https://example.com/theirs"]);
});

test("a failed change undoes only itself", async () => {
  const { links, server, shown, named } = page({ server: { list: [link("talk", 1), link("notes", 2)] } });
  await links.load();
  await links.edit(named("notes"), { name: "notes", url: "https://example.com/kept", expiresAt: null }, { expiresAt: null });
  server.status = 500;
  const result = await links.edit(named("talk"), { name: "slides", url: "https://example.com/lost", expiresAt: null }, { expiresAt: null });
  assert.equal(result.outcome, "failed");
  await links.load();
  assert.deepEqual(shown(), ["notes https://example.com/kept", "talk https://example.com/talk"]);
});

test("an ended session removes the saved list and keeps what was typed", async () => {
  const typed = { form: { url: "typed", name: "half" } };
  const first = page({ server: { list: [link("talk", 1)] }, typed: () => typed });
  await first.links.load();
  assert.ok(first.storage.data.size);
  first.server.status = 401;
  const op = { type: "create", name: "notes" };
  const { done } = first.links.create({ name: "notes", url: "https://example.com/notes", expiry: { hours: 1 }, replace: false }, op);
  assert.equal((await done).outcome, "ended");
  assert.equal(first.storage.data.size, 0);
  assert.equal(first.calls.signIn, 1);

  // Back from a sign-in that did not work: no second trip, and what was typed is there.
  const back = page({ session: first.session, storage: first.storage, server: { list: [], getStatus: 401 } });
  assert.deepEqual(back.links.resume(), { ...typed, op });
  await back.links.load();
  assert.equal(back.calls.signIn, 0);
  assert.equal(back.links.state.loadFailed, true);
});
