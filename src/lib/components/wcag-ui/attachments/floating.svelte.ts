import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import {
  anchorVisible,
  chooseFit,
  clampToViewport,
  offsetFor,
  type Placement,
  type Rect,
} from "../core/wcag-ui-anchor-position";
import { WCAGUIPortal, type PortalTarget } from "../core/wcag-ui-portal";
import {
  FLOATING_ATTRIBUTE,
  MODAL_HOST_ATTRIBUTE,
  usesCSSAnchorPositioning,
  usesNativePopover,
  type OverlayStrategy,
} from "../core/wcag-ui-overlay-support";

const VIEWPORT_PADDING = 8;

// Chrome renamed the value to the singular. Older browsers only know the plural.
const POSITION_VISIBILITY =
  typeof CSS !== "undefined" && CSS.supports("position-visibility", "anchor-visible")
    ? "anchor-visible"
    : "anchors-visible";

export type FloatingOptions = {
  open: () => boolean;
  setOpen: (value: boolean) => void;
  anchor: () => HTMLElement | null | undefined;
  placement: () => Placement;
  /** Pixels between the anchor and the floating element. */
  gap: () => number;
  strategy?: () => OverlayStrategy | undefined;
  /** Fallback only: where to portal to. Defaults to the modal the anchor is in, else document.body. */
  portalTarget?: () => PortalTarget | null | undefined;
  /** Whether a click's path went through one of the triggers. Those clicks never dismiss. */
  isTrigger?: (path: EventTarget[]) => boolean;
  /** Escape puts focus back on the anchor. Default true; a tooltip turns it off. */
  returnFocus?: boolean;
};

// ---- Dismissal -------------------------------------------------------------
// One set of document listeners for every open floating element, so Escape closes
// only the topmost, and an outside click closes everything above the element that
// was clicked. The same code serves the native and the portal strategy.

type Entry = {
  element: HTMLElement;
  openedAt: number;
  contains: (path: EventTarget[]) => boolean;
  close: (reason: "escape" | "outside") => void;
};

const stack: Entry[] = [];
let listeners: AbortController | null = null;
let pressPath: EventTarget[] | null = null;

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
  const top = stack[stack.length - 1];
  if (!top) return;

  // Capture phase and preventDefault: a modal underneath ignores a handled Escape,
  // and the browser's own close request is cancelled too.
  event.preventDefault();
  top.close("escape");
}

function onPointerDown(event: PointerEvent): void {
  pressPath = event.composedPath();
}

function onClick(event: MouseEvent): void {
  const endPath = event.composedPath();
  const startPath = pressPath;
  pressPath = null;

  const dismiss: Entry[] = [];
  for (let index = stack.length - 1; index >= 0; index--) {
    const entry = stack[index];
    // The click that opened it can still be on its way.
    if (event.timeStamp <= entry.openedAt) break;
    // A press that started inside and ended outside (a text selection) isn't a dismissal.
    if (entry.contains(endPath) || (startPath && entry.contains(startPath))) break;
    dismiss.push(entry);
  }

  for (const entry of dismiss) entry.close("outside");
}

function push(entry: Entry): void {
  if (stack.includes(entry)) return;
  stack.push(entry);

  if (stack.length === 1) {
    listeners = new AbortController();
    const { signal } = listeners;
    document.addEventListener("keydown", onKeydown, { signal, capture: true });
    document.addEventListener("pointerdown", onPointerDown, { signal, capture: true });
    document.addEventListener("click", onClick, { signal, capture: true });
  }
}

function remove(entry: Entry): void {
  const index = stack.indexOf(entry);
  if (index === -1) return;
  stack.splice(index, 1);

  if (stack.length === 0) {
    listeners?.abort();
    listeners = null;
    pressPath = null;
  }
}

// ---- Positioning helpers ---------------------------------------------------

let anchorCount = 0;

function scrollClips(anchor: HTMLElement): Rect[] {
  const clips: Rect[] = [];
  let element: Element | null = anchor.parentElement;

  while (element && element !== document.documentElement) {
    const { overflowX, overflowY } = getComputedStyle(element);
    if (/auto|scroll|hidden|clip/.test(`${overflowX} ${overflowY}`)) clips.push(element.getBoundingClientRect());
    element = element.parentElement ?? (element.getRootNode() as ShadowRoot)?.host ?? null;
  }

  return clips;
}

function positionArea(placement: Placement): string {
  const [base, align] = placement.split("-") as [Exclude<Placement, `${string}-${string}`>, "start" | "end" | undefined];
  const spans = {
    top: { start: "span-right", end: "span-left" },
    bottom: { start: "span-right", end: "span-left" },
    left: { start: "span-bottom", end: "span-top" },
    right: { start: "span-bottom", end: "span-top" },
  };
  return `${base} ${align ? spans[base][align] : ""}`.trim();
}

