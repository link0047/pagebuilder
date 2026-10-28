import { getContext, setContext } from "svelte";

const CAROUSEL_KEY = Symbol("CAROUSEL");
const CLONE_KEY = Symbol("CAROUSEL_CLONE");
const SLIDE_SELECTOR = "[data-wcag-ui-carousel-slide]";
const SLIDE_HEIGHT_VAR = "--wcag-ui-carousel-slide-height";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export type Breakpoint = {
  slidesPerView?: number;
  slidesPerGroup?: number;
  gap?: string;
};

export type AutoplayOptions = {
  /** Milliseconds each slide stays before advancing. At least 500. */
  delay?: number;
  /** Pause while a mouse or pen hovers the carousel. */
  pauseOnHover?: boolean;
  /** Pause while focus is inside the carousel. */
  pauseOnFocus?: boolean;
  /** Stop for good when the user clicks an arrow or swipes. */
  stopOnInteraction?: boolean;
  /** Stop on the last slide instead of rewinding. Ignored with `loop`. */
  stopOnLastSlide?: boolean;
  /** Advance backwards. */
  reverse?: boolean;
  /** Show the pause/play button. Turning it off removes the only pause control, which WCAG 2.2.2 requires for anything that moves for more than 5 seconds. */
  button?: boolean;
};

export type ResolvedAutoplay = Required<AutoplayOptions>;

export type CarouselScrollBehavior = "auto" | "smooth" | "instant";

export type CarouselConfig = {
  slidesPerView: number;
  slidesPerGroup: number;
  gap: string;
  breakpoints?: Record<string, Breakpoint>;
  loop: boolean;
};

/** One real (non-clone) slide. `element` is set once the item is in the DOM. */
export type CarouselSlide = { element: HTMLElement | null };

export const AUTOPLAY_DEFAULTS: ResolvedAutoplay = {
  delay: 5000,
  pauseOnHover: true,
  pauseOnFocus: true,
  stopOnInteraction: true,
  stopOnLastSlide: false,
  reverse: false,
  button: true,
};

export function resolveAutoplay(raw: boolean | AutoplayOptions | null | undefined): ResolvedAutoplay | null {
  if (!raw) return null;
  const merged = { ...AUTOPLAY_DEFAULTS, ...(raw === true ? {} : raw) };
  const delay = Number(merged.delay);
  merged.delay = Number.isFinite(delay) ? Math.max(500, delay) : AUTOPLAY_DEFAULTS.delay;
  return merged;
}

class CarouselState {
  /** Fallback debounce for browsers without a reliable scrollend event. */
  static #SCROLL_END_DELAY = 120;
  /** How often a settle that came to rest short of its target re-issues the scroll. */
  static #SETTLE_RETRIES = 2;

  // Effective layout: the base values, or those of the matching breakpoint.
  slidesPerView = $state(2);
  slidesPerGroup = $state(1);
  gap = $state("1rem");
  loop = $state(false);

  /** Autoplay settings, or null when autoplay is off. */
  autoplay = $state.raw<ResolvedAutoplay | null>(null);
  /** False once the user pauses or interaction stops autoplay. Hover and focus pauses do not change it. */
  playing = $state(false);

  /** Builds the accessible name of each slide. */
  slideLabel = $state.raw<(position: number, total: number) => string>((position, total) => `${position} of ${total}`);

  #current = $state(1);
  #slides = $state.raw<CarouselSlide[]>([]);

  // Config before breakpoints.
  #base = { slidesPerView: 2, slidesPerGroup: 1, gap: "1rem" };
  #breakpoints: Array<{ mql: MediaQueryList; config: Breakpoint }> = [];
  #breakpointKey = "";
  #breakpointController: AbortController | null = null;

  #root: HTMLElement | null = null;
  #viewport: HTMLElement | null = null;
  #track: HTMLElement | null = null;

  #visibility: IntersectionObserver | null = null;
  #resizeObserver: ResizeObserver | null = null;
  #mutationObserver: MutationObserver | null = null;
  #lastWidth = NaN;
  #repositionRaf = 0;
  #sortQueued = false;
  #sortedCount = 0;

