// Starts the page and connects its parts.
import { createApi } from "./api.js";
import { FORM, createForm } from "./form.js";
import { createLinks } from "./links.js";
import { LIST, createList } from "./list.js";
import { createMenu } from "./menu.js";
import { $, T } from "./ui.js";

const TICK_MS = 15000;

const app = $("#app");
app.innerHTML = `<div class="opt pixel"><div class="glow"></div><main class="wrap"><h1 class="vh">${T.title}</h1>${FORM()}${LIST()}</main></div>`;

let form, list, menu;
const links = createLinks({
  call: createApi((path, init) => fetch(path, init)),
  storage: localStorage,
  session: sessionStorage,
  typed: () => ({ form: form.values(), edit: list.openedEdit(), deleted: links.all().filter(l => l.gone) }),
  signIn: () => location.assign("/l/create"),
  changed: () => { list.render(); form.sync(); menu.refresh(); }
});
list = createList({ root: $(".links", app), links, form: () => form });
form = createForm({ root: $(".creator", app), links, list });
menu = createMenu({ root: $("#menu"), page: app, links, list });

const saved = links.resume();
form.sync();
list.render(true);
if (saved) {
  form.restore(saved.form, saved.op);
  list.restore(saved);
}
links.load();

document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") links.load(); });
document.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse") return;
  const glow = $(".glow").style;
  glow.setProperty("--mx", e.pageX + "px");
  glow.setProperty("--my", e.pageY + "px");
}, { passive: true });
addEventListener("resize", () => { form.sync(); list.resync(); });
document.fonts?.ready.then(() => form.sync());
setInterval(() => {
  // Repaints the time left; expired links leave on the same tick.
  if (!links.expire()) list.render();
  form.sync();
}, TICK_MS);
