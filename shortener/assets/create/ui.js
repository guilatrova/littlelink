// Texts, icons and the small pieces of motion and markup the page is built from.
import { DOMAIN, validHours } from "./rules.js";

export { DOMAIN };

export const T = {
  title: "Short links", url: "Long link", urlPh: "Paste a long link", name: "Short name", namePh: "name",
  paste: "Paste", urlPhShort: "A long link", hintTouch: "Hold to paste", hintKey: k => `Press ${k}+V`, create: "Create", replace: "Replace", copy: "Copy", copied: "Copied", edit: "Edit", del: "Delete", undo: "Undo",
  more: "More", save: "Save", cancel: "Cancel", search: "Search", links: "Links", again: "Try again", expires: "Expires",
  e1: "1h", e24: "24h", e168: "7d", enever: "never", ecustom: "custom",
  hours: "hours", keepIt: "Keep the old one",
  needUrl: "Paste the long link first.", badUrl: "That is not a web address.", needName: "Give it a short name.",
  badName: "Use letters, numbers, - and _ only.", reserved: n => `<b>${n}</b> is reserved. Pick another name.`,
  badHours: "Use a number above 0.", failLoad: "Could not load your links.", failBack: n => `Could not bring <b>${n}</b> back.`, taken: (n, d) => `<b>${n}</b> already goes to ${d}.`, takenEdit: n => `<b>${n}</b> is already in use.`,
  doReplace: "Replace it",
  willSet: n => `<b>${n}</b> will go to the new link.`,
  failNew: n => `Could not save <b>${n}</b>.`, failEdit: "Could not save. Changed back.", failDel: "Could not delete. It is still here.",
  noCopy: a => `Could not copy. Select it: <b>${a}</b>`, deleted: "deleted", empty: "Your links will show up here.", nothing: q => `Nothing matches “${q}”.`,
  menu: "Menu", menuPh: "Find a link or an action", newLink: "New link", close: "Close", esc: "Esc",
  min: n => `${n} min left`, h: n => `${n} h left`, d: n => `${n} days left`
};

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
export const ms = n => calm.matches ? 0 : n;
export const coarse = () => matchMedia("(pointer: coarse)").matches;
export const MOD = /Mac|iPhone|iPad/.test(navigator.platform) ? "Cmd" : "Ctrl";
export const DUR = 200, EASE = "cubic-bezier(.3,.7,.2,1)";

export function fold(el, open, after) {
  if (!el || el.classList.contains("open") === open) return;
  clearTimeout(el._t);
  el.classList.remove("done");
  el.offsetHeight;
  el.classList.toggle("open", open);
  el.inert = !open;
  el._t = setTimeout(() => { if (open) el.classList.add("done"); after?.(); }, ms(DUR) + 20);
}
function morph(box, change) {
  const a = box.offsetHeight; change(); const b = box.offsetHeight;
  if (a !== b && ms(1)) box.animate([{ height: a + "px", overflow: "hidden" }, { height: b + "px", overflow: "hidden" }], { duration: DUR, easing: EASE });
}
export function note(el, html) {
  if (!el || (el._h || "") === html) return;
  const box = el.firstElementChild, was = el._h; el._h = html;
  if (!html) return fold(el, false, () => { if (!el._h) box.innerHTML = ""; });
  if (was) morph(box, () => box.innerHTML = html); else { box.innerHTML = html; fold(el, true); }
}
export const msg = (html, action = "", bad = true) => `<div class="msg ${bad ? "bad" : ""}"><span>${html}</span>${action}</div>`;
export const lnk = (act, label) => `<button type="button" class="lnk" data-act="${act}">${label}</button>`;
export const noteBox = k => `<div class="fold nb" data-note="${k}" role="status" inert><div></div></div>`;
export const field = (k, label, ph, extra = "") => `<input data-k="${k}" aria-label="${label}" placeholder="${ph}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" size="1" ${extra}>`;
export const urlField = () => field("url", T.url, T.urlPh, 'inputmode="url" enterkeyhint="next"');
export const nameField = () => field("name", T.name, T.namePh, 'maxlength="512" enterkeyhint="done"');
/** Typed spaces become dashes and capitals small letters; the cursor stays. */
export function tidyName(input) {
  const at = input.selectionStart, value = input.value.replace(/\s/g, "-").toLowerCase();
  if (value !== input.value) { input.value = value; input.setSelectionRange(at, at); }
}