  #supportsScrollEnd = false;
  #scrollEndTimer = 0;
  /**
   * The intended position of an in-flight programmatic scroll, or null when none. Lets the
   * settle handler tell our own scroll from a swipe, and finish the trip if it stopped short.
   * In a loop this is a "virtual" position: 1..total are the real slides, 0 and below and
   * total + 1 and above address the copies.
   */
  #programmaticTarget: number | null = null;
  #programmaticClearTimer = 0;
  #retries = 0;

  // --- Autoplay ---
  #autoplayTimer = 0;
  #hover = false;
  #focus = false;
  #offscreen = false;
  #autoplayObserver: IntersectionObserver | null = null;

  // --- Equal height ---
  #equalHeight = "";
  #equalHeightSamples = NaN;
  #equalHeightRaf = 0;
  #equalHeightImages = new Set<HTMLImageElement>();

  constructor(options: { slidesPerView?: number; slidesPerGroup?: number; gap?: string; startingIndex?: number } = {}) {
    const { slidesPerView = 2, slidesPerGroup = 1, gap = "1rem", startingIndex = 1 } = options;
    this.#base = { slidesPerView, slidesPerGroup, gap };
    this.slidesPerView = slidesPerView;
    this.slidesPerGroup = slidesPerGroup;
    this.gap = gap;
    this.#current = startingIndex;
  }

  // ---------------------------------------------------------------------------
  // Derived
  // ---------------------------------------------------------------------------

  get totalSlides(): number {
    return this.#slides.length;
  }

  /** Highest index a slide can be the active (leftmost visible) one. */
  maxSlideIndex = $derived(Math.max(1, Math.floor(this.totalSlides - this.slidesPerView + 1)));

  /** True while the track holds copies at both ends: loop is on and there is more than one view of slides. */
  looping = $derived(this.loop && this.totalSlides > Math.max(1, Math.ceil(this.slidesPerView)));

  isAtStart = $derived(!this.looping && this.currentSlide <= 1);
  isAtEnd = $derived(!this.looping && this.currentSlide >= this.maxSlideIndex);

  totalPages = $derived(
    this.looping
      ? Math.max(0, Math.ceil(this.totalSlides / this.slidesPerGroup))
      : Math.max(0, Math.ceil((this.totalSlides - this.slidesPerView) / this.slidesPerGroup) + 1),
  );

  currentPage = $derived.by(() => {
    const pages = this.totalPages;
    if (pages === 0) return 0;
    // The last position can sit short of a whole group, so it is always the last page.
    if (this.isAtEnd && !this.looping) return pages - 1;
    return Math.min(pages - 1, Math.max(0, Math.round((this.currentSlide - 1) / this.slidesPerGroup)));
  });

