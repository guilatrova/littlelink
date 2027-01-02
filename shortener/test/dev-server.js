// The real Worker on this machine, with an in-memory store and a local token.
//   node test/dev-server.js [port]
// Options in the page address, kept until the next address sets them:
//   seed=0|4|40   slow   fail=GET|POST|PUT|DELETE   signed-out
// `/dev?...` changes the same options without leaving the page.
import { createServer } from "node:http";
import { environment, memoryKV, request, token } from "./support.js";

const HOUR = 36e5;
const SLOW_MS = 2600;

// The prototype's demo data: name, destination, time left in hours (n: never).
const FEW = [
  ["talk", "https://docs.google.com/presentation/d/1xT9qLmV4cW8eRk2ZpYb7NnHs3FdGjUa6MoQ5iKwE0rC/edit?usp=sharing&slide=id.g2c41f0a9d3_0_128", 24 * HOUR - 6e4],
  ["demo-video", "https://www.youtube.com/watch?v=k7Zq2mXr9Lw&list=PL4cUxeGkcC9hYJ8b2TqW&index=3&t=412s", null],
  ["feedback", "https://docs.google.com/forms/d/e/1FAIpQLSdX8rM2vN6tYc4KbW9zQ1hJ5pG7uEoR3sLfA0iDkTqVwBxHyCnZm/viewform?usp=pp_url&entry.1048=Workshop", 2.7 * HOUR],
  ["proposal", "https://docs.google.com/document/d/1aVn8KpR5xQ2mZt7LcYw4HsJd9EfUg3BoXi6NrTqMk0P/edit#heading=h.3znysh7", 6 * 24 * HOUR]
];
const MORE = `slides-pt|https://speakerdeck.com/workshops/clean-tests-in-practice|n
contract|https://www.notion.so/Service-agreement-2027-f3b91c7ad0e24c86b5a17d2e9f604c18?pvs=4|48
photos|https://photos.google.com/share/AF1QipN7xKd2VwR9mTqLzYc4HbJ8sGpE5uFoAi3nXrMk6CvWt1ZyQe0DjPlBhUg|168
repo|https://github.com/example/clean-tests-workshop/tree/main/exercises/03-fixtures|n
signup|https://tally.so/r/w7Zk2Q?utm_source=newsletter&utm_medium=email&utm_campaign=january|30
call|https://meet.google.com/abc-defg-hij|1
recording|https://vimeo.com/912345678/4c1d0e7b2a|n
agenda|https://docs.google.com/document/d/1Qz7WmYt4LpRk8NvXc2HsJb5Ed/edit|20
map|https://www.google.com/maps/place/Ibirapuera+Park/@-23.5874,-46.6576,15z/data=!3m1!4b1!4m6!3m5!1s0x94ce59f1069d11d1|n
reading-list|https://www.goodreads.com/review/list/10293847?shelf=to-read&sort=date_added|n
invoice|https://example.com/billing/documents/2027/01/INV-000482.pdf?token=eyJhbGciOiJIUzI1NiJ9|12
quickstart|https://docs.python.org/3/tutorial/venv.html#creating-virtual-environments|n
rsvp|https://forms.gle/8Zt4LqWmYc2RkNvXb|72
menu|https://example.com/files/dinner-menu-january.pdf|5
ticket|https://example.com/orders/8842193/tickets/download?format=pdf|9
podcast|https://open.spotify.com/episode/4rOoJ6Egrf8K2IrywzwOMk?si=6f1b2c3d4e5f|n
checklist|https://www.notion.so/Launch-checklist-9e0d47b1c2aa4f63|n
mockup|https://www.figma.com/design/Xy7Kp2Lm9Qw4Rt8Vb3Nz/Checkout-flow?node-id=412-1083|36
trailer|https://youtu.be/Zk7mQ2xR9Lw|n
survey-results|https://docs.google.com/spreadsheets/d/1Lk8RtVm4YwZq2XpNc7HsJb5Ed9Fg/edit#gid=0|n
wifi|https://example.com/guest-network|24
workshop-2027-sao-paulo-exercises|https://github.com/example/workshop-2027/archive/refs/heads/main.zip|n
bio|https://www.example.com/about/short-bio-and-headshots|n
course|https://www.udemy.com/course/testing-from-zero/?couponCode=JANUARY2027&referralCode=A1B2C3|96
gift|https://www.amazon.com/hz/wishlist/ls/2XKQ7RZ8N4LMV?ref_=wl_share|n
draft|https://docs.google.com/document/d/1Nc7HsJb5Ed9Fg2XpLk8RtVm4YwZq/edit?tab=t.0|3
article|https://example.com/blog/why-small-functions-read-better|n
intro-call|https://cal.com/example/30min?month=2027-01|n
receipts|https://drive.google.com/drive/folders/1Xp2Nc7HsJb5Ed9FgLk8RtVm4YwZq|48
cheatsheet|https://example.com/downloads/git-cheatsheet.pdf|n
live|https://www.youtube.com/live/Rk8NvXc2HsJ?feature=share|2
template|https://www.notion.so/Meeting-notes-template-51c0aa7e|n
poll|https://www.menti.com/alqz7wmyt4lp|1
setlist|https://open.spotify.com/playlist/37i9dQZF1DX0XUsuxWHRQd|n
parking|https://maps.app.goo.gl/Yw4ZqLk8RtVm2XpN7|6
slides-en|https://docs.google.com/presentation/d/1Ed9Fg2XpNc7HsJb5Lk8RtVm4YwZq/edit|n`.split("\n").map(line => {
  const [name, url, hours] = line.split("|");
  return [name, url, hours === "n" ? null : hours * HOUR - 9e5];
});

