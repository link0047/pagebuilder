/**
 * @param {TemplateStringsArray} strings
 * @param {any[]} values
 * @returns {string}
 */
const html = (strings, ...values) => String.raw(strings, ...values);

/**
 * `webkitEnterFullscreen` only exists on iOS Safari, so it isn't part of the standard DOM types.
 * @typedef {HTMLVideoElement & { webkitEnterFullscreen?: () => void }} WebkitVideoElement
 */

/**
 * Accessible video player.
 *
 * @element wcag-ui-video
 *
 * @attr {string} src - URL of a single video source.
 * @attr {string} sources - JSON array of `{ src, type }` objects. Replaces any existing sources.
 * @attr {string} poster - URL of the poster image.
 * @attr {string} title - Accessible name of the player.
 * @attr {"none" | "metadata" | "auto"} preload - Native preload hint. Defaults to "metadata".
 * @attr {boolean} controls - Enables the interactive controls and keyboard shortcuts.
 *
 * Keyboard shortcuts (when `controls` is set):
 * - M: mute / unmute
 * - F: toggle fullscreen
 *   These work anywhere on the page while the video is playing (or when focus is inside the
 *   player), unless the user is typing in a text field.
 *
 * Keyboard shortcuts (when `controls` is set and focus is inside the player):
 * - Space: play / pause
 * - ArrowLeft / ArrowRight: seek 5 seconds
 * - ArrowUp / ArrowDown: volume +/- 10%
 *
 * The progress bar seeks on press and can be dragged with a mouse, touch or pen.
 * Its `aria-valuetext` reads like "1:23 of 4:56".
 */
class WcagUiVideo extends HTMLElement {
  /** @type {HTMLTemplateElement} */
  static template = document.createElement("template");
  static {
    this.template.innerHTML = html`
      <style>
        :host {
          display: block;
          width: 100%;
          max-width: 100%;
        }

        .wcag-ui-video__container {
          position: relative;
          width: 100%;
          background: #000;
          border-radius: 4px;
          overflow: hidden;
        }

        .wcag-ui-video__video {
          width: 100%;
          height: auto;
          display: block;
        }

        .wcag-ui-video__controls {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: linear-gradient(to top, rgba(0, 0, 0, 0.8), transparent);
          position: absolute;
          bottom: 0;
          width: 100%;
          box-sizing: border-box;
        }

        .wcag-ui-video__progress {
          flex: 1;
          height: 6px;
          background: rgba(255, 255, 255, 0.3);
          border-radius: 3px;
          cursor: pointer;
          position: relative;
          touch-action: none;
          -webkit-user-select: none;
          user-select: none;
        }

        .wcag-ui-video__progress-fill {
          height: 100%;
          background: #ff0000;
          border-radius: 3px;
          width: 0%;
        }

        .wcag-ui-video__button {
          background: none;
          border: none;
          color: white;
          cursor: pointer;
          padding: 4px 8px;
          border-radius: 4px;
          transition: background-color 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .wcag-ui-video__button .wcag-ui-video__icon {
          width: 24px;
          height: 24px;
          fill: currentColor;
        }

        .wcag-ui-video__button:hover,
        .wcag-ui-video__button:focus-visible {
          background-color: rgba(255, 255, 255, 0.2);
          outline: 2px solid #4A90E2;
          outline-offset: 2px;
        }

        .wcag-ui-video__time {
          color: white;
          font-size: 12px;
          min-width: 80px;
          text-align: center;
          font-family: system-ui, -apple-system, sans-serif;
        }

        .wcag-ui-video__volume {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .wcag-ui-video__slider {
          width: 60px;
          cursor: pointer;
        }

        .wcag-ui-video__fullscreen {
          margin-left: auto;
        }

        .wcag-ui-video__accessibility {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          clip-path: inset(50%);
          white-space: nowrap;
          border: 0;
        }
      </style>

      <div class="wcag-ui-video__container" role="group" aria-label="Video player" aria-describedby="wcag-ui-video-help">
        <video
          class="wcag-ui-video__video"
          preload="metadata"
          poster=""
        >
          <source src="">
          Your browser does not support the video tag.
        </video>

        <div class="wcag-ui-video__controls" role="group" aria-label="Video player controls">
          <button class="wcag-ui-video__button wcag-ui-video__play-btn" aria-label="Play" title="Play (Space)">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="wcag-ui-video__icon"><path d="M8,5.14V19.14L19,12.14L8,5.14Z" /></svg>
          </button>

          <div class="wcag-ui-video__progress" role="slider" aria-label="Progress" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0" aria-valuetext="0:00 of 0:00" tabindex="0">
            <div class="wcag-ui-video__progress-fill"></div>
          </div>

          <div class="wcag-ui-video__time">
            <span class="wcag-ui-video__time-current">0:00</span> / <span class="wcag-ui-video__time-duration">0:00</span>
          </div>

          <div class="wcag-ui-video__volume">
            <button class="wcag-ui-video__button wcag-ui-video__volume-btn" aria-label="Mute" title="Mute (M)">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="wcag-ui-video__icon"><path d="M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z" /></svg>
            </button>
            <input type="range" class="wcag-ui-video__slider" min="0" max="100" value="100" aria-label="Volume" title="Volume">
          </div>

          <button class="wcag-ui-video__button wcag-ui-video__fullscreen" aria-label="Fullscreen" title="Fullscreen (F)">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="wcag-ui-video__icon"><path d="M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z" /></svg>
          </button>
        </div>

        <div class="wcag-ui-video__accessibility">
          <p class="wcag-ui-video__accessibility-title">Video</p>
          <p id="wcag-ui-video-help">Use Space to play/pause, M to mute, F for fullscreen, left and right arrow keys to seek, up and down arrow keys to change the volume.</p>
        </div>
      </div>
    `;
  }

