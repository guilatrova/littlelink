import assert from "node:assert/strict";
import { test } from "node:test";
import { generateKeyPair } from "jose";
import { environment, request, token } from "./support.js";

const PRIVATE_CALLS = [
  ["/l/create"],
  ["/l/create/app.js"],
  ["/l/api/links"],
  ["/l/api/links", "POST"],
  ["/l/api/links/talk", "PUT"],
  ["/l/api/links/talk", "DELETE"]
];

async function refused(auth) {
  const env = environment();
  for (const [path, method] of PRIVATE_CALLS) {
    assert.equal((await request(env, path, { method, auth })).status, 401, `${method ?? "GET"} ${path}`);
  }
  assert.equal(env.LINKS.data.size, 0);
}

test("a made-up Access header is refused on the page and on every API method", () => refused("made-up"));

test("a token signed with another key is refused", async () => {
  const { privateKey } = await generateKeyPair("RS256");
  await refused(await token({ key: privateKey }));
});

test("a token for another audience is refused", async () => refused(await token({ audience: "other" })));

test("a token from another issuer is refused", async () => refused(await token({ issuer: "https://other.example" })));

test("an expired token is refused", async () => refused(await token({ expires: Math.floor(Date.now() / 1000) - 60 })));

test("another person's email is refused", async () => refused(await token({ email: "someone@example.com" })));

test("a failed key download answers 503, not signed out", async () => {
  const jwks = async () => { throw new Error("key download failed"); };
  const answer = await request(environment(), "/l/api/links", { jwks });
  assert.equal(answer.status, 503);
});

test("the page and API answer 404 on workers.dev even with the owner's token", async () => {
  const env = environment();
  for (const [path, method] of PRIVATE_CALLS) {
    const answer = await request(env, path, { method, host: "littlelink-shortener.example.workers.dev" });
    assert.equal(answer.status, 404, `${method ?? "GET"} ${path}`);
    assert.match(answer.headers.get("Content-Type"), /text\/html/);
  }
});
