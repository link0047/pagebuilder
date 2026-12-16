export {};

import "./wcag-ui-dot-indicator.js";
import "./wcag-ui-carousel-item.js";

/**
 * @param {TemplateStringsArray} strings
 * @param {any[]} values
 * @returns {string}
 */
const html = (strings, ...values) => String.raw(strings, ...values);

/**
 * @typedef {"dots" | "pill" | "fraction"} PaginationVariant
 * @typedef {"top" | "bottom"} PaginationVertical
 * @typedef {"start" | "center" | "end"} PaginationHorizontal
 * @typedef {"inline" | "overlay" | "grouped"} ControlsMode
 * @typedef {"top" | "center" | "bottom"} ControlsVertical
 *
 * @typedef {Object} PaginationPlacement
 * @property {PaginationVertical} [vertical]
 * @property {PaginationHorizontal} [horizontal]
 * @property {boolean} [overlay]
 *
 * @typedef {Object} PaginationOptions
 * @property {PaginationVariant} [variant]
 * @property {boolean} [dynamicDots]
 * @property {PaginationPlacement} [placement]
 *
 * @typedef {Object} ControlsOptions
 * @property {ControlsMode} [mode]
 * @property {ControlsVertical} [vertical]
 * @property {string} [inset]
 * @property {boolean} [persistent]
 * @property {boolean} [hoverReveal]
 * @property {PaginationPlacement} [placement]
 *
 * @typedef {Object} AutoplayOptions
 * @property {number} [delay=5000] Milliseconds each slide stays before advancing.
 * @property {boolean} [pauseOnHover=true] Pause while a mouse or pen hovers the carousel.
 * @property {boolean} [pauseOnFocus=true] Pause while focus is inside the carousel.
 * @property {boolean} [stopOnInteraction=true] Stop for good when the user clicks an arrow or swipes.
 * @property {boolean} [stopOnLastSlide=false] Stop on the last slide instead of rewinding. Ignored with loop.
 * @property {boolean} [reverse=false] Advance backwards.
 * @property {boolean} [button=true] Show the pause/play button.
 *
 * @typedef {Object} BreakpointConfig
 * @property {number} [slidesPerView]
 * @property {number} [slidesPerGroup]
 * @property {string} [gap]
 * @property {"start" | "center"} [slideAlign]
 * @property {ControlsOptions | false} [controls]
 * @property {PaginationOptions | false} [pagination]
 */

const PREV_ICON_STD =
  '<path d="M6.5,22.7c.2.5.6.8,1.1.8.8,0,1.3-.6,1.3-1.3s-.2-.9-.3-1.2l-3.5-9,3.5-9c.1-.3.3-.8.3-1.2,0-.7-.5-1.3-1.3-1.3,0,0,0,0,0,0-.5,0-.9.3-1.1.8l-3.5,8.8c-.2.6-.5,1.3-.5,1.9s.3,1.3.5,1.9l3.5,8.8h0Z"/>';
const NEXT_ICON_STD =
  '<path d="M5,22.7c-.2.5-.6.8-1.1.8-.8,0-1.3-.6-1.3-1.3s.2-.9.3-1.2l3.5-9L2.9,3c-.1-.3-.3-.8-.3-1.2,0-.7.5-1.3,1.3-1.3,0,0,0,0,0,0,.5,0,.9.3,1.1.8l3.5,8.8c.2.6.5,1.3.5,1.9s-.3,1.3-.5,1.9l-3.5,8.8h0Z"/>';
const PREV_ICON_GROUPED =
  '<path d="M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z"/>';
const NEXT_ICON_GROUPED =
  '<path d="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z"/>';

/**
 * wcag-ui-carousel
 *
 * Attributes:
 *   label             {string}  - aria-label for the carousel region (required for a11y)
 *   slides-per-view   {number}  - visible slides                              (default: 2)
 *   slides-per-group  {number}  - slides advanced per prev/next               (default: 1)
 *   gap               {string}  - CSS gap between slides                       (default: "1rem")
 *   starting-index    {number}  - 1-based slide to start on                   (default: 1)
 *   breakpoints       {string}  - JSON: { "768": { slidesPerView: 3 } }. Each entry may set slidesPerView,
 *                                 slidesPerGroup, gap, slideAlign, controls and pagination (false or an options
 *                                 object). A key an entry leaves out falls back to the element's own attribute.
 *   pagination        {string}  - "false" | JSON PaginationOptions            (default: on)
 *   controls          {string}  - "false" | JSON ControlsOptions              (default: on)
 *   equal-height          {string} - "" | "auto" | "uniform" | <CSS length>
 *   equal-height-samples  {number} - leading slides to measure for "uniform"
 *   loop              {boolean} - endless loop using cloned slides (needs more slides than slides-per-view)
 *   slide-align       {string}  - "start" | "center"                         (default: "start")
 *                                 "center" rests the current slide in the middle so the neighbours peek in on
 *                                 both sides (try slides-per-view="1.15"). The first and last slides stay flush
 *                                 with the ends. Meant for one slide (or a bit more) per view. Works with loop.
 *   button-shape      {string}  - "default" | "circle" | "squared" | "squared-rounded"
 *                                 Shape of the arrow and pause/play buttons. "default" is a tall rectangle
 *                                 with a slight radius, except in grouped mode, where it is a circle.
 *   chevron           {string}  - "standard" | "material"   (default: standard, material in grouped mode)
 *                                 Which arrow icon the buttons use: the tall slim one or the compact bold one.
 *                                 Icons slotted in prev-icon / next-icon always win.
 *
 * CSS custom properties (set on the carousel; they override button-shape):
 *   --wcag-ui-carousel-button-width, --wcag-ui-carousel-button-height, --wcag-ui-carousel-button-radius
 *
 * Slots:
 *   prev-icon / next-icon  - custom arrow icon markup (falls back to defaults)
 *
 * Methods: prev(), next(), goTo(index, behavior?)
 */
