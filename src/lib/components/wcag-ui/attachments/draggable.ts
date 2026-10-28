import { tick } from "svelte";
import type { Attachment } from "svelte/attachments";

export type DragSource = "pointer" | "keyboard";
/** `from` and `to` are 0-based among the item's siblings. */
export type DragChange = { from: number; to: number; item: HTMLElement; source: DragSource };
export type DragMessages = {
  pickedUp: (label: string, position: number, total: number) => string;
  moved: (label: string, position: number, total: number) => string;
  dropped: (label: string, position: number, total: number) => string;
  cancelled: (label: string, position: number, total: number) => string;
  edge: (label: string, edge: "first" | "last") => string;
};

export type DraggableOptions = {
  /** Which elements are items. They are reordered among their siblings, at any depth. Default: `li`. */
  itemSelector?: string;
  /** The part of an item that starts a drag. Omit to drag from anywhere on it. */
  handle?: string;
  /** `y` for a column (default), `x` for a row, `both` for items that wrap (assumes similar item sizes). */
  axis?: "x" | "y" | "both";
  /** Set to false when your state drives the DOM order, e.g. a keyed `{#each}`. Default true. */
  moveElements?: boolean;
  /** Alt + arrow keys, Home and End move the focused item. Default true. */
  keyboard?: boolean;
  /** Items that stay put. Default: `aria-disabled="true"` or `inert`. */
  disabled?: (item: HTMLElement) => boolean;
  /** Pixels a mouse press travels before it is a drag (default 4); a touch must be held 250ms. */
  threshold?: number;
  /** A class for the lifted copy. */
  cloneClass?: string;
  /** The name announced for an item. Default: its `aria-label`, else its text. */
  label?: (item: HTMLElement) => string;
  messages?: Partial<DragMessages>;
  onReorder?: (change: DragChange) => void;
};

const DURATION = 150;
const EDGE = 48;
const SKIP = "input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=reset]), textarea, select, [contenteditable]:not([contenteditable=false]), [data-wcag-ui-no-drag]";
const TEXT_STYLES = ["color", "fontFamily", "fontSize", "fontWeight", "fontStyle", "lineHeight", "letterSpacing", "textTransform", "direction"] as const;

const MESSAGES: DragMessages = {
  pickedUp: (label, n, total) => `Picked up ${label}. Position ${n} of ${total}.`,
  moved: (label, n, total) => `${label} moved to position ${n} of ${total}.`,
  dropped: (label, n, total) => `${label} dropped at position ${n} of ${total}.`,
  cancelled: (label, n, total) => `Move cancelled. ${label} is at position ${n} of ${total}.`,
  edge: (label, edge) => `${label} is already ${edge}.`,
};

/** A copy of `array` with the item at `from` moved to `to`. */
export function reorder<T>(array: readonly T[], from: number, to: number): T[] {
  const copy = array.slice();
  if (from < 0 || from >= copy.length) return copy;
  copy.splice(Math.max(0, Math.min(copy.length - 1, to)), 0, ...copy.splice(from, 1));
  return copy;
}

// Page furniture, shared by every list and removed with the last one.
const CSS = `
[data-wcag-ui-dragging]{background-color:var(--wcag-ui-drag-placeholder-bg-color,color-mix(in srgb,CanvasText 8%,transparent))!important;outline:2px dashed var(--wcag-ui-drag-placeholder-border-color,color-mix(in srgb,CanvasText 40%,transparent));outline-offset:-2px;box-shadow:none!important;color:transparent!important}
[data-wcag-ui-dragging]>*{visibility:hidden}
[data-wcag-ui-drag-clone]{box-sizing:border-box;margin:0!important;pointer-events:none;box-shadow:var(--wcag-ui-drag-shadow,0 8px 24px rgb(0 0 0/.22));opacity:var(--wcag-ui-drag-clone-opacity,.96)}
:where([data-wcag-ui-drag-clone][popover]){inset:auto;border:0;padding:0;overflow:visible}
:root[data-wcag-ui-drag-active],:root[data-wcag-ui-drag-active] *{user-select:none!important;cursor:grabbing!important}
@media(forced-colors:active){[data-wcag-ui-dragging]{outline-color:CanvasText}}`;
let sheet: CSSStyleSheet | null = null;
let users = 0;