// anchor-name takes a list, so several floating elements can share one anchor.
function setAnchorNames(anchor: HTMLElement, change: (names: string[]) => string[]): void {
  const current = anchor.style.getPropertyValue("anchor-name") || getComputedStyle(anchor).getPropertyValue("anchor-name");
  const names = current.split(",").map((name) => name.trim()).filter((name) => name && name !== "none");
  const next = change(names);

  if (next.length) anchor.style.setProperty("anchor-name", next.join(", "));
  else anchor.style.removeProperty("anchor-name");
}

const CSS_ANCHOR_PROPERTIES = ["inset", "position-anchor", "position-area", "margin-inline", "margin-block", "position-try-fallbacks", "position-visibility"];

/**
 * Makes an element a floating overlay anchored to another element.
 *
 * Strategy, chosen once when it attaches:
 *  - Popover API (top layer) when the browser has it. No portal and no z-index
 *    fight, and nothing in a modal's inert background can reach it.
 *  - Otherwise, or with strategy "portal" / configureOverlays({ forcePortal: true }),
 *    the element is portaled (into the modal it opened from, if any, else the body)
 *    and kept out of reach while closed by the component's CSS.
 *
 * Positioning is CSS anchor positioning when supported, else script (core
 * anchor-position), which follows scrolling and resizing while open.
 *
 * The element's CSS must start `position: fixed; inset: 0 auto auto 0; margin: 0`
 * and hide itself (visibility) unless it has the `data-open` attribute.
 */
