import { describe, expect, test } from "bun:test";
import { bindGate } from "../src/scripts/entry/navigation.js";
import { initialMenuTime, MENU_END } from "../src/scripts/menu/arrival.js";

const origin = "https://portfolio.test";

test("the gate arrives assembled; a fresh deep link plays the formation", () => {
  expect(initialMenuTime(origin + "/", origin, "navigate")).toBe(MENU_END);
  expect(initialMenuTime("", origin, "navigate")).toBe(0);
  expect(initialMenuTime("https://elsewhere.test/", origin, "navigate")).toBe(0);
  expect(initialMenuTime(origin + "/", origin, "reload")).toBe(0);
  expect(initialMenuTime("", origin, "back_forward")).toBe(MENU_END);
});

describe("native entry link", () => {
  function fixture(still = false) {
    const win = new EventTarget();
    const doc = Object.assign(new EventTarget(), { defaultView: win, hidden: false });
    const link = Object.assign(new EventTarget(), { ownerDocument: doc, href: origin + "/home" });
    const field = { dataset: {} };
    const visits = [];
    let deadline;
    Object.assign(win, {
      setTimeout: (callback) => {
        deadline = callback;
        return 1;
      },
      clearTimeout: () => {
        deadline = undefined;
      },
      location: { assign: (url) => visits.push(url) },
    });
    bindGate(link, field, () => still);
    function click(properties = {}) {
      const e = Object.assign(new Event("click", { cancelable: true }), { button: 0 }, properties);
      link.dispatchEvent(e);
      return e.defaultPrevented;
    }
    return { win, doc, click, field, visits, timeout: () => deadline?.() };
  }

  test("opens immediately on first click and navigates exactly once by the deadline", () => {
    const f = fixture();
    expect(f.click()).toBe(true);
    expect(f.field.dataset.opening).toBeDefined();
    f.click();
    f.timeout();
    expect(f.visits).toEqual([origin + "/home"]);
  });

  test("paused, reduced and modified clicks retain the browser's immediate navigation", () => {
    expect(fixture(true).click()).toBe(false);
    for (const key of ["ctrlKey", "metaKey", "shiftKey", "altKey"])
      expect(fixture().click({ [key]: true })).toBe(false);
    expect(fixture().click({ button: 1 })).toBe(false);
  });

  test("backgrounding finishes the crossing; history restoration re-enables the gate", () => {
    const f = fixture();
    f.click();
    f.doc.hidden = true;
    f.doc.dispatchEvent(new Event("visibilitychange"));
    f.timeout();
    expect(f.visits).toEqual([origin + "/home"]);
    f.win.dispatchEvent(new Event("pagehide"));
    f.win.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    expect(f.field.dataset.opening).toBeUndefined();
    f.doc.hidden = false;
    f.click();
    f.timeout();
    expect(f.visits).toHaveLength(2);
  });
});