  /** The active slide, 1-based, kept within the slides that exist. */
  get currentSlide(): number {
    const total = this.totalSlides;
    if (total === 0) return this.#current;
    return Math.min(Math.max(1, this.#current), this.looping ? total : this.maxSlideIndex);
  }

  /** Whether the autoplay timer is allowed to run right now. */
  get autoplayRunning(): boolean {
    return this.autoplay !== null && this.playing;
  }

  // ---------------------------------------------------------------------------
  // Slide registry
  // ---------------------------------------------------------------------------

  /** Called while a real CarouselItem initialises, so numbering is right on the server too. */
  registerSlide(): CarouselSlide {
    const slide: CarouselSlide = { element: null };
    this.#slides = [...this.#slides, slide];
    return slide;
  }

  attachSlide(slide: CarouselSlide, element: HTMLElement) {
    slide.element = element;
    this.#visibility?.observe(element);
    this.#queueSort();
  }

  detachSlide(slide: CarouselSlide) {
    if (slide.element) this.#visibility?.unobserve(slide.element);
    slide.element = null;
    this.#slides = this.#slides.filter((s) => s !== slide);
    this.#queueSort();
  }

  /** 0-based position of a slide, or -1. Reactive. */
  indexOf(slide: CarouselSlide): number {
    return this.#slides.indexOf(slide);
  }

  /** Items can be added, removed or moved, so put the registry back in document order. */
  #queueSort() {
    if (this.#sortQueued) return;
    this.#sortQueued = true;
    queueMicrotask(() => {
      this.#sortQueued = false;
      const slides = this.#slides;
      if (slides.some((s) => !s.element)) return;
      const sorted = [...slides].sort((a, b) =>
        a.element!.compareDocumentPosition(b.element!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      );
      const reordered = sorted.some((s, i) => s !== slides[i]);
      if (reordered) this.#slides = sorted;
      // Only a change to the slides themselves moves the track. Other mutations inside a slide must not
      // pull the position out from under a swipe.
      if (reordered || slides.length !== this.#sortedCount) this.#schedulePosition();
      this.#sortedCount = slides.length;
    });
  }

  // ---------------------------------------------------------------------------
  // Configuration
  // ---------------------------------------------------------------------------

  /** Called whenever the layout props change. */
  configure(config: CarouselConfig) {
    this.#base = { slidesPerView: config.slidesPerView, slidesPerGroup: config.slidesPerGroup, gap: config.gap };
    this.loop = config.loop;

    const key = JSON.stringify(config.breakpoints ?? null);
    if (key !== this.#breakpointKey) {
      this.#breakpointKey = key;
      this.#teardownBreakpoints();
      this.#breakpointSource = config.breakpoints;
      if (this.#track) this.#setupBreakpoints();
    }
    this.#applyBreakpoint();
  }

  #breakpointSource: Record<string, Breakpoint> | undefined;

  #setupBreakpoints() {
    const source = this.#breakpointSource;
    if (!source || typeof window === "undefined") return;
    const controller = new AbortController();
    this.#breakpointController = controller;

    this.#breakpoints = Object.entries(source)
      .map(([min, config]) => ({ min: Number(min), mql: window.matchMedia(`(min-width: ${min}px)`), config }))
      .sort((a, b) => b.min - a.min)
      .map(({ mql, config }) => ({ mql, config }));

    for (const { mql } of this.#breakpoints) {
      mql.addEventListener("change", this.#applyBreakpoint, { signal: controller.signal });
    }
  }

  #teardownBreakpoints() {
    this.#breakpointController?.abort();
    this.#breakpointController = null;
    this.#breakpoints = [];
  }

  #applyBreakpoint = () => {
    const matched = this.#breakpoints.find(({ mql }) => mql.matches)?.config;
    this.slidesPerView = matched?.slidesPerView ?? this.#base.slidesPerView;
    this.slidesPerGroup = matched?.slidesPerGroup ?? this.#base.slidesPerGroup;
    this.gap = matched?.gap ?? this.#base.gap;
  };

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  /** Connect to the DOM. Returns the function that undoes everything. */
  attach(root: HTMLElement, viewport: HTMLElement, track: HTMLElement): () => void {
    this.#root = root;
    this.#viewport = viewport;
    this.#track = track;
    this.#supportsScrollEnd = "onscrollend" in window;

    const controller = new AbortController();
    const { signal } = controller;

    if (this.#supportsScrollEnd) {
      track.addEventListener("scrollend", this.#onScrollSettled, { signal });
    } else {
      track.addEventListener("scroll", this.#onScrollDebounced, { signal, passive: true });
    }

    // A swipe is the user taking control.
    track.addEventListener(
      "pointerdown",
      (event) => {
        if (event.pointerType === "touch") this.userInteracted();
      },
      { signal, passive: true },
    );

    this.#setupVisibility();
    this.#setupResize();
    this.#setupBreakpoints();
    this.#applyBreakpoint();
    this.#setupAutoplayEnvironment(signal);

    this.#mutationObserver = new MutationObserver(() => this.#queueSort());
    this.#mutationObserver.observe(track, { childList: true, subtree: true });

    this.#applyEqualHeight();
    this.#jumpTo(this.currentSlide);
    this.scheduleAutoplay();

    return () => {
      controller.abort();
      this.#teardownBreakpoints();
      this.#visibility?.disconnect();
      this.#resizeObserver?.disconnect();
      this.#mutationObserver?.disconnect();
      this.#autoplayObserver?.disconnect();
      this.#visibility = this.#resizeObserver = this.#mutationObserver = this.#autoplayObserver = null;
      this.#clearEqualHeightImages();
      this.#clearAutoplayTimer();
      for (const timer of [this.#scrollEndTimer, this.#programmaticClearTimer]) if (timer) clearTimeout(timer);
      for (const raf of [this.#equalHeightRaf, this.#repositionRaf]) if (raf) cancelAnimationFrame(raf);
      this.#scrollEndTimer = this.#programmaticClearTimer = this.#equalHeightRaf = this.#repositionRaf = 0;
      this.#programmaticTarget = null;
      this.#root = this.#viewport = this.#track = null;
    };
  }

  /** Slides that are out of view are inert: not focusable, and not read out. */
  #setupVisibility() {
    this.#visibility = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) (entry.target as HTMLElement).inert = entry.intersectionRatio < 0.1;
      },
      { root: this.#track, threshold: [0, 0.1] },
    );
    for (const slide of this.#slides) if (slide.element) this.#visibility.observe(slide.element);
  }

  #setupResize() {
    if (!this.#viewport || typeof ResizeObserver === "undefined") return;
    // Watch the viewport rather than the track: its width does not depend on the
    // slide heights we set, so measuring cannot feed back into itself.
    this.#resizeObserver = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? NaN;
      if (width === this.#lastWidth) return;
      this.#lastWidth = width;
      this.#scheduleEqualHeight();
      this.#schedulePosition();
    });
    this.#resizeObserver.observe(this.#viewport);
  }

  /** Put the track back on the current slide, without animating, once layout has settled. */
  #schedulePosition() {
    if (!this.#track || this.#repositionRaf) return;
    this.#repositionRaf = requestAnimationFrame(() => {
      this.#repositionRaf = 0;
      if (this.#programmaticTarget === null) this.#jumpTo(this.currentSlide);
    });
  }

  /** Re-seat the track on the current slide, for when the copies or the layout changed. */
  syncPosition() {
    if (this.#track) this.#jumpTo(this.currentSlide);
  }

  // ---------------------------------------------------------------------------
  // Geometry
  // ---------------------------------------------------------------------------

  /** Every slide in the track, copies included, in layout order. */
  #items(): HTMLElement[] {
    return this.#track ? Array.from(this.#track.querySelectorAll<HTMLElement>(SLIDE_SELECTOR)) : [];
  }

  #realItems(): HTMLElement[] {
    return this.#slides.map((s) => s.element).filter((el): el is HTMLElement => el !== null);
  }

  /** How many copies sit before the first real slide. */
  #cloneCount(items: HTMLElement[]): number {
    if (!this.looping) return 0;
    const first = this.#slides[0]?.element;
    return first ? Math.max(0, items.indexOf(first)) : 0;
  }

  /** Where an item starts inside the track's scrolling content. Works for either text direction. */
  #itemLeft(el: HTMLElement, items: HTMLElement[]): number {
    const first = items[0] ?? el;
    return el.getBoundingClientRect().left - first.getBoundingClientRect().left;
  }

  #endLeft(track: HTMLElement): number {
    const max = track.scrollWidth - track.clientWidth;
    return getComputedStyle(track).direction === "rtl" ? -max : max;
  }

  /**
   * The virtual position (see #programmaticTarget) whose item starts closest to the
   * current scroll position.
   */
  #nearestSlide(): number {
    const track = this.#track;
    const items = this.#items();
    if (!track || items.length === 0) return this.currentSlide;

    let nearest = 0;
    let nearestDistance = Infinity;
    items.forEach((item, i) => {
      const distance = Math.abs(this.#itemLeft(item, items) - track.scrollLeft);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = i;
      }
    });
    return nearest - this.#cloneCount(items) + 1;
  }

  /** Map any position onto a real slide: 0 -> last, total + 1 -> first, and so on. */
  #normalize(position: number): number {
    const total = this.totalSlides;
    return total ? ((((position - 1) % total) + total) % total) + 1 : 1;
  }

