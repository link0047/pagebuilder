/**
 * @param {TemplateStringsArray} strings
 * @param {any[]} values
 * @returns {string}
 */
const html = (strings, ...values) => String.raw(strings, ...values);

/** How far outside the viewport a `loading="lazy"` video starts loading: one screen above and below. */
const LAZY_ROOT_MARGIN = "100% 0px";

/**
 * Hero video: no controls, just the video features, with an overlay for the content on top.
 *
 * @element spn-ui-video
 *
 * @attr {string} src - URL of the video. Takes priority over slotted `<source>` elements, so it
 *   can't switch with the viewport. Use `<source media="...">` for that.
 * @attr {string} poster - URL of the poster image, shown until the video can play (and kept for
 *   reduced motion).
 * @attr {"none" | "metadata" | "auto"} preload - Native preload hint. Defaults to "auto".
 * @attr {boolean} autoplay - On by default. `autoplay="false"` keeps the video paused until
 *   `play()` is called.
 * @attr {boolean} loop - On by default. `loop="false"` plays the video once.
 * @attr {boolean} muted - On by default. `muted="false"` unmutes it, but browsers block unmuted
 *   autoplay, so the video then stays on its poster until `play()` is called from a user gesture.
 * @attr {number} playback-rate - Playback speed, for example `0.5` for slow motion. Defaults to 1.
 * @attr {boolean} pause-offscreen - On by default. Pauses the video while it is scrolled out of
 *   view and resumes it when it comes back. `pause-offscreen="false"` keeps it playing.
 * @attr {boolean} respect-reduced-motion - On by default. With the `prefers-reduced-motion: reduce`
 *   setting the video doesn't autoplay and shows its poster. `respect-reduced-motion="false"` plays anyway.
 * @attr {boolean} respect-data-saver - On by default. With the browser's data saver on (where it can
 *   be detected) the video doesn't load or play and the poster stays. `respect-data-saver="false"` plays anyway.
 * @attr {"eager" | "lazy"} loading - When the browser requests the video, like on an `<img>`.
 *   `eager` (default) starts right away: use it for a hero at the top of the page. `lazy` waits until
 *   the video is within about a screen of the viewport: use it for everything further down.
 * @attr {"high" | "low" | "auto"} fetchpriority - How urgently the video and its poster are
 *   requested, like on an `<img>`. Browsers don't support the attribute on `<video>`, so the component
 *   acts on it: `high` preloads the poster at high priority (a hero poster is often the largest
 *   contentful paint) and `low` holds the video back until the page has finished loading and gone idle,
 *   so it doesn't compete with critical resources. `auto` (default) does neither.
 *
 * @slot - `<source>` elements, written as they would be inside a native `<video>`. The first one
 *   whose `media` query matches (and whose `type` the browser can play) is used, and the player
 *   switches when the query stops matching. A source without `media` matches always, so put it last.
 * @slot overlay - Content on top of the video (a heading, a call to action). Clicks and focus work
 *   normally in it.
 *
 * @fires sourcechange - After the player has switched to another video. `detail` is
 *   `{ src: string, media: string | null }`.
 *
 * @cssprop [--spn-ui-video-background=#000] - Background behind the video.
 * @cssprop [--spn-ui-video-border-radius=0] - Corner radius.
 * @cssprop [--spn-ui-video-aspect-ratio=16 / 9] - Shape of the player. Ignored when the
 *   element has an explicit height.
 * @cssprop [--spn-ui-video-min-height=0] - Minimum height.
 * @cssprop [--spn-ui-video-object-fit=cover] - How the video fills the player.
 * @cssprop [--spn-ui-video-object-position=center] - Which part of the video stays in view when it is cropped.
 * @cssprop [--spn-ui-video-transition-duration=0.5s] - Crossfade when the video switches.
 * @cssprop [--spn-ui-video-scrim=transparent] - Any CSS `background` laid over the video, below
 *   the overlay, for example `rgba(0, 0, 0, 0.4)` or a gradient. Makes overlay text readable.
 * @cssprop [--spn-ui-video-overlay-color=#fff] - Text color of the overlay.
 * @cssprop [--spn-ui-video-overlay-padding=clamp(1rem, 4vw, 3.5rem)] - Space between the edge and the overlay content.
 * @cssprop [--spn-ui-video-overlay-align-items=flex-start] - Horizontal alignment of the overlay content.
 * @cssprop [--spn-ui-video-overlay-justify-content=flex-end] - Vertical alignment of the overlay content.
 * @cssprop [--spn-ui-video-overlay-text-align=left] - Text alignment of the overlay content.
 *
 * @csspart video - The two video elements.
 * @csspart scrim - The layer between the video and the overlay.
 * @csspart overlay - The overlay container.
 *
 * The overlay content sits at the bottom left by default, like a hero banner. The alignment variables
 * move it, for example `--spn-ui-video-overlay-justify-content: center` for a centered block.
 *
 * Performance: the video is only downloaded when it is going to play. With reduced motion, with data
 * saver on, or with `autoplay="false"` the page loads the poster only, until `play()` is called.
 * `loading` and `fetchpriority` decide when the download starts. Playback pauses while the tab is
 * hidden or the video is off screen. Nothing runs on `timeupdate`, and a source switch loads the
 * new video out of sight, so it never interrupts playback.
 *
 * For the best largest-contentful-paint, also add `<link rel="preload" as="image" href="poster.jpg"
 * fetchpriority="high">` to the page's `<head>`. The component adds one itself for `fetchpriority="high"`,
 * but only once its script has run.
 *
 * The video is decorative: it is hidden from assistive technology, and everything that carries
 * meaning belongs in the overlay.
 *
 * When the source changes (the viewport crosses a `media` query), the new video loads out of sight,
 * is moved to the current playback position, and then fades in over the old one, so the page never
 * flashes the poster.
 *
 * Moving content that plays for more than five seconds needs a way to pause it (WCAG 2.2.2). The
 * component has no controls, so either place your own button in the overlay and call `pause()` and
 * `play()`, or rely on the reduced-motion handling and tell users about the setting.
 */