/* ---------- Icons ---------- */
const bits = (rows, cls = "px") => {
  const w = Math.max(...rows.map(r => r.length)); let d = "";
  rows.forEach((r, y) => { for (const m of r.matchAll(/#+/g)) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`; });
  return `<svg class="${cls}" viewBox="0 0 ${w} ${rows.length}" aria-hidden="true"><path d="${d}"/></svg>`;
};
const P = {
  plus: ["............", "............", ".....##.....", ".....##.....", ".....##.....", "..########..", "..########..", ".....##.....", ".....##.....", ".....##.....", "............", "............"],
  copy: ["............", ".#######....", ".#.....#....", ".#..#######.", ".#..#.....#.", ".#..#.....#.", ".#..#.....#.", ".####.....#.", "....#.....#.", "....#.....#.", "....#######.", "............"],
  check: ["............", "............", "..........#.", ".........##.", "........##..", ".#.....##...", ".##...##....", "..##.##.....", "...###......", "....#.......", "............", "............"],
  edit: ["............", "........##..", ".......#..#.", "......#...#.", ".....#...#..", "....#...#...", "...#...#....", "..#...#.....", ".##..#......", ".#.##.......", ".###........", "............"],
  del: ["............", "....####....", ".##########.", "............", "..########..", "..#......#..", "..#.#..#.#..", "..#.#..#.#..", "..#.#..#.#..", "..#......#..", "..########..", "............"],
  more: ["............", "............", "............", "............", "............", ".##..##..##.", ".##..##..##.", "............", "............", "............", "............", "............"],
  search: ["............", "...####.....", "..#....#....", ".#......#...", ".#......#...", ".#......#...", ".#......#...", "..#....#....", "...####.#...", ".........#..", "..........#.", "............"],
  go: ["............", "............", "............", "......#.....", "......##....", ".......##...", ".#########..", ".#########..", ".......##...", "......##....", "......#.....", "............"],
  link: ["............", "............", "............", ".#######....", ".#.....#....", ".#..#######.", ".#..#..#..#.", ".#######..#.", "....#.....#.", "....#######.", "............", "............"],
  video: ["............", "............", ".##########.", ".#........#.", ".#..##....#.", ".#..####..#.", ".#..####..#.", ".#..##....#.", ".#........#.", ".##########.", "............", "............"],
  slides: ["............", "############", ".#........#.", ".#.....#..#.", ".#...#.#..#.", ".#.#.#.#..#.", ".#.#.#.#..#.", ".#........#.", ".##########.", "....#..#....", "...#....#...", "............"],
  doc: ["............", "..######....", "..#....##...", "..#....###..", "..#......#..", "..#.####.#..", "..#......#..", "..#.####.#..", "..#......#..", "..#......#..", "..########..", "............"],
  form: ["............", ".###........", ".#.#.######.", ".###........", "............", ".###........", ".###.######.", ".###........", "............", ".###........", ".#.#.######.", ".###........"],
  code: ["............", "............", "...#....#...", "..#......#..", ".#........#.", "#..........#", ".#........#.", "..#......#..", "...#....#...", "............", "............", "............"],
  photo: ["............", "............", ".##########.", ".#........#.", ".#.##.....#.", ".#.##..#..#.", ".#....###.#.", ".#..#.###.#.", ".#.######.#.", ".##########.", "............", "............"]
};
export const icon = n => bits(P[n]);
/* Two rings that pass over and under each other */
function rings(w, h, dx, dy) {
  const ring = (x0, y0, cut) => {
    const rows = [];
    for (let y = 0; y < h; y++) { let d = ""; for (let x = 0; x < w; x++) {
      const edge = x < 2 || y < 2 || x >= w - 2 || y >= h - 2, corner = (x === 0 || x === w - 1) && (y === 0 || y === h - 1);
      if (edge && !corner && !cut(x + x0, y + y0)) d += `M${x + x0} ${y + y0}h1v1h-1z`;
    } rows.push(d); }
    return rows.join("");
  };
  const on = (v, at) => v === at || v === at + 1;
  return [ring(0, 0, (x, y) => on(x, w - 2) && on(y, dy)), ring(dx, dy, (x, y) => on(x, dx) && on(y, h - 2))];
}
export const [RA, RB] = rings(14, 10, 8, 5);

/* ---------- How a link reads ---------- */
export function timeLeft(exp) {
  if (exp === null) return "";
  const m = Math.max(1, Math.ceil((exp - Date.now()) / 6e4));
  return m < 60 ? T.min(m) : m <= 48 * 60 ? T.h(Math.ceil(m / 60)) : T.d(Math.ceil(m / 1440));
}
export function kindOf(url) {
  const u = url || "";
  if (/youtu\.?be|vimeo|loom\./.test(u)) return "video";
  if (/\/presentation\/|speakerdeck|slides\.com|pitch\.com/.test(u)) return "slides";
  if (/\/forms?\/|forms\.gle|tally\.so|typeform|menti\.com/.test(u)) return "form";
  if (/\/document\/|\/spreadsheets\/|notion\.|\.pdf/.test(u)) return "doc";
  if (/github\.com|gitlab/.test(u)) return "code";
  if (/photos\.|figma\.com/.test(u)) return "photo";
  return "link";
}
export function splitUrl(url) { try { const u = new URL(url); return [u.hostname.replace(/^www\./, ""), (u.pathname === "/" ? "" : u.pathname) + u.search + u.hash]; } catch { return [url, ""]; } }

/* ---------- Expiry ---------- */
const EXP = ["1", "24", "168", "never", "custom"];
export const hoursOk = f => f.exp !== "custom" || validHours(f.hours);
/** The chosen expiry as the API takes it. `current` is the expiry "keep" stands for. */
export const expiryOf = (f, current) => f.exp === "keep" ? { expiresAt: current }
  : { hours: f.exp === "never" ? null : Number(f.exp === "custom" ? f.hours : f.exp) };

export function expHTML(keepLabel) {
  const all = keepLabel ? ["keep", ...EXP] : EXP;
  return `<div class="exp ${keepLabel ? "haskeep" : ""}" role="radiogroup" aria-label="${T.expires}"><span class="mark"></span>${all.map(e => `<button type="button" role="radio" data-e="${e}">${e === "keep" ? keepLabel : T["e" + e]}</button>`).join("")}</div>
  <div class="fold hf2" inert><div><label class="hours"><span class="pxb">${field("hours", T.hours, "36", 'inputmode="decimal" maxlength="7"')}</span>${T.hours}</label></div></div>${noteBox("hours")}`;
}
function keepChoice(box, text) {
  const old = $('[data-e="keep"]', box);
  if ((old?.textContent || "") === text) return;
  if (old && text) { old.textContent = text; return; }
  const from = new Map($$("[data-e]", box).map(b => [b, b.offsetLeft]));
  box.classList.toggle("haskeep", !!text);
  if (old) old.remove();
  else { const b = document.createElement("button"); b.type = "button"; b.dataset.e = "keep"; b.setAttribute("role", "radio"); b.textContent = text; $(".mark", box).after(b); }
  if (ms(1)) $$("[data-e]", box).forEach(b => b.animate(from.has(b) ? [{ transform: `translateX(${from.get(b) - b.offsetLeft}px)` }, { transform: "none" }] : [{ opacity: 0 }, { opacity: 1 }], { duration: DUR, easing: EASE }));
}
export function syncExp(root, f, keepText) {
  const box = $(".exp", root); if (!box) return;
  if (keepText !== undefined) keepChoice(box, keepText);
  const choices = $$("[data-e]", box);
  let on = null;
  choices.forEach(b => { const sel = b.dataset.e === f.exp; b.setAttribute("aria-checked", sel); if (sel) on = b; });
  choices.forEach((b, i) => b.tabIndex = (on ? b === on : i === 0) ? 0 : -1);
  const mark = $(".mark", box);
  mark.style.opacity = on ? 1 : 0;
  if (on && on.offsetWidth) { mark.style.width = on.offsetWidth + "px"; mark.style.transform = `translate(${on.offsetLeft}px,${on.offsetTop}px)`; }
  fold($(".hf2", root), f.exp === "custom");
  const h = $('[data-k="hours"]', root); if (h && h.value !== f.hours) h.value = f.hours;
  note($('[data-note="hours"]', root), hoursOk(f) ? "" : msg(T.badHours));
}
/** Picks an expiry choice and moves the focus where it belongs. */
export function focusExpiry(root, button) {
  const hours = $('[data-k="hours"]', root);
  if (button.dataset.e === "custom") setTimeout(() => { hours.focus({ preventScroll: true }); hours.select(); }, ms(DUR) + 30);
  else button.focus({ preventScroll: true });
}
/** Arrow keys move between the choices and wrap. True when the key was one of them. */
export function expiryArrows(event, pick) {
  const ex = event.target.closest?.("[data-e]");
  if (!ex || !/^Arrow/.test(event.key)) return false;
  event.preventDefault();
  const all = $$("[data-e]", ex.parentElement), i = all.indexOf(ex);
  pick(all[(i + (/Right|Down/.test(event.key) ? 1 : -1) + all.length) % all.length]);
  return true;
}

/* ---------- Copy ---------- */
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* some browsers refuse: try the old way */ }
  const back = document.activeElement, t = document.createElement("textarea");
  t.value = text; t.style.cssText = "position:fixed;top:0;opacity:0;font-size:16px"; t.readOnly = true; document.body.append(t); t.select(); t.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand("copy"); } catch { ok = false; }
  t.remove(); back?.focus({ preventScroll: true }); return ok;
}