function install() {
  if (users++ > 0) return;
  sheet ??= new CSSStyleSheet();
  sheet.replaceSync(CSS);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

function uninstall() {
  if (--users > 0) return;
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet);
  document.getElementById("wcag-ui-drag-announcer")?.remove();
}

function announce(message: string) {
  let region = document.getElementById("wcag-ui-drag-announcer");
  if (!region) {
    region = document.createElement("div");
    region.id = "wcag-ui-drag-announcer";
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "polite");
    region.setAttribute("aria-atomic", "true");
    region.style.cssText = "position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap";
    document.body.appendChild(region);
  }
  // The same words twice in a row must still be spoken.
  region.textContent = region.textContent === message ? `${message} ` : message;
}

type State = {
  id: number;
  touch: boolean;
  item: HTMLElement;
  parent: HTMLElement;
  startX: number;
  startY: number;
  x: number;
  y: number;
  timer?: ReturnType<typeof setTimeout>;
  ac: AbortController;
  // Once dragging:
  clone?: HTMLElement;
  /** Where the item started, among its siblings. */
  index: number;
  /** Where it would land now: its insertion index among the *other* siblings. */
  target: number;
  /** The siblings and their rects, measured once at the start and never again. */
  items: HTMLElement[];
  rects: Map<HTMLElement, DOMRect>;
  /** The parent's rect at the start, to tell how far scrolling has moved everything since. */
  origin: DOMRect;
  /** gaps[i] is the space after the item that started in slot i. */
  gaps: number[];
  dx: number;
  dy: number;
  dirty: boolean;
  frame: number;
  scroller: HTMLElement | null;
  saved: Map<HTMLElement, [string, string]>;
};

/**
 * Drag-to-reorder for the items of a list or tree, with a keyboard alternative.
 * Pointer: press and move (mouse, pen) or hold (touch); Escape cancels.
 * Keyboard: Alt + arrow keys, Home or End move the focused item.
 * Options are read when needed, so they may change after the attachment is made.
 *
 * While dragging, the DOM is left alone: the target slot comes from rects measured at the start,
 * and every item is translated to where it would sit. The real move happens once, on drop.
 */
