/** Lap length in milliseconds when `duration` is missing or invalid. */
const DEFAULT_DURATION = 3000;
const DEFAULT_PLAY_LABEL = "Play";
const DEFAULT_PAUSE_LABEL = "Pause";

/** Longest time step per frame in milliseconds, so returning from a background tab does not jump the ring. */
const MAX_DELTA = 100;

/**
 * @param {TemplateStringsArray} strings
 * @param {any[]} values
 * @returns {string}
 */
const html = (strings, ...values) => String.raw(strings, ...values);

/**
 * A play/pause button with a circular progress ring.
 *
 * @element wcag-ui-progresscontrol
 *
 * @attr {number} duration - Lap length in milliseconds. Defaults to 3000.
 * @attr {boolean} playing - Whether the ring is animating.
 * @attr {boolean} loop - Restart after each lap. Defaults to true, use loop="false" for a one-shot.
 * @attr {string} play-label - Accessible name while paused. Defaults to "Play".
 * @attr {string} pause-label - Accessible name while playing. Defaults to "Pause".
 *
 * @fires start - Playback began. `detail.progress` holds the current ratio.
 * @fires stop - Playback ended, including when a one-shot completes or the element is removed.
 * @fires complete - A lap finished.
 *
 * @csspart button - The inner button.
 * @csspart track - The background ring.
 * @csspart bar - The progress ring.
 * @csspart glyph - The play and pause icons.
 */
class WCAGUIProgressControl extends HTMLElement {
  /** Number of instances created so far, used to give each a `uid`. */
  static count = 0;

  /** @type {HTMLTemplateElement} */
  static template = document.createElement("template");
  static {
    this.template.innerHTML = html`
      <style>
        :host {
          /* Base dimensions */
          --wcag-ui-progresscontrol-size: 2.5rem;
          --wcag-ui-progresscontrol-stroke-width: 2;
          --wcag-ui-progresscontrol-glyph-scale: 0.75;

          /* Colors */
          --wcag-ui-progresscontrol-stroke-color: #212121;
          --wcag-ui-progresscontrol-track-color: #e0e0e0;

          /* Focus state */
          --wcag-ui-progresscontrol-outline-color: #007acc;
          --wcag-ui-progresscontrol-outline-style: solid;
          --wcag-ui-progresscontrol-outline-width: 2px;
          --wcag-ui-progresscontrol-outline-offset: 0.25rem;

          /* Animation */
          --wcag-ui-progresscontrol-transition-duration: 0.15s;
          --wcag-ui-progresscontrol-transition-timing: ease;

          display: inline-flex;
        }

        :host([hidden]) {
          display: none;
        }

        .wcag-ui-progresscontrol {
          box-sizing: border-box;
          align-items: center;
          justify-content: center;
          appearance: none;
          background: transparent;
          border: none;
          border-radius: 50%;
          cursor: pointer;
          display: inline-flex;
          height: var(--wcag-ui-progresscontrol-size);
          width: var(--wcag-ui-progresscontrol-size);
          padding: 0;
          touch-action: manipulation;
          user-select: none;
        }

        .wcag-ui-progresscontrol__icon {
          width: 100%;
          height: 100%;
          fill: var(--wcag-ui-progresscontrol-stroke-color);
          overflow: visible;
          contain: layout style;
        }

        .wcag-ui-progresscontrol__track,
        .wcag-ui-progresscontrol__bar {
          fill: none;
          stroke-width: var(--wcag-ui-progresscontrol-stroke-width);
          transform: rotate(-90deg);
          transform-origin: center;
        }

        .wcag-ui-progresscontrol__track {
          stroke: var(--wcag-ui-progresscontrol-track-color);
        }

        .wcag-ui-progresscontrol__bar {
          stroke: var(--wcag-ui-progresscontrol-stroke-color);
          stroke-dasharray: 1;
          stroke-dashoffset: calc(1 - var(--wcag-ui-progresscontrol-progress, 0));
          stroke-linecap: round;
        }

        /* A zero-length dash with a round cap renders as a dot in some browsers. */
        .wcag-ui-progresscontrol__bar--empty {
          opacity: 0;
        }

        .wcag-ui-progresscontrol__glyph {
          transform: scale(var(--wcag-ui-progresscontrol-glyph-scale));
          transform-origin: center;
          transition: opacity var(--wcag-ui-progresscontrol-transition-duration) var(--wcag-ui-progresscontrol-transition-timing);
        }

        /* States */
        .wcag-ui-progresscontrol:focus-visible {
          outline-offset: var(--wcag-ui-progresscontrol-outline-offset);
          outline: var(--wcag-ui-progresscontrol-outline-width) var(--wcag-ui-progresscontrol-outline-style) var(--wcag-ui-progresscontrol-outline-color);
        }

        .wcag-ui-progresscontrol[data-state="playing"] .wcag-ui-progresscontrol__glyph--pause,
        .wcag-ui-progresscontrol[data-state="paused"] .wcag-ui-progresscontrol__glyph--play {
          opacity: 1;
        }

        .wcag-ui-progresscontrol[data-state="playing"] .wcag-ui-progresscontrol__glyph--play,
        .wcag-ui-progresscontrol[data-state="paused"] .wcag-ui-progresscontrol__glyph--pause {
          opacity: 0;
        }

        @media (prefers-reduced-motion: reduce) {
          .wcag-ui-progresscontrol__glyph {
            transition: none;
          }
        }

        @media (forced-colors: active) {
          .wcag-ui-progresscontrol {
            --wcag-ui-progresscontrol-stroke-color: ButtonText;
            --wcag-ui-progresscontrol-track-color: GrayText;
          }
          .wcag-ui-progresscontrol:focus-visible {
            outline: 3px solid;
          }
        }
      </style>
      <button
        part="button"
        class="wcag-ui-progresscontrol"
        type="button"
        data-state="paused"
        aria-label="${DEFAULT_PLAY_LABEL}"
      >
        <svg viewBox="0 0 24 24" class="wcag-ui-progresscontrol__icon" aria-hidden="true">
          <circle part="track" class="wcag-ui-progresscontrol__track" cx="12" cy="12" r="10.5" />
          <circle
            part="bar"
            class="wcag-ui-progresscontrol__bar wcag-ui-progresscontrol__bar--empty"
            cx="12"
            cy="12"
            r="10.5"
            pathLength="1"
          />
          <path part="glyph" class="wcag-ui-progresscontrol__glyph wcag-ui-progresscontrol__glyph--pause" d="M14,19H18V5H14M6,19H10V5H6V19Z" />
          <path part="glyph" class="wcag-ui-progresscontrol__glyph wcag-ui-progresscontrol__glyph--play" d="M8,5.14V19.14L19,12.14L8,5.14Z" />
        </svg>
      </button>
    `;
  }

