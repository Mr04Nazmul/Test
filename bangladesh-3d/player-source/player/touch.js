// Buttons that answer a thumb the way a game's do.
//
// A browser "click" comes only when the finger is lifted, and never for a
// second finger while another is on the glass: with a thumb on the stick no
// other button did anything. Here a press is a press, for every finger.
export const thumb = matchMedia("(pointer:coarse)").matches;
// Key names mean nothing on a phone.
export const key = (name) => (thumb ? "" : " · " + name);
// Text that has not changed is not written again.
export const say = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
const PLAY = "#game,.cart-panel,.station-actions,#atlas";
// Lists scroll under the finger, so they wait to see that it was a tap.
const LISTS = "#game .panel,#atlas";
export function buttons() {
  const pressed = new Map();
  const done = [];
  const find = (e) => {
    const b = e.target.closest?.("button");
    return b && !b.disabled && b.closest(PLAY) ? b : null;
  };
  const release = (id) => {
    const p = pressed.get(id);
    if (!p) return;
    pressed.delete(id);
    if (![...pressed.values()].some((q) => q.b === p.b)) p.b.classList.remove("on");
    return p;
  };
  addEventListener(
    "pointerdown",
    (e) => {
      const old = done.findIndex((d) => d.id === e.pointerId);
      if (old >= 0) done.splice(old, 1);
      const b = find(e);
      if (!b || (e.pointerType === "mouse" && e.button)) return;
      const p = { b, x: e.clientX, y: e.clientY, list: !!b.closest(LISTS) };
      pressed.set(e.pointerId, p);
      b.classList.add("on");
      if (p.list) return;
      if (e.pointerType === "touch") navigator.vibrate?.(8);
      done.push({ id: e.pointerId, x: p.x, y: p.y, t: Infinity });
      if (!("hold" in b.dataset)) b.click();
    },
    true,
  );
  addEventListener(
    "pointerup",
    (e) => {
      const p = release(e.pointerId);
      const d = done.find((d) => d.id === e.pointerId);
      if (d) d.t = performance.now();
      while (done.length > 8) done.shift();
      if (!p?.list) return;
      done.push({ id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() });
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 14) p.b.click();
    },
    true,
  );
  for (const name of ["pointercancel", "blur"])
    addEventListener(name, (e) => {
      if (name === "blur") for (const id of [...pressed.keys()]) release(id);
      else release(e.pointerId);
    }, true);
  // The browser's own click for a press that has been answered already.
  addEventListener(
    "click",
    (e) => {
      if (!e.isTrusted || !e.detail) return;
      const i = done.findIndex((d) =>
        e.pointerId > 0
          ? d.id === e.pointerId
          : performance.now() - d.t < 700 &&
            Math.hypot(d.x - e.clientX, d.y - e.clientY) < 40,
      );
      if (i < 0) return;
      done.splice(i, 1);
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  // No magnifier, no double-tap zoom, no focus that the space bar would press.
  const quiet = (e) => {
    const t = e.target;
    if (e.cancelable && !t.closest?.(LISTS) && (t.tagName === "CANVAS" || t.closest?.(PLAY)))
      e.preventDefault();
  };
  addEventListener("touchstart", quiet, { passive: false });
  addEventListener("mousedown", (e) => find(e) && quiet(e));
  addEventListener("contextmenu", quiet);
  // The page itself does not zoom either: not by pinching, not on a trackpad.
  for (const name of ["gesturestart", "gesturechange", "dblclick"])
    addEventListener(name, (e) => e.preventDefault(), { passive: false });
  addEventListener("wheel", (e) => e.ctrlKey && e.preventDefault(), { passive: false });
}
