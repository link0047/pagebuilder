<script lang="ts">
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";

  type Side = "top" | "right" | "bottom" | "left";

  type Props = {
    label?: string;
    sides?: Side[];
    value?: Partial<Record<Side, string | number>>;
    defaultValue?: string | number;
    /** Unit shown at the end of each input. Display only; values stay plain numbers. Pass "" to hide it. */
    unit?: string;
    /** Permit negative values. Defaults true. Set false for padding, where
        negative values are invalid CSS and the browser silently drops them. */
    allowNegative?: boolean;
    /** Show the "Same on all sides" toggle. Off by default — only worth it when
        setting every side to one value is a common move. */
    linkable?: boolean;
    onUpdate?: (side: Side, val: string) => void;
  };

  const LABELS: Record<Side, string> = {
    top: "Top",
    right: "Right",
    bottom: "Bottom",
    left: "Left",
  };

  const uid = $props.id();
  const titleId = `app-spacing-field-${uid}-title`;

  let {
    label = "Spacing",
    sides = ["top", "bottom", "left", "right"] as Side[],
    // $bindable so the field also works standalone, without a parent wiring
    // `onUpdate` back into `value`.
    value = $bindable({}),
    defaultValue = "",
    unit = "px",
    allowNegative = true,
    linkable = false,
    onUpdate
  }: Props = $props();

  let linkedState = $state(false);

  // Never linked when the toggle isn't offered.
  const linked = $derived(linkable && linkedState);

  /**
   * Keep only a number: optional leading minus, digits, at most one decimal
   * point. Sanitizing rather than rejecting means a pasted "24px" becomes "24"
   * instead of silently doing nothing.
   */
  function sanitize(raw: string): string {
    const cleaned = raw
      .replace(/[^0-9.-]/g, "")     // Strip everything except 0-9, . and -
      .replace(/(?!^)-/g, "")       // Remove minus signs if not at the start
      .replace(/(\..*)\./g, "$1");  // Allow only the first decimal point

    return allowNegative ? cleaned : cleaned.replace(/-/g, "");
  }

  function updateValue(side: Side, raw: string, el: HTMLInputElement) {
    const cleaned = sanitize(raw);

    // If sanitizing changed the text, write it back to the DOM immediately so
    // the rejected character never appears, and keep the caret sensible.
    if (cleaned !== raw) {
      const removed = raw.length - cleaned.length;
      const pos = Math.max(0, (el.selectionStart ?? cleaned.length) - removed);
      el.value = cleaned;
      el.setSelectionRange(pos, pos);
    }

    const targets = linked ? sides : [side];
    for (const s of targets) {
      value[s] = cleaned;
      onUpdate?.(s, cleaned);
    }
  }

  /** Turning "link" on levels every side to the first side's value. */
  function toggleLinked() {
    linkedState = !linkedState;
    if (!linkedState) return;

    const first = sides[0];
    const raw = String(value?.[first] ?? defaultValue ?? "");
    for (const s of sides) {
      if (s === first) continue;
      value[s] = raw;
      onUpdate?.(s, raw);
    }
  }
</script>

