// The create form.
import { NAME_PATTERN, isReserved, parseUrl } from "./rules.js";
import { $, DUR, MOD, RA, RB, T, DOMAIN, coarse, esc, expHTML, expiryArrows, expiryOf, focusExpiry, hoursOk, icon, kindOf, lnk, ms, msg, nameField, note, noteBox, splitUrl, syncExp, tidyName, timeLeft, urlField } from "./ui.js";

export const FORM = () => `<form class="creator" novalidate>
    <label class="src pxb"><span class="kind"></span>${urlField()}<span class="pastew"><button type="button" class="txt" data-act="paste">${T.paste}</button><span class="hint" role="status"></span></span></label>${noteBox("url")}
    <div class="chain" aria-hidden="true"><svg viewBox="0 0 22 15"><path class="c1" d="${RA}"/><path class="c2" d="${RB}"/></svg></div>
    <label class="big-name"><span class="pre">${DOMAIN}</span>${nameField()}</label>${noteBox("name")}
    <div class="ctl"><div>${expHTML()}</div><button class="big pxb" data-act="create"><span class="lbl">${T.create}</span>${icon("go")}</button></div>${noteBox("form")}
  </form>`;

/** What stops `name` from being used, or null. `self` is the link being edited. */
export function nameIssue(links, name, self) {
  if (!name) return { kind: "empty" };
  if (!NAME_PATTERN.test(name)) return { kind: "bad" };
  if (isReserved(name)) return { kind: "reserved" };
  const link = links.owner(name, self);
  return link ? { kind: "taken", link } : null;
}

const blank = () => ({ url: "", name: "", exp: "24", hours: "36", armed: false, touched: {} });

const ctx = document.createElement("canvas").getContext("2d");
function fit(input, family, max, min, width) {
  ctx.font = `500 100px ${family}`;
  const w = ctx.measureText(input.value || input.placeholder).width / 100;
  return Math.max(min, Math.min(max, Math.floor((width - 12) / w)));
}