class SpnUiVideo extends HTMLElement {
  /** @type {HTMLTemplateElement} */
  static template = document.createElement("template");
  static {
    this.template.innerHTML = html`
      <style>
        :host {
          --_fade: var(--spn-ui-video-transition-duration, 0.5s);

          display: block;
          position: relative;
          overflow: hidden;
          isolation: isolate;
          aspect-ratio: var(--spn-ui-video-aspect-ratio, 16 / 9);
          min-height: var(--spn-ui-video-min-height, 0);
          background: var(--spn-ui-video-background, #000);
          border-radius: var(--spn-ui-video-border-radius, 0);
        }

        :host([hidden]) {
          display: none;
        }

        .spn-ui-video__video {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: var(--spn-ui-video-object-fit, cover);
          object-position: var(--spn-ui-video-object-position, center);
          pointer-events: none;
        }

        /* The active video fades in on top. The one it replaces stays fully visible beneath it for
           the length of the fade, and is only hidden once it is covered. */
        .spn-ui-video__video[data-active] {
          z-index: 2;
          opacity: 1;
          transition: opacity var(--_fade) ease;
        }

        .spn-ui-video__video:not([data-active]) {
          z-index: 1;
          opacity: 0;
          transition: opacity 0s linear var(--_fade);
        }

        .spn-ui-video__scrim {
          position: absolute;
          inset: 0;
          z-index: 3;
          background: var(--spn-ui-video-scrim, transparent);
          pointer-events: none;
        }

        .spn-ui-video__overlay {
          position: absolute;
          inset: 0;
          z-index: 4;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          align-items: var(--spn-ui-video-overlay-align-items, flex-start);
          justify-content: var(--spn-ui-video-overlay-justify-content, flex-end);
          padding: var(--spn-ui-video-overlay-padding, clamp(1rem, 4vw, 3.5rem));
          color: var(--spn-ui-video-overlay-color, #fff);
          text-align: var(--spn-ui-video-overlay-text-align, left);
        }

        /* Slotted <source> elements are read by script, never rendered */
        .spn-ui-video__source-slot {
          display: none;
        }

        @media (prefers-reduced-motion: reduce) {
          .spn-ui-video__video,
          .spn-ui-video__video[data-active],
          .spn-ui-video__video:not([data-active]) {
            transition: none;
          }
        }
      </style>

      <video class="spn-ui-video__video" part="video" data-active muted loop playsinline preload="auto" tabindex="-1" aria-hidden="true" disablepictureinpicture disableremoteplayback></video>
      <video class="spn-ui-video__video" part="video" muted loop playsinline preload="auto" tabindex="-1" aria-hidden="true" disablepictureinpicture disableremoteplayback></video>

      <div class="spn-ui-video__scrim" part="scrim"></div>
      <div class="spn-ui-video__overlay" part="overlay"><slot name="overlay"></slot></div>

      <slot class="spn-ui-video__source-slot"></slot>
    `;
  }

