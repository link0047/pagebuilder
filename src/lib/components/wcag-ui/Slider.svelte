<script lang="ts">
  import type { Snippet } from "svelte";

  type SingleValue = number;
  type TupleValue = [number, number];
  type SliderValue = SingleValue | TupleValue;
  type ThumbType = "min" | "max";
  type Size = "sm" | "md" | "lg";
  type Variant = "filled" | "outline" | "elevated";
  type Orientation = "horizontal" | "vertical";
  type PresetColor =
    | "default"
    | "primary"
    | "secondary"
    | "success"
    | "danger"
    | "warning"
    | "info"
    | "neutral";
  // `(string & {})` keeps autocomplete for presets while still allowing any CSS color.
  type Color = PresetColor | (string & {});

  export type Props = {
    /**
     * A number for a single thumb, or a `[min, max]` tuple when `multiThumb` is true.
     * A value of the wrong shape is normalized (a number in multi mode becomes `[value, max]`,
     * a tuple in single mode uses its first entry). Values are clamped to `[min, max]`.
     */
    value?: SliderValue;
    min?: number;
    max?: number;
    step?: number;
    multiThumb?: boolean;
    /** Required. Always the accessible name; only rendered visibly when `showLabel` is true. */
    label: string;
    /** When false the label is not rendered and is exposed to assistive tech via aria-label. */
    showLabel?: boolean;
    /** Show the value bubble above (or beside, when vertical) the active thumb. */
    showValues?: boolean;
    /** Keep the value bubbles visible even when no thumb is hovered, focused or dragged. */
    alwaysShowValues?: boolean;
    formatValue?: (val: number) => string;
    disabled?: boolean;
    /**
     * Form field name. In multi mode two fields are submitted: `${name}.min` and `${name}.max`.
     * A disabled slider submits nothing, matching native inputs.
     */
    name?: string;
    /**
     * A preset shared with the button component, or any CSS color to override it.
     * "default" is #212121 on light backgrounds and white on dark ones.
     */
    color?: Color;
    /** Optional override for the rail color. Defaults to a color-mix of `color`. */
    trackColor?: string;
    /** Optional override for the focus ring color. Defaults to the preset's focus color. */
    focusColor?: string;
    size?: Size;
    variant?: Variant;
    orientation?: Orientation;
    /** Fires continuously while the value changes (every native `input` event). */
    oninput?: (value: SliderValue) => void;
    /** Fires when a change is committed (native `change`: key press, release after a drag). */
    onchange?: (value: SliderValue) => void;
    hint?: Snippet;
    showEndCaps?: boolean;
    startCap?: Snippet<[{ min: number }]>;
    endCap?: Snippet<[{ max: number }]>;
    showSteps?: boolean;
  };

  // md and lg thumbs are 24px or larger, which meets WCAG 2.5.8 (Target Size, Minimum).
  // sm (20px) is below that, so prefer md for touch UIs.
  const SIZES: Record<Size, { thumb: number; track: number }> = {
    sm: { thumb: 20, track: 4 },
    md: { thumb: 24, track: 6 },
    lg: { thumb: 28, track: 8 },
  };

  const PRESET_COLORS: readonly string[] = [
    "default",
    "primary",
    "secondary",
    "success",
    "danger",
    "warning",
    "info",
    "neutral",
  ];

  // Cap on rendered step markers, in case a tiny `step` is paired with a large range.
  const MAX_STEP_MARKERS = 200;

  let {
    value = $bindable(0),
    min = 0,
    max = 100,
    step = 1,
    multiThumb = false,
    label,
    showLabel = true,
    showValues = true,
    alwaysShowValues = false,
    formatValue = (v: number) => String(v),
    disabled = false,
    name,
    color = "default",
    trackColor,
    focusColor,
    size = "md",
    variant = "filled",
    orientation = "horizontal",
    oninput,
    onchange,
    hint,
    showEndCaps = false,
    startCap,
    endCap,
    showSteps = false,
  }: Props = $props();

  // SSR-safe unique id (requires Svelte 5.20+).
  const uid = $props.id();
  const id = `wcag-ui-slider-${uid}`;

  let wrapperEl: HTMLDivElement | undefined = $state();
  let minInput: HTMLInputElement | undefined = $state();
  let maxInput: HTMLInputElement | undefined = $state();

  let topInput = $state<ThumbType>("min");
  let hovered = $state<ThumbType | null>(null);
  let focused = $state<ThumbType | null>(null);
  let dragging = $state<ThumbType | null>(null);

  const isPreset = $derived(PRESET_COLORS.includes(color));
  const isVertical = $derived(orientation === "vertical");
  const dimensions = $derived(SIZES[size] ?? SIZES.md);

  const range = $derived(max - min === 0 ? 1 : max - min);

  function clamp(n: number, lo: number, hi: number): number {
    return Math.min(Math.max(n, lo), hi);
  }

  function decimalPlaces(n: number): number {
    const [mantissa, exponent] = String(n).split("e");
    const fraction = mantissa.split(".")[1]?.length ?? 0;
    return Math.max(0, fraction - Number(exponent ?? 0));
  }

  // Rounds to the precision of `step`/`min` so 0.1 + 0.2 style drift never leaks into `value`.
  const decimals = $derived(Math.min(Math.max(decimalPlaces(step), decimalPlaces(min)), 100));
  function round(n: number): number {
    return Number(n.toFixed(decimals));
  }

  // One normalized, clamped [low, high] pair that everything below reads from.
  const pair = $derived.by<TupleValue>(() => {
    const low = clamp(Array.isArray(value) ? value[0] : value, min, max);
    const high = clamp(Array.isArray(value) ? value[1] : max, min, max);
    return multiThumb ? [Math.min(low, high), Math.max(low, high)] : [low, high];
  });

  const internalMin = $derived(pair[0]);
  const internalMax = $derived(pair[1]);

  const minPct = $derived(((internalMin - min) / range) * 100);
  const maxPct = $derived(((internalMax - min) / range) * 100);

  /**
   * Position of a thumb's *center* along the track. A native thumb travels
   * `100% - thumb-size`, so raw percentages drift by up to half a thumb at the ends.
   */
  function thumbPos(pct: number): string {
    return `calc(${pct}% + ${(0.5 - pct / 100).toFixed(4)} * var(--slider-thumb-size))`;
  }

  const fillStart = $derived(multiThumb ? thumbPos(minPct) : "0px");
  const fillEnd = $derived(thumbPos(multiThumb ? maxPct : minPct));
  const fillStyle = $derived(
    isVertical
      ? `bottom: ${fillStart}; top: calc(100% - ${fillEnd});`
      : `left: ${fillStart}; right: calc(100% - ${fillEnd});`
  );

  const stepMarkers = $derived.by(() => {
    if (!showSteps || step <= 0) return [];
    const count = Math.floor(range / step + 1e-9);
    if (count <= 0 || count > MAX_STEP_MARKERS) return [];
    return Array.from({ length: count + 1 }, (_, i) => ((i * step) / range) * 100);
  });

  function isActive(type: ThumbType): boolean {
    return alwaysShowValues || hovered === type || focused === type || dragging === type;
  }

  function currentValue(): SliderValue {
    return multiThumb ? [pair[0], pair[1]] : pair[0];
  }

  /** Applies a raw value to one thumb, keeping thumbs at least one `step` apart. */
  function setThumb(type: ThumbType, raw: number): SliderValue {
    const next = clamp(raw, min, max);

    if (!multiThumb) {
      const single = round(next);
      value = single;
      return single;
    }

    const [low, high] = pair;
    const updated: TupleValue =
      type === "min"
        ? [round(clamp(Math.min(next, high - step), min, max)), high]
        : [low, round(clamp(Math.max(next, low + step), min, max))];
    value = updated;
    return updated;
  }

  function handleInput(event: Event, type: ThumbType) {
    const input = event.currentTarget as HTMLInputElement;
    topInput = type;

    const next = setThumb(type, Number(input.value));

    // Re-sync the native input when the thumb was held back by its neighbour.
    const synced = Array.isArray(next) ? (type === "min" ? next[0] : next[1]) : next;
    if (Number(input.value) !== synced) input.value = String(synced);

    oninput?.(next);
  }

  function handleChange() {
    onchange?.(currentValue());
  }

  // --- Multi-thumb track interaction -------------------------------------------------
  // Inputs have `pointer-events: none` in multi mode so the two ranges can overlap,
  // which would make the rail unclickable. These handlers restore click-to-jump and
  // drag-from-the-rail by choosing the nearest thumb. Keyboard and thumb dragging
  // stay fully native.

  function pointerToValue(event: PointerEvent): number {
    if (!wrapperEl) return min;
    const rect = wrapperEl.getBoundingClientRect();
    const thumb = dimensions.thumb;
    const span = (isVertical ? rect.height : rect.width) - thumb;
    const offset = isVertical
      ? rect.bottom - event.clientY - thumb / 2
      : event.clientX - rect.left - thumb / 2;
    const pct = span > 0 ? clamp(offset / span, 0, 1) : 0;
    return min + Math.round((pct * range) / step) * step;
  }

  function handleTrackPointerDown(event: PointerEvent) {
    if (!multiThumb || disabled || event.button !== 0) return;
    // A press on a thumb hits the native input, which handles its own drag.
    if (event.target instanceof HTMLInputElement) return;

    const target = pointerToValue(event);
    const [low, high] = pair;
    const type: ThumbType = target < (low + high) / 2 ? "min" : "max";

    dragging = type;
    topInput = type;
    wrapperEl?.setPointerCapture(event.pointerId);
    oninput?.(setThumb(type, target));
    (type === "min" ? minInput : maxInput)?.focus({ preventScroll: true });
    event.preventDefault();
  }

  function handleTrackPointerMove(event: PointerEvent) {
    if (dragging === null) return;
    const before = pair;
    const next = setThumb(dragging, pointerToValue(event)) as TupleValue;
    if (next[0] !== before[0] || next[1] !== before[1]) oninput?.(next);
  }

  function endTrackDrag() {
    if (dragging === null) return;
    dragging = null;
    onchange?.(currentValue());
  }
