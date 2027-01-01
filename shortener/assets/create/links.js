// The list the page shows: optimistic changes with rollback, the saved copy and
// the merge with the server. No DOM, so Node can test it.
import { isSignedOut } from "./api.js";
import { isActive } from "./rules.js";

const CACHE = "short-links";
const RESUME = "short-links-resume";
// A server list can be this far behind an own change.
const OWN_CHANGE_MS = 120_000;
const SLOW_MS = 1000;

const stored = ({ name, url, createdAt, expiresAt }) => ({ name, url, createdAt, expiresAt });

/**
 * `typed()` returns what the owner has on screen and not saved; it is kept when
 * the session ends, before `signIn()` leaves the page.
 * Link flags: `gone` (deleted, Undo shown), `lost` (Undo failed), `saving`,
 * `creating`, `failed` (create refused: later changes on it are dropped).
 */
export function createLinks({ call, storage, session, typed, signIn, changed, now = Date.now }) {
  let list = [], mine = {}, ids = 0, ended = false;
  // True after coming back from the sign-in, until a request succeeds.
  let returning = false, signedOut = false;

  const state = { loaded: false, cached: false, loadFailed: false, editing: null };
  const add = link => ({ ...link, id: ++ids });

  const cache = read(storage, CACHE);
  if (cache) {
    list = cache.links.map(add);
    mine = cache.mine;
    state.cached = true;
  }

  function read(from, key) {
    try {
      return JSON.parse(from.getItem(key));
    } catch (error) {
      console.warn("The saved list could not be read", error);
      return null;
    }
  }

  // The saved copy only speeds up the next visit: failing to write it is not an error of a change.
  function save() {
    if (ended || signedOut) return;
    const saved = Object.fromEntries(Object.entries(mine).filter(([, change]) => !change.unsaved));
    try {
      storage.setItem(CACHE, JSON.stringify({ links: list.filter(l => !l.gone && !l.lost && !l.creating).map(stored), mine: saved }));
    } catch (error) {
      console.warn("The list could not be saved on this device", error);
    }
  }

  function update() {
    save();
    changed();
  }

  /** Remembers an own change of `name` so an older server list cannot undo it. */
  function claim(name, link, createdAt, unsaved = false) {
    const before = mine[name];
    const change = { link: link && { url: link.url, expiresAt: link.expiresAt }, createdAt, at: now(), unsaved };
    mine[name] = change;
    return {
      confirm(server) {
        if (mine[name] !== change) return;
        change.unsaved = false;
        change.at = now();
        if (server) Object.assign(change, { createdAt: server.createdAt, link: change.link && { url: server.url, expiresAt: server.expiresAt } });
      },
      release() {
        if (mine[name] !== change) return;
        if (before) mine[name] = before;
        else delete mine[name];
      }
    };
  }

  function merge(serverLinks) {
    const wanted = new Map(serverLinks.map(link => [link.name, link]));
    for (const [name, change] of Object.entries(mine)) {
      const theirs = wanted.get(name);
      if ((theirs && theirs.createdAt > change.createdAt) || now() - change.at > OWN_CHANGE_MS) delete mine[name];
      else if (change.link) wanted.set(name, { name, createdAt: change.createdAt, ...change.link });
      else wanted.delete(name);
    }
    const next = [];
    for (const link of list) {
      const theirs = wanted.get(link.name);
      const same = theirs?.createdAt === link.createdAt;
      // A deleted line, a failed Undo and an open edit stay whatever the server says.
      const held = link.gone || link.lost || link.creating || link.id === state.editing;
      if (!held && !same) continue;
      if (same) {
        if (!held) Object.assign(link, theirs);
        wanted.delete(link.name);
      }
      next.push(link);
    }
    list = [...next, ...[...wanted.values()].map(add)];
  }

  /** Runs when a request says the session is over. False: treat it as any failure. */
  function sessionEnded(op) {
    if (returning) {
      signedOut = true;
      storage.removeItem(CACHE);
      return false;
    }
    if (!ended) {
      ended = true;
      storage.removeItem(CACHE);
      session.setItem(RESUME, JSON.stringify({ ...typed(), op }));
      signIn();
    }
    return true;
  }

  function succeeded() {
    returning = false;
    signedOut = false;
  }

  /**
   * Sends one change. `build` is read when its turn comes. Resolves to
   * "saved", "refused" (with the server's link), "failed", "ended" or
   * "dropped" (the link's create never happened).
   */
  async function send(link, op, build) {
    let slow;
    try {
      const data = await call(() => {
        if (ended || link.failed) return null;
        slow = setTimeout(() => { link.saving = true; changed(); }, SLOW_MS);
        return build();
      });
      if (ended) return { outcome: "ended" };
      if (!data) return { outcome: "dropped" };
      succeeded();
      return { outcome: "saved", link: data.link };
    } catch (error) {
      if (isSignedOut(error) && sessionEnded(op)) return { outcome: "ended" };
      console.warn("A change was not saved", error);
      return error.status === 409 ? { outcome: "refused", link: error.data?.link } : { outcome: "failed" };
    } finally {
      clearTimeout(slow);
      link.saving = false;
    }
  }

  const find = name => list.find(l => l.name === name && !l.gone && !l.lost);

  // A new link with this name ends any Undo line that still holds it.
  const dropDeleted = (name, keep) => { list = list.filter(l => l === keep || l.name !== name || !(l.gone || l.lost)); };

  /** Shows the server's link after it refused a change, then reloads. */
  function showTheirs(theirs) {
    if (theirs) {
      delete mine[theirs.name];
      const current = find(theirs.name);
      if (current) Object.assign(current, theirs);
      else list.push(add(theirs));
    }
    update();
    load();
  }

  async function load() {
    state.loadFailed = false;
    changed();
    try {
      const data = await call(() => ended ? null : { path: "" });
      if (!data || ended) return;
      succeeded();
      merge(data.links);
      state.loaded = true;
    } catch (error) {
      if (isSignedOut(error) && sessionEnded(null)) return;
      console.warn("The list could not be loaded", error);
      state.loadFailed = true;
    }
    update();
  }

  /** `expiry` is `{hours}` or `{expiresAt}`, as the API takes it. */
  function create({ name, url, expiry, replace }, op) {
    const expiresAt = "expiresAt" in expiry ? expiry.expiresAt : expiry.hours === null ? null : now() + expiry.hours * 36e5;
    let link = replace ? find(name) : undefined;
    dropDeleted(name);
    const before = link && stored(link);
    const createdAt = Math.max(now(), (before?.createdAt ?? 0) + 1);
    if (link) Object.assign(link, { url, expiresAt, createdAt, error: null });
    else list.push(link = add({ name, url, expiresAt, createdAt, creating: true }));
    const change = claim(name, link, createdAt, true);
    update();
    const done = send(link, op, () => ({ method: "POST", path: "", body: { name, url, ...expiry, replace } })).then(result => {
      if (result.outcome === "ended" || result.outcome === "dropped") return result;
      if (result.outcome === "saved") {
        const server = result.link;
        link.createdAt = server.createdAt;
        if (link.url === url) link.url = server.url;
        if (link.expiresAt === expiresAt) link.expiresAt = server.expiresAt;
        link.creating = false;
        change.confirm(server);
        update();
        return result;
      }
      change.release();
      if (before) {
        if (link.url === url && link.expiresAt === expiresAt) Object.assign(link, before);
      } else {
        link.failed = true;
        list = list.filter(l => l !== link);
      }
      showTheirs(result.link);
      return result;
    });
    return { link, done };
  }

  /** Changes name, destination or expiry. `next` is `{name, url, expiresAt}`. */
  function edit(link, next, expiry, op) {
    const before = stored(link);
    dropDeleted(next.name, link);
    Object.assign(link, next, { error: null });
    const renamed = next.name !== before.name;
    const claims = [claim(next.name, link, link.createdAt, true)];
    if (renamed) claims.push(claim(before.name, null, link.createdAt, true));
    update();
    return send(link, op, () => ({
      method: "PUT",
      path: `/${before.name}`,
      body: { name: next.name, url: next.url, ...expiry, createdAt: link.createdAt }
    })).then(result => {
      if (result.outcome === "ended" || result.outcome === "dropped") return result;
      if (result.outcome === "saved") {
        if (link.expiresAt === next.expiresAt) link.expiresAt = result.link.expiresAt;
        claims.forEach(change => change.confirm(result.link));
        update();
        return result;
      }
      claims.forEach(change => change.release());
      for (const field of ["name", "url", "expiresAt"]) if (link[field] === next[field]) link[field] = before[field];
      showTheirs(result.link);
      return result;
    });
  }

  /** Deletes at once on the server; the link stays, marked `gone`, until `forget`. */
  function remove(link, op) {
    Object.assign(link, { gone: true, error: null });
    const turn = link.turn = (link.turn ?? 0) + 1;
    const change = claim(link.name, null, link.createdAt);
    update();
    return send(link, op, () => ({ method: "DELETE", path: `/${link.name}?createdAt=${link.createdAt}` })).then(result => {
      if (result.outcome === "ended" || result.outcome === "dropped") return result;
      if (result.outcome === "saved") {
        // The create may have answered since the claim: keep the server's identity.
        change.confirm({ createdAt: link.createdAt });
        update();
        return result;
      }
      // After an Undo there is nothing left to put back.
      if (link.turn !== turn) return result;
      change.release();
      link.gone = false;
      showTheirs(result.link);
      return result;
    });
  }

  /** Writes a deleted link again, with the same expiry. */
  function undo(link, op) {
    Object.assign(link, { gone: false, lost: false });
    link.turn = (link.turn ?? 0) + 1;
    if (!isActive(link, now())) {
      forget(link);
      return Promise.resolve({ outcome: "saved" });
    }
    const change = claim(link.name, link, link.createdAt, true);
    update();
    return send(link, op, () => ({
      method: "PUT",
      path: `/${link.name}`,
      body: { name: link.name, url: link.url, expiresAt: link.expiresAt, createdAt: link.createdAt }
    })).then(result => {
      if (result.outcome === "ended" || result.outcome === "dropped") return result;
      if (result.outcome === "saved") {
        change.confirm(result.link);
        update();
        return result;
      }
      change.release();
      link.lost = true;
      showTheirs(result.link);
      return result;
    });
  }

  function forget(link) {
    list = list.filter(l => l !== link);
    update();
  }

  return {
    state,
    all: () => list,
    byId: id => list.find(l => l.id === Number(id)),
    /** The link that uses `name`, ignoring the link being edited (and its other half of a rename). */
    owner(name, self) {
      const link = list.find(l => l !== self && !l.gone && !l.lost && l.name === name.toLowerCase() && isActive(l, now()));
      return link && link.createdAt !== self?.createdAt ? link : undefined;
    },
    /** Removes expired links, but never the one being edited. True when any left. */
    expire() {
      const expired = list.filter(l => !isActive(l, now()) && !l.gone && l.id !== state.editing);
      if (!expired.length) return false;
      list = list.filter(l => !expired.includes(l));
      update();
      return true;
    },
    /** What was on screen when the session ended, once. */
    resume() {
      const saved = read(session, RESUME);
      session.removeItem(RESUME);
      returning = !!saved;
      return saved;
    },
    /** Puts a link of the ended session back in the list before the first load. */
    restore(link) {
      const current = list.find(l => l.name === link.name && l.createdAt === link.createdAt);
      if (current) return current;
      const added = add(stored(link));
      list.push(added);
      return added;
    },
    load, create, edit, remove, undo, forget
  };
}
