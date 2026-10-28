<script lang="ts">
  import { onMount, tick, untrack, type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import Button from "./Button.svelte";
  import CarouselClones from "./CarouselClones.svelte";
  import DotIndicator from "./DotIndicator.svelte";
  import Icon from "./Icon.svelte";
  import {
    setCarouselState,
    type AutoplayOptions,
    type Breakpoint,
    type CarouselScrollBehavior,
  } from "./carousel-state.svelte";

  type PaginationVariant = "dots" | "pill" | "fraction";
  type PaginationVertical = "top" | "bottom";
  type PaginationHorizontal = "start" | "center" | "end";

  export type PaginationPlacement = {
    vertical?: PaginationVertical;
    horizontal?: PaginationHorizontal;
    /** Float the row over the slides instead of placing it above or below them. */
    overlay?: boolean;
  };

  export type PaginationOptions = {
    variant?: PaginationVariant;
    /** Window large page counts to seven dots that shrink toward the edges. */
    dynamicDots?: boolean;
    placement?: PaginationPlacement;
  };

  type ControlsMode = "inline" | "overlay" | "grouped";
  type ControlsVertical = "top" | "center" | "bottom";
  type ControlsSize = "xs" | "sm" | "md" | "lg" | "xl";

  export type ControlsOptions = {
    /** `inline` reserves gutters beside the slides, `overlay` floats over them, `grouped` puts arrows beside the dots. */
    mode?: ControlsMode;
    /** Overlay only. */
    vertical?: ControlsVertical;
    /** Overlay only: distance from the edge. */
    inset?: string;
    /** Keep an arrow that has nowhere to go (dimmed) instead of removing it. */
    persistent?: boolean;
    /** Show the arrows on hover and focus instead of all the time. Fingers have no hover, so touch screens always show them. */
    hoverReveal?: boolean;
    /** Grouped only: where the arrows-and-dots row goes. */
    placement?: PaginationPlacement;
    size?: ControlsSize;
    /** `dark` is for controls over a dark background: white arrows and dots. */
    surface?: "light" | "dark";
  };

  export type CarouselLabels = {
    prev: string;
    next: string;
    play: string;
    pause: string;
    /** The accessible name of each slide. */
    slide: (position: number, total: number) => string;
    /** The text of the live region. */
    status: (position: number, total: number) => string;
  };

  type IconSnippet = Snippet<[{ disabled: boolean }]>;

  export type Props = Omit<
    HTMLAttributes<HTMLElement>,
    "children" | "onpointerenter" | "onpointerleave" | "onfocusin" | "onfocusout"
  > & {
    /** Names the carousel. Without a label (or `aria-label` / `aria-labelledby`) it has no landmark role. */
    label?: string;
    slidesPerView?: number;
    slidesPerGroup?: number;
    gap?: string;
    /** 1-based slide to start on. */
    startingIndex?: number;
    /** Keys are minimum widths in px: `{ 768: { slidesPerView: 3 } }`. */
    breakpoints?: Record<string, Breakpoint>;
    /** Endless loop. Needs more slides than `slidesPerView`. The slides are rendered three times, and the extra copies are inert. */
    loop?: boolean;
    autoplay?: boolean | AutoplayOptions;
    pagination?: boolean | PaginationOptions;
    controls?: boolean | ControlsOptions;
    equalHeight?: "auto" | "uniform" | (string & {});
    equalHeightSamples?: number;
    labels?: Partial<CarouselLabels>;
    /** The current 1-based slide. Set it to move. */
    current?: number;
    /** Whether autoplay is running (not paused by the user). Set it to play or pause. */
    playing?: boolean;
    prevIcon?: IconSnippet;
    nextIcon?: IconSnippet;
    children?: Snippet;
    onpointerenter?: HTMLAttributes<HTMLElement>["onpointerenter"];
    onpointerleave?: HTMLAttributes<HTMLElement>["onpointerleave"];
    onfocusin?: HTMLAttributes<HTMLElement>["onfocusin"];
    onfocusout?: HTMLAttributes<HTMLElement>["onfocusout"];
  };

  const uid = $props.id();
  const baseId = `wcag-ui-carousel-${uid}`;
  const trackId = `${baseId}-track`;

  let {
    label,
    slidesPerView = 2,
    slidesPerGroup = 1,
    gap = "1rem",
    startingIndex = 1,
    breakpoints,
    loop = false,
    autoplay = false,
    pagination = true,
    controls = true,
    equalHeight,
    equalHeightSamples,
    labels: labelsProp,
    current = $bindable(),
    playing = $bindable(),
    prevIcon,
    nextIcon,
    children,
    id: idProp,
    class: className,
    onpointerenter,
    onpointerleave,
    onfocusin,
    onfocusout,
    ...restProps
  }: Props = $props();

  const defaultLabels: CarouselLabels = {
    prev: "Previous slide",
    next: "Next slide",
    play: "Start automatic slide show",
    pause: "Pause automatic slide show",
    slide: (position, total) => `${position} of ${total}`,
    status: (position, total) => `Slide ${position} of ${total}`,
  };
  const text = $derived({ ...defaultLabels, ...labelsProp });

  const paginationConfig = $derived.by(() => {
    if (pagination === false) return null;
    const defaults = {
      variant: "dots" as PaginationVariant,
      dynamicDots: true,
      placement: {
        vertical: "bottom" as PaginationVertical,
        horizontal: "center" as PaginationHorizontal,
        overlay: false,
      },
    };
    if (pagination === true) return defaults;
    return {
      ...defaults,
      ...pagination,
      // Merge placement one level deeper so a partial placement doesn't clobber the other axes.
      placement: { ...defaults.placement, ...pagination.placement },
    };
  });

  const controlsConfig = $derived.by(() => {
    if (controls === false) return null;
    const defaults = {
      mode: "inline" as ControlsMode,
      vertical: "center" as ControlsVertical,
      inset: "var(--wcag-ui-carousel-controls-gap)",
      persistent: false,
      hoverReveal: true,
      placement: undefined as PaginationPlacement | undefined,
      size: "sm" as ControlsSize,
      surface: "light" as "light" | "dark",
    };
    const merged = controls === true ? defaults : { ...defaults, ...controls };
    // Grouped arrows live in a fixed row: hiding one would reflow it, and a row that
    // only appeared on hover would be odd.
    if (merged.mode === "grouped") {
      merged.persistent = true;
      merged.hoverReveal = false;
    }
    return merged;
  });

  // The arrows' button width, so the gutters beside the slides match them.
  const BUTTON_SIZES: Record<ControlsSize, string> = { xs: "1.5rem", sm: "2rem", md: "2.5rem", lg: "3rem", xl: "3.5rem" };

  const grouped = $derived(controlsConfig?.mode === "grouped");
  const showTrackArrows = $derived(controlsConfig?.mode === "inline" || controlsConfig?.mode === "overlay");

  const placement = $derived.by(() => {
    const fallback = {
      vertical: "bottom" as PaginationVertical,
      horizontal: "center" as PaginationHorizontal,
      overlay: false,
    };
    if (grouped) return { ...fallback, ...controlsConfig?.placement };
    return paginationConfig?.placement ?? fallback;
  });

  const carousel = setCarouselState({
    slidesPerView: untrack(() => slidesPerView),
    slidesPerGroup: untrack(() => slidesPerGroup),
    gap: untrack(() => gap),
    startingIndex: untrack(() => startingIndex),
  });

  const showAutoplayButton = $derived(carousel.autoplay !== null && carousel.autoplay.button);
  const showControlsRow = $derived(!!paginationConfig || grouped || showAutoplayButton);
  const named = $derived(!!(label || restProps["aria-label"] || restProps["aria-labelledby"]));

  let rootRef: HTMLElement;
  let viewportRef: HTMLElement;
  let trackRef: HTMLElement;
  let prevRef = $state<HTMLButtonElement | null>(null);
  let nextRef = $state<HTMLButtonElement | null>(null);

  // --- Props -> state ---

  $effect(() => {
    const config = {
      slidesPerView,
      slidesPerGroup,
      gap,
      loop,
      // Reading the snapshot subscribes to the object, so editing it in place counts.
      breakpoints: breakpoints ? $state.snapshot(breakpoints) : undefined,
    };
    untrack(() => carousel.configure(config));
  });

  $effect(() => {
    const config = autoplay && typeof autoplay === "object" ? $state.snapshot(autoplay) : autoplay;
    untrack(() => carousel.setAutoplay(config));
  });

  $effect(() => {
    const slide = text.slide;
    untrack(() => (carousel.slideLabel = slide));
  });

  // Re-measure when the mode, the sample count, the slide count or the column width change.
  $effect(() => {
    void carousel.totalSlides;
    void carousel.slidesPerView;
    carousel.setEqualHeight(equalHeight, equalHeightSamples);
  });

  onMount(() => carousel.attach(rootRef, viewportRef, trackRef));

  // The copies appearing, or the layout changing, move every slide along: put the track back.
  $effect(() => {
    void carousel.looping;
    void carousel.slidesPerView;
    void carousel.slidesPerGroup;
    void carousel.gap;
    void tick().then(() => carousel.syncPosition());
  });

  $effect(() => {
    void carousel.totalPages;
    void carousel.looping;
    void carousel.playing;
    untrack(() => carousel.scheduleAutoplay());
  });

  // --- Two-way props ---

  let lastCurrent: number | undefined;
  $effect(() => {
    const value = current;
    untrack(() => {
      if (value !== undefined && value !== lastCurrent && value !== carousel.currentSlide) carousel.goTo(value);
    });
  });
  $effect(() => {
    const slide = carousel.currentSlide;
    lastCurrent = slide;
    untrack(() => {
      if (current !== slide) current = slide;
    });
  });

  let lastPlaying: boolean | undefined;
  $effect(() => {
    const value = playing;
    untrack(() => {
      if (value !== undefined && value !== lastPlaying && value !== carousel.playing) carousel.setPlaying(value);
    });
  });
  $effect(() => {
    const value = carousel.playing;
    lastPlaying = value;
    untrack(() => {
      if (playing !== value) playing = value;
    });
  });

  // --- Public API (bind:this) ---

  export function prev() {
    carousel.prev();
  }
  export function next() {
    carousel.next();
  }
  export function goTo(index: number, behavior?: CarouselScrollBehavior) {
    carousel.goTo(index, behavior);
  }
  export function play() {
    carousel.play();
  }
  export function pause() {
    carousel.pause();
  }

  // --- Handlers ---

  // A button that has nowhere to go is removed (unless `persistent`), so focus moves to the
  // other arrow first instead of falling back to the page.
  function onPrevClick() {
    if (carousel.isAtStart) return;
    carousel.userInteracted();
    carousel.prev();
    if (!controlsConfig?.persistent && carousel.isAtStart && !carousel.isAtEnd) nextRef?.focus();
  }

  function onNextClick() {
    if (carousel.isAtEnd) return;
    carousel.userInteracted();
    carousel.next();
    if (!controlsConfig?.persistent && carousel.isAtEnd && !carousel.isAtStart) prevRef?.focus();
  }

  function onAutoplayClick() {
    if (carousel.playing) carousel.pause();
    else carousel.play();
  }

  function handlePointerEnter(event: PointerEvent & { currentTarget: EventTarget & HTMLElement }) {
    // Mouse and pen only: a touch "hover" never ends, which would freeze autoplay.
    if (event.pointerType !== "touch") carousel.setHover(true);
    onpointerenter?.(event);
  }

  function handlePointerLeave(event: PointerEvent & { currentTarget: EventTarget & HTMLElement }) {
    if (event.pointerType !== "touch") carousel.setHover(false);
    onpointerleave?.(event);
  }

  function handleFocusIn(event: FocusEvent & { currentTarget: EventTarget & HTMLElement }) {
    carousel.setFocus(true);
    onfocusin?.(event);
  }

  function handleFocusOut(event: FocusEvent & { currentTarget: EventTarget & HTMLElement }) {
    const next = event.relatedTarget;
    if (!(next instanceof Node && event.currentTarget.contains(next))) carousel.setFocus(false);
    onfocusout?.(event);
  }
</script>

{#snippet defaultPrevIcon()}
  {#if grouped}
    <Icon class="wcag-ui-carousel__arrow-icon" viewBox="0 0 24 24">
      <path d="M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z" />
    </Icon>
  {:else}
    <Icon class="wcag-ui-carousel__arrow-icon" viewBox="0 0 12 24">
      <path d="M6.5,22.7c.2.5.6.8,1.1.8.8,0,1.3-.6,1.3-1.3s-.2-.9-.3-1.2l-3.5-9,3.5-9c.1-.3.3-.8.3-1.2,0-.7-.5-1.3-1.3-1.3,0,0,0,0,0,0-.5,0-.9.3-1.1.8l-3.5,8.8c-.2.6-.5,1.3-.5,1.9s.3,1.3.5,1.9l3.5,8.8h0Z" />
    </Icon>
  {/if}
{/snippet}

{#snippet defaultNextIcon()}
  {#if grouped}
    <Icon class="wcag-ui-carousel__arrow-icon" viewBox="0 0 24 24">
      <path d="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z" />
    </Icon>
  {:else}
    <Icon class="wcag-ui-carousel__arrow-icon" viewBox="0 0 12 24">
      <path d="M5,22.7c-.2.5-.6.8-1.1.8-.8,0-1.3-.6-1.3-1.3s.2-.9.3-1.2l3.5-9L2.9,3c-.1-.3-.3-.8-.3-1.2,0-.7.5-1.3,1.3-1.3,0,0,0,0,0,0,.5,0,.9.3,1.1.8l3.5,8.8c.2.6.5,1.3.5,1.9s-.3,1.3-.5,1.9l-3.5,8.8h0Z" />
    </Icon>
  {/if}
{/snippet}

{#snippet prevButton()}
  <Button
    bind:ref={prevRef}
    class="wcag-ui-carousel__button wcag-ui-carousel__button--prev"
    variant="ghost"
    shape="circle"
    size={controlsConfig?.size ?? "sm"}
    aria-label={text.prev}
    aria-controls={trackId}
    aria-disabled={carousel.isAtStart || undefined}
    onclick={onPrevClick}
  >
    {#if prevIcon}
      {@render prevIcon({ disabled: carousel.isAtStart })}
    {:else}
      {@render defaultPrevIcon()}
    {/if}
  </Button>
{/snippet}

{#snippet nextButton()}
  <Button
    bind:ref={nextRef}
    class="wcag-ui-carousel__button wcag-ui-carousel__button--next"
    variant="ghost"
    shape="circle"
    size={controlsConfig?.size ?? "sm"}
    aria-label={text.next}
    aria-controls={trackId}
    aria-disabled={carousel.isAtEnd || undefined}
    onclick={onNextClick}
  >
    {#if nextIcon}
      {@render nextIcon({ disabled: carousel.isAtEnd })}
    {:else}
      {@render defaultNextIcon()}
    {/if}
  </Button>
{/snippet}

{#snippet autoplayButton()}
  <Button
    class="wcag-ui-carousel__button wcag-ui-carousel__button--autoplay"
    variant="ghost"
    shape="circle"
    size={controlsConfig?.size ?? "sm"}
    aria-label={carousel.playing ? text.pause : text.play}
    aria-controls={trackId}
    onclick={onAutoplayClick}
  >
    <Icon viewBox="0 0 24 24">
      {#if carousel.playing}
        <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
      {:else}
        <path d="M8 5.5v13l11-6.5z" />
      {/if}
    </Icon>
  </Button>
{/snippet}

{#snippet paginationBody()}
  {#if paginationConfig?.variant === "fraction"}
    <div class="wcag-ui-carousel__fraction" aria-hidden="true">
      {carousel.currentPage + 1} / {carousel.totalPages}
    </div>
  {:else if paginationConfig}
    <div class="wcag-ui-carousel__dots">
      <DotIndicator
        activeShape={paginationConfig.variant === "pill" ? "pill" : "dot"}
        dynamic={paginationConfig.dynamicDots}
        count={carousel.totalPages}
        color="current"
        activeIndex={carousel.currentPage}
      />
    </div>
  {/if}
{/snippet}

<section
  aria-label={label}
  {...restProps}
  bind:this={rootRef}
  id={idProp ?? baseId}
  class={[
    "wcag-ui-carousel",
    controlsConfig && `wcag-ui-carousel--controls-${controlsConfig.mode}`,
    controlsConfig?.persistent && "wcag-ui-carousel--controls-persistent",
    controlsConfig?.hoverReveal && "wcag-ui-carousel--controls-hover-reveal",
    placement.overlay && "wcag-ui-carousel--pagination-overlay",
    controlsConfig?.surface === "dark" && "wcag-ui-carousel--surface-dark",
    className,
  ]}
  style:--wcag-ui-carousel-slides-per-view={carousel.slidesPerView}
  style:--wcag-ui-carousel-space-between={carousel.gap}
  style:--wcag-ui-carousel-controls-inset={controlsConfig?.inset}
  style:--wcag-ui-carousel-button-size={BUTTON_SIZES[controlsConfig?.size ?? "sm"]}
  data-pagination-vertical={placement.vertical}
  data-pagination-horizontal={placement.horizontal}
  data-controls-vertical={controlsConfig?.vertical}
  role={named ? "region" : undefined}
  aria-roledescription={named ? "carousel" : undefined}
  onpointerenter={handlePointerEnter}
  onpointerleave={handlePointerLeave}
  onfocusin={handleFocusIn}
  onfocusout={handleFocusOut}
>
  <!-- Silent while slides rotate on their own, or a screen reader would announce every change. -->
  <div
    class="wcag-ui-carousel__status"
    role="status"
    aria-live={carousel.autoplayRunning ? "off" : "polite"}
    aria-atomic="true"
  >
    {text.status(carousel.currentSlide, carousel.totalSlides)}
  </div>

  <div class="wcag-ui-carousel__viewport" bind:this={viewportRef}>
    {#if showTrackArrows}
      {@render prevButton()}
      {@render nextButton()}
    {/if}

    <div class="wcag-ui-carousel__track" id={trackId} bind:this={trackRef}>
      {#if carousel.looping}
        <CarouselClones>{@render children?.()}</CarouselClones>
      {/if}
      <div class="wcag-ui-carousel__slides">
        {@render children?.()}
      </div>
      {#if carousel.looping}
        <CarouselClones>{@render children?.()}</CarouselClones>
      {/if}
    </div>
  </div>

  {#if showControlsRow}
    <div class="wcag-ui-carousel__controls">
      {#if showAutoplayButton}
        {@render autoplayButton()}
      {/if}
      {#if grouped}
        {@render prevButton()}
      {/if}
      {#if paginationConfig}
        {@render paginationBody()}
      {/if}
      {#if grouped}
        {@render nextButton()}
      {/if}
    </div>
  {/if}
</section>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-carousel-z-index: 1;
    --wcag-ui-carousel-controls-gap: 0.25rem;
    /* Set from the controls' `size` option. */
    --wcag-ui-carousel-button-size: 2rem;
    --wcag-ui-carousel-slides-per-view: 2;
    --wcag-ui-carousel-space-between: 1rem;
    /* Arrows, the fraction and the dots. */
    --wcag-ui-carousel-control-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-carousel-button-hover-bg-color: #eeeeef;
    --wcag-ui-carousel-disabled-opacity: 0.35;
    --wcag-ui-carousel-transition-duration: 0.2s;
  }

  /* ── Base ── */
  .wcag-ui-carousel {
    position: relative;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
  }

  .wcag-ui-carousel__status {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border-width: 0;
  }

  /* ── Elements ── */
  .wcag-ui-carousel__viewport {
    position: relative;
    order: 2;
  }

  .wcag-ui-carousel__track {
    box-sizing: border-box;
    display: grid;
    align-items: start;
    grid-auto-flow: column;
    grid-auto-columns: calc(
      (100% - (var(--wcag-ui-carousel-slides-per-view) - 1) * var(--wcag-ui-carousel-space-between)) /
        var(--wcag-ui-carousel-slides-per-view)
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

  .wcag-ui-carousel__track::-webkit-scrollbar {
    display: none;
  }

  /* The slides take no part in layout: the items inside are the grid items. */
  .wcag-ui-carousel__slides {
    display: contents;
  }

  .wcag-ui-carousel__controls {
    display: flex;
    align-items: center;
    gap: var(--wcag-ui-carousel-controls-gap);
    box-sizing: border-box;
    width: 100%;
    padding-block: 0.5rem;
    color: var(--wcag-ui-carousel-control-color);
  }

  .wcag-ui-carousel__fraction {
    font: inherit;
    color: var(--wcag-ui-carousel-control-color);
  }

  .wcag-ui-carousel__dots {
    display: flex;
    color: var(--wcag-ui-carousel-control-color);
  }

  /* The arrows are the library's Button; these only set the carousel's own colors on it. */
  .wcag-ui-carousel :global(.wcag-ui-carousel__button) {
    --wcag-ui-button-color: var(--wcag-ui-carousel-control-color);
    --wcag-ui-button-hover-bg-color: var(--wcag-ui-carousel-button-hover-bg-color);
    --wcag-ui-button-hover-border-color: var(--wcag-ui-carousel-button-hover-bg-color);
    --wcag-ui-button-aria-disabled-opacity: var(--wcag-ui-carousel-disabled-opacity);
    transition:
      border-color var(--wcag-ui-carousel-transition-duration) ease-in-out,
      background-color var(--wcag-ui-carousel-transition-duration) ease-in-out,
      opacity var(--wcag-ui-carousel-transition-duration) ease-in-out;
  }

  /* ── Variants ── */
  .wcag-ui-carousel--surface-dark {
    --wcag-ui-carousel-control-color: #fff;
    --wcag-ui-carousel-button-hover-bg-color: rgba(255, 255, 255, 0.15);
  }

  /* ── Layouts ── */
  /* Inline arrows sit in reserved side gutters. */
  .wcag-ui-carousel--controls-inline .wcag-ui-carousel__viewport {
    padding-inline: calc(var(--wcag-ui-carousel-button-size) + var(--wcag-ui-carousel-controls-gap));
  }

  /* Inline and overlay arrows are placed against the viewport. */
  .wcag-ui-carousel--controls-inline :global(.wcag-ui-carousel__button--prev),
  .wcag-ui-carousel--controls-inline :global(.wcag-ui-carousel__button--next),
  .wcag-ui-carousel--controls-overlay :global(.wcag-ui-carousel__button--prev),
  .wcag-ui-carousel--controls-overlay :global(.wcag-ui-carousel__button--next) {
    position: absolute;
    top: 50%;
    z-index: var(--wcag-ui-carousel-z-index);
    transform: translateY(-50%);
  }

  .wcag-ui-carousel--controls-inline :global(.wcag-ui-carousel__button--prev) {
    inset-inline-start: 0;
  }
  .wcag-ui-carousel--controls-inline :global(.wcag-ui-carousel__button--next) {
    inset-inline-end: 0;
  }

  .wcag-ui-carousel--controls-overlay :global(.wcag-ui-carousel__button--prev) {
    inset-inline-start: var(--wcag-ui-carousel-controls-inset);
  }
  .wcag-ui-carousel--controls-overlay :global(.wcag-ui-carousel__button--next) {
    inset-inline-end: var(--wcag-ui-carousel-controls-inset);
  }

  /* Overlay arrows default to the middle; they can sit at the top or bottom instead. */
  .wcag-ui-carousel--controls-overlay[data-controls-vertical="top"] :global(.wcag-ui-carousel__button) {
    top: var(--wcag-ui-carousel-controls-inset);
    transform: none;
  }
  .wcag-ui-carousel--controls-overlay[data-controls-vertical="bottom"] :global(.wcag-ui-carousel__button) {
    top: auto;
    bottom: var(--wcag-ui-carousel-controls-inset);
    transform: none;
  }

  /* ── Placement ── */
  [data-pagination-horizontal="start"] .wcag-ui-carousel__controls {
    justify-content: flex-start;
  }
  [data-pagination-horizontal="center"] .wcag-ui-carousel__controls {
    justify-content: center;
  }
  [data-pagination-horizontal="end"] .wcag-ui-carousel__controls {
    justify-content: flex-end;
  }

  /* Above or below the slides, by flex order. */
  [data-pagination-vertical="top"] .wcag-ui-carousel__controls {
    order: 1;
  }
  [data-pagination-vertical="bottom"] .wcag-ui-carousel__controls {
    order: 3;
  }

  /* Float the row over the slides. */
  .wcag-ui-carousel--pagination-overlay .wcag-ui-carousel__controls {
    position: absolute;
    z-index: var(--wcag-ui-carousel-z-index);
    inset-inline-start: 50%;
    width: auto;
    padding-block: 0;
    transform: translateX(-50%);
  }
  .wcag-ui-carousel--pagination-overlay[data-pagination-horizontal="start"] .wcag-ui-carousel__controls {
    inset-inline-start: var(--wcag-ui-carousel-controls-gap);
    transform: none;
  }
  .wcag-ui-carousel--pagination-overlay[data-pagination-horizontal="end"] .wcag-ui-carousel__controls {
    inset-inline-start: auto;
    inset-inline-end: var(--wcag-ui-carousel-controls-gap);
    transform: none;
  }
  .wcag-ui-carousel--pagination-overlay[data-pagination-vertical="top"] .wcag-ui-carousel__controls {
    top: var(--wcag-ui-carousel-controls-gap);
    bottom: auto;
  }
  .wcag-ui-carousel--pagination-overlay[data-pagination-vertical="bottom"] .wcag-ui-carousel__controls {
    top: auto;
    bottom: var(--wcag-ui-carousel-controls-gap);
  }

  /* ── States ── */
  /* An arrow with nowhere to go is removed, unless the controls are persistent. */
  .wcag-ui-carousel:not(.wcag-ui-carousel--controls-persistent) :global(.wcag-ui-carousel__button[aria-disabled="true"]) {
    display: none;
  }

  .wcag-ui-carousel--controls-persistent :global(.wcag-ui-carousel__button[aria-disabled="true"]) {
    cursor: default;
  }

  /* Hover-reveal arrows are hidden at rest, but only where there is a hover to reveal them with. */
  @media (hover: hover) {
    .wcag-ui-carousel--controls-hover-reveal.wcag-ui-carousel--controls-inline :global(.wcag-ui-carousel__button),
    .wcag-ui-carousel--controls-hover-reveal.wcag-ui-carousel--controls-overlay :global(.wcag-ui-carousel__button) {
      opacity: 0;
    }

    .wcag-ui-carousel--controls-hover-reveal.wcag-ui-carousel--controls-inline:is(:hover, :focus-within) :global(.wcag-ui-carousel__button:not([aria-disabled="true"])),
    .wcag-ui-carousel--controls-hover-reveal.wcag-ui-carousel--controls-overlay:is(:hover, :focus-within) :global(.wcag-ui-carousel__button:not([aria-disabled="true"])) {
      opacity: 1;
    }

    .wcag-ui-carousel--controls-hover-reveal.wcag-ui-carousel--controls-inline:is(:hover, :focus-within) :global(.wcag-ui-carousel__button[aria-disabled="true"]),
    .wcag-ui-carousel--controls-hover-reveal.wcag-ui-carousel--controls-overlay:is(:hover, :focus-within) :global(.wcag-ui-carousel__button[aria-disabled="true"]) {
      opacity: var(--wcag-ui-carousel-disabled-opacity);
    }
  }

  /* Left-pointing icons point the other way in right-to-left text. */
  .wcag-ui-carousel :global(.wcag-ui-carousel__arrow-icon):dir(rtl) {
    transform: scaleX(-1);
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-carousel__track {
      scroll-behavior: auto;
    }

    .wcag-ui-carousel :global(.wcag-ui-carousel__button) {
      transition: none;
    }
  }
</style>