  /**
   * @returns {string[]} Attributes that trigger `attributeChangedCallback`.
   */
  static get observedAttributes() {
    return [
      "src",
      "poster",
      "preload",
      "autoplay",
      "loop",
      "muted",
      "playback-rate",
      "pause-offscreen",
      "respect-reduced-motion",
      "respect-data-saver",
      "loading",
      "fetchpriority"
    ];
  }

  /** @type {ShadowRoot} */
  #root;
  /** @type {HTMLVideoElement[]} Two videos, so a new source can load out of sight and then fade in. */
  #videos;
  /** @type {number} Index in `#videos` of the video that is shown. */
  #active = 0;
  /** @type {HTMLSlotElement} */
  #defaultSlot;
  /** @type {AbortController | null} Lives as long as the element is connected. */
  #abortController = null;
  /** @type {AbortController | null} Listeners for the `media` queries of the slotted sources. */
  #mediaAbortController = null;
  /** @type {MutationObserver | null} Watches attribute changes on slotted `<source>` elements. */
  #slottedObserver = null;
  /** @type {IntersectionObserver | null} */
  #observer = null;
  /** @type {MediaQueryList} */
  #reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  /** @type {boolean} Whether the element is (partly) in the viewport. Unknown until the observer reports. */
  #isVisible = false;
  /** @type {boolean} Whether the element is within about a screen of the viewport (for `loading="lazy"`). */
  #isNear = false;
  /** @type {boolean} Whether the page has finished loading and gone idle (for `fetchpriority="low"`). */
  #isIdle = false;
  /** @type {IntersectionObserver | null} */
  #nearObserver = null;
  /** @type {"play" | "pause" | null} The last explicit `play()` or `pause()` call, which beats autoplay. */
  #manual = null;
  /** @type {string | null} The URL that is shown, or loading to be shown. */
  #targetUrl = null;
  /** @type {number} Counts source switches, so an outdated one can tell it was replaced. */
  #switchToken = 0;
  /** @type {number} Id of the timer that frees the video that was replaced. */
  #releaseTimer = 0;

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: "open" });

    // Clone template once, so moving the element in the DOM doesn't duplicate the player
    this.#root.appendChild(SpnUiVideo.template.content.cloneNode(true));

    this.#videos = /** @type {HTMLVideoElement[]} */ (
      Array.from(this.#root.querySelectorAll(".spn-ui-video__video"))
    );
    this.#defaultSlot = this.#query(".spn-ui-video__source-slot");

    for (const video of this.#videos) this.#configure(video);

    this.#defaultSlot.addEventListener("slotchange", () => this.#handleSlotChange());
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
    if (!element) throw new Error(`spn-ui-video: missing element "${selector}"`);
    return /** @type {T} */ (element);
  }

  /**
   * @returns {HTMLVideoElement} The video that is shown.
   */
  get #activeVideo() {
    return this.#videos[this.#active];
  }

  /**
   * @returns {HTMLVideoElement} The video that is hidden, and loads the next source.
   */
  get #standbyVideo() {
    return this.#videos[1 - this.#active];
  }

  /**
   * Registers listeners that live as long as the element is connected, then loads the video.
   * @returns {void}
   */
  connectedCallback() {
    this.#abortController = new AbortController();
    const { signal } = this.#abortController;

    this.#reducedMotion.addEventListener("change", () => this.#applyPlayback(), { signal });
    document.addEventListener("visibilitychange", () => this.#applyPlayback(), { signal });

    // Some browsers (iOS in low power mode, for one) refuse to autoplay until the user touches
    // the page. Trying again on the first touch or click gets the video going.
    document.addEventListener("pointerdown", () => this.#applyPlayback(), { signal, passive: true });

    this.#observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      this.#isVisible = entry.isIntersecting;
      this.#applyPlayback();
    });
    this.#observer.observe(this);

    // A second observer with a margin, to start a lazy video before it scrolls into view
    this.#nearObserver = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      this.#isNear = entry.isIntersecting;
      this.#applyPlayback();
    }, { rootMargin: LAZY_ROOT_MARGIN });
    this.#nearObserver.observe(this);

    // slotchange covers sources being added or removed, but not their attributes changing
    this.#slottedObserver = new MutationObserver((records) => {
      const isSlottedSource = records.some(
        ({ target }) => target instanceof HTMLSourceElement && target.parentElement === this
      );
      if (isSlottedSource) this.#handleSlotChange();
    });
    this.#slottedObserver.observe(this, {
      attributes: true,
      subtree: true,
      attributeFilter: ["src", "type", "media"]
    });

    this.#preloadPoster();
    this.#waitForIdle();
    this.#watchMedia();
    this.#updateSource();
    this.#applyPlayback();
  }

  /**
   * Removes everything registered in `connectedCallback`. The browser pauses the videos itself
   * when they leave the document, and `connectedCallback` resumes them when they come back.
   * @returns {void}
   */
  disconnectedCallback() {
    this.#abortController?.abort();
    this.#mediaAbortController?.abort();
    this.#observer?.disconnect();
    this.#observer = null;
    this.#nearObserver?.disconnect();
    this.#nearObserver = null;
    this.#slottedObserver?.disconnect();
    this.#slottedObserver = null;
  }

  /**
   * Applies an observed attribute.
   * @param {string} name - Attribute name.
   * @param {string | null} oldValue
   * @param {string | null} newValue
   * @returns {void}
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;

    switch (name) {
      case "src":
        this.#updateSource();
        break;
      case "poster":
      case "preload":
      case "loop":
      case "muted":
      case "playback-rate":
        for (const video of this.#videos) this.#configure(video);
        if (name === "poster") this.#preloadPoster();
        break;
      case "autoplay":
      case "pause-offscreen":
      case "respect-reduced-motion":
      case "respect-data-saver":
      case "loading":
        this.#applyPlayback();
        break;
      case "fetchpriority":
        this.#preloadPoster();
        this.#waitForIdle();
        this.#applyPlayback();
        break;
    }
  }

  /**
   * Reads an attribute that is on unless it is set to `"false"`.
   * @param {string} name
   * @returns {boolean}
   */
  #flag(name) {
    const value = this.getAttribute(name);
    if (value === null) return true;
    return value.trim().toLowerCase() !== "false";
  }

  /**
   * Applies the playback attributes to one of the two videos.
   * @param {HTMLVideoElement} video
   * @returns {void}
   */
  #configure(video) {
    const muted = this.#flag("muted");
    video.muted = muted;
    // The attribute matters too: some browsers check it, not the property, before they autoplay
    video.toggleAttribute("muted", muted);
    video.loop = this.#flag("loop");

    const rate = Number(this.getAttribute("playback-rate"));
    const playbackRate = Number.isFinite(rate) && rate > 0 ? rate : 1;
    video.defaultPlaybackRate = playbackRate;
    video.playbackRate = playbackRate;

    const preload = this.getAttribute("preload");
    video.preload = preload === "none" || preload === "metadata" ? preload : "auto";

    video.poster = this.getAttribute("poster") || "";
  }

  /**
   * Called when slotted sources are added, removed or changed.
   * @returns {void}
   */
  #handleSlotChange() {
    this.#watchMedia();
    this.#updateSource();
  }

  /**
   * Listens to the `media` query of every slotted source, so the video switches when the viewport
   * crosses a breakpoint. Replaces the listeners of the previous call.
   * @returns {void}
   */
  #watchMedia() {
    this.#mediaAbortController?.abort();
    this.#mediaAbortController = new AbortController();
    const { signal } = this.#mediaAbortController;

    for (const element of this.#defaultSlot.assignedElements({ flatten: true })) {
      if (element instanceof HTMLSourceElement && element.media) {
        window.matchMedia(element.media).addEventListener("change", () => this.#updateSource(), { signal });
      }
    }
  }

  /**
   * Picks the video that fits the current conditions.
   * `src` wins, like on a native `<video>`. Otherwise it is the first slotted `<source>` whose `media`
   * query matches and whose `type` the browser can play.
   * @returns {{ url: string, media: string | null } | null}
   */
  #chooseSource() {
    const attribute = this.getAttribute("src");
    if (attribute) {
      try {
        return { url: new URL(attribute, document.baseURI).href, media: null };
      } catch {
        console.warn(`spn-ui-video: invalid src "${attribute}".`);
        return null;
      }
    }

    const probe = this.#videos[0];
    for (const element of this.#defaultSlot.assignedElements({ flatten: true })) {
      if (!(element instanceof HTMLSourceElement) || !element.src) continue;
      if (element.media && !window.matchMedia(element.media).matches) continue;
      if (element.type && probe.canPlayType(element.type) === "") continue;
      return { url: element.src, media: element.media || null };
    }
    return null;
  }

  /**
   * Switches to the video that fits, if it isn't the one that is already shown or loading.
   * @returns {void}
   */
  #updateSource() {
    const choice = this.#chooseSource();
    const url = choice ? choice.url : null;
    if (url === this.#targetUrl) return;

    // Nothing is shown yet and the video shouldn't load yet (a lazy video far from the viewport,
    // low priority before the page is idle, reduced motion, data saver): leave it unloaded, so the
    // page only downloads the poster. `#applyPlayback` calls this again when that changes.
    if (choice && !this.#activeVideo.hasAttribute("src") && !this.#shouldLoad()) return;

    this.#targetUrl = url;
    if (choice) {
      this.#switchTo(choice);
    } else {
      this.#clearSources();
    }
  }

  /**
   * Empties both videos, which brings back the poster.
   * @returns {void}
   */
  #clearSources() {
    this.#switchToken++;
    for (const video of this.#videos) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
  }

  /**
   * Loads a source into the hidden video, moves it to the playback position of the visible one,
   * and then fades it in. Another switch that starts before this one is ready replaces it.
   * @param {{ url: string, media: string | null }} choice
   * @returns {void}
   */
  #switchTo({ url, media }) {
    const token = ++this.#switchToken;
    const isOutdated = () => token !== this.#switchToken;

    const current = this.#activeVideo;
    const next = this.#standbyVideo;
    const resumeAt = current.hasAttribute("src") ? current.currentTime : 0;

    this.#configure(next);
    next.src = url;

    const activate = () => {
      if (isOutdated()) return;
      this.#activate(next);
      // The conditions (viewport, visibility) may have changed while it loaded
      this.#updateSource();
      this.#applyPlayback();
      this.dispatchEvent(new CustomEvent("sourcechange", { detail: { src: url, media } }));
    };

    next.addEventListener("error", () => {
      if (!isOutdated()) console.warn(`spn-ui-video: unable to load "${url}".`);
    }, { once: true });

    next.addEventListener("loadedmetadata", () => {
      if (isOutdated()) return;

      // A shorter video continues from the same point in its loop
      const target = next.duration > 0 ? resumeAt % next.duration : 0;
      if (target > 0) {
        // The frame is only there once the seek has finished
        next.addEventListener("seeked", activate, { once: true });
        next.currentTime = target;
      } else {
        next.addEventListener("loadeddata", activate, { once: true });
      }
    }, { once: true });
  }

  /**
   * Shows `video`, and frees the one it replaces once the fade has covered it.
   * @param {HTMLVideoElement} video
   * @returns {void}
   */
  #activate(video) {
    const previous = this.#activeVideo;
    this.#active = this.#videos.indexOf(video);
    previous.removeAttribute("data-active");
    video.setAttribute("data-active", "");
    previous.pause();

    // Clearing it right away would show its poster in the middle of the fade
    const token = this.#switchToken;
    window.clearTimeout(this.#releaseTimer);
    this.#releaseTimer = window.setTimeout(() => {
      // A newer switch has already reused this video
      if (token !== this.#switchToken || previous === this.#activeVideo) return;
      previous.removeAttribute("src");
      previous.load();
    }, this.#fadeDuration() + 50);
  }

  /**
   * @returns {number} Length of the crossfade in milliseconds.
   */
  #fadeDuration() {
    const raw = getComputedStyle(this.#activeVideo).transitionDuration.split(",")[0].trim();
    const value = parseFloat(raw);
    if (Number.isNaN(value)) return 0;
    return raw.endsWith("ms") ? value : value * 1000;
  }

  /**
   * Decides whether the first video may be downloaded yet.
   * Once a video is shown, source switches always go ahead.
   * @returns {boolean}
   */
  #shouldLoad() {
    if (this.#manual === "pause") return false;
    if (this.#manual === "play") return true;
    if (this.#flag("respect-reduced-motion") && this.#reducedMotion.matches) return false;
    if (this.#flag("respect-data-saver") && this.#isDataSaver()) return false;
    if (!this.#flag("autoplay")) return false;
    if (this.#fetchPriority() === "low" && !this.#isIdle) return false;
    return this.#loadingMode() !== "lazy" || this.#isNear;
  }

  /**
   * Decides whether the video should be playing right now.
   * An explicit `pause()` beats everything and an explicit `play()` beats autoplay and reduced
   * motion. A video that is scrolled out of view is paused either way, unless that is turned off.
   * @returns {boolean}
   */
  #shouldPlay() {
    if (this.#manual === "pause" || document.hidden) return false;
    if (this.#flag("pause-offscreen") && !this.#isVisible) return false;
    if (this.#manual === "play") return true;
    if (this.#flag("respect-reduced-motion") && this.#reducedMotion.matches) return false;
    if (this.#flag("respect-data-saver") && this.#isDataSaver()) return false;
    return this.#flag("autoplay");
  }

  /**
   * @returns {boolean} Whether the browser reports that the user wants to save data. Only some
   * browsers expose this, the others count as "no".
   */
  #isDataSaver() {
    const connection = /** @type {{ saveData?: boolean } | undefined} */ (
      /** @type {any} */ (navigator).connection
    );
    return connection?.saveData === true;
  }

  /**
   * Plays or pauses the visible video to match `#shouldPlay()`.
   * @returns {void}
   */
  #applyPlayback() {
    const video = this.#activeVideo;
    if (!video.hasAttribute("src")) {
      // Nothing is loaded yet: start loading as soon as that is allowed
      if (this.#shouldLoad()) this.#updateSource();
      return;
    }

    if (this.#shouldPlay()) {
      if (video.paused) {
        video.play().catch((error) => {
          // An interrupted request is normal, a blocked one leaves the poster until the next touch
          if (!(error instanceof DOMException) || error.name !== "AbortError") {
            console.warn("spn-ui-video: unable to play:", error.message);
          }
        });
      }
    } else if (!video.paused) {
      video.pause();
    }
  }

  /**
   * @returns {"eager" | "lazy"}
   */
  #loadingMode() {
    return this.getAttribute("loading")?.trim().toLowerCase() === "lazy" ? "lazy" : "eager";
  }

  /**
   * @returns {"high" | "low" | "auto"}
   */
  #fetchPriority() {
    const value = this.getAttribute("fetchpriority")?.trim().toLowerCase();
    return value === "high" || value === "low" ? value : "auto";
  }

  /**
   * With `fetchpriority="high"`, preloads the poster at high priority. Browsers have no such hint
   * for a video's poster, but they do for `<link rel="preload" as="image">`. A poster that is
   * already preloaded, by the page or by an earlier call, is left alone.
   * @returns {void}
   */
  #preloadPoster() {
    const poster = this.getAttribute("poster");
    if (!poster || this.#fetchPriority() !== "high") return;

    let href;
    try {
      href = new URL(poster, document.baseURI).href;
    } catch {
      return;
    }

    for (const link of document.head.querySelectorAll("link")) {
      if (link.rel === "preload" && link.href === href) return;
    }

    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = href;
    link.setAttribute("fetchpriority", "high");
    document.head.append(link);
  }

  /**
   * With `fetchpriority="low"`, waits for the page to finish loading and the browser to go idle
   * before the video may load, so it doesn't compete with critical resources.
   * @returns {void}
   */
  #waitForIdle() {
    const signal = this.#abortController?.signal;
    if (!signal || this.#fetchPriority() !== "low" || this.#isIdle) return;

    const settle = () => {
      const done = () => {
        this.#isIdle = true;
        this.#applyPlayback();
      };
      // Safari has no requestIdleCallback. Test the property with typeof: an `in` check makes
      // TypeScript narrow `window` to `never` in the else branch, because its DOM types always declare it.
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(done, { timeout: 2000 });
      } else {
        window.setTimeout(done, 200);
      }
    };

    if (document.readyState === "complete") {
      settle();
    } else {
      window.addEventListener("load", settle, { once: true, signal });
    }
  }

  // Public API

  /**
   * @returns {"eager" | "lazy"} Reflects the `loading` attribute.
   */
  get loading() {
    return this.#loadingMode();
  }

  /**
   * @param {"eager" | "lazy"} value
   */
  set loading(value) {
    this.setAttribute("loading", value);
  }

  /**
   * @returns {"high" | "low" | "auto"} Reflects the `fetchpriority` attribute.
   */
  get fetchPriority() {
    return this.#fetchPriority();
  }

  /**
   * @param {"high" | "low" | "auto"} value
   */
  set fetchPriority(value) {
    this.setAttribute("fetchpriority", value);
  }

  /**
   * @returns {number} Playback position of the video that is shown, in seconds.
   */
  get currentTime() {
    return this.#activeVideo.currentTime;
  }

  /**
   * @returns {number} Length of the video that is shown, in seconds. `NaN` until it has loaded.
   */
  get duration() {
    return this.#activeVideo.duration;
  }

  /**
   * @returns {boolean} Whether the video is paused.
   */
  get paused() {
    return this.#activeVideo.paused;
  }

  /**
   * @returns {string} URL of the video that is shown, or an empty string.
   */
  get currentSrc() {
    return this.#activeVideo.currentSrc;
  }

  /**
   * Starts playback, even with `autoplay="false"` or with reduced motion on. A video scrolled out
   * of view still waits until it is back (unless `pause-offscreen="false"`).
   * @returns {Promise<void>} Rejects if the browser blocks playback (for example unmuted, without a user gesture).
   */
  async play() {
    this.#manual = "play";
    const video = this.#activeVideo;
    if (!video.hasAttribute("src")) {
      // Starts loading now, and plays once the first video is shown
      this.#applyPlayback();
      return;
    }
    if (!this.#shouldPlay()) return;

    try {
      await video.play();
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== "AbortError") throw error;
    }
  }

  /**
   * Pauses playback, and keeps the video paused, also after a source switch or scrolling back
   * into view, until `play()` is called.
   * @returns {void}
   */
  pause() {
    this.#manual = "pause";
    this.#activeVideo.pause();
  }
}

if (!customElements.get("spn-ui-video")) {
  customElements.define("spn-ui-video", SpnUiVideo);
}
