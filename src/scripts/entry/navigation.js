import { isSceneEdge } from "../transit/handoff.js";

export const EXIT_MS = 230;

// A native document owns its link until we have a drawable, transferable crossing.
export function bindNavigation(doc, { still, start, finish, reset }) {
  const win = doc.defaultView;
  let timer, pending, assigned = false;
  function clear(keepPacket = false) {
    win.clearTimeout(timer);
    pending = undefined;
    assigned = false;
    reset(keepPacket);
  }
  function go() {
    if (!pending || assigned) return;
    win.clearTimeout(timer);
    assigned = true;
    try { finish(); } finally {
      // A stopped navigation (e.g. Escape while loading) must not strand the old page.
      timer = win.setTimeout(clear, 1600);
      win.location.assign(pending);
    }
  }
  doc.addEventListener("click", event => {
    const link = event.target?.closest?.("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey || (link.target && link.target !== "_self") ||
        link.hasAttribute("download")) return;
    if (still() || doc.hidden || !isSceneEdge(win.location.href, link.href)) {
      if (pending) clear();
      return;
    }
    if (pending) { event.preventDefault(); return; }
    // A crossing answers yes, or with the exit span it needs.
    const span = start(link.href);
    if (!span) return;
    event.preventDefault();
    pending = link.href;
    timer = win.setTimeout(go, span === true ? EXIT_MS : span);
  });
  win.navigation?.addEventListener("navigate", () => {
    if (pending && !assigned) clear();
  });
  const interrupt = () => { if (pending) go(); else clear(); };
  doc.addEventListener("visibilitychange", () => { if (doc.hidden) interrupt(); });
  win.addEventListener("pagehide", () => clear(assigned));
  win.addEventListener("pageshow", event => { if (event.persisted) clear(); });
  return interrupt;
}