const env = environment();
const options = { slow: false, fail: null, signedOut: false };
const owner = await token({ expires: "30d" });

function seed(count) {
  env.LINKS = memoryKV();
  [...FEW, ...MORE].slice(0, count).forEach(([name, url, left], i) => {
    const expiresAt = left === null ? null : Date.now() + left;
    env.LINKS.data.set(name, JSON.stringify({ url, createdAt: Date.now() - (i + 1) * 9e6, expiresAt }));
  });
}

function set(params) {
  if (params.has("seed")) seed(params.get("seed") === "40" ? 40 : Number(params.get("seed")));
  options.slow = params.has("slow");
  options.fail = params.get("fail");
  options.signedOut = params.has("signed-out");
}

// Stands in for the Access sign-in page.
const SIGN_IN = `<!doctype html><meta name="viewport" content="width=device-width"><h1>Sign in (dev)</h1><a id="in" href="/dev?back=1">Sign in</a>`;

async function answer(req, body) {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/dev") {
    set(url.searchParams);
    return url.searchParams.has("back")
      ? new Response(null, { status: 302, headers: { Location: "/l/create" } })
      : Response.json(options);
  }
  if (url.pathname === "/l/create" && url.search) set(url.searchParams);
  if (url.pathname.startsWith("/l/api")) {
    if (options.slow) await new Promise(resolve => setTimeout(resolve, SLOW_MS));
    if (options.fail === req.method) return Response.json({ error: "unavailable" }, { status: 503 });
  }
  if (options.signedOut && url.pathname === "/l/create") return new Response(SIGN_IN, { headers: { "Content-Type": "text/html" } });
  return request(env, url.pathname + url.search, {
    method: req.method,
    body: body ? JSON.parse(body) : undefined,
    auth: options.signedOut ? null : owner,
    headers: { "X-Requested-With": req.headers["x-requested-with"] ?? "" }
  });
}

// `node --test` also runs this file: it must not listen there.
if (import.meta.main && !process.env.NODE_TEST_CONTEXT) {
  const port = Number(process.argv[2] ?? 8790);
  seed(4);
  createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const response = await answer(req, body);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  }).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}/l/create`));
}
