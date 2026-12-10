import { BREAKPOINTS } from "#lib/constants/breakpoints.js";

// A free-form item carries one of these classes (Text, Heading, Offer Callout, CTA Group / CTA).
const FREEFORM_SELECTOR = ".spn-ui-freeform, .spn-ui-cta-link--free";

/** Pixels the pointer must travel before pressing the name tag becomes a drag. */
const DRAG_THRESHOLD = 3;

/**
 * While an item is dragged the page moves it directly, every frame. The editor is told about the move this
 * often, in milliseconds, and once more when the pointer is released. Each message makes the editor copy the
 * whole page and send it back, which is too heavy to do sixty times a second on a slower laptop.
 */
const MOVE_MESSAGE_INTERVAL = 120;

const DEVICE_SUFFIX = { mobile: "m", tablet: "t", desktop: "d" };

/**
 * @typedef {{ pointerId: number, path: string, free: HTMLElement, suffix: string, startX: number, startY: number,
 *   x: number | null, y: number | null, freeX: number, freeY: number, started: boolean }} Drag
 */

const clamp = (/** @type {number} */ value) => Math.min(100, Math.max(0, value));
const round = (/** @type {number} */ value) => Math.round(value * 10) / 10;

/**
 * The outline over the page. The preview makes two: one with variant="hover" and one without.
 *
 *  - The selection box (no variant) outlines the selected component and carries its name tag, which drags a
 *    free-form item, and the action bar of a selected section.
 *  - The hover box (variant="hover") outlines the component under the pointer, whatever its depth and
 *    whether or not something else is selected. It carries the plus buttons for adding a section. It steps
 *    aside when the pointer is over the selected component itself, and while a free-form item is dragged.
 */
class PageBuilderOverlay extends HTMLElement {
  /** A free-form item is being dragged by the selection box. The hover box hides meanwhile. */
  static #dragging = false;