{#snippet LinkIcon(isActive: boolean)}
  {#if isActive}
    <Icon size="1rem">
      <path d="M15.707 8.293a1 1 0 0 1 0 1.414l-6 6a1 1 0 1 1-1.414-1.414l6-6a1 1 0 0 1 1.414 0 M19.242 4.757c2.343 2.344 2.342 6.143-.052 8.534l-.534.464a1 1 0 1 1-1.312-1.51l.483-.416a4 4 0 0 0 0-5.657c-1.562-1.563-4.095-1.563-5.607-.054l-.463.536a1 1 0 1 1-1.514-1.308l.513-.59a6 6 0 0 1 8.486.001M6.75 10.338a1 1 0 0 1-.088 1.411l-.483.425a3.97 3.97 0 0 0 0 5.649 4.064 4.064 0 0 0 5.678.038l.34-.458a1 1 0 1 1 1.606 1.194l-.397.534-.1.114a6.07 6.07 0 0 1-8.533 0A5.97 5.97 0 0 1 3 14.998c0-1.595.638-3.124 1.814-4.284l.524-.463a1 1 0 0 1 1.411.087"/>
    </Icon>
  {:else}
    <Icon size="1rem" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
      <path stroke="none" d="M0 0h24v24H0z"/>
      <path d="m9 15 3-3m2-2 1-1M11 6l.463-.536a5 5 0 0 1 7.071 7.072L18 13M3 3l18 18M13 18l-.397.534a5.068 5.068 0 0 1-7.127 0 4.972 4.972 0 0 1 0-7.071L6 11"/>
    </Icon>
  {/if}
{/snippet}

{#snippet UnitLabel()}
  <span class="app-spacing-field__unit" aria-hidden="true">{unit}</span>
{/snippet}

<!-- A group, so "Top" in Padding and "Top" in Margin are told apart by assistive tech. -->
<div class="app-spacing-field" role="group" aria-labelledby={titleId} data-linked={linked}>
  <div class="app-spacing-field__header">
    <span id={titleId} class="app-spacing-field__label">
      {label}
    </span>
    {#if linkable}
      <Button
        class="app-spacing-field__link"
        variant="outlined"
        color={linked ? "primary" : "neutral"}
        aria-pressed={linked}
        onclick={toggleLinked}
      >
        {@render LinkIcon(linked)}
        Same on all sides
      </Button>
    {/if}
  </div>
  <div class="app-spacing-field__grid">
    {#each sides as side}
      <Textfield
        label={LABELS[side]}
        size="lg"
        shape="curved"
        value={value?.[side] ?? defaultValue}
        inputmode="numeric"
        passThroughSides="trailing"
        trailing={unit ? UnitLabel : undefined}
        oninput={(event: Event) =>
          updateValue(side, (event.target as HTMLInputElement).value, event.target as HTMLInputElement)}
      />
    {/each}
  </div>
</div>

<style>
  /* ── Variables ── */
  .app-spacing-field {
    /* Layout */
    --app-spacing-field-gap: .75rem;
    --app-spacing-field-header-gap: .5rem;
    --app-spacing-field-grid-gap: .75rem;
    --app-spacing-field-side-label-gap: .375rem;

    /* Type */
    --app-spacing-field-label-font-size: 1rem;
    --app-spacing-field-label-font-weight: 600;
    --app-spacing-field-label-color: #212121;
    --app-spacing-field-side-label-font-weight: 600;
    --app-spacing-field-unit-color: #5d5d5d;
    --app-spacing-field-unit-font-size: .875rem;

    /* Shape */
    --app-spacing-field-link-border-radius: .75rem;

    /* Color */
    --app-spacing-field-input-border-color: #c9cdd2;
    --app-spacing-field-linked-icon-color: #2680eb;
  }

  /* ── Base ── */
  .app-spacing-field {
    display: flex;
    flex-flow: column nowrap;
    gap: var(--app-spacing-field-gap);
  }

  /* ── Elements ── */
  .app-spacing-field__header {
    display: flex;
    flex-flow: row nowrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--app-spacing-field-header-gap);
  }

  .app-spacing-field__label {
    font-size: var(--app-spacing-field-label-font-size);
    font-weight: var(--app-spacing-field-label-font-weight);
    color: var(--app-spacing-field-label-color);
  }

  /* The extra scoped class lifts this above Button's own radius */
  .app-spacing-field__header :global(.app-spacing-field__link) {
    flex: none;
    border-radius: var(--app-spacing-field-link-border-radius);
  }

  .app-spacing-field__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--app-spacing-field-grid-gap);

    --wcag-ui-textfield-input-border-color: var(--app-spacing-field-input-border-color);
    /* Room at the end of the input for the unit */
    --wcag-ui-textfield-icon-size: 1.5rem;
    --wcag-ui-field-label-font-weight: var(--app-spacing-field-side-label-font-weight);
  }

  /* Field declares its gap on its own element, so an ancestor can't set it; this has to target Field. */
  .app-spacing-field__grid :global(.wcag-ui-field) {
    --wcag-ui-field-gap: var(--app-spacing-field-side-label-gap);
  }

  .app-spacing-field__unit {
    font-size: var(--app-spacing-field-unit-font-size);
    color: var(--app-spacing-field-unit-color);
  }

  /* ── States ── */
  .app-spacing-field[data-linked="false"] {
    --wcag-ui-icon-fill: none;
    --wcag-ui-icon-stroke: currentcolor;
  }

  .app-spacing-field[data-linked="true"] {
    --wcag-ui-icon-fill: var(--app-spacing-field-linked-icon-color);
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .app-spacing-field__label,
    .app-spacing-field__unit {
      color: CanvasText;
    }
  }
</style>
