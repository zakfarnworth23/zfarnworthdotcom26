import { useRef, useState } from "react";

/**
 * Dragging things into a page and around it, with a mouse, a trackpad, a pen or a
 * finger. `view` is what scrolls, and `page` holds the rows, each with `data-block`.
 * `onDrop(what, at)` is told where it was let go of. `drag` is { ...what, x, y, at }
 * meanwhile, and `dragged` is true until just after, so that a press can be told apart.
 */
export function useDrag({ view, page, onDrop }) {
  const [drag, setDrag] = useState(null);
  const dragged = useRef(false);

  // Where something let go of at this height would land. null is off the page.
  const landing = (x, y) => {
    const sheet = page.current.getBoundingClientRect();
    const pane = view.current.getBoundingClientRect();
    if (x < sheet.left - 60 || x > sheet.right + 20 || y < pane.top || y > pane.bottom) return null;
    const rows = [...page.current.querySelectorAll("[data-block]")];
    const at = rows.findIndex((row) => {
      const { top, height } = row.getBoundingClientRect();
      return y < top + height / 2;
    });
    return at < 0 ? rows.length : at;
  };

  const grab = (event, what) => {
    if (event.button || (event.pointerType === "touch" && window.innerWidth < 1024)) return;
    const from = { x: event.clientX, y: event.clientY };
    let point = null;
    let frame = 0;
    dragged.current = false;
    const scroll = () => {
      const pane = view.current.getBoundingClientRect();
      const edge = point.y < pane.top + 70 ? -1 : point.y > pane.bottom - 70 ? 1 : 0;
      if (edge && point.x > pane.left && point.x < pane.right) {
        view.current.scrollTop += edge * 11;
        setDrag({ ...what, ...point, at: landing(point.x, point.y) });
      }
      frame = requestAnimationFrame(scroll);
    };
    const moved = (next) => {
      if (!point && Math.hypot(next.clientX - from.x, next.clientY - from.y) < 5) return;
      next.preventDefault();
      if (!point) {
        dragged.current = true;
        window.getSelection()?.removeAllRanges();
        frame = requestAnimationFrame(scroll);
      }
      point = { x: next.clientX, y: next.clientY };
      setDrag({ ...what, ...point, at: landing(point.x, point.y) });
    };
    const stop = (end) => {
      if (end.type === "keydown" && end.key !== "Escape") return;
      cancelAnimationFrame(frame);
      for (const [name, handle] of handles) window.removeEventListener(name, handle);
      setDrag(null);
      setTimeout(() => (dragged.current = false), 0);
      const at = point && end.type === "pointerup" ? landing(end.clientX, end.clientY) : null;
      if (at !== null) onDrop(what, at);
    };
    const handles = [["pointermove", moved], ["pointerup", stop], ["pointercancel", stop], ["keydown", stop]];
    for (const [name, handle] of handles) window.addEventListener(name, handle, { passive: false });
  };
  return { drag, dragged, grab, landing };
}