export function floating(options: FloatingOptions): Attachment<HTMLElement> {
  return (element) => {
    // Untracked: the strategy is chosen once, and a re-run of this attachment would undo a portal.
    const native = untrack(() => usesNativePopover(options.strategy?.()));
    const cssAnchor = usesCSSAnchorPositioning();
    const anchorName = `--wcag-ui-anchor-${anchorCount++}`;
    const controller = new AbortController();

    let portalled: WCAGUIPortal | null = null;
    let entry: Entry | null = null;
    let positioning: AbortController | null = null;
    let frame = 0;
    let wiredAnchor: HTMLElement | null = null;

    element.setAttribute(FLOATING_ATTRIBUTE, "");

    if (native) {
      // "manual": dismissal is ours, so it behaves the same as the portal strategy.
      element.setAttribute("popover", "manual");
      element.addEventListener("toggle", (event) => {
        // Removing a shown popover closes it from inside Svelte's update, where changing state throws
        // (state_unsafe_mutation), so the change waits for a microtask.
        if ((event as ToggleEvent).newState === "closed") queueMicrotask(() => { if (options.open()) options.setOpen(false); });
      }, { signal: controller.signal });
    }

    // ---- Script positioning ----

    function update(): void {
      const anchor = options.anchor();
      if (!anchor || !element.isConnected) return;

      const anchorRect = anchor.getBoundingClientRect();
      const size = { width: element.offsetWidth, height: element.offsetHeight };
      // clientWidth/Height leave out the scrollbars, which window.innerWidth/Height include.
      const viewport = { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight };
      const gap = options.gap();

      if (!anchorVisible(anchorRect, viewport, scrollClips(anchor))) {
        element.style.visibility = "hidden";
        return;
      }
      element.style.removeProperty("visibility");

      const placement = chooseFit(options.placement(), anchorRect, size, viewport, gap);
      const { x, y } = clampToViewport(offsetFor(placement, anchorRect, size, gap), size, viewport, VIEWPORT_PADDING);

      // Whole device pixels, so text isn't blurred by a fractional transform.
      const ratio = window.devicePixelRatio || 1;
      const snap = (value: number) => Math.round(value * ratio) / ratio;
      element.style.transform = `translate3d(${snap(x)}px, ${snap(y)}px, 0)`;
    }

    function schedule(): void {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    }

    function startFollowing(): void {
      stopFollowing();
      positioning = new AbortController();
      const { signal } = positioning;

      window.addEventListener("scroll", schedule, { capture: true, passive: true, signal });
      window.addEventListener("resize", schedule, { passive: true, signal });

      if (typeof ResizeObserver !== "undefined") {
        const observer = new ResizeObserver(schedule);
        observer.observe(element);
        const anchor = options.anchor();
        if (anchor) observer.observe(anchor);
        signal.addEventListener("abort", () => observer.disconnect());
      }
    }

    function stopFollowing(): void {
      positioning?.abort();
      positioning = null;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    }

    // ---- CSS anchor positioning ----

    function unwireCSSAnchor(): void {
      if (wiredAnchor) setAnchorNames(wiredAnchor, (names) => names.filter((name) => name !== anchorName));
      wiredAnchor = null;
      for (const property of CSS_ANCHOR_PROPERTIES) element.style.removeProperty(property);
    }

    function wireCSSAnchor(anchor: HTMLElement | null | undefined): void {
      unwireCSSAnchor();
      if (!anchor) return;

      const placement = options.placement();
      const [base] = placement.split("-");
      const horizontal = base === "left" || base === "right";
      const gap = `${options.gap() / 16}rem`;

      wiredAnchor = anchor;
      setAnchorNames(anchor, (names) => (names.includes(anchorName) ? names : [...names, anchorName]));

      // Themeable from anywhere, like the web popover: the inline value is only a fallback.
      element.style.setProperty("inset", "auto");
      element.style.setProperty("position-anchor", anchorName);
      element.style.setProperty("position-area", `var(--wcag-ui-popover-position-area, ${positionArea(placement)})`);
      element.style.setProperty(horizontal ? "margin-inline" : "margin-block", `var(--wcag-ui-popover-gap, ${gap})`);
      // Flip across the axis the popover sits on first, then along it, then both.
      element.style.setProperty(
        "position-try-fallbacks",
        horizontal ? "flip-inline, flip-block, flip-inline flip-block" : "flip-block, flip-inline, flip-block flip-inline",
      );
      // Same rule as the script path: hide once the anchor has scrolled out of view.
      element.style.setProperty("position-visibility", POSITION_VISIBILITY);
    }

    // ---- Portal strategy ----

    function portalIntoPlace(): void {
      const anchor = options.anchor();
      const target =
        options.portalTarget?.() ??
        anchor?.closest<HTMLElement>(`[${MODAL_HOST_ATTRIBUTE}]`) ??
        document.body;

      if (!portalled) portalled = new WCAGUIPortal(element, target).mount();
      else portalled.retarget(target);

      // Inside a modal's host it competes with the dialog's own z-index, not the page's.
      const insideModal = target instanceof Element && target.closest(`[${MODAL_HOST_ATTRIBUTE}]`) !== null;
      if (insideModal) element.style.setProperty("z-index", "var(--wcag-ui-floating-modal-z-index, 530)");
      else element.style.removeProperty("z-index");
    }

    // ---- Open and close ----

    function opened(): void {
      if (entry) return;

      if (native) {
        if (element.isConnected && !element.matches(":popover-open")) {
          try {
            element.showPopover();
          } catch {
            // Not showable right now (not connected yet); the toggle event keeps state honest.
          }
        }
      } else {
        portalIntoPlace();
      }

      entry = {
        element,
        openedAt: performance.now(),
        contains: (path) =>
          path.includes(element) ||
          (options.isTrigger?.(path) ?? false) ||
          // Everything that has anchored itself to this element or sits inside it.
          path.some((node) => node instanceof Element && node !== element && node.hasAttribute(FLOATING_ATTRIBUTE) && element.contains(node)),
        close: (reason) => {
          const anchor = options.anchor();
          options.setOpen(false);
          // Escape returns focus to what opened it. Outside clicks put focus where the user pointed.
          if (reason === "escape" && options.returnFocus !== false) anchor?.focus();
        },
      };
      push(entry);

      if (!cssAnchor) {
        update();
        schedule();
        startFollowing();
      }
    }

    function closed(): void {
      if (entry) {
        remove(entry);
        entry = null;
      }
      stopFollowing();

      if (native && element.isConnected && element.matches(":popover-open")) {
        try {
          element.hidePopover();
        } catch {
          // Already hidden.
        }
      }
    }

    $effect(() => {
      if (options.open()) untrack(opened);
      else untrack(closed);
    });

    // Re-wire when the anchor, placement or gap change.
    $effect(() => {
      const anchor = options.anchor();
      const placement = options.placement();
      const gap = options.gap();
      void placement;
      void gap;

      untrack(() => {
        if (cssAnchor) {
          wireCSSAnchor(anchor);
        } else if (entry) {
          startFollowing();
          update();
        }
      });
    });

    return () => {
      controller.abort();
      closed();
      unwireCSSAnchor();
      // The element was moved out of its component's place, so Svelte may not find it to remove it.
      if (portalled) element.remove();
      portalled?.destroy();
      portalled = null;
      element.removeAttribute(FLOATING_ATTRIBUTE);
      if (native) element.removeAttribute("popover");
      element.style.removeProperty("transform");
      element.style.removeProperty("visibility");
      element.style.removeProperty("z-index");
    };
  };
}
