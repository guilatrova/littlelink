// The list of links: rows, search, edit in place, delete with Undo and copy.
import { expiresAtOf, linkFields, matches, parseUrl } from "./rules.js";
import { nameIssue } from "./form.js";
import { tryAgain } from "./links.js";
import { $, $$, DOMAIN, DUR, EASE, T, copyText, esc, expHTML, expiryArrows, expiryOf, focusExpiry, fold, hoursOk, icon, kindOf, lnk, ms, msg, nameField, note, noteBox, splitUrl, syncExp, tidyName, timeLeft, urlField } from "./ui.js";

const LONG = 8;
const UNDO_MS = 5000;

export const LIST = () => `<section class="links"><div class="lhead"><h2>${T.links}</h2><div class="fold sf" inert><div><label class="search pxb">${icon("search")}<input data-k="q" type="search" aria-label="${T.search}" placeholder="${T.search}" autocomplete="off" spellcheck="false"></label></div></div></div>${noteBox("load")}<ul id="list" tabindex="-1"></ul></section>`;

const iconButton = (act, label, cls = "") => `<button type="button" class="ic ${cls}" data-act="${act}" aria-label="${label}" title="${label}">${icon(act)}</button>`;
const copyButton = () => `<button type="button" class="ic" data-act="copy" aria-label="${T.copy}" title="${T.copy}"><span class="swap">${icon("copy")}${icon("check")}</span></button>`;
const ROW = () => `<div class="r"><span class="kind" data-f="icon"></span><div class="body"><div class="nm" data-f="name"></div><div class="dest" data-f="dest"></div></div><span class="left" data-f="left"></span>
  <div class="acts">${copyButton()}${iconButton("edit", T.edit, "wide")}${iconButton("del", T.del, "wide")}${iconButton("more", T.more, "more")}</div></div>`;

/* First load: boxes with the size of the real rows */
const bar = w => `<span class="sk" style="width:${w}px"></span>`;
const SKELETON = () => [[70, 260, 62], [130, 220, 0], [104, 250, 56], [96, 240, 74]].map(([a, b, c]) => `<li class="row skel" aria-hidden="true"><div class="r"><span class="kind"><span class="sk"></span></span><div class="body"><div class="nm">${bar(a)}</div><div class="dest">${bar(b)}</div></div><span class="left">${c ? bar(c) : ""}</span></div></li>`).join("");

const setText = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };

export function createList({ root, links, form }) {
  const list = $("#list", root), search = $('[data-k="q"]', root), rows = new Map();
  let query = "", fresh = null, draft = null, tray = null, searchTimer;
  const editing = () => links.state.editing;
  const editBox = () => $(".editf > div", rows.get(editing()));

  function makeRow(l) {
    const el = document.createElement("li"); el.className = "row"; el.dataset.id = l.id;
    el.innerHTML = `<div class="fold main open done"><div>${ROW()}</div></div>
      <div class="fold freshf" inert><div><button type="button" class="freshbar pxb" data-act="copy"><span class="addr" data-f="addr"></span><span class="do"><span>${T.copy}${icon("copy")}</span><span>${T.copied}${icon("check")}</span></span></button></div></div>
      <div class="fold tray" inert><div><button type="button" class="txt" data-act="edit">${icon("edit")}${T.edit}</button><button type="button" class="txt" data-act="del">${icon("del")}${T.del}</button></div></div>
      <div class="fold editf" inert><div></div></div>
      <div class="fold gonef" inert><div><div class="gone-line"><span class="nm" data-f="gone"></span><span>${T.deleted}</span>${lnk("undo", T.undo)}<i class="timer" hidden></i></div></div></div>
      ${noteBox("row")}`;
    return el;
  }

  function message(l) {
    if (l.lost) return msg(T.failBack(esc(l.name)), lnk("redo", T.again));
    if (l.gone || l.id === editing() || !l.error) return "";
    if (l.error.kind === "copy") return msg(T.noCopy(DOMAIN + esc(l.name)));
    return msg(l.error.kind === "edit" ? T.failEdit : T.failDel, lnk("redo", T.again));
  }

  function paint(el, l) {
    const f = k => $(`[data-f="${k}"]`, el), [host, path] = splitUrl(l.url), kind = kindOf(l.url);
    setText(f("name"), l.name); setText(f("gone"), l.name); setText(f("addr"), DOMAIN + l.name); setText(f("left"), timeLeft(l.expiresAt));
    f("name").title = l.name;
    const d = f("dest");
    if (d.title !== l.url) { d.title = l.url; d.innerHTML = `<span class="host">${esc(host)}</span><span class="path">${esc(path)}</span>`; }
    const i = f("icon"); if (i.dataset.kind !== kind) { i.dataset.kind = kind; i.innerHTML = icon(kind); }
    el.classList.toggle("saving", !!l.saving);
    const edit = editing() === l.id, shown = !l.gone && !l.lost && !edit;
    fold($(".main", el), shown);
    fold($(".freshf", el), shown && fresh === l.id);
    fold($(".tray", el), shown && tray === l.id);
    $(".more", el).setAttribute("aria-expanded", tray === l.id);
    const ef = $(".editf", el), box = ef.firstElementChild;
    if (edit && !box.innerHTML) buildEdit(box, l);
    fold(ef, edit, edit ? null : () => { if (editing() !== l.id) box.innerHTML = ""; });
    const gf = $(".gonef", el); $(".timer", gf).hidden = !l.gone; fold(gf, !!l.gone);
    note($('[data-note="row"]', el), message(l));
  }

  function visible() {
    const q = query.trim().toLowerCase();
    return links.all().filter(l => matches(l, q)).sort((a, b) => b.createdAt - a.createdAt);
  }

  function render(quiet) {
    const { loaded, cached, loadFailed } = links.state;
    const waiting = !loaded && !cached;
    note($('[data-note="load"]', root), loadFailed ? msg(T.failLoad, lnk("reload", T.again)) : "");

    const skeleton = $$(".skel", list);
    if (waiting && !loadFailed && !skeleton.length) { list.insertAdjacentHTML("beforeend", SKELETON()); list.setAttribute("aria-busy", "true"); }
    else if (!(waiting && !loadFailed) && skeleton.length) {
      skeleton.forEach(x => x.remove()); list.removeAttribute("aria-busy");
      if (loaded && ms(1)) list.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR });
      quiet = true;
    }

    const want = visible(), ids = new Set(want.map(l => l.id)), animate = !quiet && ms(1);
    const base = list.getBoundingClientRect(), before = new Map();
    if (animate) for (const [id, el] of rows) { const r = el.getBoundingClientRect(); before.set(id, { x: r.left - base.left, y: r.top - base.top, w: r.width }); el._flip?.cancel(); }
    for (const [id, el] of [...rows]) if (!ids.has(id)) {
      rows.delete(id);
      if (!animate) { el.remove(); continue; }
      const b = before.get(id);
      Object.assign(el.style, { position: "absolute", left: b.x + "px", top: b.y + "px", width: b.w + "px", pointerEvents: "none" }); el.inert = true; el.classList.add("leaving");
      el.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.98)" }], { duration: 160, fill: "forwards" }).onfinish = () => el.remove();
    }
    const added = [];
    let prev = null;
    for (const l of want) {
      let el = rows.get(l.id);
      if (!el) { el = makeRow(l); rows.set(l.id, el); added.push(el); }
      // Rows on their way out and the skeleton are not part of the order.
      let next = prev ? prev.nextElementSibling : list.firstElementChild;
      while (next && !next.dataset.id) next = next.nextElementSibling;
      while (next?.classList.contains("leaving")) next = next.nextElementSibling;
      if (next !== el) { if (prev) prev.after(el); else list.prepend(el); }
      prev = el; paint(el, l);
    }
    let none = $(":scope > .none", list);
    const q = query.trim();
    const text = want.length || waiting || loadFailed ? "" : q && links.all().length ? T.nothing(q) : T.empty;
    if (!text && none) {
      if (!animate) none.remove();
      else {
        const el = none; el.className = "leaving"; Object.assign(el.style, { position: "absolute", left: 0, right: 0, top: 0 });
        el.innerHTML = `<div class="none">${el.innerHTML}</div>`;
        el.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.98)" }], { duration: 160, fill: "forwards" }).onfinish = () => el.remove();
      }
    } else if (text) {
      if (!none) { none = document.createElement("li"); none.className = "none"; list.append(none); if (animate) none.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR }); }
      setText(none, text);
    }
    if (animate) {
      const b2 = list.getBoundingClientRect();
      for (const [id, el] of rows) {
        const b = before.get(id); if (!b) continue;
        const r = el.getBoundingClientRect(), dx = b.x - (r.left - b2.left), dy = b.y - (r.top - b2.top);
        if (Math.abs(dx) + Math.abs(dy) > 1) el._flip = el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 220, easing: EASE });
      }
      added.forEach(el => el.animate([{ opacity: 0, transform: "translateY(-10px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: EASE }));
    }
    fold($(".sf", root), links.all().filter(l => !l.gone && !l.lost).length > LONG || !!query);
  }

  /* ---------- Edit in place ---------- */
  function buildEdit(box, l) {
    box.innerHTML = `<div class="ef"><label class="f name pxb"><span class="pre">/l/</span>${nameField()}</label>${noteBox("name")}<label class="f pxb">${urlField()}</label>${noteBox("url")}
      <div>${expHTML(l.expiresAt === null ? "" : timeLeft(l.expiresAt))}</div><div class="ef-btns"><button type="button" class="txt" data-act="cancel">${T.cancel}</button><button type="button" class="txt go pxb" data-act="save">${T.save}</button></div></div>`;
    $('[data-k="name"]', box).value = draft.name; $('[data-k="url"]', box).value = draft.url;
    syncEdit(box);
  }
  function syncEdit(box = editBox()) {
    const issue = nameIssue(links, draft.name, links.byId(editing())), url = parseUrl(draft.url), n = esc(draft.name.toLowerCase());
    note($('[data-note="name"]', box), !issue ? "" : msg({ empty: T.needName, bad: T.badName, reserved: T.reserved(n), taken: T.takenEdit(n) }[issue.kind]));
    note($('[data-note="url"]', box), !url && (draft.tried || !draft.url) ? msg(draft.url ? T.badUrl : T.needUrl) : "");
    syncExp(box, draft);
    return { ok: !issue && url && hoursOk(draft), url, issue };
  }
  function openEdit(l, typed) {
    links.state.editing = l.id;
    draft = typed ? { ...typed } : { name: l.name, url: l.url, exp: l.expiresAt === null ? "never" : "keep", hours: "36" };
    tray = null; l.error = null;
    render();
    setTimeout(() => rows.get(l.id)?.querySelector('.editf [data-k="url"]')?.focus({ preventScroll: true }), ms(DUR) + 30);
  }
  function closeEdit() {
    const el = rows.get(editing());
    links.state.editing = draft = null;
    render();
    $('[data-act="copy"]', el)?.focus({ preventScroll: true });
  }
  function saveEdit() {
    draft.tried = true;
    const result = syncEdit(), l = links.byId(editing()), row = rows.get(editing());
    if (!result.ok) return $(`.editf [data-k="${result.issue ? "name" : !result.url ? "url" : "hours"}"]`, row).focus();
    const expiry = expiryOf(draft, l.expiresAt);
    const next = { name: draft.name.toLowerCase(), url: result.url, expiresAt: expiresAtOf(expiry) };
    const typed = { ...draft };
    closeEdit();
    change(l, next, expiry, typed);
  }
  // An Undo line with this name goes away, and so does its countdown.
  const stopUndo = name => links.all().filter(l => l.gone && l.name === name).forEach(l => clearTimeout(l.timer));

  function change(l, next, expiry, typed) {
    stopUndo(next.name);
    const op = { type: "edit", name: next.name, link: linkFields(l), next, expiry, draft: typed };
    links.edit(l, next, expiry, op).then(result => {
      if (result.outcome !== "refused" && result.outcome !== "failed") return;
      l.error = { kind: "edit", retry: tryAgain(result, {
        resend: () => links.owner(next.name, l) ? openEdit(l, typed) : change(l, next, expiry, typed),
        reopen: () => reopen(l, result.reason === "name_in_use" ? typed : undefined)
      }) };
      form().sync();
      render();
    });
  }

  /** Opens the edit on the link that has this name now. */
  function reopen(l, typed) {
    const current = links.byId(l.id) ?? links.all().find(x => x.name === l.name && !x.gone && !x.lost);
    if (current) openEdit(current, typed);
  }

  /* ---------- Delete and Undo ---------- */
  function countDown(l) {
    clearTimeout(l.timer);
    l.timer = setTimeout(() => {
      const had = rows.get(l.id)?.contains(document.activeElement);
      links.forget(l);
      if (had) list.focus({ preventScroll: true });
    }, UNDO_MS);
  }
  function remove(l) {
    if (fresh === l.id) fresh = null;
    tray = null;
    const done = links.remove(l, { type: "delete", name: l.name, link: linkFields(l) });
    const turn = l.turn;
    countDown(l);
    $('[data-act="undo"]', rows.get(l.id))?.focus({ preventScroll: true });
    done.then(result => {
      if ((result.outcome !== "refused" && result.outcome !== "failed") || l.turn !== turn) return;
      clearTimeout(l.timer);
      l.error = { kind: "delete", retry: tryAgain(result, { resend: () => remove(l), reopen: () => reopen(l) }) };
      render();
    });
  }
  function undo(l) {
    clearTimeout(l.timer);
    links.undo(l, { type: "undo", name: l.name, link: linkFields(l) });
    rows.get(l.id)?.querySelector('[data-act="copy"]')?.focus({ preventScroll: true });
  }

  /* ---------- Copy ---------- */
  async function copy(l) {
    const el = rows.get(l.id), ok = await copyText("https://" + DOMAIN + l.name);
    if (!ok) { l.error = { kind: "copy" }; return paint(el, l); }
    if (l.error?.kind === "copy") { l.error = null; paint(el, l); }
    const buttons = $$('.ic[data-act="copy"], .freshbar', el);
    buttons.forEach(b => b.classList.add("did")); clearTimeout(el._c);
    el._c = setTimeout(() => {
      if (fresh === l.id) { const had = $(".freshbar", el) === document.activeElement; fresh = null; paint(el, l); if (had) $('.ic[data-act="copy"]', el).focus({ preventScroll: true }); }
      setTimeout(() => buttons.forEach(b => b.classList.remove("did")), ms(DUR));
    }, 1500);
  }

  function clearSearch() {
    clearTimeout(searchTimer);
    if (!query && !search.value) return;
    query = ""; search.value = "";
  }

  /** The new or replaced link goes to the top, with the copy bar under it. */
  function showNew(l) {
    stopUndo(l.name);
    clearSearch();
    fresh = l.id; tray = null;
    if (editing() === l.id) links.state.editing = draft = null;
    render();
    setTimeout(() => {
      // A refused create has no row any more (and `$` would then search the whole page).
      const row = rows.get(l.id);
      if (!row || fresh !== l.id) return;
      const b = $(".freshbar", row);
      b.focus({ preventScroll: true });
      const r = b.getBoundingClientRect();
      if (r.bottom > innerHeight - 70 || r.top < 0) b.scrollIntoView({ block: "center", behavior: ms(1) ? "smooth" : "auto" });
    }, ms(DUR) + 40);
  }

  const linkFor = saved => links.all().find(l => l.name === saved.name && l.createdAt === saved.createdAt) ?? links.restore(saved);

  function pickExpiry(button) {
    draft.exp = button.dataset.e;
    syncEdit();
    focusExpiry(editBox(), button);
  }

  root.addEventListener("click", e => {
    const ex = e.target.closest("[data-e]");
    if (ex) return pickExpiry(ex);
    const b = e.target.closest("[data-act]"); if (!b) return;
    e.preventDefault();
    const act = b.dataset.act;
    if (act === "reload") return links.load();
    const row = b.closest(".row"), l = row && links.byId(row.dataset.id);
    if (!l) return;
    if (act === "copy") copy(l);
    else if (act === "more") { tray = tray === l.id ? null : l.id; render(); }
    else if (act === "edit") openEdit(l);
    else if (act === "cancel") closeEdit();
    else if (act === "save") saveEdit();
    else if (act === "del") remove(l);
    else if (act === "undo") undo(l);
    else if (act === "redo") {
      if (l.lost) {
        if (!l.refused) return undo(l);
        links.forget(l);
        return reopen(l);
      }
      const { retry } = l.error;
      l.error = null; render(); retry();
    }
  });
  root.addEventListener("input", e => {
    const k = e.target.dataset.k; if (!k) return;
    if (k === "q") { clearTimeout(searchTimer); const v = e.target.value; searchTimer = setTimeout(() => { query = v; render(); }, 150); return; }
    if (k === "name") tidyName(e.target);
    draft[k] = k === "hours" ? e.target.value.replace(",", ".") : e.target.value;
    syncEdit();
  });
  root.addEventListener("keydown", e => {
    if (expiryArrows(e, pickExpiry)) return;
    if (!e.target.closest(".editf")) return;
    if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); saveEdit(); }
    if (e.key === "Escape") closeEdit();
  });

  return {
    render,
    openEdit,
    remove,
    showNew,
    rowOf: id => rows.get(id),
    /** Makes the link's row visible, whatever the search says. */
    show(l) { if (query) { clearSearch(); render(); } return rows.get(l.id); },
    resync() { if (editing()) syncEdit(); },
    openedEdit: () => editing() ? { link: linkFields(links.byId(editing())), draft: { ...draft } } : null,
    retryEdit(op) {
      const l = linkFor(op.link);
      if (editing() === l.id) closeEdit();
      if (links.owner(op.next.name, l)) openEdit(l, op.draft);
      else change(l, op.next, op.expiry, op.draft);
    },
    /** Brings back what the ended session left in the list. */
    restore({ edit, deleted, unsent, op }) {
      const other = saved => saved.name !== op?.link?.name;
      for (const saved of deleted.filter(other)) {
        const l = linkFor(saved);
        Object.assign(l, { gone: true, deleted: true });
        countDown(l);
      }
      // Never sent, so still public.
      for (const saved of unsent.filter(other)) {
        const l = linkFor(saved);
        l.error = { kind: "delete", retry: () => remove(l) };
      }
      if (edit) openEdit(linkFor(edit.link), edit.draft);
      if (op?.type === "edit") openEdit(linkFor(op.link), op.draft);
      else if (op?.type === "delete") {
        const l = linkFor(op.link);
        l.error = { kind: "delete", retry: () => remove(l) };
      } else if (op?.type === "undo") linkFor(op.link).lost = true;
      render(true);
    }
  };
}