  // ---------------------------------------------------------------------------
  // Scrolling
  // ---------------------------------------------------------------------------

  /** Scroll to a virtual position without animating, and without marking it as programmatic. */
  #jumpTo(position: number) {
    const track = this.#track;
    if (!track) return;
    const items = this.#items();
    const target = items[this.#cloneCount(items) + position - 1];
    if (!target) return;
    if (!this.looping && position >= this.maxSlideIndex) {
      track.scrollTo({ left: this.#endLeft(track), behavior: "instant" });
      return;
    }
    track.scrollTo({ left: this.#itemLeft(target, items), behavior: "instant" });
  }

  /**
   * Scroll to a virtual position. `behavior: "auto"` follows the CSS `scroll-behavior`, which
   * the stylesheet turns off for people who ask for reduced motion.
   */
  #scrollTo(position: number, behavior: CarouselScrollBehavior = "auto", isRetry = false) {
    const track = this.#track;
    if (!track) return;
    const items = this.#items();
    const target = items[this.#cloneCount(items) + position - 1];
    if (!target) return;

    if (!isRetry) this.#retries = 0;
    this.#programmaticTarget = position;
    // A scroll that does not move fires no scrollend, which would leave the guard stuck.
    if (this.#programmaticClearTimer) clearTimeout(this.#programmaticClearTimer);
    this.#programmaticClearTimer = window.setTimeout(() => {
      this.#programmaticTarget = null;
      this.#programmaticClearTimer = 0;
    }, 600);

    if (!this.looping && position >= this.maxSlideIndex) {
      track.scrollTo({ left: this.#endLeft(track), behavior });
      return;
    }
    track.scrollTo({ left: this.#itemLeft(target, items), behavior });
  }

  #clearProgrammatic() {
    this.#programmaticTarget = null;
    if (this.#programmaticClearTimer) {
      clearTimeout(this.#programmaticClearTimer);
      this.#programmaticClearTimer = 0;
    }
  }

  #onScrollDebounced = () => {
    if (this.#scrollEndTimer) clearTimeout(this.#scrollEndTimer);
    this.#scrollEndTimer = window.setTimeout(this.#onScrollSettled, CarouselState.#SCROLL_END_DELAY);
  };

  #onScrollSettled = () => {
    if (!this.#track || this.totalSlides === 0) return;

    // Where the track actually rests: a virtual position.
    const landed = this.#nearestSlide();
    const target = this.#programmaticTarget;

    // A programmatic scroll is in flight: the current slide was already set and is the
    // source of truth, so a mid-flight reading must not overwrite it. If the scroll stopped
    // short of the target (rapid clicks restart the animation), finish the trip.
    if (target !== null) {
      const reached = landed === target || (!this.looping && target >= this.maxSlideIndex && landed >= this.maxSlideIndex);
      if (reached) {
        this.#clearProgrammatic();
        this.#settleLoop(landed);
      } else if (this.#retries < CarouselState.#SETTLE_RETRIES) {
        this.#retries++;
        this.#scrollTo(target, "auto", true);
        return;
      } else {
        // It will not go there; believe where it is.
        this.#clearProgrammatic();
        this.#current = this.looping ? this.#normalize(landed) : landed;
        this.#settleLoop(landed);
      }
      this.scheduleAutoplay();
      return;
    }

    // No programmatic scroll: a swipe or drag. Adopt the nearest settled slide, and if that
    // is a copy, swap to the real slide it copies.
    const adopted = this.looping ? this.#normalize(landed) : landed;
    this.#settleLoop(landed);
    if (adopted !== this.currentSlide) this.#current = adopted;
    this.scheduleAutoplay();
  };

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  prev() {
    if (this.looping) return this.#stepLoop(-1);
    if (this.isAtStart) return;
    this.#current = Math.max(1, this.currentSlide - this.slidesPerGroup);
    this.#scrollTo(this.#current);
    this.scheduleAutoplay();
  }

  next() {
    if (this.looping) return this.#stepLoop(1);
    if (this.isAtEnd) return;
    this.#current = Math.min(this.maxSlideIndex, this.currentSlide + this.slidesPerGroup);
    this.#scrollTo(this.#current);
    this.scheduleAutoplay();
  }

  /** Go to a 1-based slide. Positions that do not exist are ignored. */
  goTo(index: number, behavior: CarouselScrollBehavior = "auto") {
    if (!Number.isFinite(index)) return;
    index = Math.round(index);
    if (this.looping) {
      if (index < 1 || index > this.totalSlides) return;
      this.#flushWrap();
    } else if (index < 1 || index > this.maxSlideIndex) {
      return;
    }
    this.#current = index;
    this.#scrollTo(index, behavior);
    this.scheduleAutoplay();
  }

  /**
   * Move one page in a loop. Stepping past either end glides into the copies, and
   * #settleLoop swaps back to the real slide once the track comes to rest.
   */
  #stepLoop(dir: 1 | -1) {
    const pages = this.totalPages;
    if (pages < 2) return;
    this.#flushWrap();

    const total = this.totalSlides;
    const page = this.currentPage;
    const nextPage = (page + dir + pages) % pages;
    const position = 1 + nextPage * this.slidesPerGroup;

    let virtual = position;
    if (dir > 0 && nextPage === 0) virtual = total + 1;
    else if (dir < 0 && page === 0) virtual = position - total;

    this.#current = position;
    this.#scrollTo(virtual);
    this.scheduleAutoplay();
  }

  /** If a glide into the copies is still running, finish it instantly before moving again. */
  #flushWrap() {
    const target = this.#programmaticTarget;
    if (target === null || (target >= 1 && target <= this.totalSlides)) return;
    this.#clearProgrammatic();
    this.#jumpTo(this.#normalize(target));
  }

  /** If the track came to rest on a copy, silently swap to the real slide it copies. */
  #settleLoop(position: number) {
    if (!this.looping || (position >= 1 && position <= this.totalSlides)) return;
    this.#jumpTo(this.#normalize(position));
  }

  // ---------------------------------------------------------------------------
  // Autoplay
  // ---------------------------------------------------------------------------

  /** Apply autoplay settings. Starts playing unless the person prefers reduced motion. */
  setAutoplay(raw: boolean | AutoplayOptions | null | undefined) {
    const next = resolveAutoplay(raw);
    const wasOff = this.autoplay === null;
    this.autoplay = next;
    if (next === null) {
      this.playing = false;
      this.#clearAutoplayTimer();
      return;
    }
    // Changing a setting does not undo a pause the user chose.
    if (wasOff) this.playing = !this.#prefersReducedMotion();
    this.scheduleAutoplay();
  }

  play() {
    if (this.autoplay) this.#setPlaying(true);
  }

  pause() {
    if (this.autoplay) this.#setPlaying(false);
  }

  /** Used by the bound `playing` prop. */
  setPlaying(wanted: boolean) {
    if (wanted) this.play();
    else this.pause();
  }

  /** The user took control: stop for good, unless `stopOnInteraction` is off. */
  userInteracted() {
    if (this.autoplay && this.autoplay.stopOnInteraction) this.#setPlaying(false);
  }

  setHover(hovering: boolean) {
    this.#hover = hovering;
    this.scheduleAutoplay();
  }

  setFocus(focused: boolean) {
    this.#focus = focused;
    this.scheduleAutoplay();
  }

  #prefersReducedMotion(): boolean {
    return typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION).matches;
  }

  #setPlaying(wanted: boolean) {
    if (this.playing === wanted) return;
    this.playing = wanted;
    if (wanted) {
      // Pressing play is an explicit choice, so it overrides a hover or focus pause that is
      // still in effect. Both are re-armed by the next enter or focus.
      this.#hover = false;
      this.#focus = false;
    }
    this.scheduleAutoplay();
  }

  #setupAutoplayEnvironment(signal: AbortSignal) {
    document.addEventListener("visibilitychange", () => this.scheduleAutoplay(), { signal });
    window.matchMedia(REDUCED_MOTION).addEventListener(
      "change",
      (event) => {
        if (event.matches && this.autoplay) this.#setPlaying(false);
      },
      { signal },
    );

    if (this.#root && typeof IntersectionObserver !== "undefined") {
      this.#autoplayObserver = new IntersectionObserver((entries) => {
        const last = entries[entries.length - 1];
        this.#offscreen = !last.isIntersecting;
        this.scheduleAutoplay();
      });
      this.#autoplayObserver.observe(this.#root);
    }
  }

  #autoplayActive(): boolean {
    const config = this.autoplay;
    if (!config || !this.playing || !this.#track) return false;
    if (this.#offscreen || document.visibilityState === "hidden") return false;
    if (config.pauseOnHover && this.#hover) return false;
    if (config.pauseOnFocus && this.#focus) return false;
    return this.totalPages > 1;
  }

  #clearAutoplayTimer() {
    if (this.#autoplayTimer) clearTimeout(this.#autoplayTimer);
    this.#autoplayTimer = 0;
  }

  /** (Re)start the countdown to the next slide, or cancel it if autoplay should not run. */
  scheduleAutoplay() {
    if (typeof window === "undefined") return;
    this.#clearAutoplayTimer();
    const config = this.autoplay;
    if (!config || !this.#autoplayActive()) return;
    this.#autoplayTimer = window.setTimeout(this.#autoplayStep, config.delay);
  }

  #autoplayStep = () => {
    this.#autoplayTimer = 0;
    const config = this.autoplay;
    if (!config || !this.#autoplayActive()) return;

    if (this.looping) {
      if (config.reverse) this.prev();
      else this.next();
    } else if (config.reverse) {
      if (this.isAtStart) this.goTo(this.maxSlideIndex);
      else this.prev();
    } else if (this.isAtEnd) {
      if (config.stopOnLastSlide) {
        this.#setPlaying(false);
        return;
      }
      this.goTo(1);
    } else {
      this.next();
    }
    this.scheduleAutoplay();
  };

  // ---------------------------------------------------------------------------
  // Equal height
  // ---------------------------------------------------------------------------

  /**
   * "" -> off, "auto" -> every slide at its natural height, "uniform" -> measure the first
   * few slides and use the most common height, any other value -> that CSS length.
   * Slides read the result from one custom property on the track.
   */
  setEqualHeight(mode: string | null | undefined, samples?: number) {
    this.#equalHeight = String(mode ?? "").trim();
    if (this.#equalHeight.toLowerCase() === "auto") this.#equalHeight = "auto";
    if (this.#equalHeight.toLowerCase() === "uniform") this.#equalHeight = "uniform";
    this.#equalHeightSamples = Number.isFinite(samples) && (samples as number) > 0 ? (samples as number) : NaN;
    this.#applyEqualHeight();
  }

  /** How many leading slides to measure for "uniform". */
  #effectiveSamples(): number {
    const base = Number.isFinite(this.#equalHeightSamples) ? this.#equalHeightSamples : Math.ceil(this.slidesPerView);
    return Math.max(1, Math.min(base, this.totalSlides));
  }

  #applyEqualHeight() {
    const track = this.#track;
    const mode = this.#equalHeight;
    if (mode !== "uniform") this.#clearEqualHeightImages();
    if (!track) return;

    if (mode === "" || mode === "auto") {
      track.style.removeProperty(SLIDE_HEIGHT_VAR);
    } else if (mode === "uniform") {
      this.#sampleLeadingImages();
      this.#measureUniformHeight();
    } else {
      track.style.setProperty(SLIDE_HEIGHT_VAR, mode);
    }
  }

  /** Batch measurement into one frame so bursts of image loads coalesce. */
  #scheduleEqualHeight() {
    if (this.#equalHeight !== "uniform") return;
    if (this.#equalHeightRaf) cancelAnimationFrame(this.#equalHeightRaf);
    this.#equalHeightRaf = requestAnimationFrame(() => {
      this.#equalHeightRaf = 0;
      this.#measureUniformHeight();
    });
  }

  /**
   * Force-load images in the first slides so their heights are known without the user
   * scrolling. Lazy images in a scroll container may never fetch otherwise.
   */
  #sampleLeadingImages() {
    this.#clearEqualHeightImages();
    const items = this.#realItems();
    const n = this.#effectiveSamples();
    for (let i = 0; i < n && i < items.length; i++) {
      for (const img of items[i].querySelectorAll("img")) this.#trackImage(img);
    }
  }

  #trackImage(img: HTMLImageElement) {
    if (this.#equalHeightImages.has(img)) return;
    if (img.complete && img.naturalHeight > 0) return;

    this.#equalHeightImages.add(img);
    img.addEventListener("load", this.#onImageSettled, { once: true });
    img.addEventListener("error", this.#onImageSettled, { once: true });
    if (img.loading === "lazy") img.loading = "eager";
    if (typeof img.decode === "function") {
      img.decode().then(
        () => this.#scheduleEqualHeight(),
        () => {}, // decode may reject before the fetch; the load listener covers it
      );
    }
  }

  #onImageSettled = (event: Event) => {
    this.#equalHeightImages.delete(event.currentTarget as HTMLImageElement);
    this.#scheduleEqualHeight();
  };

  #clearEqualHeightImages() {
    for (const img of this.#equalHeightImages) {
      img.removeEventListener("load", this.#onImageSettled);
      img.removeEventListener("error", this.#onImageSettled);
    }
    this.#equalHeightImages.clear();
  }

  /**
   * Measure the natural height of the first slides and apply the most common exact height to
   * all of them. With no clear winner it takes the tallest, which clips the least.
   */
  #measureUniformHeight() {
    const track = this.#track;
    if (this.#equalHeight !== "uniform" || !track) return;
    const items = this.#realItems();
    if (items.length === 0) return;

    // Release the forced height so slides report their natural one.
    track.style.removeProperty(SLIDE_HEIGHT_VAR);

    const n = this.#effectiveSamples();
    const heights: number[] = [];
    for (let i = 0; i < n && i < items.length; i++) {
      const height = items[i].getBoundingClientRect().height;
      if (height > 0) heights.push(height);
    }
    if (heights.length === 0) return;

    const counts = new Map<number, number>();
    for (const height of heights) counts.set(height, (counts.get(height) ?? 0) + 1);

    const tallest = Math.max(...heights);
    let bestHeight = tallest;
    let bestCount = 0;
    let tie = false;
    for (const [height, count] of counts) {
      if (count > bestCount) {
        bestCount = count;
        bestHeight = height;
        tie = false;
      } else if (count === bestCount && height !== bestHeight) {
        tie = true;
      }
    }

    const chosen = bestCount <= 1 || tie ? tallest : bestHeight;
    track.style.setProperty(SLIDE_HEIGHT_VAR, `${Math.ceil(chosen)}px`);
  }
}

export type { CarouselState };

export function setCarouselState(options?: ConstructorParameters<typeof CarouselState>[0]) {
  // A carousel inside another carousel's copies is a real one.
  setContext(CLONE_KEY, false);
  return setContext(CAROUSEL_KEY, new CarouselState(options));
}

export function getCarouselState(): CarouselState {
  const state = getContext<CarouselState | undefined>(CAROUSEL_KEY);
  if (!state) throw new Error("CarouselItem must be used inside <Carousel>.");
  return state;
}

/** Marks everything rendered below as a copy that loop mode made. */
export function setCarouselClone() {
  setContext(CLONE_KEY, true);
}

export function isCarouselClone(): boolean {
  return getContext<boolean | undefined>(CLONE_KEY) === true;
}