  static #template = document.createElement("template");
  static {
    this.#template.innerHTML = `
      <style>
        :host {
          position: fixed;
          pointer-events: none;
          z-index: 9999;
          top: 0;
          left: 0;
          display: none;
          box-sizing: border-box;
          overflow: visible;

          --overlay-border-width: 2.5px;
          --overlay-color: #007cf8;
          --overlay-height: 1.5rem;
          --label-top: calc(-1 * var(--overlay-height));
          --label-radius: .25rem .25rem 0 0;
        }

        :host([active]) {
          display: block;
        }

        .overlay__border {
          position: absolute;
          inset: 0;
          border: var(--overlay-border-width) solid var(--overlay-color);
          box-sizing: border-box;
          border-radius: 2px;
          overflow: visible;
        }

        .overlay__label {
          box-sizing: border-box;
          position: absolute;
          top: var(--label-top);
          left: calc(-1 * var(--overlay-border-width));
          background: var(--overlay-color);
          color: #fff;
          font-size: .75rem;
          height: var(--overlay-height);
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
          font-weight: 500;
          padding-inline: .5rem;
          white-space: nowrap;
          border-radius: var(--label-radius);
          display: flex;
          justify-content: center;
          align-items: center;
          gap: .5ch;
          line-height: 1;
        }

        /* The name tag is the handle for dragging a free-form item. The rest of the overlay lets clicks through. */
        :host([draggable-label]) .overlay__label {
          pointer-events: auto;
          cursor: grab;
          touch-action: none;
          user-select: none;
        }

        :host([dragging]) .overlay__label {
          cursor: grabbing;
        }

        /* ── Add section: a plus on the top and bottom edge of a section, a pill on hover ── */
        .add {
          position: absolute;
          left: 50%;
          z-index: 1;
          display: none;
          align-items: center;
          justify-content: center;
          box-sizing: border-box;
          height: 1.75rem;
          min-width: 1.75rem;
          padding: 0;
          border: 0;
          border-radius: 999px;
          background: var(--overlay-color);
          color: #fff;
          font: 500 .8125rem/1 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          white-space: nowrap;
          cursor: pointer;
          pointer-events: auto;
          transform: translate(-50%, -50%);
          transition: background-color .15s ease, padding .15s ease;
        }

        .add--top { top: var(--add-top, 0px); }
        .add--bottom { top: 100%; }

        .add svg {
          width: 1rem;
          height: 1rem;
          fill: none;
          stroke: currentColor;
          stroke-width: 2.2;
          stroke-linecap: round;
        }

        .add__text { display: none; }

        /* The button whose Add section is open stays a pill until the popover closes */
        .add:is(:hover, :focus-visible),
        :host([adding="above"]) .add--top,
        :host([adding="below"]) .add--bottom {
          padding-inline: .875rem;
          background: #3d3d3d;
          color: #e8e8e8;
        }

        .add:is(:hover, :focus-visible) svg,
        :host([adding="above"]) .add--top svg,
        :host([adding="below"]) .add--bottom svg { display: none; }
        .add:is(:hover, :focus-visible) .add__text,
        :host([adding="above"]) .add--top .add__text,
        :host([adding="below"]) .add--bottom .add__text { display: inline; }

        .add:focus-visible {
          outline: 2px solid #fff;
          outline-offset: 2px;
          box-shadow: 0 0 0 4px var(--overlay-color);
        }

        :host([show-add]) .add { display: flex; }

        /* ── Section actions under a selected section ── */
        .actions {
          position: absolute;
          left: 50%;
          top: var(--bar-top, calc(100% + .75rem));
          z-index: 1;
          display: none;
          gap: .25rem;
          padding: .25rem;
          background: #fff;
          border-radius: 999px;
          box-shadow: 0 2px 12px rgba(0, 0, 0, .18), 0 0 0 1px rgba(0, 0, 0, .06);
          pointer-events: auto;
          transform: translateX(-50%);
        }

        :host([show-actions]) .actions { display: flex; }

        .actions button {
          display: grid;
          place-items: center;
          width: 2rem;
          height: 2rem;
          padding: 0;
          border: 0;
          border-radius: 50%;
          background: transparent;
          color: #212121;
          cursor: pointer;
        }

        .actions button:hover { background: #eef0f3; }
        .actions button:focus-visible { outline: 2px solid var(--overlay-color); outline-offset: -2px; }
        .actions [data-action="delete"] { color: #d92d20; }
        .actions [data-action="delete"]:hover { background: #fdecea; }

        /* A saved section is one section: no copies and no delete, and no plus buttons (see #update) */
        :host([single]) .actions :is([data-action="duplicate"], [data-action="delete"]) { display: none; }

        .actions svg {
          width: 1.125rem;
          height: 1.125rem;
          fill: none;
          stroke: currentColor;
          stroke-width: 1.8;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        /* The toggle shows the action it will do: eye-off to hide, eye to show */
        :host([element-hidden]) .icon-hide,
        :host(:not([element-hidden])) .icon-show { display: none; }

        :host([mode="selected"]) :is(.overlay__label, .overlay__border) {
          --overlay-color: #005bd3;
        }

        /* The hover box can sit over, inside or around the selected one, so its line is thinner and lighter */
        :host([variant="hover"]) {
          --overlay-border-width: 1.5px;
          --overlay-color: #3b97f9;
        }
      </style>
      <div class="overlay__border">
        <div class="overlay__label">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20.71,4.04C21.1,3.65 21.1,3 20.71,2.63L18.37,0.29C18,-0.1 17.35,-0.1 16.96,0.29L15,2.25L18.75,6M0,17.25V21H3.75L14.81,9.94L11.06,6.19L0,17.25Z" />
          </svg>
          <span class="overlay__label-text"></span>
        </div>
      </div>
      <button type="button" class="add add--top" data-add="above" aria-label="Add section above">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        <span class="add__text">Add section</span>
      </button>
      <button type="button" class="add add--bottom" data-add="below" aria-label="Add section below">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        <span class="add__text">Add section</span>
      </button>
      <div class="actions" role="toolbar" aria-label="Section actions">
        <button type="button" data-action="duplicate" aria-label="Duplicate section" title="Duplicate">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" /></svg>
        </button>
        <button type="button" data-action="toggle-hidden" aria-label="Hide section" title="Hide">
          <svg class="icon-hide" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /><path d="M3 3l18 18" /></svg>
          <svg class="icon-show" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
        </button>
        <button type="button" data-action="delete" aria-label="Delete section" title="Delete">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" /></svg>
        </button>
      </div>
    `;
  }

  /** @type {AbortController | null} */
  #abortController = null;
  /** @type {string | null} */
  #hoveredPath = null;
  /** @type {string | null} */
  #selectedPath = null;
  /** The section Add section is open for. It keeps the box and its plus buttons up while the popover is open. @type {string | null} */
  #lockedPath = null;
  /** @type {HTMLSpanElement | null} */
  #labelText = null;
  /** @type {ResizeObserver | null} */
  #resizeObserver = null;
  /** @type {HTMLElement | null} */
  #label = null;
  /**
   * A drag of the name tag, or null. `x` and `y` are where the item was, as a percentage of the free space
   * in its container; `freeX` and `freeY` are that free space in px (container minus item). `free` is the
   * item being dragged and `suffix` is the device letter its position variables end with.
   * @type {Drag | null}
   */
  #drag = null;
  /** @type {{ x: number | null, y: number | null, start: boolean } | null} */
  #pendingMove = null;
  #frame = 0;
  #lastMessageAt = 0;

  /** This is the hover box, not the selection box. */
  get #isHover() {
    return this.getAttribute("variant") === "hover";
  }

  /**
   * The path this box outlines, or null for no box. The hover box never outlines what the selection box
   * already does. While Add section is open from one of its plus buttons it stays on its section.
   */
  #shownPath() {
    if (!this.#isHover) return this.#selectedPath;
    if (this.#lockedPath) return this.#lockedPath;
    if (PageBuilderOverlay.#dragging) return null;
    return this.#hoveredPath !== this.#selectedPath ? this.#hoveredPath : null;
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.appendChild(PageBuilderOverlay.#template.content.cloneNode(true));
    this.#labelText = /** @type {HTMLSpanElement} */ (root.querySelector(".overlay__label-text"));
    this.#label = /** @type {HTMLElement} */ (root.querySelector(".overlay__label"));
  }

  /** Which plus button last opened Add section, "above" or "below". */
  #lastAdd = "below";

  connectedCallback() {
    this.#abortController = new AbortController();
    const { signal } = this.#abortController;

    window.addEventListener("message", this.#onMessage, { signal });
    window.addEventListener("scroll", this.#reposition, { signal, passive: true });
    // The editor's Add section popover is anchored to a spot in this frame, so it closes when the page moves.
    window.addEventListener("scroll", () => window.parent.postMessage({ type: "preview-scroll" }, window.location.origin), { signal, passive: true });
    window.addEventListener("resize", this.#reposition, { signal, passive: true });

    if (this.#isHover) {
      // The selection box is dragging an item: this box hides until it is dropped
      document.addEventListener("pagebuilder-overlay-drag", this.#reposition, { signal });
      // The pointer left the page. The hover box has no other way to know: the editor only sends a hover when
      // the pointer lands on something. Add section keeps its section until it closes.
      document.documentElement.addEventListener("pointerleave", () => {
        if (this.#lockedPath !== null) return;
        this.#hoveredPath = null;
        this.#update();
      }, { signal });
    }

    // Add section and the section actions. Each press stays inside the overlay: it is not a click on the page.
    const root = /** @type {ShadowRoot} */ (this.shadowRoot);
    for (const button of root.querySelectorAll("[data-add]")) {
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        this.#addSection(/** @type {HTMLElement} */ (button));
      }, { signal });
    }
    for (const button of root.querySelectorAll("[data-action]")) {
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        this.#sectionAction(/** @type {HTMLElement} */ (button).dataset.action ?? "");
      }, { signal });
    }

    const label = this.#label;
    if (label) {
      label.addEventListener("pointerdown", this.#onLabelDown, { signal });
      label.addEventListener("pointermove", this.#onLabelMove, { signal });
      label.addEventListener("pointerup", this.#onLabelEnd, { signal });
      label.addEventListener("pointercancel", this.#onLabelEnd, { signal });
      // A press on the tag is not a click on the page: don't let it select, deselect or follow anything
      label.addEventListener("click", (event) => event.stopPropagation(), { signal });
      // No text selection while dragging
      label.addEventListener("selectstart", (event) => this.#drag && event.preventDefault(), { signal });
    }
  }

  disconnectedCallback() {
    this.#abortController?.abort();
    this.#abortController = null;
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = null;
  }

  #onMessage = (/** @type {MessageEvent} */ event) => {
    if (event.origin !== window.location.origin) return;

    if (event.data?.type === "preview-hover") {
      this.#hoveredPath = event.data.path ?? null;
      this.#update();
    }

    // The tree changed (a free-form item was dragged, a value was edited): the box may have moved.
    // Wait a frame so the page has rendered the new tree first.
    if (event.data?.type === "tree-update" && this.hasAttribute("active")) {
      requestAnimationFrame(this.#reposition);
    }

    // The page is one saved section: sections can't be added, copied or deleted
    if (event.data?.type === "preview-single") {
      this.toggleAttribute("single", Boolean(event.data.value));
      this.#update();
    }

    // The editor is view-only: nothing here may change the page
    if (event.data?.type === "preview-readonly") {
      this.toggleAttribute("readonly", Boolean(event.data.value));
      this.#update();
    }

    // Inspect is off, or the editor is view-only: no overlay at all
    if (event.data?.type === "preview-overlay") {
      this.toggleAttribute("overlay-off", !event.data.value);
      this.#update();
    }

    // Add section opened or closed in the editor. While it is open the section and the pressed plus stay as they are.
    // Only the hover box has the plus buttons.
    if (event.data?.type === "preview-adding" && this.#isHover) {
      const edge = event.data.edge;
      if (edge === "top" || edge === "bottom") {
        this.#lockedPath = this.#shownPath();
        this.setAttribute("adding", edge === "top" ? "above" : "below");
      } else {
        // Closed: the section stays shown until the pointer moves on, so focus has a button to return to
        if (this.#lockedPath) this.#hoveredPath = this.#lockedPath;
        this.#lockedPath = null;
        this.removeAttribute("adding");
      }
      this.#update();
    }

    if (event.data?.type === "preview-focus-add" && this.#isHover) {
      this.#focusAdd();
    }

    if (event.data?.type === "preview-select") {
      this.#selectedPath = event.data.path ?? null;
      this.#update();
    }
  };

  /** A section is a direct child of the page: its path is one number, "2". */
  #sectionIndex() {
    const path = this.#shownPath();
    return path !== null && /^\d+$/.test(path) ? Number(path) : null;
  }

  /**
   * Asks the editor to open Add section at this button. The rect is the button's place in this frame, so the
   * editor can anchor its popover to it.
   * @param {HTMLElement} button
   */
  #addSection(button) {
    const index = this.#sectionIndex();
    if (index === null || this.hasAttribute("readonly") || this.hasAttribute("single")) return;
    const below = button.dataset.add === "below";
    this.#lastAdd = button.dataset.add ?? "below";
    const { left, top, width, height } = button.getBoundingClientRect();
    window.parent.postMessage(
      { type: "preview-add-section", index: below ? index + 1 : index, edge: below ? "bottom" : "top", rect: { left, top, width, height } },
      window.location.origin
    );
  }

  /** The popover closed without adding anything: put focus back on the plus button that opened it. */
  #focusAdd() {
    const index = this.#sectionIndex();
    if (index === null) return;
    const button = /** @type {HTMLElement | null} */ (this.shadowRoot?.querySelector(`[data-add="${this.#lastAdd}"]`));
    button?.focus({ preventScroll: true });
  }

  /** @param {string} action duplicate, toggle-hidden or delete */
  #sectionAction(action) {
    const index = this.#sectionIndex();
    if (index === null || this.hasAttribute("readonly")) return;
    if (this.hasAttribute("single") && action !== "toggle-hidden") return;
    window.parent.postMessage({ type: "preview-action", action, path: String(index) }, window.location.origin);
  }

  /** The element a path points at, and the free-form element inside or around it, if it is one. */
  #targets(/** @type {string | null} */ path) {
    if (!path) return null;
    const el = /** @type {HTMLElement | null} */ (document.querySelector(`[data-component-path="${path}"]`));
    if (!el) return null;
    const free = /** @type {HTMLElement | null} */ (el.closest(FREEFORM_SELECTOR) ?? el.querySelector(FREEFORM_SELECTOR));
    return { el, free };
  }

  #device() {
    const width = window.innerWidth;
    if (width >= BREAKPOINTS.desktop) return "desktop";
    if (width >= BREAKPOINTS.tablet) return "tablet";
    return "mobile";
  }

  #onLabelDown = (/** @type {PointerEvent} */ event) => {
    if (event.button !== 0 || !event.isPrimary || this.#drag) return;
    if (!this.hasAttribute("draggable-label")) return;

    const path = this.#shownPath();
    const free = this.#targets(path)?.free;
    const container = /** @type {HTMLElement | null} */ (free?.offsetParent ?? null);
    if (!path || !free || !container) return;

    // The item's container: its positioned ancestor, which is what its percentages are measured against.
    // With none, the item is placed against the page itself.
    const page = container === document.body || container === document.documentElement;
    const box = free.getBoundingClientRect();
    const left = page ? -window.scrollX : container.getBoundingClientRect().left + container.clientLeft;
    const top = page ? -window.scrollY : container.getBoundingClientRect().top + container.clientTop;
    const width = page ? document.documentElement.clientWidth : container.clientWidth;
    const height = page ? document.documentElement.clientHeight : container.clientHeight;
    const freeX = width - free.offsetWidth;
    const freeY = height - free.offsetHeight;

    event.preventDefault();
    this.#label?.setPointerCapture(event.pointerId);

    this.#drag = {
      pointerId: event.pointerId,
      path,
      free,
      suffix: DEVICE_SUFFIX[this.#device()],
      startX: event.clientX,
      startY: event.clientY,
      // Where the item is now. An axis with no free space (it fills the container) can't move.
      x: freeX >= 1 ? clamp(((box.left - left) / freeX) * 100) : null,
      y: freeY >= 1 ? clamp(((box.top - top) / freeY) * 100) : null,
      freeX,
      freeY,
      started: false,
    };
  };

  #onLabelMove = (/** @type {PointerEvent} */ event) => {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.started) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      drag.started = true;
      this.setAttribute("dragging", "");
      PageBuilderOverlay.#dragging = true;
      document.dispatchEvent(new Event("pagebuilder-overlay-drag"));
      // The first move selects the item and opens its properties
      this.#send({ x: drag.x, y: drag.y, start: true });
    }

    this.#send({
      x: drag.x === null ? null : round(clamp(drag.x + (dx / drag.freeX) * 100)),
      y: drag.y === null ? null : round(clamp(drag.y + (dy / drag.freeY) * 100)),
      start: false,
    });
  };

  #onLabelEnd = (/** @type {PointerEvent} */ event) => {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (this.#frame) cancelAnimationFrame(this.#frame);
    this.#flush(true);
    this.#drag = null;
    this.removeAttribute("dragging");
    PageBuilderOverlay.#dragging = false;
    document.dispatchEvent(new Event("pagebuilder-overlay-drag"));
    if (this.#label?.hasPointerCapture(event.pointerId)) this.#label.releasePointerCapture(event.pointerId);
  };

  /** Once a frame while moving, the item follows the pointer. The first move of a drag goes straight away. */
  #send(/** @type {{ x: number | null, y: number | null, start: boolean }} */ move) {
    this.#pendingMove = move;
    if (move.start) {
      this.#flush();
    } else if (!this.#frame) {
      this.#frame = requestAnimationFrame(() => this.#flush());
    }
  }

  /**
   * Runs once a frame while moving. The item and this box follow the pointer here, straight away. The editor
   * hears about it at most every MOVE_MESSAGE_INTERVAL, and always at the start and the end.
   */
  #flush(final = false) {
    this.#frame = 0;
    const move = this.#pendingMove;
    const drag = this.#drag;
    if (!move || !drag) return;

    this.#moveItem(drag, move);

    const now = performance.now();
    if (!final && !move.start && now - this.#lastMessageAt < MOVE_MESSAGE_INTERVAL) return;
    this.#lastMessageAt = now;
    this.#pendingMove = null;
    window.parent.postMessage(
      { type: "preview-move", path: drag.path, device: this.#device(), ...move },
      window.location.origin
    );
  }

  /**
   * Moves the dragged item by setting the variables its position is read from. Only that one element changes,
   * so there is no render of the page. The editor's copy of the page catches up from the messages.
   * A CTA link keeps its own variable names; everything else shares the free-form ones.
   */
  #moveItem(/** @type {Drag} */ drag, /** @type {{ x: number | null, y: number | null }} */ move) {
    const [x, y] = drag.free.classList.contains("spn-ui-cta-link--free")
      ? ["--spn-ui-cta-link-fx-", "--spn-ui-cta-link-fy-"]
      : ["--spn-ui-freeform-x-", "--spn-ui-freeform-y-"];
    if (move.x !== null) drag.free.style.setProperty(`${x}${drag.suffix}`, `${move.x}%`);
    if (move.y !== null) drag.free.style.setProperty(`${y}${drag.suffix}`, `${move.y}%`);
    this.#update();
  }

  #update() {
    if (this.hasAttribute("overlay-off")) {
      this.removeAttribute("active");
      return;
    }

    const activePath = this.#shownPath();
    const mode = this.#isHover ? "hover" : "selected";

    if (!activePath) {
      this.removeAttribute("active");
      return;
    }

    const el = document.querySelector(`[data-component-path="${activePath}"]`);
    if (!el) {
      this.removeAttribute("active");
      return;
    }

    if (this.#resizeObserver) this.#resizeObserver.disconnect();
    this.#resizeObserver = new ResizeObserver(() => this.#reposition());
    this.#resizeObserver.observe(el);

    const rect = el.getBoundingClientRect();
    this.style.width = `${rect.width}px`;
    this.style.height = `${rect.height}px`;
    this.style.transform = `translate(${rect.left}px, ${rect.top}px)`;

    if (rect.top < 24) {
      this.style.setProperty("--label-top", "0");
      this.style.setProperty("--label-radius", "0 0 .25rem 0");
    } else {
      this.style.setProperty("--label-top", "calc(-1 * var(--overlay-height))");
      this.style.setProperty("--label-radius", ".25rem .25rem 0 0");
    }

    if (this.#labelText) {
      this.#labelText.textContent = (/** @type {HTMLElement} */ (el)).dataset.componentLabel ?? activePath;
    }

    // Add buttons and actions are for sections only, and only while the page can be edited
    const section = /^\d+$/.test(activePath);
    const editable = !this.hasAttribute("readonly");
    const hidden = /** @type {HTMLElement} */ (el).hasAttribute("data-component-hidden");
    // The plus buttons are on the hover box, so a hovered section has them whether or not another is selected.
    // The selected section has its action bar instead.
    this.toggleAttribute("show-add", section && editable && !this.hasAttribute("single") && mode === "hover");
    this.toggleAttribute("show-actions", section && editable && mode === "selected");
    this.toggleAttribute("element-hidden", hidden);

    const toggle = this.shadowRoot?.querySelector('[data-action="toggle-hidden"]');
    toggle?.setAttribute("aria-label", hidden ? "Show section" : "Hide section");
    toggle?.setAttribute("title", hidden ? "Show" : "Hide");

    // Keep both inside the window: the top plus drops in when the section starts above the screen, and the
    // action bar stays at the bottom of the window while the section's own bottom edge is off screen.
    this.style.setProperty("--add-top", `${Math.max(0, 16 - rect.top)}px`);
    this.style.setProperty(
      "--bar-top",
      `${Math.max(8, Math.min(rect.height + 12, window.innerHeight - rect.top - 56))}px`
    );

    // Only a free-form item can be moved, so only its tag is a handle
    this.toggleAttribute("draggable-label", Boolean(this.#targets(activePath)?.free));

    this.setAttribute("mode", mode);
    this.setAttribute("active", "");
  }

  #reposition = () => {
    this.#update();
  };
}

if (typeof customElements !== "undefined" && !customElements.get("pagebuilder-overlay")) {
  customElements.define("pagebuilder-overlay", PageBuilderOverlay);
}
