export const OPENING_SECONDS = 0.46;

// The crossing is decorative: navigation must never depend on an animation frame.
export function bindGate(link, field, isStill) {
  const doc = link.ownerDocument;
  const win = doc.defaultView;
  let timer = null;
  let departed = false;

  function reset() {
    win.clearTimeout(timer);
    timer = null;
    departed = false;
    delete field.dataset.opening;
  }

  function finish() {
    if (timer === null || departed) return;
    win.clearTimeout(timer);
    timer = null;
    departed = true;
    win.location.assign(link.href);
  }

  link.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.metaKey ||
      isStill() ||
      doc.hidden
    )
      return;
    event.preventDefault();
    if (timer !== null || departed) return;
    field.dataset.opening = String(performance.now());
    timer = win.setTimeout(finish, OPENING_SECONDS * 1000);
  });

  doc.addEventListener("visibilitychange", () => {
    if (doc.hidden) finish();
  });
  win.addEventListener("pagehide", reset);
  win.addEventListener("pageshow", (event) => {
    if (event.persisted) reset();
  });
  return finish;
}
