export {};

/**
 * @param {TemplateStringsArray} strings
 * @param {any[]} values
 * @returns {string}
 */
const html = (strings, ...values) => String.raw(strings, ...values);

/** How far an arrow moves the row, as a share of the visible width. */
const PAGE_FRACTION = 0.8;

const PREV_ICON = '<path d="M15 6l-6 6 6 6"/>';
const NEXT_ICON = '<path d="M9 6l6 6-6 6"/>';

// Registered so the edge fades can animate in and out. A browser that can't register them just switches.
for (const name of ["--spn-ui-category-nav-fade-start", "--spn-ui-category-nav-fade-end"]) {
  try {
    CSS.registerProperty({ name, syntax: "<length>", inherits: false, initialValue: "0px" });
  } catch {
    // Already registered (a second copy of this script), or not supported
  }
}

/**
 * spn-ui-category-nav-item
 *
 * One category in the row. The link itself is the light DOM child, so the page's own styles draw the chip. This
 * element is the scroll-snap target and the list item.
 */
class SpnUiCategoryNavItem extends HTMLElement {
  static #template = document.createElement("template");
  static {
    this.#template.innerHTML = html`
      <style>
        :host {
          display: flex;
          box-sizing: border-box;
          min-width: 0;
          scroll-snap-align: start;
        }

        :host([hidden]) { display: none; }
      </style>
      <slot></slot>
    `;
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.appendChild(SpnUiCategoryNavItem.#template.content.cloneNode(true));
  }

  connectedCallback() {
    if (!this.hasAttribute("role")) this.setAttribute("role", "listitem");
  }
}

/**
 * spn-ui-category-nav
 *
 * A row of category links that scrolls sideways with CSS scroll-snap, or a grid that wraps.
 *
 * Attributes:
 *   arrangement  {"row" | "grid"} - one scrolling line, or wrapped lines            (default: "row")
 *
 * The look (variant, shape, size) is drawn by the page's own CSS from the variant, shape and size attributes, on the
 * links in the light DOM. This element only does the scrolling.
 *
 * Arrows (row only):
 *   Mouse:  hidden until the pointer is over the row or a link has keyboard focus. The previous arrow shows only
 *           after scrolling, and the next arrow goes at the end. A click moves about 80% of the row.
 *   Touch:  a hint arrow at the start, which goes with the first scroll. The edge fades stay on whichever
 *           side has more.
 *
 * Methods: prev(), next()
 *
 * State, set on the element so CSS can use it: data-can-prev, data-can-next, data-scrolled.
 *
 * Slots: the default slot takes spn-ui-category-nav-item.
 */
class SpnUiCategoryNav extends HTMLElement {
  static #counter = 0;
  static #template = document.createElement("template");
  static {
    this.#template.innerHTML = html`
      <style>
        :host {
          display: block;
          position: relative;
          box-sizing: border-box;
        }

        :host([hidden]) { display: none; }

        .viewport {
          position: relative;
        }

        /* ── The row ── */
        .track {
          --spn-ui-category-nav-fade-start: 0px;
          --spn-ui-category-nav-fade-end: 0px;

          box-sizing: border-box;
          display: grid;
          grid-auto-flow: column;
          grid-auto-columns: max-content;
          gap: var(--spn-ui-category-nav-gap, .5rem);
          /* Room for a focus ring, which the scrolling box would otherwise clip */
          padding: 2px;
          overflow-x: auto;
          overflow-y: hidden;
          overscroll-behavior-x: contain;
          -webkit-overflow-scrolling: touch;
          scroll-behavior: smooth;
          scroll-snap-type: x mandatory;
          scroll-padding-inline: 2px;
          scrollbar-width: none;
          -webkit-mask-image: linear-gradient(
            to right,
            transparent,
            #000 var(--spn-ui-category-nav-fade-start),
            #000 calc(100% - var(--spn-ui-category-nav-fade-end)),
            transparent
          );
          mask-image: linear-gradient(
            to right,
            transparent,
            #000 var(--spn-ui-category-nav-fade-start),
            #000 calc(100% - var(--spn-ui-category-nav-fade-end)),
            transparent
          );
          transition:
            --spn-ui-category-nav-fade-start .2s ease,
            --spn-ui-category-nav-fade-end .2s ease;
        }

        .track::-webkit-scrollbar { display: none; }

        /* A side fades where there is more to scroll to */
        :host([data-can-prev]) .track { --spn-ui-category-nav-fade-start: var(--spn-ui-category-nav-fade-length, 3rem); }
        :host([data-can-next]) .track { --spn-ui-category-nav-fade-end: var(--spn-ui-category-nav-fade-length, 3rem); }

        /* ── The grid: no scrolling, no arrows, no fade ── */
        :host([arrangement="grid"]) .track {
          grid-auto-flow: row;
          grid-auto-columns: auto;
          overflow: visible;
          scroll-snap-type: none;
          -webkit-mask-image: none;
          mask-image: none;
        }

        /* Columns per screen size, the same breakpoints as the hero and the collection block. The page sets the
           three counts on this element. */
        :host([arrangement="grid"]) .track {
          grid-template-columns: repeat(var(--spn-ui-category-nav-columns-m, 2), minmax(0, 1fr));
        }

        @media (min-width: 668px) {
          :host([arrangement="grid"]) .track {
            gap: var(--spn-ui-category-nav-grid-gap, 1rem);
            grid-template-columns: repeat(var(--spn-ui-category-nav-columns-t, 3), minmax(0, 1fr));
          }
        }

        @media (min-width: 1025px) {
          :host([arrangement="grid"]) .track {
            grid-template-columns: repeat(var(--spn-ui-category-nav-columns-d, 5), minmax(0, 1fr));
          }
        }

        /* ── Arrows ── */
        .button {
          appearance: none;
          position: absolute;
          top: 50%;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: center;
          box-sizing: border-box;
          width: var(--spn-ui-category-nav-arrow-size, 2.5rem);
          height: var(--spn-ui-category-nav-arrow-size, 2.5rem);
          margin: 0;
          padding: 0;
          border: 1px solid var(--spn-ui-category-nav-arrow-border, #dedbd6);
          border-radius: 50%;
          background-color: var(--spn-ui-category-nav-arrow-bg, #fff);
          box-shadow: var(--spn-ui-category-nav-arrow-shadow, 0 1px 3px rgba(0, 0, 0, .12), 0 3px 10px rgba(0, 0, 0, .12));
          color: var(--spn-ui-category-nav-text, #111);
          cursor: pointer;
          transform: translateY(-50%);
          /* Hidden until a rule below reveals it. visibility, so a hidden arrow can't take focus. */
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          transition:
            opacity .15s ease,
            background-color .15s ease,
            visibility 0s linear .15s;
        }

        .button--prev { left: var(--spn-ui-category-nav-arrow-inset, .25rem); }
        .button--next { right: var(--spn-ui-category-nav-arrow-inset, .25rem); }

        .button svg {
          width: 1.25rem;
          height: 1.25rem;
          fill: none;
          stroke: currentColor;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
          pointer-events: none;
        }

        .button:hover { background-color: var(--spn-ui-category-nav-arrow-hover-bg, #f4f3f1); }

        /* A 2px ring in the ink color with a 2px white gap, so it shows on white, gray and image backgrounds */
        .button:focus-visible {
          outline: 2px solid var(--spn-ui-category-nav-focus, #111);
          outline-offset: 2px;
          box-shadow: 0 0 0 2px #fff;
        }

        /* Mouse: shown while the pointer is over the row or focus is inside it, and only where there is more */
        @media (hover: hover) and (pointer: fine) {
          :host([data-can-prev]:hover) .button--prev,
          :host([data-can-prev]:focus-within) .button--prev,
          :host([data-can-next]:hover) .button--next,
          :host([data-can-next]:focus-within) .button--next {
            opacity: 1;
            visibility: visible;
            pointer-events: auto;
            transition-delay: 0s;
          }
        }

        /* Touch: a hint at the start, gone once the row has been scrolled */
        @media not all and (hover: hover) and (pointer: fine) {
          :host([data-can-next]:not([data-scrolled])) .button--next {
            opacity: 1;
            visibility: visible;
            pointer-events: auto;
            transition-delay: 0s;
          }
        }

        :host([arrangement="grid"]) .button { display: none; }

        @media (prefers-reduced-motion: reduce) {
          .track { scroll-behavior: auto; transition: none; }
          .button { transition: none; }
        }

        @media (forced-colors: active) {
          .button {
            border-color: ButtonText;
            background-color: ButtonFace;
            color: ButtonText;
          }
        }
      </style>

      <button type="button" class="button button--prev" part="button button-prev" aria-label="Scroll categories back">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${PREV_ICON}</svg>
      </button>
      <div class="viewport" part="viewport">
        <div class="track" part="track" role="list"><slot></slot></div>
      </div>
      <button type="button" class="button button--next" part="button button-next" aria-label="Scroll categories forward">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${NEXT_ICON}</svg>
      </button>
    `;
  }

  static get observedAttributes() {
    return ["arrangement"];
  }

  /** @type {AbortController | null} */
  #abortController = null;
  /** @type {ResizeObserver | null} */
  #resizeObserver = null;
  /** @type {number} */
  #frame = 0;

  /** @type {HTMLElement} */
  #track;
  /** @type {HTMLButtonElement} */
  #prevButton;
  /** @type {HTMLButtonElement} */
  #nextButton;

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.appendChild(SpnUiCategoryNav.#template.content.cloneNode(true));

    this.#track = /** @type {HTMLElement} */ (root.querySelector(".track"));
    this.#prevButton = /** @type {HTMLButtonElement} */ (root.querySelector(".button--prev"));
    this.#nextButton = /** @type {HTMLButtonElement} */ (root.querySelector(".button--next"));

    const trackId = `spn-ui-category-nav-${SpnUiCategoryNav.#counter++}-track`;
    this.#track.id = trackId;
    this.#prevButton.setAttribute("aria-controls", trackId);
    this.#nextButton.setAttribute("aria-controls", trackId);
  }

  connectedCallback() {
    this.#abortController = new AbortController();
    const { signal } = this.#abortController;

    this.#prevButton.addEventListener("click", () => this.prev(), { signal });
    this.#nextButton.addEventListener("click", () => this.next(), { signal });
    this.#track.addEventListener("scroll", this.#onScroll, { signal, passive: true });

    this.shadowRoot?.querySelector("slot")?.addEventListener("slotchange", () => {
      this.#observeItems();
      this.#schedule();
    }, { signal });

    if (typeof ResizeObserver !== "undefined") {
      this.#resizeObserver = new ResizeObserver(() => this.#schedule());
      this.#observeItems();
    }
    this.#schedule();
  }

  disconnectedCallback() {
    this.#abortController?.abort();
    this.#abortController = null;
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = null;
    if (this.#frame) cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  /**
   * @param {string} name
   * @param {string | null} oldValue
   * @param {string | null} newValue
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || name !== "arrangement") return;
    this.removeAttribute("data-scrolled");
    this.#schedule();
  }

  // --- Public API ---

  /** Scroll back by about 80% of the row. */
  prev() {
    this.#page(-1);
  }

  /** Scroll forward by about 80% of the row. */
  next() {
    this.#page(1);
  }

  // --- Internals ---

  /** @returns {boolean} */
  get #grid() {
    return this.getAttribute("arrangement") === "grid";
  }

  /** @param {1 | -1} direction */
  #page(direction) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.#track.scrollBy({
      left: direction * this.#track.clientWidth * PAGE_FRACTION,
      behavior: reduced ? "auto" : "smooth",
    });
  }

  /** @returns {Element[]} */
  #items() {
    return Array.from(this.children).filter((el) => el.tagName.toLowerCase() === "spn-ui-category-nav-item");
  }

  #observeItems() {
    const observer = this.#resizeObserver;
    if (!observer) return;
    observer.disconnect();
    observer.observe(this.#track);
    for (const item of this.#items()) observer.observe(item);
  }

  /** At most one update per frame, however many scrolls and resizes come in. */
  #schedule() {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#update();
    });
  }

  #onScroll = () => {
    if (!this.#grid && Math.abs(this.#track.scrollLeft) > 1) this.setAttribute("data-scrolled", "");
    this.#schedule();
  };

  #update() {
    if (this.#grid) {
      this.removeAttribute("data-can-prev");
      this.removeAttribute("data-can-next");
      return;
    }
    const track = this.#track;
    const position = Math.abs(track.scrollLeft);
    const end = track.scrollWidth - track.clientWidth;
    this.toggleAttribute("data-can-prev", position > 1);
    this.toggleAttribute("data-can-next", position < end - 1);
  }
}

if (!customElements.get("spn-ui-category-nav-item")) {
  customElements.define("spn-ui-category-nav-item", SpnUiCategoryNavItem);
}

if (!customElements.get("spn-ui-category-nav")) {
  customElements.define("spn-ui-category-nav", SpnUiCategoryNav);
}