  /**
   * @returns {string[]} Attributes that trigger `attributeChangedCallback`.
   */
  static get observedAttributes() {
    return ["src", "sources", "poster", "title", "preload", "controls"];
  }

  /** @type {ShadowRoot} */
  #root;
  /** @type {HTMLVideoElement} */
  #videoElement;
  /** @type {HTMLDivElement} */
  #videoContainer;
  /** @type {AbortController | null} Lives as long as the element is connected. */
  #abortController = null;
  /** @type {AbortController | null} Lives as long as the `controls` attribute is set. */
  #controlsAbortController = null;
  /** @type {boolean} Whether the progress bar is currently being dragged. */
  #isScrubbing = false;
  /** @type {HTMLButtonElement} */
  #playBtn;
  /** @type {SVGPathElement} */
  #playPath;
  /** @type {HTMLDivElement} */
  #progressBar;
  /** @type {HTMLDivElement} */
  #progressFill;
  /** @type {HTMLButtonElement} */
  #volumeBtn;
  /** @type {SVGPathElement} */
  #volumePath;
  /** @type {HTMLInputElement} */
  #volumeSlider;
  /** @type {HTMLButtonElement} */
  #fullscreenBtn;
  /** @type {SVGPathElement} */
  #fullscreenPath;
  /** @type {HTMLSpanElement} */
  #currentTimeSpan;
  /** @type {HTMLSpanElement} */
  #durationSpan;
  /** @type {HTMLParagraphElement} */
  #accessibilityTitle;

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: "open" });

    // Clone template once. Doing this in the constructor (not connectedCallback) means moving
    // the element in the DOM doesn't duplicate the player, and attributeChangedCallback
    // always has elements to work with.
    this.#root.appendChild(WcagUiVideo.template.content.cloneNode(true));

    // Cache video element and controls
    this.#videoContainer = this.#query(".wcag-ui-video__container");
    this.#videoElement = this.#query(".wcag-ui-video__video");
    this.#playBtn = this.#query(".wcag-ui-video__play-btn");
    this.#playPath = this.#query(".wcag-ui-video__play-btn path");
    this.#progressBar = this.#query(".wcag-ui-video__progress");
    this.#progressFill = this.#query(".wcag-ui-video__progress-fill");
    this.#volumeBtn = this.#query(".wcag-ui-video__volume-btn");
    this.#volumePath = this.#query(".wcag-ui-video__volume-btn path");
    this.#volumeSlider = this.#query(".wcag-ui-video__slider");
    this.#fullscreenBtn = this.#query(".wcag-ui-video__fullscreen");
    this.#fullscreenPath = this.#query(".wcag-ui-video__fullscreen path");
    this.#currentTimeSpan = this.#query(".wcag-ui-video__time-current");
    this.#durationSpan = this.#query(".wcag-ui-video__time-duration");
    this.#accessibilityTitle = this.#query(".wcag-ui-video__accessibility-title");
  }

  /**
   * Finds an element in the shadow root. The template is static, so a missing element is a
   * programming error and throws, instead of returning `null` and failing later.
   * @template {Element} T
   * @param {string} selector
   * @returns {T}
   */
  #query(selector) {
    const element = this.#root.querySelector(selector);
    if (!element) throw new Error(`wcag-ui-video: missing element "${selector}"`);
    return /** @type {T} */ (element);
  }

  /**
   * Registers listeners that live as long as the element is connected.
   * @returns {void}
   */
  connectedCallback() {
    this.#abortController = new AbortController();
    const { signal } = this.#abortController;

    // Setup keyboard controls
    this.addEventListener("keydown", (event) => this.#handleKeydown(event), { signal });
    document.addEventListener("keydown", (event) => this.#handleDocumentKeydown(event), { signal });
  }

  /**
   * Removes the listeners registered in `connectedCallback`.
   * @returns {void}
   */
  disconnectedCallback() {
    this.#abortController?.abort();
  }

  /**
   * Applies an observed attribute to the internal elements.
   * @param {string} name - Attribute name.
   * @param {string | null} oldValue
   * @param {string | null} newValue
   * @returns {void}
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;

    switch (name) {
      case "src":
        this.#handleSrcAttribute(newValue);
        break;
      case "sources":
        this.#handleSourcesAttribute(newValue);
        break;
      case "poster":
        this.#handlePosterAttribute(newValue);
        break;
      case "title":
        this.#handleTitleAttribute(newValue);
        break;
      case "preload":
        this.#handlePreloadAttribute(newValue);
        break;
      case "controls":
        // Tear down the previous control listeners (if any) with their own controller,
        // so the connection-level controller and its listeners are never affected.
        this.#controlsAbortController?.abort();
        this.#controlsAbortController = null;

        if (newValue !== null) {
          this.#controlsAbortController = new AbortController();
          this.#setupControls(this.#controlsAbortController.signal);
        }
        break;
    }
  }

  /**
   * @param {string | null} value - Video URL.
   * @returns {void}
   */
  #handleSrcAttribute(value) {
    const source = this.#videoElement.querySelector("source");
    if (source) {
      source.src = value || "";
      // Changing a <source> after the media has started loading has no effect without load()
      this.#videoElement.load();
    }
  }

  /**
   * @param {string | null} value - JSON array of `{ src, type }` objects.
   * @returns {void}
   */
  #handleSourcesAttribute(value) {
    if (!value) return;

    try {
      const sources = JSON.parse(value);
      if (!Array.isArray(sources)) throw new Error("sources must be an array");

      // Remove existing sources
      this.#videoElement.querySelectorAll("source").forEach((el) => el.remove());

      // Add new sources
      sources.forEach(({ src, type }) => {
        const sourceEl = document.createElement("source");
        sourceEl.src = src;
        sourceEl.type = type;
        this.#videoElement.appendChild(sourceEl);
      });

      this.#videoElement.load();
    } catch (error) {
      console.warn("Invalid sources format:", error instanceof Error ? error.message : error);
    }
  }

  /**
   * @param {string | null} value - Poster image URL.
   * @returns {void}
   */
  #handlePosterAttribute(value) {
    this.#videoElement.poster = value || "";
  }

  /**
   * @param {string | null} value - Accessible name of the player.
   * @returns {void}
   */
  #handleTitleAttribute(value) {
    const title = value || "Video player";
    this.#videoContainer.setAttribute("aria-label", title);
    this.#accessibilityTitle.textContent = `Video: ${title}`;
  }

  /**
   * @param {string | null} value - "none", "metadata" or "auto".
   * @returns {void}
   */
  #handlePreloadAttribute(value) {
    this.#videoElement.setAttribute("preload", value || "metadata");
  }

  /**
   * Wires the interactive controls. Every listener uses `signal`, so aborting it removes them all.
   * @param {AbortSignal} signal
   * @returns {void}
   */
  #setupControls(signal) {
    this.#playBtn.addEventListener("click", () => this.#togglePlay(), { signal });
    this.#videoElement.addEventListener("play", () => this.#updatePlayButton(), { signal });
    this.#videoElement.addEventListener("pause", () => this.#updatePlayButton(), { signal });

    this.#videoElement.addEventListener("timeupdate", () => this.#updateProgress(), { signal });
    this.#videoElement.addEventListener("loadedmetadata", () => this.#updateDuration(), { signal });
    this.#progressBar.addEventListener("pointerdown", (event) => this.#startScrub(event), { signal });
    this.#progressBar.addEventListener("pointermove", (event) => this.#scrub(event), { signal });
    this.#progressBar.addEventListener("pointerup", (event) => this.#endScrub(event), { signal });
    this.#progressBar.addEventListener("pointercancel", (event) => this.#endScrub(event), { signal });
    this.#progressBar.addEventListener("keydown", (event) => this.#handleProgressKeydown(event), { signal });

    this.#volumeBtn.addEventListener("click", () => this.#toggleMute(), { signal });
    this.#volumeSlider.addEventListener("input", () => {
      this.#videoElement.volume = Number(this.#volumeSlider.value) / 100;
    }, { signal });
    // The UI follows the video's actual volume, however it was changed (slider, keys, API, browser)
    this.#videoElement.addEventListener("volumechange", () => this.#updateVolume(), { signal });

    this.#fullscreenBtn.addEventListener("click", () => this.#toggleFullscreen(), { signal });
    // Also fires when the user leaves fullscreen with Escape
    this.#videoContainer.addEventListener("fullscreenchange", () => this.#updateFullscreenBtn(), { signal });
  }

  /**
   * Toggles between playing and paused.
   * @returns {void}
   */
  #togglePlay() {
    if (this.#videoElement.paused) {
      this.play().catch((error) => console.warn("Unable to play video:", error.message));
    } else {
      this.#videoElement.pause();
    }
  }

  /**
   * Syncs the play button icon, label and tooltip with the video state.
   * @returns {void}
   */
  #updatePlayButton() {
    const path = this.#playPath;

    if (this.#videoElement.paused) {
      path.setAttribute("d", "M8,5.14V19.14L19,12.14L8,5.14Z");
      this.#playBtn.setAttribute("aria-label", "Play");
      this.#playBtn.title = "Play (Space)";
    } else {
      path.setAttribute("d", "M14,19H18V5H14M6,19H10V5H6V19Z");
      this.#playBtn.setAttribute("aria-label", "Pause");
      this.#playBtn.title = "Pause (Space)";
    }
  }

  /**
   * Syncs the progress fill, current time and slider value with the video.
   * @returns {void}
   */
  #updateProgress() {
    const { currentTime, duration } = this.#videoElement;
    // duration is NaN until metadata has loaded (and Infinity for live streams)
    const percentage =
      Number.isFinite(duration) && duration > 0 ? (currentTime / duration) * 100 : 0;
    this.#progressFill.style.width = percentage + "%";
    this.#currentTimeSpan.textContent = this.#formatTime(currentTime);
    this.#updateProgressAria();
  }

  /**
   * Syncs the duration text and the slider maximum with the video.
   * @returns {void}
   */
  #updateDuration() {
    const { duration } = this.#videoElement;
    this.#durationSpan.textContent = this.#formatTime(duration);
    this.#updateProgressAria();
  }

  /**
   * Syncs `aria-valuenow`, `aria-valuemax` and `aria-valuetext` of the progress bar.
   * Values are in seconds, and the text reads like "1:23 of 4:56". They are only written when the
   * text changes (once per second), so screen readers aren't flooded by `timeupdate`.
   * @returns {void}
   */
  #updateProgressAria() {
    const { currentTime, duration } = this.#videoElement;
    const valueText = `${this.#formatTime(currentTime)} of ${this.#formatTime(duration)}`;
    if (this.#progressBar.getAttribute("aria-valuetext") === valueText) return;

    this.#progressBar.setAttribute("aria-valuenow", String(Math.floor(currentTime)));
    this.#progressBar.setAttribute("aria-valuemax", String(Number.isFinite(duration) ? Math.floor(duration) : 0));
    this.#progressBar.setAttribute("aria-valuetext", valueText);
  }

  /**
   * Seeks to the pointer position on the progress bar. The position is clamped, because while
   * dragging the pointer can be outside the bar.
   * @param {PointerEvent} event
   * @returns {void}
   */
  #seek(event) {
    const { duration } = this.#videoElement;
    if (!Number.isFinite(duration)) return;

    const rect = this.#progressBar.getBoundingClientRect();
    if (!rect.width) return;

    const percentage = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    this.#videoElement.currentTime = percentage * duration;
    // Update right away, `timeupdate` is too infrequent to follow a drag smoothly
    this.#updateProgress();
  }

  /**
   * Starts a drag on the progress bar and seeks to the pressed position.
   * Pointer capture keeps the drag working when the pointer leaves the bar.
   * @param {PointerEvent} event
   * @returns {void}
   */
  #startScrub(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    this.#progressBar.setPointerCapture(event.pointerId);
    this.#isScrubbing = true;
    this.#seek(event);
  }

  /**
   * Seeks while the progress bar is being dragged.
   * @param {PointerEvent} event
   * @returns {void}
   */
  #scrub(event) {
    if (!this.#isScrubbing) return;
    this.#seek(event);
  }

  /**
   * Ends the drag on the progress bar.
   * @param {PointerEvent} event
   * @returns {void}
   */
  #endScrub(event) {
    if (!this.#isScrubbing) return;
    this.#isScrubbing = false;

    if (this.#progressBar.hasPointerCapture(event.pointerId)) {
      this.#progressBar.releasePointerCapture(event.pointerId);
    }
  }

  /**
   * Moves the playback position relative to the current one, clamped to the video length.
   * @param {number} seconds - Positive to seek forward, negative to seek back.
   * @returns {void}
   */
  #seekBy(seconds) {
    const { currentTime, duration } = this.#videoElement;
    if (!Number.isFinite(duration)) return;

    this.#videoElement.currentTime = Math.min(Math.max(currentTime + seconds, 0), duration);
  }

  /**
   * Arrow key seeking on the focused progress bar.
   * @param {KeyboardEvent} event
   * @returns {void}
   */
  #handleProgressKeydown(event) {
    if (event.key === "ArrowRight") {
      this.#seekBy(5);
    } else if (event.key === "ArrowLeft") {
      this.#seekBy(-5);
    } else {
      return;
    }

    event.preventDefault();
    // Without this the host keydown handler would seek a second time
    event.stopPropagation();
  }

  /**
   * Toggles between muted and unmuted.
   * @returns {void}
   */
  #toggleMute() {
    this.#videoElement.muted = !this.#videoElement.muted;
  }

  /**
   * Syncs the volume button icon, label and tooltip with the video.
   * @returns {void}
   */
  #updateVolumeBtnIcon() {
    const path = this.#volumePath;

    if (this.#videoElement.muted || this.#videoElement.volume === 0) {
      // volume-off
      path.setAttribute("d", "M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z");
      this.#volumeBtn.setAttribute("aria-label", "Unmute");
    } else if (this.#videoElement.volume < 0.33) {
      // volume-low
      path.setAttribute("d", "M7,9V15H11L16,20V4L11,9H7Z");
      this.#volumeBtn.setAttribute("aria-label", "Mute");
    } else if (this.#videoElement.volume < 0.67) {
      // volume-medium
      path.setAttribute("d", "M5,9V15H9L14,20V4L9,9M18.5,12C18.5,10.23 17.5,8.71 16,7.97V16C17.5,15.29 18.5,13.76 18.5,12Z");
      this.#volumeBtn.setAttribute("aria-label", "Mute");
    } else {
      // volume-high
      path.setAttribute("d", "M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z");
      this.#volumeBtn.setAttribute("aria-label", "Mute");
    }

    this.#volumeBtn.title = `${this.#volumeBtn.getAttribute("aria-label")} (M)`;
  }

  /**
   * Syncs the whole volume UI (button and slider) with the video.
   * @returns {void}
   */
  #updateVolume() {
    this.#updateVolumeBtnIcon();
    this.#volumeSlider.value = String(Math.round(this.#videoElement.volume * 100));
  }

  /**
   * @returns {boolean} Whether this player is the element currently in fullscreen.
   */
  #isFullscreen() {
    return this.#root.fullscreenElement === this.#videoContainer;
  }

  /**
   * Enters or leaves fullscreen.
   * @returns {void}
   */
  #toggleFullscreen() {
    if (this.#isFullscreen()) {
      document.exitFullscreen();
    } else if (this.#videoContainer.requestFullscreen) {
      this.#videoContainer
        .requestFullscreen()
        .catch((error) => console.warn("Unable to enter fullscreen:", error.message));
    } else {
      // iOS Safari only supports fullscreen on the <video> element itself
      /** @type {WebkitVideoElement} */ (this.#videoElement).webkitEnterFullscreen?.();
    }
  }

  /**
   * Syncs the fullscreen button icon, label and tooltip with the fullscreen state.
   * @returns {void}
   */
  #updateFullscreenBtn() {
    const isFullscreen = this.#isFullscreen();
    const rawPath = isFullscreen
      ? "M14,14H19V16H16V19H14V14M5,14H10V19H8V16H5V14M8,5H10V10H5V8H8V5M19,8V10H14V5H16V8H19Z"
      : "M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z";

    this.#fullscreenPath.setAttribute("d", rawPath);
    this.#fullscreenBtn.setAttribute("aria-label", isFullscreen ? "Exit fullscreen" : "Fullscreen");
    this.#fullscreenBtn.title = isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)";
  }

  /**
   * Keyboard shortcuts while focus is inside the player.
   * @param {KeyboardEvent} event
   * @returns {void}
   */
  #handleKeydown(event) {
    if (!this.hasAttribute("controls")) return;

    // Native controls keep their own behaviour: arrow keys move the volume slider,
    // and Space/Enter activate a focused button (handling Space here as well would toggle twice).
    const target = event.composedPath()[0];
    if (target instanceof HTMLInputElement) return;
    const isButton = target instanceof HTMLButtonElement;

    switch (event.code) {
      case "Space":
        if (isButton) return;
        event.preventDefault();
        this.#togglePlay();
        break;
      case "ArrowRight":
        this.#seekBy(5);
        break;
      case "ArrowLeft":
        this.#seekBy(-5);
        break;
      case "ArrowUp":
        event.preventDefault();
        this.#videoElement.volume = Math.min(this.#videoElement.volume + 0.1, 1);
        break;
      case "ArrowDown":
        event.preventDefault();
        this.#videoElement.volume = Math.max(this.#videoElement.volume - 0.1, 0);
        break;
    }
  }

  /**
   * Global shortcuts. Mute (M) and fullscreen (F) work from anywhere on the page while the video is
   * playing, or whenever focus is inside the player, unless the user is typing in a field.
   * @param {KeyboardEvent} event
   * @returns {void}
   */
  #handleDocumentKeydown(event) {
    if (!this.hasAttribute("controls") || event.defaultPrevented || event.repeat) return;
    if (event.code !== "KeyM" && event.code !== "KeyF") return;
    // Leave browser and OS shortcuts alone, e.g. Ctrl+F (find) and Cmd+M (minimize)
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    // composedPath() sees through shadow roots, document.activeElement would only report the host
    const path = event.composedPath();
    const isFocusInside = path.includes(this);
    if (this.#videoElement.paused && !isFocusInside) return;
    if (this.#isEditable(path[0])) return;

    event.preventDefault();
    if (event.code === "KeyM") {
      this.#toggleMute();
    } else {
      this.#toggleFullscreen();
    }
  }

  /**
   * @param {EventTarget | null} target
   * @returns {boolean} Whether `target` is a place where the user types text, so shortcuts must
   * not fire. Sliders, checkboxes and buttons don't count.
   */
  #isEditable(target) {
    if (!(target instanceof HTMLElement)) return false;

    if (target instanceof HTMLInputElement) {
      const nonTextTypes = ["button", "checkbox", "color", "file", "image", "radio", "range", "reset", "submit"];
      return !nonTextTypes.includes(target.type);
    }

    return (
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      target.isContentEditable
    );
  }

  /**
   * @param {number} seconds
   * @returns {string} "m:ss", or "h:mm:ss" for videos an hour or longer. "0:00" for invalid input.
   */
  #formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${mins}:${String(secs).padStart(2, "0")}`;
  }

  // Public API

  /**
   * Starts playback. A play request interrupted by a quick `pause()` is not treated as an error.
   * @returns {Promise<void>} Rejects if the browser blocks playback (e.g. autoplay policy).
   */
  async play() {
    try {
      await this.#videoElement.play();
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== "AbortError") throw error;
    }
  }

  /**
   * Pauses playback.
   * @returns {void}
   */
  pause() {
    this.#videoElement.pause();
  }

  /**
   * @param {number} value - Volume from 0 (silent) to 1 (full). Out of range values are clamped.
   * @returns {void}
   */
  setVolume(value) {
    this.#videoElement.volume = Math.max(0, Math.min(1, value));
  }

  /**
   * @param {number} time - Playback position in seconds.
   * @returns {void}
   */
  setCurrentTime(time) {
    this.#videoElement.currentTime = time;
  }
}

customElements.define("wcag-ui-video", WcagUiVideo);
