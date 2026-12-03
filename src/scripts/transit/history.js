import { consumeDeparture, isSceneEdge, stageDeparture } from "./handoff.js";

export function bindHistory(win, { still, crossing, snapshot, arrive }) {
  let known = false, revoke, timer;
  const cancel = () => win.clearTimeout(timer);
  function stage(to) {
    try {
      if (still()) return;
      const points = snapshot();
      if (points) return stageDeparture(win.sessionStorage, win.location.href, to, points);
    } catch { /* Optional enhancement: navigation never waits on the artwork. */ }
  }

  win.navigation?.addEventListener("navigate", event => {
    cancel();
    revoke?.();
    revoke = undefined;
    known = !event.destination.sameDocument;
    if (!known || event.navigationType !== "traverse" ||
        !isSceneEdge(win.location.href, event.destination.url)) return;
    // In BFCache, the destination's pageshow can run before the source's pagehide.
    const undo = stage(event.destination.url);
    revoke = undo;
    event.signal?.addEventListener("abort", () => {
      if (undo && revoke === undo) { undo(); revoke = undefined; }
    }, {once: true});
  });
  win.addEventListener("pagehide", () => {
    cancel();
    if (!known && !crossing()) stage(null);
    known = false;
    revoke = undefined;
  });

  function retry(type) {
    cancel();
    if (type !== "back_forward" || still() || win.document.hidden) return;
    let attempts = 0;
    const started = Date.now();
    function check() {
      if (still() || crossing() || win.document.hidden || Date.now()-started > 240) return;
      try {
        const points = consumeDeparture(win.sessionStorage, win.location.href, type, win.navigation?.activation?.from?.url);
        if (points) { arrive(points); return; }
      } catch { return; }
      if (++attempts < 2) timer = win.setTimeout(check, 85);
    }
    // Engines without navigate may publish from the outgoing pagehide just after restoration.
    timer = win.setTimeout(check, 32);
  }
  return {cancel, retry};
}