class WCAGUICarousel extends HTMLElement {
  static #counter = 0;
  static #template = document.createElement("template");
  static {
    this.#template.innerHTML = html`
      <style>
        :host {
          display: flex;
          flex-direction: column;
          position: relative;
          box-sizing: border-box;
          user-select: none;
          -webkit-user-drag: none;

          /* Button shape: "default" is a tall rectangle; the button-shape attribute swaps these below */
          --wcag-ui-carousel-button-width: 1.5rem;
          --wcag-ui-carousel-button-height: 3.75rem;
          --wcag-ui-carousel-button-radius: .25rem;
          --wcag-ui-carousel-controls-gap: .25rem;
          --wcag-ui-carousel-controls-inset: var(--wcag-ui-carousel-controls-gap);
          --wcag-ui-carousel-slides-per-view: 2;
          --wcag-ui-carousel-space-between: 1rem;
          --wcag-ui-carousel-button-bg-hover: rgba(0, 0, 0, 0.15);
          --wcag-ui-carousel-button-color: #212121;
          --wcag-ui-carousel-dot-color: var(--wcag-ui-carousel-button-color);
          --wcag-ui-carousel-transition-duration: .2s;
          --wcag-ui-carousel-z: 999;
        }

        :host([data-button-shape="circle"]) {
          --wcag-ui-carousel-button-width: 2rem;
          --wcag-ui-carousel-button-height: 2rem;
          --wcag-ui-carousel-button-radius: 50%;
        }

        :host([data-button-shape="squared"]) {
          --wcag-ui-carousel-button-width: 2rem;
          --wcag-ui-carousel-button-height: 2rem;
          --wcag-ui-carousel-button-radius: 0;
        }

        :host([data-button-shape="squared-rounded"]) {
          --wcag-ui-carousel-button-width: 2rem;
          --wcag-ui-carousel-button-height: 2rem;
          --wcag-ui-carousel-button-radius: .375rem;
        }

        .status {
          position: absolute;
          width: 1px; height: 1px;
          padding: 0; margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border-width: 0;
        }

        .viewport {
          position: relative;
          anchor-name: --wcag-ui-carousel-track;
          order: 2;
        }

        :host([data-controls-mode="inline"]) .viewport {
          padding-inline: calc(
            var(--wcag-ui-carousel-button-width) + var(--wcag-ui-carousel-controls-gap)
          );
        }

        .track {
          box-sizing: border-box;
          display: grid;
          align-items: start;
          grid-auto-flow: column;
          grid-auto-columns: calc(
            (100% - (var(--wcag-ui-carousel-slides-per-view) - 1) * var(--wcag-ui-carousel-space-between))
            / var(--wcag-ui-carousel-slides-per-view)
          );
          grid-template-rows: repeat(1, max-content);
          column-gap: var(--wcag-ui-carousel-space-between);
          row-gap: 0;
          overflow-x: auto;
          overflow-y: hidden;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-x: none;
          scroll-behavior: smooth;
          scroll-snap-type: x mandatory;
          scrollbar-width: none;
        }

        .track::-webkit-scrollbar { display: none; }

        .button,
        .autoplay-button {
          appearance: none;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid transparent;
          border-radius: var(--wcag-ui-carousel-button-radius);
          background-color: transparent;
          color: var(--wcag-ui-carousel-button-color);
          width: var(--wcag-ui-carousel-button-width);
          height: var(--wcag-ui-carousel-button-height);
          cursor: pointer;
          transition:
            border-color var(--wcag-ui-carousel-transition-duration) ease-in-out,
            background-color var(--wcag-ui-carousel-transition-duration) ease-in-out,
            opacity var(--wcag-ui-carousel-transition-duration) ease-in-out;
        }

        .button svg,
        .autoplay-button svg { pointer-events: none; }

        /* Track-relative arrows (inline + overlay). */
        :host([data-controls-mode="inline"]) .button,
        :host([data-controls-mode="overlay"]) .button {
          position: absolute;
          top: 50%;
          z-index: var(--wcag-ui-carousel-z);
          transform: translateY(-50%);

          @supports (top: anchor(--name center)) {
            position-anchor: --wcag-ui-carousel-track;
            top: anchor(--wcag-ui-carousel-track center, 50%);
          }
        }

        :host([data-controls-mode="inline"]) .button--prev { left: 0; }
        :host([data-controls-mode="inline"]) .button--next { right: 0; }
        :host([data-controls-mode="overlay"]) .button--prev {
          left: var(--wcag-ui-carousel-controls-inset);
        }
        :host([data-controls-mode="overlay"]) .button--next {
          right: var(--wcag-ui-carousel-controls-inset);
        }

        :host([data-controls-mode="overlay"][data-controls-vertical="top"]) .button {
          top: var(--wcag-ui-carousel-controls-inset);
          transform: none;
        }
        :host([data-controls-mode="overlay"][data-controls-vertical="bottom"]) .button {
          top: auto;
          bottom: var(--wcag-ui-carousel-controls-inset);
          transform: none;
        }

        /* hoverReveal */
        :host([data-controls-hover-reveal][data-controls-mode="inline"]) .button,
        :host([data-controls-hover-reveal][data-controls-mode="overlay"]) .button {
          opacity: 0;
          pointer-events: none;
        }
        :host([data-controls-hover-reveal][data-controls-mode="inline"]:hover) .button,
        :host([data-controls-hover-reveal][data-controls-mode="overlay"]:hover) .button {
          opacity: 1;
          pointer-events: auto;
        }

        .button:not(:disabled):hover,
        .autoplay-button:hover {
          background-color: var(--wcag-ui-carousel-button-bg-hover);
        }

        /* persistent off (default): remove disabled arrows */
        :host(:not([data-controls-persistent])) .button:disabled {
          display: none;
        }
        /* persistent on: keep dimmed + inert */
        :host([data-controls-persistent]) .button:disabled {
          opacity: 0.35;
          cursor: default;
          pointer-events: none;
        }
        :host([data-controls-hover-reveal][data-controls-persistent]) .button:disabled {
          opacity: 0;
        }
        :host([data-controls-hover-reveal][data-controls-persistent]:hover) .button:disabled {
          opacity: 0.35;
        }

        /* Controls row */
        .controls {
          display: flex;
          align-items: center;
          gap: var(--wcag-ui-carousel-controls-gap);
          width: 100%;
          box-sizing: border-box;
          padding-block: 0.5rem;
        }

        :host([data-pagination-horizontal="start"]) .controls { justify-content: flex-start; }
        :host([data-pagination-horizontal="center"]) .controls { justify-content: center; }
        :host([data-pagination-horizontal="end"]) .controls { justify-content: flex-end; }

        :host([data-pagination-vertical="top"]) .controls { order: 1; }
        :host([data-pagination-vertical="bottom"]) .controls { order: 3; }

        /* Grouped arrows: static in the row, always visible */
        :host([data-controls-mode="grouped"]) .controls .button {
          position: static;
          transform: none;
          opacity: 1;
          pointer-events: auto;
          height: var(--wcag-ui-carousel-button-height);
        }

        /* The rule above ties in specificity with the persistent ":disabled" rule and comes later,
           so without this the grouped arrows at the first or last slide never looked disabled. */
        :host([data-controls-mode="grouped"]) .controls .button:disabled {
          opacity: 0.35;
          cursor: default;
          pointer-events: none;
        }

        /* Overlay pagination */
        :host([data-pagination-overlay]) .controls {
          position: absolute;
          width: auto;
          z-index: var(--wcag-ui-carousel-z);
          left: 50%;
          transform: translateX(-50%);
        }
        :host([data-pagination-overlay][data-pagination-horizontal="start"]) .controls {
          left: var(--wcag-ui-carousel-controls-gap);
          transform: none;
        }
        :host([data-pagination-overlay][data-pagination-horizontal="end"]) .controls {
          left: auto;
          right: var(--wcag-ui-carousel-controls-gap);
          transform: none;
        }
        :host([data-pagination-overlay][data-pagination-vertical="top"]) .controls {
          top: var(--wcag-ui-carousel-controls-gap);
          bottom: auto;
        }
        :host([data-pagination-overlay][data-pagination-vertical="bottom"]) .controls {
          bottom: var(--wcag-ui-carousel-controls-gap);
          top: auto;
        }

        .fraction {
          font: inherit;
          color: var(--wcag-ui-carousel-button-color);
        }

        .dots { display: flex; }

        /* Dots take their colour from --wcag-ui-carousel-dot-color (which follows the
           arrow colour by default), so a theme only has to change one variable. This is
           set on the element itself so it wins over the indicator's own :host defaults.
           Use the variable itself, not currentColor: the indicator transitions "fill" when
           the active dot changes, and Chrome cannot interpolate currentColor inside
           color-mix(), so the dots faded to transparent and snapped back (a flash). */
        .dots wcag-ui-dot-indicator {
          --wcag-ui-dot-fill: color-mix(in srgb, var(--wcag-ui-carousel-dot-color) 30%, transparent);
          --wcag-ui-dot-fill-active: var(--wcag-ui-carousel-dot-color);
        }

        :host([data-controls-mode="grouped"]) .track-arrows { display: none; }
        .controls[hidden] { display: none; }

        @media (prefers-reduced-motion: reduce) {
          .track { scroll-behavior: auto; }
          .button,
          .autoplay-button { transition: none; }
        }
      </style>

      <div class="status" role="status" aria-live="polite" aria-atomic="true"></div>

      <div class="track-arrows">
        <button type="button" class="button button--prev" part="button button-prev" aria-label="Previous slide">
          <slot name="prev-icon"><svg class="icon-prev" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 24" aria-hidden="true" focusable="false" width="12" height="24" fill="currentColor">${PREV_ICON_STD}</svg></slot>
        </button>
        <button type="button" class="button button--next" part="button button-next" aria-label="Next slide">
          <slot name="next-icon"><svg class="icon-next" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 24" aria-hidden="true" focusable="false" width="12" height="24" fill="currentColor">${NEXT_ICON_STD}</svg></slot>
        </button>
      </div>

      <div class="viewport" part="viewport">
        <div class="track" part="track">
          <slot></slot>
        </div>
      </div>

      <div class="controls" part="controls" hidden></div>
    `;
  }

  static get observedAttributes() {
    return [
      "label",
      "slides-per-view",
      "slides-per-group",
      "gap",
      "starting-index",
      "breakpoints",
      "pagination",
      "controls",
      "equal-height",
      "equal-height-samples",
      "loop",
      "autoplay",
      "button-shape",
      "chevron",
      "slide-align",
    ];
  }

  /** @type {AbortController | null} */
  #abortController = null;
  /** @type {IntersectionObserver | null} */
  #intersectionObserver = null;
  /** @type {ResizeObserver | null} */
  #resizeObserver = null;
  /** @type {Array<{ mql: MediaQueryList, config: BreakpointConfig }>} */
  #mediaQueries = [];

  /** @type {string} */
  #carouselId = "";
  /** @type {string} */
  #trackId = "";

  /** @type {HTMLElement | null} */
  #track = null;
  /** @type {HTMLElement | null} */
  #status = null;
  /** @type {HTMLElement | null} */
  #viewport = null;
  /** @type {HTMLElement | null} */
  #trackArrows = null;
  /** @type {HTMLButtonElement | null} */
  #prevButton = null;
  /** @type {HTMLButtonElement | null} */
  #nextButton = null;
  /** @type {HTMLElement | null} */
  #controlsRow = null;
  /** @type {HTMLButtonElement | null} */
  #groupedPrev = null;
  /** @type {HTMLButtonElement | null} */
  #groupedNext = null;
  /** @type {HTMLElement | null} */
  #dotIndicator = null;
  /** @type {HTMLElement | null} */
  #fraction = null;

  /** @type {string} */
  #equalHeight = "";
  /** @type {number} */
  #equalHeightSamples = NaN;
  /** @type {number} */
  #equalHeightRaf = 0;
  /** @type {Set<HTMLImageElement>} */
  #equalHeightImages = new Set();
  /** @type {number} */
  #lastWidth = NaN;

  /** @type {number} */
  #slidesPerView = 2;
  /** @type {number} */
  #slidesPerGroup = 1;
  /** @type {string} */
  #gap = "1rem";
  /** @type {number} */
  #defaultSlidesPerView = 2;
  /** @type {number} */
  #defaultSlidesPerGroup = 1;
  /** @type {string} */
  #defaultGap = "1rem";

  /** @type {number} */
  #currentSlide = 1;
  /** @type {number} */
  #totalSlides = 0;

  /** @type {PaginationOptions | null} */
  #pagination = {};
  /** @type {ControlsOptions | null} */
  #controls = {};
  /** @type {boolean} */
  #supportsScrollEnd = typeof window !== "undefined" && "onscrollend" in window;
  /** @type {number} */
  #scrollEndTimer = 0;
  /**
   * The intended position of an in-flight programmatic scroll (prev/next/goTo), or
   * null when none. Lets the settle handler tell our own scroll from a user swipe,
   * and re-issue if the smooth scroll settled short under rapid clicks. In loop mode
   * this is a "virtual" position: 1..total are the real slides, 0 and below / total + 1
   * and above address the clones.
   * @type {number | null}
   */
  #programmaticTarget = null;
  /** @type {number} */
  #programmaticClearTimer = 0;

  /** Autoplay settings, or null when autoplay is off. @type {AutoplayOptions | null} */
  #autoplay = null;
  /** False once the user pauses or interaction stops autoplay; play() sets it back. */
  #autoplayWanted = true;
  /** @type {number} */
  #autoplayTimer = 0;
  /** Temporary pauses. They clear themselves and never change #autoplayWanted. */
  #autoplayHover = false;
  #autoplayFocus = false;
  #autoplayOffscreen = false;
  /** @type {IntersectionObserver | null} */
  #autoplayObserver = null;
  /** @type {HTMLButtonElement | null} */
  #autoplayButton = null;

  /** @type {boolean} */
  #loopWanted = false;
  /** Where the current slide rests in the track: its start edge, or the middle. @type {"start" | "center"} */
  #slideAlign = "start";
  /** Clones added at EACH end of the track (0 when not looping). @type {number} */
  #cloneCount = 0;
  /** The real slides the current clones were made from. @type {HTMLElement[]} */
  #clonedFrom = [];
  /** The real slides last indexed, to ignore slotchange caused by our own clones. @type {HTMLElement[]} */
  #knownItems = [];

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.appendChild(WCAGUICarousel.#template.content.cloneNode(true));

    const uid = WCAGUICarousel.#counter++;
    this.#carouselId = `wcag-ui-carousel-${uid}`;
    this.#trackId = `${this.#carouselId}-track`;

    this.#track = root.querySelector(".track");
    this.#status = root.querySelector(".status");
    this.#viewport = root.querySelector(".viewport");
    this.#trackArrows = root.querySelector(".track-arrows");
    this.#prevButton = root.querySelector(".button--prev");
    this.#nextButton = root.querySelector(".button--next");
    this.#controlsRow = root.querySelector(".controls");
  }

  connectedCallback() {
    this.id ||= this.#carouselId;
    this.setAttribute("role", "region");
    this.setAttribute("aria-roledescription", "carousel");
    if (this.hasAttribute("label")) {
      this.setAttribute("aria-label", this.getAttribute("label") ?? "");
    }

    if (this.#track) this.#track.id = this.#trackId;
    this.#prevButton?.setAttribute("aria-controls", this.#trackId);
    this.#nextButton?.setAttribute("aria-controls", this.#trackId);

    this.#abortController = new AbortController();
    const { signal } = this.#abortController;

    this.#prevButton?.addEventListener("click", () => { this.#userInteracted(); this.prev(); }, { signal });
    this.#nextButton?.addEventListener("click", () => { this.#userInteracted(); this.next(); }, { signal });

    if (this.#supportsScrollEnd) {
      this.#track?.addEventListener("scrollend", this.#onScrollSettled, { signal });
    } else {
      this.#track?.addEventListener("scroll", this.#onScrollDebounced, { signal, passive: true });
    }

    this.#parsePagination(this.getAttribute("pagination"));
    this.#parseControls(this.getAttribute("controls"));
    this.#applyButtonShape();
    this.#applySlideAlign(this.getAttribute("slide-align"));
    this.#equalHeight =this.#resolveEqualHeightMode(this.getAttribute("equal-height"));
    this.#equalHeightSamples = this.#resolveEqualHeightSamples(
      this.getAttribute("equal-height-samples")
    );
    this.#loopWanted = this.#parseLoop(this.getAttribute("loop"));
    this.#autoplay = this.#parseAutoplay(this.getAttribute("autoplay"));
    this.#setupAutoplay(signal);

    customElements.whenDefined("wcag-ui-carousel-item").then(() => {
      this.#indexSlides();
      this.#knownItems = this.#slideItems();
      this.#setupIntersectionObserver();
      this.#setupResizeObserver();
      this.#setupBreakpoints();
      this.#applyTrackCSSVars();
      this.#syncLoop();
      this.#applyPlacementAttributes();
      this.#renderControlsRow();
      this.#applyEqualHeight();
      this.#scheduleAutoplay();

      const startingIndex = parseInt(this.getAttribute("starting-index") ?? "1", 10);
      if (!isNaN(startingIndex) && startingIndex > 1) {
        requestAnimationFrame(() => this.goTo(startingIndex, "instant"));
      } else {
        this.#updateButtonStates();
        this.#updateStatus();
      }
    });

    const slot = this.shadowRoot?.querySelector("slot:not([name])");
    slot?.addEventListener("slotchange", this.#onSlotChange, { signal });
  }

  disconnectedCallback() {
    this.#abortController?.abort();
    this.#abortController = null;
    this.#intersectionObserver?.disconnect();
    this.#intersectionObserver = null;
    this.#clearAutoplayTimer();
    this.#autoplayObserver?.disconnect();
    this.#autoplayObserver = null;
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = null;
    this.#clearEqualHeightImages();
    if (this.#equalHeightRaf) cancelAnimationFrame(this.#equalHeightRaf);
    if (this.#scrollEndTimer) clearTimeout(this.#scrollEndTimer);
    if (this.#programmaticClearTimer) clearTimeout(this.#programmaticClearTimer);
    for (const clone of this.querySelectorAll(":scope > [data-wcag-ui-carousel-clone]")) clone.remove();
    this.#cloneCount = 0;
    this.#clonedFrom = [];
    this.#knownItems = [];
    this.#programmaticTarget = null;
    this.#mediaQueries = [];
  }

  /**
   * @param {string} name
   * @param {string | null} oldValue
   * @param {string | null} newValue
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    switch (name) {
      case "label":
        if (newValue !== null) this.setAttribute("aria-label", newValue);
        else this.removeAttribute("aria-label");
        break;
      case "slides-per-view": {
        const n = parseFloat(newValue ?? "2");
        this.#defaultSlidesPerView = isNaN(n) ? 2 : n;
        if (!this.#activeBreakpointConfig()) {
          this.#slidesPerView = this.#defaultSlidesPerView;
          this.#applyTrackCSSVars();
          this.#syncLoop();
          this.#updateButtonStates();
          this.#renderControlsRow();
          this.#scheduleEqualHeight();
        }
        break;
      }
      case "slides-per-group": {
        const n = parseInt(newValue ?? "1", 10);
        this.#defaultSlidesPerGroup = isNaN(n) ? 1 : n;
        if (!this.#activeBreakpointConfig()) {
          this.#slidesPerGroup = this.#defaultSlidesPerGroup;
          this.#syncLoop();
          this.#renderControlsRow();
        }
        break;
      }
      case "gap":
        this.#defaultGap = newValue ?? "1rem";
        if (!this.#activeBreakpointConfig()) {
          this.#gap = this.#defaultGap;
          this.#applyTrackCSSVars();
        }
        break;
      case "breakpoints":
        this.#teardownBreakpoints();
        if (this.#abortController) this.#setupBreakpoints();
        break;
      case "pagination":
        if (this.#breakpointSets("pagination")) break;
        this.#parsePagination(newValue);
        this.#applyPlacementAttributes();
        this.#renderControlsRow();
        break;
      case "controls":
        if (this.#breakpointSets("controls")) break;
        this.#parseControls(newValue);
        this.#applyButtonShape();
        this.#applyPlacementAttributes();
        this.#renderControlsRow();
        break;
      case "loop":
        this.#loopWanted = this.#parseLoop(newValue);
        this.#syncLoop();
        this.#renderControlsRow();
        break;
      case "autoplay":
        this.#autoplay = this.#parseAutoplay(newValue);
        this.#autoplayWanted = !this.#prefersReducedMotion();
        this.#renderControlsRow();
        this.#updateAutoplayLive();
        this.#scheduleAutoplay();
        break;
      case "button-shape":
        this.#applyButtonShape();
        break;
      case "slide-align":
        if (this.#breakpointSets("slideAlign")) break;
        this.#applySlideAlign(newValue);
        break;
      case "chevron":
        this.#applyDefaultIcons();
        this.#renderControlsRow();
        break;
      case "equal-height":
        this.#equalHeight = this.#resolveEqualHeightMode(newValue);
        this.#applyEqualHeight();
        break;
      case "equal-height-samples":
        this.#equalHeightSamples = this.#resolveEqualHeightSamples(newValue);
        this.#applyEqualHeight();
        break;
    }
  }

  // --- Public API ---

  /** Move to the previous slide group. */
  prev() {
    if (this.#looping) { this.#stepLoop(-1); return; }
    if (this.#isAtStart) return;
    this.#currentSlide = this.#previousSlide();
    this.#scrollToSlide(this.#currentSlide);
    this.#afterNavigate();
  }

  /** Move to the next slide group. */
  next() {
    if (this.#looping) { this.#stepLoop(1); return; }
    if (this.#isAtEnd) return;
    this.#currentSlide = Math.min(this.#maxSlideIndex, this.#currentSlide + this.#slidesPerGroup);
    this.#scrollToSlide(this.#currentSlide);
    this.#afterNavigate();
  }

  /**
   * Jump to a specific 1-based slide index.
   * @param {number} index
   * @param {"smooth" | "instant"} [behavior="smooth"]
   */
  goTo(index, behavior = "smooth") {
    if (this.#looping) {
      if (index < 1 || index > this.#totalSlides) return;
      this.#flushWrap();
      this.#currentSlide = index;
      this.#scrollToSlide(index, behavior);
      this.#afterNavigate();
      return;
    }
    if (index < 1 || index > this.#maxSlideIndex) return;
    this.#currentSlide = index;
    this.#scrollToSlide(index, behavior);
    this.#afterNavigate();
  }

  /** Start (or resume) autoplay. Does nothing when the `autoplay` attribute is off. */
  play() {
    if (!this.#autoplay) return;
    this.#setAutoplayWanted(true);
  }

  /** Stop autoplay until play() or the play button. */
  pause() {
    if (!this.#autoplay) return;
    this.#setAutoplayWanted(false);
  }

  /** True when autoplay is on and the user has not stopped it. Hover and focus pauses do not count. @returns {boolean} */
  get playing() { return this.#autoplay !== null && this.#autoplayWanted; }

  /** @returns {number} */
  get currentSlide() { return this.#currentSlide; }
  /** @returns {number} */
  get totalSlides() { return this.#totalSlides; }

  // --- Derived ---

  /** @returns {boolean} */
  get #isAtStart() { return !this.#looping && this.#currentSlide <= 1; }
  /** @returns {boolean} */
  get #isAtEnd() { return !this.#looping && this.#currentSlide >= this.#maxSlideIndex; }
  /** True while the track holds clones (loop on and enough slides). @returns {boolean} */
  get #looping() { return this.#cloneCount > 0; }
  /** @returns {number} */
  get #maxSlideIndex() {
    // Centred slides can each be the current one, even the last (it just rests flush with the end)
    if (this.#slideAlign === "center") return Math.max(1, this.#totalSlides);
    return Math.max(1, Math.floor(this.#totalSlides - this.#slidesPerView + 1));
  }
  /** @returns {number} */
  get #totalPages() {
    if (this.#looping) return Math.max(0, Math.ceil(this.#totalSlides / this.#slidesPerGroup));
    // Count from the last slide that can start a view (#maxSlideIndex floors a
    // fractional slides-per-view), so a peeking view doesn't add an unreachable page.
    if (this.#totalSlides === 0) return 0;
    return Math.ceil((this.#maxSlideIndex - 1) / this.#slidesPerGroup) + 1;
  }
  /**
   * The slide a step back lands on. The last page rests flush with the end, so it can start
   * earlier than a full group after the previous page (14 slides, 6 in view, 6 per click: the pages
   * start at 1, 7 and 9). Stepping back from that last page goes to the start of the page before it,
   * not a whole group back, which would skip into the middle of it.
   * @returns {number}
   */
  #previousSlide() {
    const current = this.#currentSlide;
    if (!this.#looping && current >= this.#maxSlideIndex && this.#totalPages > 1) {
      return Math.max(1, 1 + (this.#totalPages - 2) * this.#slidesPerGroup);
    }
    return Math.max(1, current - this.#slidesPerGroup);
  }
  /** @returns {number} */
  get #currentPage() {
    // At the end the last dot is active, even when the last step was shorter than a group
    if (!this.#looping && this.#totalPages > 0 && this.#currentSlide >= this.#maxSlideIndex) return this.#totalPages - 1;
    return Math.min(
      this.#totalPages - 1,
      Math.max(0, Math.round((this.#currentSlide - 1) / this.#slidesPerGroup))
    );
  }
  /** @returns {boolean} */
  get #grouped() {
    return (this.#controls?.mode ?? "inline") === "grouped";
  }

  #afterNavigate() {
    this.#updateButtonStates();
    this.#updateStatus();
    this.#updateControlsRowState();
    this.#scheduleAutoplay();
  }

  // --- Config parsing ---

  /** @param {string | null} raw */
  #parsePagination(raw) {
    if (raw === "false") { this.#pagination = null; return; }
    if (raw === null || raw === "" || raw === "true") { this.#pagination = {}; return; }
    try {
      this.#pagination = JSON.parse(raw);
    } catch {
      console.warn("wcag-ui-carousel: invalid JSON in pagination attribute.");
      this.#pagination = {};
    }
  }

  /** @param {string | null} raw */
  #parseControls(raw) {
    if (raw === "false") { this.#controls = null; return; }
    if (raw === null || raw === "" || raw === "true") { this.#controls = {}; return; }
    try {
      this.#controls = JSON.parse(raw);
    } catch {
      console.warn("wcag-ui-carousel: invalid JSON in controls attribute.");
      this.#controls = {};
    }
  }

  /** @returns {PaginationVariant} */
  #resolvedPaginationVariant() {
    return this.#pagination?.variant ?? "dots";
  }
  /** @returns {boolean} */
  #resolvedDynamicDots() {
    return this.#pagination?.dynamicDots ?? true;
  }
  /** @returns {Required<PaginationPlacement>} */
  #resolvedPlacement() {
    /** @type {Required<PaginationPlacement>} */
    const fallback = { vertical: "bottom", horizontal: "center", overlay: false };
    const src = this.#grouped ? this.#controls?.placement : this.#pagination?.placement;
    return { ...fallback, ...src };
  }
  /** @returns {ControlsMode} */
  #resolvedControlsMode() {
    return this.#controls?.mode ?? "inline";
  }
  /** @returns {ControlsVertical} */
  #resolvedControlsVertical() {
    return this.#controls?.vertical ?? "center";
  }
  /** @returns {string} */
  #resolvedControlsInset() {
    return this.#controls?.inset ?? "var(--wcag-ui-carousel-controls-gap)";
  }
  /** @returns {boolean} */
  #resolvedPersistent() {
    if (this.#grouped) return true;
    return this.#controls?.persistent ?? false;
  }
  /** @returns {boolean} */
  #resolvedHoverReveal() {
    if (this.#grouped) return false;
    return this.#controls?.hoverReveal ?? true;
  }

  // --- Placement / mode -> host data attributes (drive the CSS) ---

  #applyPlacementAttributes() {
    const controlsOff = this.#controls === null;
    const mode = controlsOff ? "none" : this.#resolvedControlsMode();
    const placement = this.#resolvedPlacement();

    this.#toggleAttr("data-controls-mode", controlsOff ? null : mode);
    this.#toggleAttr("data-controls-vertical", controlsOff ? null : this.#resolvedControlsVertical());
    this.#toggleAttr("data-controls-persistent", this.#resolvedPersistent() ? "" : null);
    this.#toggleAttr("data-controls-hover-reveal", this.#resolvedHoverReveal() ? "" : null);
    this.#toggleAttr("data-pagination-vertical", placement.vertical);
    this.#toggleAttr("data-pagination-horizontal", placement.horizontal);
    this.#toggleAttr("data-pagination-overlay", placement.overlay ? "" : null);

    this.style.setProperty("--wcag-ui-carousel-controls-inset", this.#resolvedControlsInset());

    this.#applyDefaultIcons();
  }

  /**
   * "center" rests the current slide in the middle of the track, so the slides on both sides
   * peek in (use a fractional slides-per-view such as 1.15). Anything else is "start".
   * The items read the snap alignment from a custom property, so native swipes snap the same way.
   * @param {string | null} raw
   */
  #applySlideAlign(raw) {
    const next = raw?.trim().toLowerCase() === "center" ? "center" : "start";
    const changed = next !== this.#slideAlign;
    this.#slideAlign = next;
    this.style.setProperty("--wcag-ui-carousel-snap-align", next);
    if (changed && this.#abortController && this.#totalSlides > 0) {
      this.#jumpTo(this.#currentSlide);
      this.#afterNavigate();
      this.#updateControlsRowState();
    }
  }

  /**
   * The styles key on data-button-shape. Unknown values fall back to the mode's default.
   */
  #applyButtonShape() {
    const shape = this.getAttribute("button-shape")?.trim().toLowerCase() ?? "";
    const valid = shape === "circle" || shape === "squared" || shape === "squared-rounded";
    // Grouped mode defaults to circle, every other mode to the tall rectangle
    this.setAttribute("data-button-shape", valid ? shape : this.#grouped ? "circle" : "default");
  }

  /**
   * "standard" is the tall slim chevron, "material" the compact bold one. Without the
   * `chevron` attribute grouped mode uses material and the other modes standard.
   * @returns {"standard" | "material"}
   */
  #chevronStyle() {
    const raw = this.getAttribute("chevron")?.trim().toLowerCase();
    if (raw === "standard" || raw === "material") return raw;
    return this.#grouped ? "material" : "standard";
  }

  /**
   * @param {"prev" | "next"} dir
   * @returns {{ viewBox: string, width: string, path: string }}
   */
  #chevronIcon(dir) {
    const material = this.#chevronStyle() === "material";
    const prev = dir === "prev";
    return {
      viewBox: material ? "0 0 24 24" : "0 0 12 24",
      width: material ? "24" : "12",
      path: material
        ? (prev ? PREV_ICON_GROUPED : NEXT_ICON_GROUPED)
        : (prev ? PREV_ICON_STD : NEXT_ICON_STD),
    };
  }

  /**
   * @param {string} name
   * @param {string | null} value
   */
  #toggleAttr(name, value) {
    if (value === null) this.removeAttribute(name);
    else this.setAttribute(name, value);
  }

  #applyDefaultIcons() {
    // Only swap the *default* (unslotted) icon markup. If the consumer slotted
    // an icon, it wins and we leave it alone.
    for (const dir of /** @type {const} */ (["prev", "next"])) {
      const svg = this.shadowRoot?.querySelector(`.button--${dir} .icon-${dir}`);
      if (!svg) continue;
      const icon = this.#chevronIcon(dir);
      svg.setAttribute("viewBox", icon.viewBox);
      svg.setAttribute("width", icon.width);
      svg.innerHTML = icon.path;
    }
  }

  // --- Controls row rendering ---

  #renderControlsRow() {
    const row = this.#controlsRow;
    if (!row) return;

    const paginationOn = this.#pagination !== null;
    const grouped = this.#grouped;
    const autoplayButtonOn = this.#autoplay !== null && this.#autoplay.button !== false;
    const showRow = paginationOn || grouped || autoplayButtonOn;

    row.hidden = !showRow;
    if (!showRow) {
      row.replaceChildren();
      this.#dotIndicator = null;
      this.#fraction = null;
      this.#groupedPrev = null;
      this.#groupedNext = null;
      this.#autoplayButton = null;
      return;
    }

    row.replaceChildren();
    this.#autoplayButton = null;
    this.#dotIndicator = null;
    this.#fraction = null;
    this.#groupedPrev = null;
    this.#groupedNext = null;

    if (autoplayButtonOn) {
      this.#autoplayButton = this.#makeAutoplayButton();
      row.appendChild(this.#autoplayButton);
    }

    if (grouped) {
      this.#groupedPrev = this.#makeGroupedButton("prev");
      row.appendChild(this.#groupedPrev);
    }

    if (paginationOn) {
      row.appendChild(this.#makePaginationBody());
    }

    if (grouped) {
      this.#groupedNext = this.#makeGroupedButton("next");
      row.appendChild(this.#groupedNext);
    }

    this.#updateControlsRowState();
  }

  /**
   * @param {"prev" | "next"} dir
   * @returns {HTMLButtonElement}
   */
  #makeGroupedButton(dir) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `button button--${dir}`;
    btn.setAttribute("aria-label", dir === "prev" ? "Previous slide" : "Next slide");
    btn.setAttribute("aria-controls", this.#trackId);
    btn.setAttribute("part", `button button-${dir}`);

    const slotted = this.querySelector(`[slot="${dir}-icon"]`);
    if (slotted) {
      btn.appendChild(slotted.cloneNode(true));
    } else {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const icon = this.#chevronIcon(dir);
      svg.setAttribute("viewBox", icon.viewBox);
      svg.setAttribute("width", icon.width);
      svg.setAttribute("height", "24");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("fill", "currentColor");
      svg.innerHTML = icon.path;
      btn.appendChild(svg);
    }

    btn.addEventListener("click", () => {
      this.#userInteracted();
      if (dir === "prev") this.prev(); else this.next();
    });
    return btn;
  }

  /** @returns {HTMLElement} */
  #makePaginationBody() {
    const variant = this.#resolvedPaginationVariant();
    if (variant === "fraction") {
      const el = document.createElement("div");
      el.className = "fraction";
      el.setAttribute("aria-hidden", "true");
      this.#fraction = el;
      this.#updateFraction();
      return el;
    }
    const wrap = document.createElement("div");
    wrap.className = "dots";
    const dots = document.createElement("wcag-ui-dot-indicator");
    dots.setAttribute("color", "dark");
    dots.setAttribute("active-shape", variant === "pill" ? "pill" : "dot");
    if (!this.#resolvedDynamicDots()) dots.setAttribute("dynamic", "false");
    dots.setAttribute("count", String(this.#totalPages));
    dots.setAttribute("active-index", String(this.#currentPage));
    this.#dotIndicator = dots;
    wrap.appendChild(dots);
    return wrap;
  }

  #updateFraction() {
    if (this.#fraction) {
      this.#fraction.textContent = `${this.#currentPage + 1} / ${this.#totalPages}`;
    }
  }

  #updateControlsRowState() {
    const row = this.#controlsRow;

    // Nothing to page through: no dots, no grouped arrows, no pause button, so no row and no gap.
    // An empty row stays hidden whatever the page count is.
    if (row) {
      row.hidden = row.childElementCount === 0 || this.#totalPages <= 1;
    }

    if (this.#dotIndicator) {
      this.#dotIndicator.setAttribute("count", String(this.#totalPages));
      this.#dotIndicator.setAttribute("active-index", String(this.#currentPage));
    }
    this.#updateFraction();
    if (this.#groupedPrev) this.#groupedPrev.disabled = this.#isAtStart;
    if (this.#groupedNext) this.#groupedNext.disabled = this.#isAtEnd;
  }

  // --- Autoplay ---

  /**
   * `autoplay` (or `autoplay="true"`) uses the defaults, a bare number sets the delay in
   * milliseconds, and a JSON object sets any AutoplayOptions field.
   * @param {string | null} raw
   * @returns {AutoplayOptions | null}
   */
  #parseAutoplay(raw) {
    if (raw === null || raw === "false") return null;
    /** @type {AutoplayOptions} */
    const defaults = {
      delay: 5000,
      pauseOnHover: true,
      pauseOnFocus: true,
      stopOnInteraction: true,
      stopOnLastSlide: false,
      reverse: false,
      button: true,
    };
    const text = raw.trim();
    let config = {};
    if (/^\d+(\.\d+)?$/.test(text)) {
      config = { delay: Number(text) };
    } else if (text !== "" && text !== "true") {
      try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === "object") config = parsed;
      } catch {
        config = {};
      }
    }
    const merged = { ...defaults, ...config };
    const delay = Number(merged.delay);
    merged.delay = Number.isFinite(delay) ? Math.max(500, delay) : defaults.delay;
    return merged;
  }

  /** @returns {boolean} */
  #prefersReducedMotion() {
    return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /** @param {AbortSignal} signal */
  #setupAutoplay(signal) {
    this.#autoplayWanted = !this.#prefersReducedMotion();
    this.#autoplayHover = false;
    this.#autoplayFocus = false;
    this.#autoplayOffscreen = false;

    // Mouse and pen only: a touch "hover" never ends, which would freeze autoplay.
    this.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      this.#autoplayHover = true;
      this.#scheduleAutoplay();
    }, { signal });
    this.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "touch") return;
      this.#autoplayHover = false;
      this.#scheduleAutoplay();
    }, { signal });
    this.addEventListener("focusin", () => {
      this.#autoplayFocus = true;
      this.#scheduleAutoplay();
    }, { signal });
    this.addEventListener("focusout", (e) => {
      const next = /** @type {FocusEvent} */ (e).relatedTarget;
      if (next instanceof Node && this.contains(next)) return;
      if (next instanceof Node && this.shadowRoot?.contains(next)) return;
      this.#autoplayFocus = false;
      this.#scheduleAutoplay();
    }, { signal });

    // A swipe is the user taking control.
    this.#track?.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") this.#userInteracted();
    }, { signal, passive: true });

    document.addEventListener("visibilitychange", () => this.#scheduleAutoplay(), { signal });
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
      if (e.matches && this.#autoplay) this.#setAutoplayWanted(false);
    }, { signal });

    this.#autoplayObserver?.disconnect();
    this.#autoplayObserver = new IntersectionObserver((entries) => {
      const last = entries[entries.length - 1];
      this.#autoplayOffscreen = !last.isIntersecting;
      this.#scheduleAutoplay();
    });
    this.#autoplayObserver.observe(this);

    this.#updateAutoplayLive();
  }

  /** @returns {boolean} */
  #autoplayActive() {
    const config = this.#autoplay;
    if (!config || !this.#autoplayWanted) return false;
    if (this.#autoplayOffscreen || document.visibilityState === "hidden") return false;
    if (config.pauseOnHover !== false && this.#autoplayHover) return false;
    if (config.pauseOnFocus !== false && this.#autoplayFocus) return false;
    return this.#totalPages > 1 || (!this.#looping && this.#totalSlides > 1 && this.#maxSlideIndex > 1);
  }

  #clearAutoplayTimer() {
    if (this.#autoplayTimer) clearTimeout(this.#autoplayTimer);
    this.#autoplayTimer = 0;
  }

  /** (Re)start the countdown to the next slide, or cancel it if autoplay should not run. */
  #scheduleAutoplay() {
    this.#clearAutoplayTimer();
    if (!this.#autoplayActive() || !this.#autoplay) return;
    this.#autoplayTimer = window.setTimeout(this.#autoplayStep, this.#autoplay.delay);
  }

  #autoplayStep = () => {
    this.#autoplayTimer = 0;
    const config = this.#autoplay;
    if (!config || !this.#autoplayActive()) return;

    if (this.#looping) {
      if (config.reverse) this.prev(); else this.next();
    } else if (config.reverse) {
      if (this.#isAtStart) this.goTo(this.#maxSlideIndex); else this.prev();
    } else if (this.#isAtEnd) {
      if (config.stopOnLastSlide) { this.#setAutoplayWanted(false); return; }
      this.goTo(1);
    } else {
      this.next();
    }
    this.#scheduleAutoplay();
  };

  /** The user took control: stop for good, unless `stopOnInteraction` is off. */
  #userInteracted() {
    if (this.#autoplay && this.#autoplay.stopOnInteraction !== false) this.#setAutoplayWanted(false);
  }

  /** @param {boolean} wanted */
  #setAutoplayWanted(wanted) {
    if (this.#autoplayWanted === wanted) return;
    this.#autoplayWanted = wanted;
    if (wanted) {
      // Pressing play is an explicit choice, so it overrides a hover or focus pause
      // that is still in effect. Both are re-armed by the next enter or focus.
      this.#autoplayHover = false;
      this.#autoplayFocus = false;
    }
    this.#updateAutoplayButton();
    this.#updateAutoplayLive();
    this.#scheduleAutoplay();
    this.dispatchEvent(new CustomEvent("autoplaychange", {
      detail: { playing: wanted },
      bubbles: true,
      composed: true,
    }));
  }

  /**
   * While slides rotate on their own the "Slide x of y" status must stay silent, or a
   * screen reader would announce every change. It speaks again once autoplay stops.
   */
  #updateAutoplayLive() {
    this.#status?.setAttribute("aria-live", this.#autoplay && this.#autoplayWanted ? "off" : "polite");
  }

  /** @returns {HTMLButtonElement} */
  #makeAutoplayButton() {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "autoplay-button";
    btn.setAttribute("part", "button button-autoplay");
    btn.setAttribute("aria-controls", this.#trackId);
    btn.addEventListener("click", () => {
      this.#setAutoplayWanted(!this.#autoplayWanted);
    });
    this.#autoplayButton = btn;
    this.#updateAutoplayButton();
    return btn;
  }

  #updateAutoplayButton() {
    const btn = this.#autoplayButton;
    if (!btn) return;
    const playing = this.#autoplayWanted;
    btn.setAttribute("aria-label", playing ? "Pause automatic slide show" : "Start automatic slide show");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "20");
    svg.setAttribute("height", "20");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("fill", "currentColor");
    svg.innerHTML = playing
      ? '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>'
      : '<path d="M8 5.5v13l11-6.5z"/>';
    btn.replaceChildren(svg);
  }

  // --- Loop (cloned slides) ---

  /** @param {string | null} raw */
  #parseLoop(raw) {
    return raw !== null && raw !== "false";
  }

  /**
   * Map any position onto a real slide: 0 -> last, total + 1 -> first, and so on.
   * @param {number} virtualPosition
   * @returns {number}
   */
  #normalize(virtualPosition) {
    const total = this.#totalSlides;
    return total ? ((((virtualPosition - 1) % total) + total) % total) + 1 : 1;
  }

  /**
   * @param {HTMLElement[]} a
   * @param {HTMLElement[]} b
   */
  #sameItems(a, b) {
    return a.length === b.length && a.every((el, i) => el === b[i]);
  }

  /**
   * Build (or remove) the clones so the track reads [clones][real slides][clones].
   * Each side gets slides-per-view + slides-per-group clones: enough to fill the view
   * after the last page, and to land a backward step from the first page.
   */
  #syncLoop() {
    if (!this.#abortController || !this.#track) return;
    const items = this.#slideItems();
    const total = items.length;
    const visible = Math.ceil(this.#slidesPerView);
    const count = this.#loopWanted && total > 1 && total > visible
      ? visible + this.#slidesPerGroup
      : 0;

    const unchanged = count === this.#cloneCount && this.#sameItems(items, this.#clonedFrom);
    if (unchanged && count === 0) return;

    if (!unchanged) {
      for (const staleClone of this.querySelectorAll(":scope > [data-wcag-ui-carousel-clone]")) staleClone.remove();
      this.#cloneCount = 0;

      if (count > 0) {
        /** @param {number} position */
        const makeClone = (position) => {
          const clone = /** @type {HTMLElement} */ (items[position - 1].cloneNode(true));
          clone.setAttribute("data-wcag-ui-carousel-clone", "");
          clone.setAttribute("aria-hidden", "true");
          clone.setAttribute("inert", "");
          clone.removeAttribute("id");
          for (const el of clone.querySelectorAll("[id]")) el.removeAttribute("id");
          /** @type {any} */ (clone).setSlidePosition?.(position, total);
          return clone;
        };
        const before = [];
        const after = [];
        for (let offset = count; offset >= 1; offset--) before.push(makeClone(this.#normalize(1 - offset)));
        for (let offset = 1; offset <= count; offset++) after.push(makeClone(this.#normalize(total + offset)));
        this.prepend(...before);
        this.append(...after);
      }

      this.#cloneCount = count;
      this.#clonedFrom = items;
      this.#applyEqualHeight();
    }

    // The clones moved every slide along, and a layout change moves them again, so put
    // the track back on the current slide without animating.
    this.#currentSlide = Math.min(
      Math.max(1, this.#currentSlide),
      count > 0 ? total : this.#maxSlideIndex
    );
    this.#jumpTo(this.#currentSlide);
    this.#afterNavigate();
  }

  /**
   * Move one page in a loop. Stepping past either end glides into the clones, and
   * #settleLoop swaps back to the real slide once the track comes to rest.
   * @param {1 | -1} dir
   */
  #stepLoop(dir) {
    const pages = this.#totalPages;
    if (pages < 2) return;
    this.#flushWrap();

    const total = this.#totalSlides;
    const page = this.#currentPage;
    const nextPage = (page + dir + pages) % pages;
    const slideIndex = 1 + nextPage * this.#slidesPerGroup;

    let virtualPosition = slideIndex;
    if (dir > 0 && nextPage === 0) virtualPosition = total + 1;
    else if (dir < 0 && page === 0) virtualPosition = slideIndex - total;

    this.#currentSlide = slideIndex;
    this.#scrollToSlide(virtualPosition);
    this.#afterNavigate();
  }

  /** If a glide into the clones is still running, finish it instantly before moving again. */
  #flushWrap() {
    const target = this.#programmaticTarget;
    if (target === null || (target >= 1 && target <= this.#totalSlides)) return;
    this.#programmaticTarget = null;
    if (this.#programmaticClearTimer) {
      clearTimeout(this.#programmaticClearTimer);
      this.#programmaticClearTimer = 0;
    }
    this.#jumpTo(this.#normalize(target));
  }

  /**
   * If the track came to rest on a clone, silently swap to the real slide it copies.
   * @param {number} virtualPosition A virtual position (see #scrollToSlide).
   */
  #settleLoop(virtualPosition) {
    if (!this.#looping || (virtualPosition >= 1 && virtualPosition <= this.#totalSlides)) return;
    this.#jumpTo(this.#normalize(virtualPosition));
  }

  /**
   * Scroll to a position without animating.
   * @param {number} virtualPosition
   */
  #jumpTo(virtualPosition) {
    const target = this.#trackItems()[this.#cloneCount + virtualPosition - 1];
    if (target && this.#track) {
      this.#track.scrollTo({ left: this.#itemLeft(target), behavior: "instant" });
    }
  }

  /** @returns {HTMLElement[]} */
  #slideItems() {
    return /** @type {HTMLElement[]} */ (
      Array.from(this.children).filter(
        (el) => el.tagName.toLowerCase() === "wcag-ui-carousel-item"
          && !el.hasAttribute("data-wcag-ui-carousel-clone")
      )
    );
  }

  /**
   * Every item in the track, clones included, in layout order.
   * @returns {HTMLElement[]}
   */
  #trackItems() {
    return /** @type {HTMLElement[]} */ (
      Array.from(this.children).filter(
        (el) => el.tagName.toLowerCase() === "wcag-ui-carousel-item"
      )
    );
  }

  /**
   * The scrollLeft at which an item rests. With slide-align="start" that is where the item
   * starts; with "center" it is where the item sits in the middle of the track, clamped to the
   * scrollable range, so the first and last slides stay flush with the edges instead of leaving
   * an empty gutter (the neighbour peeks in on one side only). Loop clones remove the clamp.
   * @param {HTMLElement} el
   * @returns {number}
   */
  #itemLeft(el) {
    const first = this.#trackItems()[0];
    const start = el.offsetLeft - (first?.offsetLeft ?? 0);
    const track = this.#track;
    if (this.#slideAlign !== "center" || !track) return start;
    const centered = start - (track.clientWidth - el.offsetWidth) / 2;
    return Math.min(Math.max(0, centered), Math.max(0, track.scrollWidth - track.clientWidth));
  }

  #indexSlides() {
    const items = this.#slideItems();
    this.#totalSlides = items.length;
    items.forEach((item, i) => {
      /** @type {any} */ (item).setSlidePosition?.(i + 1, this.#totalSlides);
    });
    this.#updateButtonStates();
    this.#updateStatus();
    this.#updateControlsRowState();
  }

  /**
   * @param {number} virtualPosition 1..total are real slides; loop clones sit outside that range.
   * @param {ScrollBehavior} [behavior="smooth"]
   */
  #scrollToSlide(virtualPosition, behavior = "smooth") {
    if (!this.#track) return;
    // virtualPosition: 1..total are the real slides, and in loop mode
    // 0 and below / total + 1 and above address the clones at either end.
    const target = this.#trackItems()[this.#cloneCount + virtualPosition - 1];
    if (!target) return;
    // Mark this as a programmatic scroll toward virtualPosition.
    this.#programmaticTarget = virtualPosition;
    // Safety net: a no-movement scroll (already at target) fires no scrollend,
    // which would leave the guard stuck. Clear it after the animation window.
    if (this.#programmaticClearTimer) clearTimeout(this.#programmaticClearTimer);
    this.#programmaticClearTimer = window.setTimeout(() => {
      this.#programmaticTarget = null;
      this.#programmaticClearTimer = 0;
    }, 600);
    if (!this.#looping && virtualPosition >= this.#maxSlideIndex) {
      this.#track.scrollTo({ left: this.#track.scrollWidth, behavior });
      return;
    }
    this.#track.scrollTo({ left: this.#itemLeft(target), behavior });
  }

  #updateButtonStates() {
    if (this.#prevButton) this.#prevButton.disabled = this.#isAtStart;
    if (this.#nextButton) this.#nextButton.disabled = this.#isAtEnd;
  }

  #updateStatus() {
    if (this.#status) {
      this.#status.textContent = `Slide ${this.#currentSlide} of ${this.#totalSlides}`;
    }
  }

  #applyTrackCSSVars() {
    this.style.setProperty("--wcag-ui-carousel-slides-per-view", String(this.#slidesPerView));
    this.style.setProperty("--wcag-ui-carousel-space-between", this.#gap);
  }

  #setupIntersectionObserver() {
    this.#intersectionObserver?.disconnect();
    this.#intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio < 0.1) entry.target.setAttribute("aria-hidden", "true");
          else entry.target.removeAttribute("aria-hidden");
        }
      },
      { root: this.#track, threshold: [0, 0.1] }
    );
    for (const item of this.#slideItems()) this.#intersectionObserver.observe(item);
  }

  #setupResizeObserver() {
    if (typeof ResizeObserver === "undefined" || !this.#viewport) return;
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? NaN;
      if (width === this.#lastWidth) return;
      this.#lastWidth = width;
      this.#scheduleEqualHeight();
    });
    this.#resizeObserver.observe(this.#viewport);
  }

  // --- Breakpoints ---

  #setupBreakpoints() {
    if (!this.#abortController) return;
    const raw = this.getAttribute("breakpoints");
    if (!raw) return;
    let config;
    try { config = JSON.parse(raw); }
    catch { console.warn("wcag-ui-carousel: invalid JSON in breakpoints attribute."); return; }

    this.#mediaQueries = Object.entries(config)
      .map(([minWidth, config]) => ({ mql: window.matchMedia(`(min-width: ${minWidth}px)`), config }))
      .sort((a, b) => {
        const aW = parseInt(a.mql.media.match(/\d+/)?.[0] ?? "0", 10);
        const bW = parseInt(b.mql.media.match(/\d+/)?.[0] ?? "0", 10);
        return bW - aW;
      });

    const { signal } = this.#abortController;
    for (const { mql } of this.#mediaQueries) {
      mql.addEventListener("change", this.#onBreakpointChange, { signal });
    }
    this.#onBreakpointChange();
  }

  #teardownBreakpoints() {
    this.#mediaQueries = [];
    this.#slidesPerView = this.#defaultSlidesPerView;
    this.#slidesPerGroup = this.#defaultSlidesPerGroup;
    this.#gap = this.#defaultGap;
    if (this.#abortController) {
      this.#applyTrackCSSVars();
      this.#applyBreakpointOptions(null);
      this.#renderControlsRow();
    }
  }

  /**
   * The options a breakpoint can override besides the layout numbers: slideAlign, controls and
   * pagination. A key the matched breakpoint leaves out falls back to the element's own attribute.
   * @param {BreakpointConfig | null} matched
   */
  #applyBreakpointOptions(matched) {
    this.#applySlideAlign(
      matched && "slideAlign" in matched ? String(matched.slideAlign) : this.getAttribute("slide-align")
    );
    if (matched && "controls" in matched) this.#controls = this.#coerceConfig(matched.controls);
    else this.#parseControls(this.getAttribute("controls"));
    if (matched && "pagination" in matched) this.#pagination = this.#coerceConfig(matched.pagination);
    else this.#parsePagination(this.getAttribute("pagination"));
    this.#applyButtonShape();
    this.#applyPlacementAttributes();
  }

  /**
   * A breakpoint value for controls or pagination: false turns it off, an object configures it.
   * @param {unknown} value
   * @returns {any}
   */
  #coerceConfig(value) {
    if (value === false || value === "false") return null;
    return value && typeof value === "object" ? value : {};
  }

  /**
   * True when the active breakpoint sets this option, so its attribute must not take over.
   * @param {"slideAlign" | "controls" | "pagination"} key
   * @returns {boolean}
   */
  #breakpointSets(key) {
    const matched = this.#activeBreakpointConfig();
    return matched !== null && key in matched;
  }

  /** @returns {BreakpointConfig | null} */
  #activeBreakpointConfig() {
    return this.#mediaQueries.find(({ mql }) => mql.matches)?.config ?? null;
  }

  #onBreakpointChange = () => {
    const matched = this.#activeBreakpointConfig();
    if (matched) {
      this.#slidesPerView = typeof matched.slidesPerView === "number"
        ? matched.slidesPerView
        : parseFloat(String(matched.slidesPerView ?? this.#defaultSlidesPerView));
      this.#slidesPerGroup = typeof matched.slidesPerGroup === "number"
        ? matched.slidesPerGroup
        : parseInt(String(matched.slidesPerGroup ?? this.#defaultSlidesPerGroup), 10);
      this.#gap = matched.gap ?? this.#defaultGap;
    } else {
      this.#slidesPerView = this.#defaultSlidesPerView;
      this.#slidesPerGroup = this.#defaultSlidesPerGroup;
      this.#gap = this.#defaultGap;
    }
    this.#applyTrackCSSVars();
    this.#applyBreakpointOptions(matched);
    this.#syncLoop();
    this.#updateButtonStates();
    this.#renderControlsRow();
    this.#scheduleEqualHeight();
  };

  // --- Equal height ---

  /**
   * @param {string | null} raw
   * @returns {string}
   */
  #resolveEqualHeightMode(raw) {
    if (raw === null) return "";
    const value = raw.trim().toLowerCase();
    if (value === "" || value === "auto") return value === "" ? "" : "auto";
    if (value === "uniform") return "uniform";
    return raw.trim();
  }

  /**
   * @param {string | null} raw
   * @returns {number}
   */
  #resolveEqualHeightSamples(raw) {
    if (raw === null) return NaN;
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : NaN;
  }

  /** @returns {number} */
  #effectiveEqualHeightSamples() {
    const base = Number.isFinite(this.#equalHeightSamples)
      ? this.#equalHeightSamples
      : Math.ceil(this.#slidesPerView);
    return Math.max(1, Math.min(base, this.#totalSlides));
  }

  /** @param {string | null} px */
  #setSlideHeights(px) {
    for (const item of this.#trackItems()) {
      if (px === null) item.style.removeProperty("height");
      else item.style.height = px;
    }
  }

  #applyEqualHeight = () => {
    const mode = this.#equalHeight;
    if (mode !== "uniform") this.#clearEqualHeightImages();
    if (!this.#track) return;

    if (mode === "") { this.#setSlideHeights(null); return; }
    if (mode === "auto") { this.#setSlideHeights("auto"); return; }
    if (mode === "uniform") { this.#sampleLeadingImages(); this.#measureUniformHeight(); return; }
    this.#setSlideHeights(mode);
  };

  #scheduleEqualHeight() {
    if (this.#equalHeight !== "uniform") return;
    if (this.#equalHeightRaf) cancelAnimationFrame(this.#equalHeightRaf);
    this.#equalHeightRaf = requestAnimationFrame(() => {
      this.#equalHeightRaf = 0;
      this.#measureUniformHeight();
    });
  }

  #sampleLeadingImages() {
    this.#clearEqualHeightImages();
    const items = this.#slideItems();
    const sampleCount = this.#effectiveEqualHeightSamples();
    for (let i = 0; i < sampleCount && i < items.length; i++) {
      for (const img of items[i].querySelectorAll("img")) {
        this.#trackEqualHeightImage(/** @type {HTMLImageElement} */ (img));
      }
    }
  }

  /** @param {HTMLImageElement} img */
  #trackEqualHeightImage(img) {
    if (this.#equalHeightImages.has(img)) return;
    if (img.complete && img.naturalHeight > 0) return;
    this.#equalHeightImages.add(img);
    img.addEventListener("load", this.#onEqualHeightImageSettled, { once: true });
    img.addEventListener("error", this.#onEqualHeightImageSettled, { once: true });
    if (img.loading === "lazy") img.loading = "eager";
    if (typeof img.decode === "function") {
      img.decode().then(() => this.#scheduleEqualHeight(), () => {});
    }
  }

  /** @param {Event} e */
  #onEqualHeightImageSettled = (e) => {
    const img = /** @type {HTMLImageElement} */ (e.currentTarget);
    this.#equalHeightImages.delete(img);
    this.#scheduleEqualHeight();
  };

  #clearEqualHeightImages() {
    for (const img of this.#equalHeightImages) {
      img.removeEventListener("load", this.#onEqualHeightImageSettled);
      img.removeEventListener("error", this.#onEqualHeightImageSettled);
    }
    this.#equalHeightImages.clear();
  }

  #measureUniformHeight() {
    if (this.#equalHeight !== "uniform") return;
    const items = this.#slideItems();
    if (items.length === 0) return;
    for (const item of this.#trackItems()) item.style.removeProperty("height");

    const sampleCount = this.#effectiveEqualHeightSamples();
    /** @type {number[]} */
    const heights = [];
    for (let i = 0; i < sampleCount && i < items.length; i++) {
      const height = items[i].getBoundingClientRect().height;
      if (height > 0) heights.push(height);
    }
    if (heights.length === 0) return;

    /** @type {Map<number, number>} */
    const counts = new Map();
    for (const height of heights) counts.set(height, (counts.get(height) ?? 0) + 1);

    const tallest = Math.max(...heights);
    let bestHeight = tallest;
    let bestCount = 0;
    let tie = false;
    for (const [height, count] of counts) {
      if (count > bestCount) { bestCount = count; bestHeight = height; tie = false; }
      else if (count === bestCount && height !== bestHeight) tie = true;
    }
    const chosen = bestCount <= 1 || tie ? tallest : bestHeight;
    this.#setSlideHeights(`${Math.ceil(chosen)}px`);
  }

  // --- Scroll settle ---

  #onScrollDebounced = () => {
    if (this.#scrollEndTimer) clearTimeout(this.#scrollEndTimer);
    this.#scrollEndTimer = window.setTimeout(this.#onScrollSettled, 120);
  };

  #onScrollSettled = () => {
    if (!this.#track) return;
    if (this.#slideItems().length === 0) return;

    // Where the track actually rests: a virtual position (see #scrollToSlide).
    const landedPosition = this.#nearestPosition();

    // Programmatic scroll in flight: #currentSlide was already set by the click
    // handler and is the source of truth. Don't overwrite it from a mid-flight
    // reading (that desyncs the dots). If the smooth scroll settled SHORT of the
    // target — which happens when rapid clicks restart the animation faster than
    // it completes — re-issue the scroll so the track finishes the trip.
    if (this.#programmaticTarget !== null) {
      // When slide-align="center" is clamped at an end, several slides share one resting
      // position and the nearest one may not be the target, so also accept arriving at its spot.
      const targetItem = this.#trackItems()[this.#cloneCount + this.#programmaticTarget - 1];
      const arrived = landedPosition === this.#programmaticTarget
        || (this.#slideAlign === "center"
          && targetItem !== undefined
          && Math.abs(this.#itemLeft(targetItem) - this.#track.scrollLeft) < 2);
      if (arrived) {
        this.#programmaticTarget = null;
        if (this.#programmaticClearTimer) {
          clearTimeout(this.#programmaticClearTimer);
          this.#programmaticClearTimer = 0;
        }
        this.#settleLoop(landedPosition);
        this.#scheduleAutoplay();
      } else {
        this.#scrollToSlide(this.#programmaticTarget);
      }
      return;
    }

    // No programmatic scroll: user swipe/drag. Adopt the nearest settled slide, and
    // if that is a clone, swap to the real slide it copies.
    const newSlide = this.#looping ? this.#normalize(landedPosition) : landedPosition;
    this.#settleLoop(landedPosition);
    if (newSlide !== this.#currentSlide) {
      this.#currentSlide = newSlide;
      this.#updateButtonStates();
      this.#updateStatus();
      this.#updateControlsRowState();
    }
    this.#scheduleAutoplay();
  };

  /**
   * The virtual position (see #scrollToSlide) whose item starts closest to the
   * current scrollLeft.
   * @returns {number}
   */
  #nearestPosition() {
    const track = this.#track;
    if (!track) return this.#currentSlide;
    const items = this.#trackItems();
    if (items.length === 0) return this.#currentSlide;
    const scrollLeft = track.scrollLeft;
    let nearest = 0;
    let nearestDistance = Infinity;
    items.forEach((item, i) => {
      // #itemLeft is the item's resting scrollLeft, which also covers slide-align="center"
      const distance = Math.abs(this.#itemLeft(item) - scrollLeft);
      if (distance < nearestDistance) { nearestDistance = distance; nearest = i; }
    });
    return nearest - this.#cloneCount + 1;
  }

  #onSlotChange = () => {
    customElements.whenDefined("wcag-ui-carousel-item").then(() => {
      // Our own clones also fire slotchange. Only react when the real slides changed.
      const items = this.#slideItems();
      if (this.#sameItems(items, this.#knownItems)) return;
      this.#knownItems = items;
      this.#indexSlides();
      this.#setupIntersectionObserver();
      this.#syncLoop();
      this.#renderControlsRow();
      this.#applyEqualHeight();
    });
  };
}

if (!customElements.get("wcag-ui-carousel")) {
  customElements.define("wcag-ui-carousel", WCAGUICarousel);
}