  /** @returns {string[]} */
  static get observedAttributes() {
    return ["duration", "playing", "loop", "play-label", "pause-label"];
  }

  /** @type {AbortController | null} Aborts the listeners added in `connectedCallback`. */
  #abortController = null;

  /** @type {HTMLButtonElement} */
  #button;

  /** @type {SVGCircleElement} */
  #bar;

  /** Progress through the current lap, from 0 to 1. Stored as a ratio so changing `duration` mid-play does not jump. */
  #progress = 0;

  /** Whether the animation loop is active. */
  #running = false;

  /** @type {number | null} Id of the pending animation frame. */
  #rafId = null;

  /** Timestamp of the previous frame in milliseconds. */
  #lastTime = 0;

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.appendChild(WCAGUIProgressControl.template.content.cloneNode(true));

    /** @type {number} */
    this.uid = WCAGUIProgressControl.count++;

    // The template is static, so both elements are always there
    this.#button = /** @type {HTMLButtonElement} */ (root.querySelector(".wcag-ui-progresscontrol"));
    this.#bar = /** @type {SVGCircleElement} */ (root.querySelector(".wcag-ui-progresscontrol__bar"));
  }

  /**
   * Lap length in milliseconds. Invalid or non-positive values fall back to 3000.
   * @type {number}
   */
  get duration() {
    const value = Number(this.getAttribute("duration"));
    return Number.isFinite(value) && value > 0 ? value : DEFAULT_DURATION;
  }
  set duration(value) {
    this.setAttribute("duration", String(value));
  }

  /**
   * Whether the ring is animating.
   * @type {boolean}
   */
  get playing() {
    return this.hasAttribute("playing");
  }
  set playing(value) {
    this.toggleAttribute("playing", Boolean(value));
  }

  /**
   * Whether the ring restarts after each lap. Defaults to true, so a one-shot is written `loop="false"`.
   * @type {boolean}
   */
  get loop() {
    return this.getAttribute("loop") !== "false";
  }
  set loop(value) {
    this.setAttribute("loop", String(Boolean(value)));
  }

  /**
   * Accessible name while paused.
   * @type {string}
   */
  get playLabel() {
    return this.getAttribute("play-label") || DEFAULT_PLAY_LABEL;
  }
  set playLabel(value) {
    this.setAttribute("play-label", value);
  }

  /**
   * Accessible name while playing.
   * @type {string}
   */
  get pauseLabel() {
    return this.getAttribute("pause-label") || DEFAULT_PAUSE_LABEL;
  }
  set pauseLabel(value) {
    this.setAttribute("pause-label", value);
  }

  /**
   * Progress through the current lap, from 0 to 1. Read-only.
   * @type {number}
   */
  get progress() {
    return this.#progress;
  }

  /**
   * Starts playback. Like `stop`, `reset` and `toggle`, this is an arrow function
   * so `this` stays bound and it can be destructured: `const { start } = el`.
   */
  start = () => {
    this.playing = true;
  };

  /** Pauses playback, keeping the current progress. */
  stop = () => {
    this.playing = false;
  };

  /** Sets progress back to 0 without changing `playing`. */
  reset = () => {
    this.#progress = 0;
    this.#syncProgress();
  };

  /** Starts playback if paused, pauses it if playing. */
  toggle = () => {
    this.playing = !this.playing;
  };

  /** Adds the click listener and runs the initial sync of everything JS is responsible for. */
  connectedCallback() {
    this.#abortController = new AbortController();
    const { signal } = this.#abortController;

    this.#button.addEventListener("click", this.#handleClick, { signal });

    this.#syncPlaying();
    this.#syncProgress();
  }

  /** Removes listeners and stops the animation loop. */
  disconnectedCallback() {
    this.#abortController?.abort();
    this.#syncPlaying();
  }

  /**
   * Reacts to observed attribute changes.
   *
   * `duration` and `loop` are read on demand by the animation loop, so nothing
   * needs to happen when they change. Only the attributes below drive DOM state
   * that CSS cannot express on its own.
   *
   * @param {string} name
   * @param {string | null} oldValue
   * @param {string | null} newValue
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this.#button) return;

    switch (name) {
      case "playing":
        this.#syncPlaying();
        break;
      case "play-label":
      case "pause-label":
        this.#syncLabel();
        break;
    }
  }

  /**
   * Starts or stops the animation loop to match `playing`, then updates the
   * button state and label. Safe to call repeatedly.
   */
  #syncPlaying() {
    const shouldRun = this.isConnected && this.playing;

    if (shouldRun !== this.#running) {
      if (shouldRun) this.#startLoop();
      else this.#stopLoop();
    }

    this.#button.dataset.state = this.playing ? "playing" : "paused";
    this.#syncLabel();
  }

  /** Sets the accessible name from the current playing state. */
  #syncLabel() {
    this.#button.setAttribute("aria-label", this.playing ? this.pauseLabel : this.playLabel);
  }

  /** Reflects the current progress on the ring, hiding it at 0 to avoid a round-cap dot. */
  #syncProgress() {
    this.#bar.style.setProperty("--wcag-ui-progresscontrol-progress", String(this.#progress));
    this.#bar.classList.toggle("wcag-ui-progresscontrol__bar--empty", this.#progress === 0);
  }

  /** Begins the animation loop and fires `start`. Restarting a finished one-shot begins a fresh lap. */
  #startLoop() {
    if (!this.loop && this.#progress >= 1) {
      this.#progress = 0;
      this.#syncProgress();
    }

    this.#running = true;
    this.#lastTime = performance.now();
    this.#rafId = requestAnimationFrame(this.#handleFrame);
    this.#emit("start");
  }

  /** Cancels the pending frame and fires `stop`. */
  #stopLoop() {
    this.#running = false;

    if (this.#rafId !== null) {
      cancelAnimationFrame(this.#rafId);
      this.#rafId = null;
    }

    this.#emit("stop");
  }

  /** Toggles playback when the inner button is clicked. */
  #handleClick = () => {
    this.toggle();
  };

  /**
   * Advances the ring by the time since the previous frame.
   *
   * The step is capped at `MAX_DELTA`. Listeners may stop or restart playback
   * while `complete` is dispatched, so the next frame is only scheduled while
   * still running and with nothing already queued.
   *
   * @param {DOMHighResTimeStamp} now
   */
  #handleFrame = (now) => {
    this.#rafId = null;

    const delta = Math.max(0, Math.min(now - this.#lastTime, MAX_DELTA));
    this.#lastTime = now;

    this.#progress += delta / this.duration;

    const completed = this.#progress >= 1;
    if (completed) this.#progress = this.loop ? this.#progress % 1 : 1;

    this.#syncProgress();

    if (completed) {
      this.#emit("complete");
      if (!this.loop) this.playing = false;
    }

    if (this.#running && this.#rafId === null) {
      this.#rafId = requestAnimationFrame(this.#handleFrame);
    }
  };

  /**
   * Dispatches a non-bubbling event carrying the current progress.
   * @param {"start" | "stop" | "complete"} name
   */
  #emit(name) {
    this.dispatchEvent(new CustomEvent(name, { detail: { progress: this.#progress } }));
  }

  /**
   * Focuses the inner button.
   * @param {FocusOptions} [options]
   */
  focus(options) {
    this.#button?.focus(options);
  }

  /** Removes focus from the inner button. */
  blur() {
    this.#button?.blur();
  }

  /** Clicks the inner button, which toggles playback. */
  click() {
    this.#button?.click();
  }
}

if (!customElements.get("wcag-ui-progresscontrol")) {
  customElements.define("wcag-ui-progresscontrol", WCAGUIProgressControl);
}

export { WCAGUIProgressControl };