function burst(b) {
  if (!ms(1)) return;
  const r = b.getBoundingClientRect();
  for (let i = 0; i < 12; i++) {
    const s = document.createElement("i"); s.className = "bit"; s.style.left = r.left + r.width * (i + .5) / 12 + "px"; s.style.top = r.top + "px"; document.body.append(s);
    s.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${Math.round((i - 5.5) * 1.6) * 6}px,${-18 - (i * 7 % 5) * 12}px)`, opacity: 0 }], { duration: 420, easing: "steps(9)" }).onfinish = () => s.remove();
  }
}

/** `list` shows the new row and retries a failed edit. */
export function createForm({ root, links, list }) {
  let values = blank(), failed = null, armedAt = 0, createdAt = 0, hintTimer;
  const input = k => $(`[data-k="${k}"]`, root);

  function disarm() {
    if (!values.armed) return;
    values.armed = false;
    if (values.exp === "keep" && !values.before) values.before = "24";
    if (values.before) values.exp = values.before;
    values.before = null;
  }
  function arm() {
    armedAt = Date.now();
    values.armed = true;
    values.before = values.exp;
    values.exp = links.owner(values.name).expiresAt === null ? "never" : "keep";
    sync();
    $(".big", root).focus({ preventScroll: true });
  }

  function sync() {
    const url = parseUrl(values.url), issue = nameIssue(links, values.name), kind = kindOf(url);
    if (values.armed && issue?.kind !== "taken") disarm();
    const nameFine = !issue || (issue.kind === "taken" && values.armed);
    root.classList.toggle("has-url", !!url);
    root.classList.toggle("has-name", nameFine);
    root.classList.toggle("ready", !!url && nameFine && hoursOk(values));
    root.classList.toggle("typed", !!values.url);
    for (const k of ["url", "name"]) {
      const i = input(k); if (i.value !== values[k]) i.value = values[k];
      i.setAttribute("aria-invalid", k === "url" ? !!(values.touched.url && !url) : !!(values.name && !nameFine));
    }
    const ki = $(".src .kind", root);
    if (ki.dataset.kind !== kind) { ki.dataset.kind = kind; ki.innerHTML = icon(kind); }
    const nameInput = input("name");
    nameInput.style.fontSize = fit(nameInput, '"Pixelify Sans"', innerWidth < 720 ? 60 : 76, 18, root.clientWidth) + "px";
    syncExp(root, values, values.armed && issue.link.expiresAt !== null ? timeLeft(issue.link.expiresAt) : "");
    note($('[data-note="url"]', root), values.touched.url && !url ? msg(values.url.trim() ? T.badUrl : T.needUrl) : "");
    const n = esc(values.name.toLowerCase());
    let html = "";
    if (issue?.kind === "bad") html = msg(T.badName);
    else if (issue?.kind === "reserved") html = msg(T.reserved(n));
    else if (issue?.kind === "empty" && values.touched.name) html = msg(T.needName);
    else if (issue?.kind === "taken") html = values.armed
      ? msg(T.willSet(n), lnk("disarm", T.keepIt), false)
      : msg(T.taken(n, esc(splitUrl(issue.link.url)[0])), lnk("arm", T.doReplace), false);
    note($('[data-note="name"]', root), html);
    note($('[data-note="form"]', root), failed ? msg(T.failNew(esc(failed.name)), lnk("again", T.again)) : "");
    const label = values.armed ? T.replace : T.create, el = $(".big .lbl", root);
    if (el.textContent !== label) el.textContent = label;
  }

  function putBack(typed) {
    values = { ...blank(), ...typed, touched: { url: !!typed.url, name: !!typed.name } };
    sync();
  }

  // After a refusal: show the name and why. A scroll to the new row may still be
  // running, so this one always starts and replaces it.
  function reveal() {
    setTimeout(() => $(".big-name", root).scrollIntoView({ block: "center", behavior: ms(1) ? "smooth" : "auto" }), ms(DUR) + 40);
  }

  function refused(typed) {
    putBack(typed);
    reveal();
  }

  function send(op) {
    const { link, done } = links.create(op, op);
    list.showNew(link);
    sync();
    done.then(result => {
      // Refused because the name is taken: give the values back, unless something new was typed.
      if (result.outcome === "refused" && !values.url && !values.name) refused(op.form);
      else if (result.outcome === "refused" || result.outcome === "failed") failed = op;
      sync();
    });
  }

  function submit() {
    if (!values.url && !values.name && Date.now() - createdAt < 1500) return; // second half of a double press
    const url = parseUrl(values.url), issue = nameIssue(links, values.name);
    values.touched = { url: true, name: true };
    sync();
    if (!url) return input("url").focus();
    if (issue?.kind === "taken" && !values.armed) {
      const b = $('[data-act="arm"]', root); b.focus();
      if (ms(1)) b.animate([{ transform: "none" }, { transform: "translateX(5px)" }, { transform: "none" }], { duration: 180, iterations: 2 });
      return;
    }
    if (issue && issue.kind !== "taken") return input("name").focus();
    if (!hoursOk(values)) return input("hours").focus();
    const op = {
      type: "create",
      name: values.name.toLowerCase(),
      url,
      expiry: expiryOf(values, issue?.link.expiresAt),
      replace: issue?.kind === "taken",
      form: { url: values.url, name: values.name, exp: values.exp === "keep" ? "24" : values.exp, hours: values.hours }
    };
    burst($(".big", root));
    createdAt = Date.now();
    values = blank(); failed = null;
    send(op);
  }

  function retry() {
    const op = failed; failed = null;
    if (op.type === "edit") { sync(); return list.retryEdit(op); }
    if (!op.replace && links.owner(op.name)) {
      refused(op.form);
      return $('[data-act="arm"]', root)?.focus({ preventScroll: true });
    }
    // The form still holds these values after a sign-in: this is that create.
    if (values.url === op.form.url && values.name === op.form.name) values = blank();
    send(op);
  }

  function pickExpiry(button) {
    values.exp = button.dataset.e;
    values.before = values.armed && values.exp === "keep" ? values.before : null;
    sync();
    focusExpiry(root, button);
  }

  function pasted(text) {
    values.url = text.trim(); values.touched.url = true; sync();
    if (parseUrl(values.url)) input("name").focus();
  }
  function pasteHint() {
    const wrap = $(".pastew", root), i = input("url");
    $(".hint", wrap).textContent = coarse() ? T.hintTouch : T.hintKey(MOD);
    wrap.classList.add("hinted"); i.placeholder = T.urlPhShort;
    clearTimeout(hintTimer); hintTimer = setTimeout(() => { wrap.classList.remove("hinted"); i.placeholder = T.urlPh; }, 6000);
  }

  root.addEventListener("submit", e => { e.preventDefault(); submit(); });
  root.addEventListener("click", async e => {
    const ex = e.target.closest("[data-e]");
    if (ex) return pickExpiry(ex);
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    e.preventDefault();
    if (act === "create") submit();
    else if (act === "paste") {
      input("url").focus();
      try { const text = await navigator.clipboard.readText(); if (text.trim()) pasted(text); } catch { pasteHint(); }
    }
    else if (act === "arm") arm();
    else if (act === "disarm") { if (Date.now() - armedAt < 500) return; disarm(); sync(); input("name").focus(); }
    else if (act === "again") retry();
  });
  root.addEventListener("input", e => {
    const k = e.target.dataset.k; if (!k) return;
    if (k === "name") tidyName(e.target);
    values[k] = k === "hours" ? e.target.value.replace(",", ".") : e.target.value;
    if (k === "url" && !parseUrl(values.url)) values.touched.url = false;
    if (k === "name") { values.touched.name = false; disarm(); }
    sync();
  });
  root.addEventListener("focusout", e => { if (e.target.dataset.k === "url" && values.url.trim()) { values.touched.url = true; sync(); } });
  root.addEventListener("keydown", e => {
    if (expiryArrows(e, pickExpiry)) return;
    if (e.key === "Enter" && e.target.dataset.k === "url" && !values.name && parseUrl(values.url)) { e.preventDefault(); input("name").focus(); }
  });
  // A link pasted outside any other field goes to the link field.
  document.addEventListener("paste", e => {
    const i = e.target.closest?.("input"), text = e.clipboardData?.getData("text") || "";
    if (root.closest("[inert]") || (i && i !== input("url")) || !parseUrl(text)) return;
    e.preventDefault(); pasted(text);
  });

  return {
    sync,
    values: () => ({ url: values.url, name: values.name, exp: values.armed || values.exp === "keep" ? "24" : values.exp, hours: values.hours }),
    /** Brings back what the ended session left: the typed values and a failed change. */
    restore(typed, op) {
      const createTyped = op?.type === "create" && !typed.url && !typed.name;
      putBack(createTyped ? op.form : typed);
      if (op?.type === "create" || op?.type === "edit") failed = op;
      sync();
    }
  };
}