</script>

<div
  class="wcag-ui-slider"
  class:wcag-ui-slider--disabled={disabled}
  class:wcag-ui-slider--multi={multiThumb}
  class:wcag-ui-slider--vertical={isVertical}
  class:wcag-ui-slider--has-values={showValues}
  class:wcag-ui-slider--outline={variant === "outline"}
  class:wcag-ui-slider--elevated={variant === "elevated"}
  class:wcag-ui-slider--primary={color === "primary"}
  class:wcag-ui-slider--secondary={color === "secondary"}
  class:wcag-ui-slider--success={color === "success"}
  class:wcag-ui-slider--danger={color === "danger"}
  class:wcag-ui-slider--warning={color === "warning"}
  class:wcag-ui-slider--info={color === "info"}
  class:wcag-ui-slider--neutral={color === "neutral"}
  style:--slider-color={isPreset ? undefined : color}
  style:--slider-track={trackColor}
  style:--slider-focus-color={focusColor}
  style:--slider-thumb-size={`${dimensions.thumb}px`}
  style:--slider-track-size={`${dimensions.track}px`}
>
  {#if showLabel || hint}
    <div class="wcag-ui-slider__header">
      {#if showLabel}
        <span class="wcag-ui-slider__label" id="{id}-label">
          {label}
        </span>
      {/if}
      {#if hint}
        <div class="wcag-ui-slider__hint" id="{id}-hint">
          {@render hint()}
        </div>
      {/if}
    </div>
  {/if}

  <div class="wcag-ui-slider__control">
    {#if showEndCaps}
      <div class="wcag-ui-slider__cap wcag-ui-slider__cap--start">
        {#if startCap}
          {@render startCap({ min })}
        {:else}
          <span class="wcag-ui-slider__cap-label">{formatValue(internalMin)}</span>
        {/if}
      </div>
    {/if}

    <!--
      Pointer handlers are a mouse/touch enhancement for the multi-thumb rail only.
      Keyboard and screen reader operation is handled by the native range inputs.
    -->
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      class="wcag-ui-slider__track-wrapper"
      role="group"
      aria-labelledby={showLabel ? `${id}-label` : undefined}
      aria-label={showLabel ? undefined : label}
      bind:this={wrapperEl}
      onpointerdown={handleTrackPointerDown}
      onpointermove={handleTrackPointerMove}
      onpointerup={endTrackDrag}
      onpointercancel={endTrackDrag}
    >
      <div class="wcag-ui-slider__rail" aria-hidden="true">
        {#if showSteps}
          <div class="wcag-ui-slider__steps" aria-hidden="true">
            {#each stepMarkers as pct}
              <span
                class="wcag-ui-slider__step"
                style={isVertical
                  ? `bottom: ${thumbPos(pct)};`
                  : `left: ${thumbPos(pct)};`}
              ></span>
            {/each}
          </div>
        {/if}
        <div class="wcag-ui-slider__fill" aria-hidden="true" style={fillStyle}></div>
      </div>

      <input
        type="range"
        class="wcag-ui-slider__input"
        class:wcag-ui-slider__input--top={topInput === "min"}
        {min}
        {max}
        {step}
        {disabled}
        value={internalMin}
        bind:this={minInput}
        onpointerenter={() => (hovered = "min")}
        onpointerleave={() => (hovered = null)}
        onfocus={() => (focused = "min")}
        onblur={() => (focused = null)}
        oninput={(event) => handleInput(event, "min")}
        onchange={handleChange}
        aria-label={multiThumb ? `${label} minimum` : label}
        aria-describedby={hint ? `${id}-hint` : undefined}
        aria-valuetext={formatValue(internalMin)}
      />

      <!-- Max thumb (multi only) -->
      {#if multiThumb}
        <input
          type="range"
          class="wcag-ui-slider__input"
          class:wcag-ui-slider__input--top={topInput === "max"}
          {min}
          {max}
          {step}
          {disabled}
          value={internalMax}
          bind:this={maxInput}
          onpointerenter={() => (hovered = "max")}
          onpointerleave={() => (hovered = null)}
          onfocus={() => (focused = "max")}
          onblur={() => (focused = null)}
          oninput={(event) => handleInput(event, "max")}
          onchange={handleChange}
          aria-label="{label} maximum"
          aria-describedby={hint ? `${id}-hint` : undefined}
          aria-valuetext={formatValue(internalMax)}
        />
      {/if}

      <!-- Value bubbles -->
      {#if showValues}
        <div class="wcag-ui-slider__values" aria-hidden="true">
          <span
            class="wcag-ui-slider__tooltip"
            data-active={isActive("min")}
            style="--value-pct: {minPct};"
          >
            {formatValue(internalMin)}
          </span>
          {#if multiThumb}
            <span
              class="wcag-ui-slider__tooltip"
              data-active={isActive("max")}
              style="--value-pct: {maxPct};"
            >
              {formatValue(internalMax)}
            </span>
          {/if}
        </div>
      {/if}
    </div>

    {#if showEndCaps}
      <div class="wcag-ui-slider__cap wcag-ui-slider__cap--end">
        {#if endCap}
          {@render endCap({ max })}
        {:else}
          <span class="wcag-ui-slider__cap-label">{formatValue(internalMax)}</span>
        {/if}
      </div>
    {/if}
  </div>

  <!-- Hidden inputs for form submission (disabled sliders submit nothing, like native inputs) -->
  {#if name}
    {#if multiThumb}
      <input type="hidden" name="{name}.min" value={internalMin} {disabled} />
      <input type="hidden" name="{name}.max" value={internalMax} {disabled} />
    {:else}
      <input type="hidden" {name} value={internalMin} {disabled} />
    {/if}
  {/if}
</div>

<style>
  .wcag-ui-slider {
    /*
      Default color adapts to the surrounding color-scheme:
      #212121 on light backgrounds, white on dark ones.
      Set `color-scheme: dark` on an ancestor (or rely on prefers-color-scheme
      via `color-scheme: light dark`) for light-dark() to pick the right value.
      All presets below use light-dark() too.
    */
    --slider-color: var(--wcag-ui-slider-color, light-dark(#212121, #fff));
    /* Color of the gap between thumb and focus ring. Override to match your real background. */
    --slider-surface: var(--wcag-ui-slider-surface, light-dark(#fff, #212121));
    --slider-focus-color: var(--wcag-ui-slider-focus-color, var(--slider-color));
    --slider-track: var(
      --wcag-ui-slider-track,
      color-mix(in srgb, var(--slider-color) 20%, transparent)
    );

    --slider-thumb-size: 24px;
    --slider-track-size: 6px;

    /* Filled variant (default): solid thumb, no border or shadow */
    --slider-thumb-fill: var(--slider-color);
    --slider-thumb-border-color: var(--slider-color);
    --slider-thumb-border-width: 0px;

    --slider-thumb-shadow: 0 0 0 0 transparent;
    --slider-focus-ring: 0 0 0 2px var(--slider-surface), 0 0 0 4px var(--slider-focus-color);

    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    width: 100%;
  }

  /*
    Color presets, taken from the button component, each with a light and a dark value.
    Light values reach at least 3:1 against #fff (focus rings included);
    dark values reach well above 3:1 against #212121.
    Override from outside with --wcag-ui-slider-color, --wcag-ui-slider-focus-color
    and --wcag-ui-slider-track, or pass `color` / `focusColor` / `trackColor` as props.
  */
  .wcag-ui-slider--primary {
    --slider-color: var(--wcag-ui-slider-color, light-dark(#2a508f, #8fb0eb));
    --slider-focus-color: var(--wcag-ui-slider-focus-color, light-dark(#5077b5, #b4cdf5));
  }

  .wcag-ui-slider--secondary {
    --slider-color: var(--wcag-ui-slider-color, light-dark(#66676a, #b4b5b8));
    --slider-focus-color: var(--wcag-ui-slider-focus-color, light-dark(#777779, #d0d1d4));
  }

  .wcag-ui-slider--success {
    --slider-color: var(--wcag-ui-slider-color, light-dark(#008a00, #4cc24c));
    --slider-focus-color: var(--wcag-ui-slider-focus-color, light-dark(#00a700, #7dd87d));
  }

  .wcag-ui-slider--danger {
    --slider-color: var(--wcag-ui-slider-color, light-dark(#cb2a2f, #ff8a8e));
    --slider-focus-color: var(--wcag-ui-slider-focus-color, light-dark(#e5484d, #ffb3b5));
  }

  .wcag-ui-slider--warning {
    --slider-color: var(--wcag-ui-slider-color, light-dark(#a35200, #ffb340));
    --slider-focus-color: var(--wcag-ui-slider-focus-color, light-dark(#c26a00, #ffd080));
  }

  .wcag-ui-slider--info {
    --slider-color: var(--wcag-ui-slider-color, light-dark(#0062d1, #6cb0ff));
    --slider-focus-color: var(--wcag-ui-slider-focus-color, light-dark(#1a7bff, #9ccbff));
  }

  .wcag-ui-slider--neutral {
    --slider-color: var(--wcag-ui-slider-color, light-dark(#38393b, #c8c9cc));
    --slider-focus-color: var(--wcag-ui-slider-focus-color, light-dark(#38393b, #e0e1e3));
  }

  /* Outline variant: hollow thumb with a colored border; the rail is unchanged */
  .wcag-ui-slider--outline {
    --slider-thumb-fill: var(--slider-surface);
    --slider-thumb-border-color: var(--slider-color);
    --slider-thumb-border-width: 3px;
  }

  /* Elevated variant: a filled thumb with a surface-colored ring and shadow */
  .wcag-ui-slider--elevated {
    --slider-thumb-border-color: var(--slider-surface);
    --slider-thumb-border-width: 2px;
    --slider-thumb-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
  }

  .wcag-ui-slider--vertical {
    width: fit-content;
    height: 100%;
  }

  .wcag-ui-slider__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 1rem;
    width: 100%;
  }

  .wcag-ui-slider__hint,
  .wcag-ui-slider__label {
    font-size: 0.875rem;
    font-weight: 400;
    color: inherit;
    user-select: none;
  }

  .wcag-ui-slider__control {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  /* Reserve room for the value bubble so it never covers the label or hint. */
  .wcag-ui-slider--has-values:not(.wcag-ui-slider--vertical) .wcag-ui-slider__control {
    padding-block-start: 2rem;
  }

  .wcag-ui-slider--vertical .wcag-ui-slider__control {
    flex: 1;
    min-height: 0;
    /* min cap at the bottom, max cap at the top */
    flex-direction: column-reverse;
    align-self: center;
  }

  /* Vertical bubbles sit beside the track; override if your formatted values are wide. */
  .wcag-ui-slider--vertical.wcag-ui-slider--has-values .wcag-ui-slider__control {
    padding-inline-end: var(--wcag-ui-slider-bubble-space, 3rem);
  }

  .wcag-ui-slider__cap {
    display: flex;
    align-items: center;
    justify-content: center;
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
    color: inherit;
  }

  .wcag-ui-slider__cap-label {
    font-size: 0.8125rem;
    font-weight: 600;
    color: inherit;
    background: color-mix(in srgb, var(--slider-color) 10%, transparent);
    border-radius: 0.5rem;
    padding: 0.375rem 0.625rem;
    user-select: none;
  }

  .wcag-ui-slider__track-wrapper {
    position: relative;
    height: var(--slider-thumb-size);
    display: flex;
    align-items: center;
    container-type: inline-size;
    flex: 1;
  }

  .wcag-ui-slider--vertical .wcag-ui-slider__track-wrapper {
    width: var(--slider-thumb-size);
    height: auto;
    min-height: 8rem;
    justify-content: center;
    container-type: normal;
  }

  /* Multi mode handles rail drags itself; let the browser keep scrolling on the other axis. */
  .wcag-ui-slider--multi .wcag-ui-slider__track-wrapper {
    touch-action: pan-y;
  }

  .wcag-ui-slider--multi.wcag-ui-slider--vertical .wcag-ui-slider__track-wrapper {
    touch-action: pan-x;
  }

  .wcag-ui-slider__rail {
    position: absolute;
    left: 0;
    right: 0;
    box-sizing: border-box;
    height: var(--slider-track-size);
    background: var(--slider-track);
    border-radius: 9999px;
    pointer-events: none;
    overflow: hidden;
  }

  .wcag-ui-slider--vertical .wcag-ui-slider__rail {
    top: 0;
    bottom: 0;
    left: 50%;
    right: auto;
    height: auto;
    width: var(--slider-track-size);
    transform: translateX(-50%);
  }

  .wcag-ui-slider__steps {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .wcag-ui-slider__step {
    position: absolute;
    top: 50%;
    width: max(3px, calc(var(--slider-track-size) * 0.5));
    height: max(3px, calc(var(--slider-track-size) * 0.5));
    border-radius: 50%;
    background: color-mix(in srgb, var(--slider-color) 45%, transparent);
    transform: translate(-50%, -50%);
  }

  .wcag-ui-slider--vertical .wcag-ui-slider__step {
    top: auto;
    left: 50%;
    transform: translate(-50%, 50%);
  }

  /* Position along the main axis comes from the inline style, aligned to thumb centers. */
  .wcag-ui-slider__fill {
    position: absolute;
    top: 0;
    bottom: 0;
    background: var(--slider-color);
    border-radius: inherit;
  }

  .wcag-ui-slider--vertical .wcag-ui-slider__fill {
    top: auto;
    bottom: auto;
    left: 0;
    right: 0;
  }

  .wcag-ui-slider__input {
    position: absolute;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    background: transparent;
    appearance: none;
    pointer-events: none;
    outline: none;
  }

  /*
    Single mode has no overlapping input, so the whole input is interactive.
    This restores native click-to-jump on the rail.
  */
  .wcag-ui-slider:not(.wcag-ui-slider--multi) .wcag-ui-slider__input {
    pointer-events: auto;
    cursor: pointer;
  }

  /*
    min value at the bottom, max at the top.
    Vertical range inputs via writing-mode are well supported in current Chromium
    and Firefox; test older Safari versions if you support them.
  */
  .wcag-ui-slider--vertical .wcag-ui-slider__input {
    writing-mode: vertical-lr;
    direction: rtl;
  }

  .wcag-ui-slider__input--top {
    z-index: 10;
  }

  /* Thumb — WebKit */
  .wcag-ui-slider__input::-webkit-slider-thumb {
    appearance: none;
    pointer-events: all;
    box-sizing: border-box;
    width: var(--slider-thumb-size);
    height: var(--slider-thumb-size);
    border-radius: 50%;
    background: var(--slider-thumb-fill);
    border: var(--slider-thumb-border-width) solid var(--slider-thumb-border-color);
    box-shadow: var(--slider-thumb-shadow);
    cursor: pointer;
    transition: transform 0.1s ease;
  }

  .wcag-ui-slider__input::-webkit-slider-thumb:hover {
    transform: scale(1.15);
  }

  /* Thumb — Firefox */
  .wcag-ui-slider__input::-moz-range-thumb {
    pointer-events: all;
    box-sizing: border-box;
    width: var(--slider-thumb-size);
    height: var(--slider-thumb-size);
    border-radius: 50%;
    background: var(--slider-thumb-fill);
    border: var(--slider-thumb-border-width) solid var(--slider-thumb-border-color);
    box-shadow: var(--slider-thumb-shadow);
    cursor: pointer;
    transition: transform 0.1s ease;
  }

  .wcag-ui-slider__input::-moz-range-thumb:hover {
    transform: scale(1.15);
  }

  /* Focus ring — WebKit */
  .wcag-ui-slider__input:focus-visible::-webkit-slider-thumb {
    box-shadow: var(--slider-thumb-shadow), var(--slider-focus-ring);
  }

  /* Focus ring — Firefox */
  .wcag-ui-slider__input:focus-visible::-moz-range-thumb {
    box-shadow: var(--slider-thumb-shadow), var(--slider-focus-ring);
  }

  /* Bubbles sit just above the track; the control reserves space for them (see above). */
  .wcag-ui-slider__values {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    pointer-events: none;
    container-type: inline-size;
  }

  .wcag-ui-slider--vertical .wcag-ui-slider__values {
    top: 0;
    bottom: 0;
    container-type: size;
  }

  .wcag-ui-slider__tooltip {
    position: absolute;
    left: 0;
    bottom: 0.5rem;
    --thumb-half: calc(var(--slider-thumb-size) / 2);
    --thumb-correction: calc(
      var(--thumb-half) - (var(--value-pct) / 100) * var(--slider-thumb-size)
    );
    /* Centered on the thumb, but clamped so the bubble never overflows the track ends. */
    transform: translate3d(
      clamp(
        0px,
        calc((var(--value-pct) / 100) * 100cqw - 50% + var(--thumb-correction)),
        calc(100cqw - 100%)
      ),
      0,
      0
    );
    opacity: 0;
    pointer-events: none;
    background-color: rgba(0, 0, 0, 0.75);
    font-size: 0.75rem;
    font-weight: 600;
    padding-block: 0.25rem;
    padding-inline: 0.5rem;
    border-radius: 0.25rem;
    color: #fff;
    white-space: nowrap;
    will-change: transform;
  }

  /* Vertical: bubble sits to the right of the thumb, anchored from the bottom */
  .wcag-ui-slider--vertical .wcag-ui-slider__tooltip {
    left: calc(100% + 0.5rem);
    bottom: 0;
    transform: translate3d(
      0,
      calc(-1 * ((var(--value-pct) / 100) * 100cqh + var(--thumb-correction)) + 50%),
      0
    );
  }

  .wcag-ui-slider__tooltip[data-active="true"] {
    opacity: 1;
  }

  .wcag-ui-slider--disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .wcag-ui-slider--disabled .wcag-ui-slider__input {
    cursor: not-allowed;
  }

  .wcag-ui-slider--disabled .wcag-ui-slider__input::-webkit-slider-thumb {
    cursor: not-allowed;
  }

  .wcag-ui-slider--disabled .wcag-ui-slider__input::-moz-range-thumb {
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-slider__input::-webkit-slider-thumb,
    .wcag-ui-slider__input::-moz-range-thumb {
      transition: none;
    }

    .wcag-ui-slider__input::-webkit-slider-thumb:hover,
    .wcag-ui-slider__input::-moz-range-thumb:hover {
      transform: none;
    }
  }

  /*
    Windows High Contrast / forced colors: box-shadow rings and author colors are
    stripped, so use system colors and a real outline for the focus indicator.
  */
  @media (forced-colors: active) {
    .wcag-ui-slider {
      --slider-color: Highlight;
      --slider-track: Canvas;
      --slider-focus-color: Highlight;
      --slider-surface: Canvas;
    }

    .wcag-ui-slider__rail {
      border: 1px solid ButtonText;
    }

    .wcag-ui-slider__fill {
      background: Highlight;
    }

    .wcag-ui-slider__step {
      background: ButtonText;
    }

    .wcag-ui-slider__input::-webkit-slider-thumb {
      background: ButtonText;
      border-color: ButtonText;
    }

    .wcag-ui-slider__input::-moz-range-thumb {
      background: ButtonText;
      border-color: ButtonText;
    }

    .wcag-ui-slider__input:focus-visible {
      outline: 2px solid Highlight;
      outline-offset: 2px;
    }

    .wcag-ui-slider__tooltip {
      background: Canvas;
      color: CanvasText;
      border: 1px solid CanvasText;
    }
  }
</style>