export function draggable(options: DraggableOptions = {}): Attachment<HTMLElement> {
  return (list) => {
    const main = new AbortController();
    let s: State | null = null;
    const dragging = () => (s?.clone ? s : null);
    install();

    const selector = () => options.itemSelector ?? "li";
    const axis = () => options.axis ?? "y";
    const text = (): DragMessages => ({ ...MESSAGES, ...options.messages });
    const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rtl = () => getComputedStyle(list).direction === "rtl";
    const label = (el: HTMLElement) => options.label?.(el) ?? (el.getAttribute("aria-label") || (el.textContent ?? "").replace(/\s+/g, " ").trim() || "Item");
    const disabled = (el: HTMLElement) => (options.disabled ? options.disabled(el) : el.getAttribute("aria-disabled") === "true" || el.inert);
    const siblings = (parent: HTMLElement) => [...parent.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.matches(selector()));

    // Along a column items run top to bottom; along a row, left to right (right to left in RTL).
    const row = () => axis() === "x";
    const dir = () => (row() && rtl() ? -1 : 1);
    const lead = (q: DOMRect) => (row() ? (rtl() ? q.right : q.left) : q.top);
    const span = (q: DOMRect) => (row() ? q.width : q.height);

    /** The nearest item around `target`, however deep. */
    function itemOf(target: EventTarget | null): HTMLElement | null {
      const el = target instanceof Element ? target.closest(selector()) : null;
      return el instanceof HTMLElement && el !== list && list.contains(el) ? el : null;
    }

    function startsDrag(item: HTMLElement, target: EventTarget | null) {
      if (!(target instanceof Element) || disabled(item) || !item.parentElement) return false;
      if (options.handle) {
        const handle = target.closest(options.handle);
        if (!handle || handle.closest(selector()) !== item) return false;
      }
      const skip = target.closest(SKIP);
      return !skip || !item.contains(skip);
    }

    // --- Pressing ---

    list.addEventListener("pointerdown", (e) => {
      const item = itemOf(e.target);
      if (e.button !== 0 || !e.isPrimary || s || !item || !startsDrag(item, e.target)) return;
      const ac = new AbortController();
      const signal = ac.signal;
      const touch = e.pointerType === "touch";
      s = {
        id: e.pointerId, touch, item, parent: item.parentElement!,
        startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, ac,
        index: 0, target: 0, items: [], rects: new Map(), origin: new DOMRect(), gaps: [],
        dx: 0, dy: 0, dirty: false, frame: 0, scroller: null, saved: new Map(),
      };
      document.addEventListener("pointermove", onMove, { signal, passive: true });
      document.addEventListener("pointerup", (ev) => ev.pointerId === s?.id && (s.clone ? finish(true) : release()), { signal });
      document.addEventListener("pointercancel", (ev) => ev.pointerId === s?.id && (s.clone ? finish(false) : release()), { signal });
      if (touch) {
        // A held finger drags; one that moves first is scrolling. Once dragging, the page must not scroll.
        s.timer = setTimeout(start, 250);
        document.addEventListener("touchmove", (ev) => dragging() && ev.cancelable && ev.preventDefault(), { signal, passive: false });
        document.addEventListener("contextmenu", (ev) => ev.preventDefault(), { signal });
      }
    }, { signal: main.signal });

    function onMove(e: PointerEvent) {
      if (!s || e.pointerId !== s.id) return;
      s.x = e.clientX;
      s.y = e.clientY;
      s.dirty = true;
      if (s.clone) return;
      const moved = Math.hypot(s.x - s.startX, s.y - s.startY);
      if (s.touch) {
        if (moved > 10) release();
      } else if (moved >= (options.threshold ?? 4)) start();
    }

    function release() {
      if (!s || s.clone) return;
      clearTimeout(s.timer);
      s.ac.abort();
      s = null;
    }

    // --- Dragging ---

    function start() {
      if (!s || s.clone) return;
      const { item, parent, ac } = s;
      clearTimeout(s.timer);
      if (!item.isConnected) return release();

      // One read pass before anything is changed: these rects are the truth for the whole drag.
      const items = siblings(parent);
      const rects = new Map(items.map((el) => [el, el.getBoundingClientRect()]));
      const origin = parent.getBoundingClientRect();
      const rect = rects.get(item)!;
      const gaps = items.map((el, i) => {
        const next = items[i + 1];
        return next ? dir() * (lead(rects.get(next)!) - lead(rects.get(el)!)) - span(rects.get(el)!) : 0;
      });

      const computed = getComputedStyle(item);
      const clone = item.cloneNode(true) as HTMLElement;
      // Only to look at: no repeated ids or radio groups, nothing to focus or read.
      for (const el of [clone, ...clone.querySelectorAll("[id]")]) el.removeAttribute("id");
      clone.querySelectorAll("input[name]").forEach((el) => el.removeAttribute("name"));
      clone.removeAttribute("data-wcag-ui-dragging");
      clone.setAttribute("aria-hidden", "true");
      clone.setAttribute("inert", "");
      clone.setAttribute("data-wcag-ui-drag-clone", "");
      if (options.cloneClass) clone.classList.add(...options.cloneClass.split(/\s+/).filter(Boolean));
      // It lives on <body> and no longer inherits from the list: carry the look over.
      const { style } = clone;
      Object.assign(style, { translate: "", transition: "", position: "fixed", left: "0", top: "0", width: `${rect.width}px`, height: `${rect.height}px`, zIndex: "2147483647" });
      for (const name of TEXT_STYLES) style[name] = computed[name];
      const fill = computed.backgroundColor;
      style.backgroundColor = `var(--wcag-ui-drag-clone-bg-color, ${/^rgba\(.*, 0\)$|^transparent$/.test(fill) ? "Canvas" : fill})`;
      document.body.appendChild(clone);
      // The top layer is above even a modal dialog; a z-index never is.
      try {
        clone.setAttribute("popover", "manual");
        clone.showPopover();
      } catch {
        clone.removeAttribute("popover");
      }

      const index = items.indexOf(item);
      Object.assign(s, { clone, index, target: index, items, rects, origin, gaps, dx: s.x - rect.left, dy: s.y - rect.top, scroller: scrollParent(), dirty: true });
      // Every item, the placeholder included, glides to its slot.
      for (const el of items) {
        s.saved.set(el, [el.style.translate, el.style.transition]);
        el.style.transition = reduced() ? "none" : `translate ${DURATION}ms ease`;
      }
      item.setAttribute("data-wcag-ui-dragging", "");
      document.documentElement.setAttribute("data-wcag-ui-drag-active", "");
      getSelection()?.removeAllRanges();

      const signal = ac.signal;
      document.addEventListener("selectstart", (e) => e.preventDefault(), { signal });
      document.addEventListener("keydown", (e) => e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), finish(false)), { signal, capture: true });
      addEventListener("blur", () => finish(false), { signal });

      announce(text().pickedUp(label(item), index + 1, items.length));
      s.frame = requestAnimationFrame(frame);
    }

    function scrollParent() {
      for (let el = list.parentElement; el; el = el.parentElement) {
        const { overflowY, overflowX } = getComputedStyle(el);
        if ((/(auto|scroll)/.test(overflowY) && el.scrollHeight > el.clientHeight) || (/(auto|scroll)/.test(overflowX) && el.scrollWidth > el.clientWidth)) return el;
      }
      return null;
    }

    function frame() {
      const d = dragging();
      if (!d) return;
      if (!d.item.isConnected) return finish(false);

      // Where the item started, moved along with any scrolling since.
      const now = d.parent.getBoundingClientRect();
      const home = d.rects.get(d.item)!;
      const homeLeft = home.left + now.left - d.origin.left;
      const homeTop = home.top + now.top - d.origin.top;
      const left = axis() === "y" ? homeLeft : d.x - d.dx;
      const top = axis() === "x" ? homeTop : d.y - d.dy;
      d.clone!.style.transform = `translate3d(${left}px,${top}px,0)`;

      // Near an edge, the page or scroll container follows the pointer.
      const box = d.scroller?.getBoundingClientRect() ?? { top: 0, left: 0, bottom: innerHeight, right: innerWidth };
      const push = (pos: number, lo: number, hi: number) => (pos < lo + EDGE ? -Math.min(18, (lo + EDGE - pos) / 3) : pos > hi - EDGE ? Math.min(18, (pos - hi + EDGE) / 3) : 0);
      const by = axis() !== "x" ? push(d.y, box.top, box.bottom) : 0;
      const bx = axis() !== "y" ? push(d.x, box.left, box.right) : 0;
      const area = d.scroller ?? document.scrollingElement ?? document.documentElement;
      const before = area.scrollTop + area.scrollLeft;
      if (bx || by) area.scrollBy(bx, by);

      if (d.dirty || area.scrollTop + area.scrollLeft !== before) {
        d.dirty = false;
        retarget(d);
      }
      d.frame = requestAnimationFrame(frame);
    }

    /** Works out the slot the dragged item is over, from the rects measured at the start. */
    function retarget(d: State) {
      // The pointer and the item, in the coordinates those rects were measured in.
      const now = d.parent.getBoundingClientRect();
      const home = d.rects.get(d.item)!;
      const cx = d.x - (now.left - d.origin.left) - d.dx + home.width / 2;
      const cy = d.y - (now.top - d.origin.top) - d.dy + home.height / 2;
      const others = d.items.filter((el) => el !== d.item);
      let target = 0;

      if (axis() === "both") {
        // The nearest other item decides; the pointer is before or after it in reading order.
        let nearest = -1;
        let min = Infinity;
        others.forEach((el, i) => {
          const q = d.rects.get(el)!;
          const dist = Math.hypot(q.left + q.width / 2 - cx, q.top + q.height / 2 - cy);
          if (dist < min) [min, nearest] = [dist, i];
        });
        if (nearest >= 0) {
          const q = d.rects.get(others[nearest])!;
          const qx = q.left + q.width / 2;
          const qy = q.top + q.height / 2;
          const sameRow = Math.abs(cy - qy) < q.height / 2;
          const after = sameRow ? (rtl() ? cx < qx : cx > qx) : cy > qy;
          target = nearest + (after ? 1 : 0);
        }
      } else {
        // How many of the others the item's centre has passed.
        for (const el of others) {
          const q = d.rects.get(el)!;
          const passed = row() ? (rtl() ? q.left + q.width / 2 > cx : q.left + q.width / 2 < cx) : q.top + q.height / 2 < cy;
          if (passed) target++;
        }
      }

      if (target === d.target) return;
      d.target = target;
      layout(d);
      announce(text().moved(label(d.item), target + 1, d.items.length));
    }

    /** Translates every item to where it sits for the current target. Always from scratch, so fast moves just retarget. */
    function layout(d: State) {
      const order = d.items.filter((el) => el !== d.item);
      order.splice(d.target, 0, d.item);

      if (axis() === "both") {
        // Item k takes the place of the item that started in slot k.
        order.forEach((el, k) => {
          const from = d.rects.get(el)!;
          const to = d.rects.get(d.items[k])!;
          el.style.translate = `${to.left - from.left}px ${to.top - from.top}px`;
        });
        return;
      }

      let pos = lead(d.rects.get(d.items[0])!);
      order.forEach((el, k) => {
        const q = d.rects.get(el)!;
        const shift = pos - lead(q);
        el.style.translate = row() ? `${shift}px 0` : `0 ${shift}px`;
        pos += dir() * (span(q) + d.gaps[k]);
      });
    }

    function finish(commit: boolean) {
      const d = dragging();
      if (!d) return;
      s = null;
      cancelAnimationFrame(d.frame);
      d.ac.abort();

      const { item, parent, clone, items } = d;
      const from = d.index;
      const to = d.target;
      const changed = commit && to !== from;

      // The one real move. With moveElements: false, the app's state does it.
      if (changed && options.moveElements !== false) {
        const others = items.filter((el) => el !== item);
        parent.insertBefore(item, others[to] ?? others[others.length - 1].nextSibling);
      }
      for (const [el, [translate, transition]] of d.saved) Object.assign(el.style, { translate, transition });
      clone!.remove();
      item.removeAttribute("data-wcag-ui-dragging");
      document.documentElement.removeAttribute("data-wcag-ui-drag-active");

      // The click that follows the release belongs to the drag.
      const swallow = (e: Event) => (e.preventDefault(), e.stopPropagation());
      document.addEventListener("click", swallow, { capture: true });
      setTimeout(() => document.removeEventListener("click", swallow, { capture: true }), 50);

      announce(commit ? text().dropped(label(item), (changed ? to : from) + 1, items.length) : text().cancelled(label(item), from + 1, items.length));
      if (changed) options.onReorder?.({ from, to, item, source: "pointer" });
    }

    // --- Keyboard ---

    list.addEventListener("keydown", async (e) => {
      if (options.keyboard === false || s || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const item = itemOf(e.target);
      if (!item || disabled(item) || !item.parentElement) return;

      const flip = rtl() ? -1 : 1;
      const step = { ArrowUp: axis() !== "x" ? -1 : 0, ArrowDown: axis() !== "x" ? 1 : 0, ArrowLeft: axis() !== "y" ? -flip : 0, ArrowRight: axis() !== "y" ? flip : 0, Home: -Infinity, End: Infinity }[e.key as "Home"];
      if (!step) return;
      // Ahead of the list's own arrow-key handling (a tree moves its focus on Alt+Arrow too).
      e.preventDefault();
      e.stopPropagation();

      const parent = item.parentElement;
      const items = siblings(parent);
      const from = items.indexOf(item);
      const to = Math.max(0, Math.min(items.length - 1, from + step));
      if (to === from) return announce(text().edge(label(item), from === 0 ? "first" : "last"));

      const focused = e.target as HTMLElement;
      if (options.moveElements !== false) {
        const others = items.filter((el) => el !== item);
        parent.insertBefore(item, others[to] ?? others[others.length - 1].nextSibling);
        focused.focus();
      }
      announce(text().moved(label(item), to + 1, items.length));
      options.onReorder?.({ from, to, item, source: "keyboard" });
      // Moving an element, by us or by the keyed {#each}, can drop its focus.
      await tick();
      if (focused.isConnected && document.activeElement !== focused) focused.focus();
    }, { signal: main.signal, capture: true });

    // The browser's own drag ghost for links, images and selected text.
    list.addEventListener("dragstart", (e) => e.preventDefault(), { signal: main.signal });

    return () => {
      main.abort();
      release();
      finish(false);
      uninstall();
    };
  };
}
