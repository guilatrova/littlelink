// The Ctrl+K menu: find a link, then copy, edit or delete it, or start a new one.
import { $, $$, DOMAIN, DUR, EASE, MOD, T, coarse, copyText, esc, fold, icon, kindOf, ms, msg, note, noteBox, splitUrl, timeLeft } from "./ui.js";

const ACTS = [["copy", T.copy, "Enter"], ["edit", T.edit, "Shift+Enter"], ["del", T.del, `${MOD}+D`]];

/** `page` is what goes inert behind the menu. */
export function createMenu({ root, page, links, list }) {
  const items = new Map();
  let typed = "", found = [], at = 0, back = null, copyTimer;
  const isOpen = () => root.classList.contains("open");

  /* A plain search finds links and New link. The whole word copy, edit or delete lists that action
     for each link, above the links. Part of a word does not, so "del" + Enter never deletes. */
  function findItems() {
    const q = typed.trim().toLowerCase();
    const live = links.all().filter(l => !l.gone && !l.lost).sort((a, b) => b.createdAt - a.createdAt);
    const hit = (l, s) => l.name.includes(s) || l.url.toLowerCase().includes(s);
    const [word, ...rest] = q.split(/\s+/), act = ACTS.find(([, label]) => label.toLowerCase() === word);
    const out = [];
    if (!q || T.newLink.toLowerCase().includes(q)) out.push({ key: "new", act: "new" });
    const acts = act ? live.filter(l => hit(l, rest.join(" "))).map(l => ({ key: act[0] + l.id, act: act[0], label: act[1], l })) : [];
    const plain = live.filter(l => !q || hit(l, q)).map(l => ({ key: "link" + l.id, act: "copy", l }));
    return [...out, ...acts, ...plain];
  }

  function draw(reset) {
    const box = $(".found", root), animate = isOpen() && ms(1), was = box.offsetHeight, before = new Map();
    if (animate) for (const [k, el] of items) before.set(k, el.offsetTop);
    found = findItems(); if (reset) at = 0; at = Math.min(at, Math.max(0, found.length - 1));
    const keep = new Set(found.map(i => i.key));
    for (const [k, el] of [...items]) if (!keep.has(k)) { el.remove(); items.delete(k); }
    $(".none", box)?.remove();
    found.forEach(i => {
      let el = items.get(i.key);
      if (!el) {
        el = document.createElement("div"); el.className = "it pxb"; el.id = "it-" + i.key; el.dataset.key = i.key; el.setAttribute("role", "option");
        const [host, path] = i.l ? splitUrl(i.l.url) : [];
        el.innerHTML = i.l ? `${icon(i.label ? i.act : kindOf(i.l.url))}<div><div class="nm">${i.label ? i.label + " " : ""}${esc(i.l.name)}</div><div class="dest"><span class="host">${esc(host)}</span><span class="path">${esc(path)}</span></div></div><span class="left">${timeLeft(i.l.expiresAt)}</span>`
          : `${icon("plus")}<div class="nm">${T.newLink}</div><kbd>${MOD}+Enter</kbd>`;
        items.set(i.key, el);
        if (animate) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      }
      box.append(el);
    });
    if (!found.length) { const n = document.createElement("div"); n.className = "none"; n.textContent = T.nothing(typed.trim()); box.append(n); }
    if (animate) {
      for (const [k, el] of items) if (before.has(k) && before.get(k) !== el.offsetTop) el.animate([{ transform: `translateY(${before.get(k) - el.offsetTop}px)` }, { transform: "none" }], { duration: 160, easing: EASE });
      const now = box.offsetHeight; if (now !== was) box.animate([{ height: was + "px" }, { height: now + "px" }], { duration: DUR, easing: EASE });
    }
    if (reset) box.scrollTop = 0;
    pick(at, false);
  }

  function pick(n, scroll = true) {
    at = n;
    found.forEach((i, k) => items.get(i.key).setAttribute("aria-selected", k === at));
    const i = found[at], el = i && items.get(i.key), input = $("input", root);
    el ? input.setAttribute("aria-activedescendant", el.id) : input.removeAttribute("aria-activedescendant");
    if (scroll && el) { const box = $(".found", root), top = el.offsetTop - 12, end = el.offsetTop + el.offsetHeight + 8; if (top < box.scrollTop) box.scrollTop = at ? top : 0; else if (end > box.scrollTop + box.clientHeight) box.scrollTop = end - box.clientHeight; }
    fold($(".footf", root), !!i?.l && (!i.label || i.act === "copy"));
  }

  /* Keeps the actions above the phone keyboard */
  const seen = () => root.style.setProperty("--seen", (visualViewport?.height || innerHeight) + "px");

  function open() {
    if (isOpen()) return;
    clearTimeout(copyTimer); back = document.activeElement; typed = "";
    if (!root.firstChild) root.innerHTML = `<div class="box pxb" role="dialog" aria-modal="true" aria-label="${T.menu}">
      <div class="ask">${icon("search")}<input role="combobox" aria-expanded="true" aria-controls="found" aria-label="${T.menuPh}" placeholder="${T.menuPh}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go"><button type="button" class="txt" data-m="close">${coarse() ? T.close : T.esc}</button></div>
      <div class="found" id="found" role="listbox" aria-label="${T.links}"></div>
      <div class="fold footf" inert><div><div class="foot">${ACTS.map(([a, label, key]) => `<button type="button" class="txt" data-m="${a}"><span class="do"><span>${label}</span>${a === "copy" ? `<span>${T.copied}</span>` : "<span></span>"}</span><kbd>${key}</kbd></button>`).join("")}</div></div></div>${noteBox("menu")}</div>`;
    note($('[data-note="menu"]', root), "");
    $(".did", root)?.classList.remove("did");
    const input = $("input", root); input.value = ""; items.forEach(el => el.remove()); items.clear(); seen();
    root.inert = false; draw(true); root.classList.add("open"); page.inert = true; input.focus({ preventScroll: true });
  }

  function close(then) {
    if (!isOpen()) return;
    root.classList.remove("open"); root.inert = true; page.inert = false;
    if (then) then(); else back?.focus?.({ preventScroll: true });
  }

  const bring = el => { const r = el.getBoundingClientRect(); if (r.top < 16 || r.bottom > innerHeight - 80) el.scrollIntoView({ block: "center", behavior: ms(1) ? "smooth" : "auto" }); };

  async function run(act, l) {
    if (act === "new") return close(() => { const i = $('.creator [data-k="url"]'); scrollTo({ top: 0, behavior: ms(1) ? "smooth" : "auto" }); i.focus({ preventScroll: true }); i.select(); });
    if (!l) return;
    if (act === "edit") return close(() => { list.show(l); list.openEdit(l); setTimeout(() => bring(list.rowOf(l.id)), ms(DUR) + 40); });
    if (act === "del") return close(() => { list.show(l); list.remove(l); bring(list.rowOf(l.id)); });
    const b = $('[data-m="copy"]', root);
    if (!await copyText("https://" + DOMAIN + l.name)) return note($('[data-note="menu"]', root), msg(T.noCopy(DOMAIN + esc(l.name))));
    b.classList.add("did"); clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { close(); setTimeout(() => b.classList.remove("did"), ms(DUR)); }, 700);
  }

  root.addEventListener("input", e => { typed = e.target.value; draw(true); });
  root.addEventListener("pointermove", e => { const el = e.target.closest(".it"); if (el && e.pointerType === "mouse") { const n = found.findIndex(i => i.key === el.dataset.key); if (n !== at) pick(n, false); } });
  root.addEventListener("click", e => {
    if (e.target === root) return close();
    const b = e.target.closest("[data-m]"), el = e.target.closest(".it");
    if (b) return b.dataset.m === "close" ? close() : run(b.dataset.m, found[at]?.l);
    if (!el) return;
    const n = found.findIndex(i => i.key === el.dataset.key), i = found[n]; pick(n, false);
    /* With a finger, a link is only chosen: its three actions are right below the list */
    if (coarse() && i.l && !i.label) return;
    run(i.act, i.l);
  });
  document.addEventListener("keydown", e => {
    const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
    if (mod && k === "k") { e.preventDefault(); isOpen() ? close() : open(); return; }
    if (!isOpen() || e.isComposing) return;
    const i = found[at], onButton = e.target.closest?.("button");
    if (k === "escape") { e.preventDefault(); close(); }
    else if (k === "arrowdown" || k === "arrowup") { e.preventDefault(); if (found.length) pick((at + (k === "arrowdown" ? 1 : -1) + found.length) % found.length); }
    else if (mod && k === "enter") { e.preventDefault(); run("new"); }
    else if (mod && k === "d") { e.preventDefault(); run("del", i?.l); }
    else if (k === "enter" && !onButton) { e.preventDefault(); if (i) e.shiftKey && i.l ? run("edit", i.l) : run(i.act, i.l); }
    else if (k === "tab") { const all = $$("input, button", root).filter(x => !x.closest("[inert]")), n = all.indexOf(document.activeElement); e.preventDefault(); all[(n + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus(); }
  });
  visualViewport?.addEventListener("resize", seen);

  return { refresh() { if (isOpen()) draw(false); } };
}
