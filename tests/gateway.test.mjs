import { describe, expect, test } from "bun:test";
import { bindNavigation, EXIT_MS } from "../src/scripts/entry/navigation.js";
import { initialMenuTime, MENU_END } from "../src/scripts/menu/arrival.js";

const origin = "https://portfolio.test";

test("the gate arrives assembled; a fresh deep link plays the formation", () => {
  expect(initialMenuTime(origin + "/", origin, "navigate")).toBe(MENU_END);
  expect(initialMenuTime("", origin, "navigate")).toBe(0);
  expect(initialMenuTime("https://elsewhere.test/", origin, "navigate")).toBe(0);
  expect(initialMenuTime(origin + "/", origin, "reload")).toBe(0);
  expect(initialMenuTime("", origin, "back_forward")).toBe(MENU_END);
});

describe("native route links", () => {
  function fixture({ paused = false, writable = true } = {}) {
    const win = new EventTarget(), visits = [];
    let deadline, href = origin + "/home", finished = 0, resets = 0;
    Object.assign(win, {
      setTimeout: fn => { deadline = fn; return 1; },
      clearTimeout: () => { deadline = undefined; },
      location: {href: origin + "/", assign: url => visits.push(url)},
    });
    const doc = Object.assign(new EventTarget(), { defaultView: win, hidden: false });
    let props = {}, saved = false;
    doc.closest = () => ({href, target: props.target || "", hasAttribute: key => key in props});
    const interrupt = bindNavigation(doc, {
      still: () => paused, start: () => { saved = writable; return writable; }, finish: () => { finished++; }, reset: keepPacket => { if (!keepPacket) saved = false; resets++; },
    });
    function click(properties = {}, url = origin + "/home", attrs = {}) {
      href = url; props = attrs;
      const e = Object.assign(new Event("click", { cancelable: true }), { button: 0 }, properties);
      doc.dispatchEvent(e);
      return e.defaultPrevented;
    }
    return { win, doc, click, visits, interrupt, saved: () => saved, count: () => [finished, resets], timeout: () => deadline?.() };
  }

  test("opens once and navigates to the first chosen route by the deadline", () => {
    const f = fixture();
    expect(f.click()).toBe(true);
    expect(f.click()).toBe(true);
    f.timeout(); f.timeout();
    expect(f.visits).toEqual([origin + "/home"]);
    expect(f.count()[0]).toBe(1);
  });

  test("paused, failed storage, modified and non-scene links remain native", () => {
    expect(fixture({paused: true}).click()).toBe(false);
    expect(fixture({writable: false}).click()).toBe(false);
    for (const key of ["ctrlKey", "metaKey", "shiftKey", "altKey"])
      expect(fixture().click({ [key]: true })).toBe(false);
    expect(fixture().click({ button: 1 })).toBe(false);
    for (const url of [origin + "/", origin + "/#bio", origin + "/home#main", origin + "/docs", "https://elsewhere.test/home"])
      expect(fixture().click({}, url)).toBe(false);
    for (const attrs of [{download: ""}, {target: "_blank"}])
      expect(fixture().click({}, origin + "/home", attrs)).toBe(false);
  });

  test("only a committed crossing survives pagehide", () => {
    const cancelled = fixture();
    cancelled.click();
    cancelled.win.dispatchEvent(new Event("pagehide"));
    cancelled.timeout();
    expect(cancelled.saved()).toBe(false); expect(cancelled.visits).toHaveLength(0);
    const committed = fixture();
    committed.click(); committed.timeout();
    committed.win.dispatchEvent(new Event("pagehide"));
    expect(committed.saved()).toBe(true);
  });

  test("a crossing may ask for its own exit span; a plain yes keeps the shared one", () => {
    const delays = [];
    for (const answer of [true, 300]) {
      const win = new EventTarget();
      Object.assign(win, {setTimeout: (_, ms) => { delays.push(ms); return 1; }, clearTimeout() {},
        location: {href: origin + "/", assign() {}}});
      const doc = Object.assign(new EventTarget(), {defaultView: win, hidden: false,
        closest: () => ({href: origin + "/home", target: "", hasAttribute: () => false})});
      bindNavigation(doc, {still: () => false, start: () => answer, finish() {}, reset() {}});
      doc.dispatchEvent(Object.assign(new Event("click", {cancelable: true}), {button: 0}));
    }
    expect(delays).toEqual([EXIT_MS, 300]);
  });

  test("visibility, motion changes and history restoration release the crossing", () => {
    const f = fixture();
    f.click(); f.doc.hidden = true;
    f.doc.dispatchEvent(new Event("visibilitychange")); f.timeout();
    expect(f.visits).toEqual([origin + "/home"]);
    f.win.dispatchEvent(new Event("pagehide"));
    f.win.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    f.doc.hidden = false;
    f.click(); f.interrupt(); f.timeout();
    expect(f.visits).toHaveLength(2);
  });
});
