<script module lang="ts">
  /**
   * A drawing of each option, keyed by value. Hero layouts: the image as a box, the text as lines. 24 x 18 viewBox, stroke only,
   * the same size as the AnchorPicker's icons so the two sit together in the panel.
   */
  const ICON_PATHS: Record<string, string> = {
    // Image on the left, text on the right
    "split-start": "M3 3h8v12H3z M14 6.5h7 M14 9.5h7 M14 12.5h4.5",
    // Text on the left, image on the right
    "split-end": "M3 6.5h7 M3 9.5h7 M3 12.5h4.5 M13 3h8v12h-8z",
    // Image above, text below
    stacked: "M3 2.5h18v7H3z M3 12.5h14 M3 15.5h8",
    // Text above, image below
    "stacked-end": "M3 2.5h14 M3 5.5h8 M3 8.5h18v7H3z",
    // Text over the image
    overlay: "M3 2.5h18v13H3z M7 8h10 M7 11h6",

    // Where a badge sits in its container: the badge is the small box. "none" is inline, a line of text.
    "top-left": "M3 2.5h18v13H3z M5 4.5h5v3H5z",
    "top-right": "M3 2.5h18v13H3z M14 4.5h5v3h-5z",
    "bottom-left": "M3 2.5h18v13H3z M5 10.5h5v3H5z",
    "bottom-right": "M3 2.5h18v13H3z M14 10.5h5v3h-5z",
    none: "M3 2.5h18v13H3z M7 9h10",

    // Card layouts: the media is the box, the text is the lines
    "media-top": "M3 2.5h18v7H3z M3 12.5h14 M3 15.5h8",
    "media-bottom": "M3 2.5h14 M3 5.5h8 M3 8.5h18v7H3z",
    horizontal: "M3 3h8v12H3z M14 6.5h7 M14 9.5h7 M14 12.5h4.5",

    // Corner shapes. squared and curved are the names the cards use for square and curve.
    // A button's default shape, drawn as a lightly rounded box
    default: "M5 4h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
    squared: "M3 4h18v10H3z",
    curved: "M7 4h10a4 4 0 0 1 4 4v2a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z",
    square: "M3 4h18v10H3z",
    rounded: "M5 4h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
    curve: "M7 4h10a4 4 0 0 1 4 4v2a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z",
    pill: "M8 4h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 4z",
  };
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Field from "#lib/components/wcag-ui/Field.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";

  export type LayoutOption = { value: string; text: string };

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role" | "onchange"> & {
    label: string;
    hideLabel?: boolean;
    description?: string | Snippet;
    /** Content on the label row after the label, aligned to the end, e.g. a chip. See Field. */
    labelTrailing?: Snippet;
    /** The layouts on offer, in order. A value without a drawing shows its text instead. */
    options: LayoutOption[];
    /** The selected value. Anything not in `options` shows nothing selected. */
    value?: string;
    onchange?: (value: string) => void;
    /** Keeps showing the current layout, but it can't be changed or focused. */
    disabled?: boolean;
    /** Show the name of the selected layout beside the tiles. Sighted users only: the radio group already announces it. */
    showValue?: boolean;
  };

  let {
    label,
    hideLabel = false,
    description,
    labelTrailing,
    id,
    options,
    value,
    onchange,
    disabled = false,
    showValue = true,
    class: className,
    ...restProps
  }: Props = $props();

  const selectedIndex = $derived(options.findIndex((option) => option.value === value));
  // Like a native radio group, the selected tile is the single tab stop. With none selected, the first is.
  const tabStop = $derived(Math.max(selectedIndex, 0));
  const selectedText = $derived(options[selectedIndex]?.text);

  function select(option: LayoutOption): void {
    if (disabled || option.value === value) {
      return;
    }

    onchange?.(option.value);
  }

  function handleKeydown(
    event: KeyboardEvent & { currentTarget: EventTarget & HTMLButtonElement },
    index: number,
  ): void {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const last = options.length - 1;
    let target: number | null = null;

    // Tiles are a row, so every arrow moves along it. Edges stop instead of wrapping.
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") target = Math.max(index - 1, 0);
    else if (event.key === "ArrowRight" || event.key === "ArrowDown") target = Math.min(index + 1, last);
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = last;

    if (target === null) {
      return;
    }

    event.preventDefault();

    // Selection follows focus, as in a native radio group. The tiles are the group's only children.
    select(options[target]);
    (event.currentTarget.parentElement?.children[target] as HTMLElement | undefined)?.focus();
  }
</script>

<Field {label} {hideLabel} {description} {labelTrailing} id={id ?? undefined} class={className}>
  {#snippet control(field)}
    <div class="app-layout-picker" data-disabled={disabled || undefined}>
      <div
        {...restProps}
        id={field.id}
        role="radiogroup"
        class="app-layout-picker__tiles"
        aria-labelledby="{field.id}-label"
        aria-describedby={field["aria-describedby"]}
        aria-disabled={disabled || undefined}
      >
        {#each options as option, index (option.value)}
          {@const selected = option.value === value}
          <Button
            class="app-layout-picker__tile"
            role="radio"
            size="sm"
            truncate={false}
            color={selected ? "primary" : "neutral"}
            variant={selected ? "outlined" : "filled"}
            aria-label={option.text}
            title={option.text}
            aria-checked={selected}
            aria-disabled={disabled || undefined}
            tabindex={!disabled && index === tabStop ? 0 : -1}
            onclick={() => select(option)}
            onkeydown={(event) => handleKeydown(event, index)}
          >
            {#if ICON_PATHS[option.value]}
              <Icon viewBox="0 0 24 18" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d={ICON_PATHS[option.value]} />
              </Icon>
            {:else}
              {option.text}
            {/if}
          </Button>
        {/each}
      </div>

      {#if showValue && selectedText}
        <span class="app-layout-picker__value" aria-hidden="true">{selectedText}</span>
      {/if}
    </div>
  {/snippet}
</Field>

<style>
  /* ── Variables ── */
  :root {
    /* Layout */
    --app-layout-picker-gap: .375rem;
    --app-layout-picker-tile-width: 2.75rem;
    --app-layout-picker-tile-height: 2.25rem;

    /* Icon, in the 24 x 18 proportions of the drawings */
    --app-layout-picker-icon-width: 1.5rem;
    --app-layout-picker-icon-height: 1.125rem;

    /* Name of the selected layout */
    --app-layout-picker-value-color: #5d5d5d;
    --app-layout-picker-value-font-size: .875rem;

    /* Whole picker while disabled */
    --app-layout-picker-disabled-opacity: .5;
  }

  /* ── Base ── */
  .app-layout-picker {
    display: flex;
    flex-direction: column;
    gap: .5rem;
    min-width: 0;
  }

  /* Wraps instead of overflowing when the panel is narrow */
  .app-layout-picker__tiles {
    display: flex;
    flex-wrap: wrap;
    gap: var(--app-layout-picker-gap);
    /* The drawings are physical (image left means left), so the row and its arrow keys stay physical in RTL pages */
    direction: ltr;

    /* The drawings are strokes, Icon defaults to fills */
    --wcag-ui-icon-width: var(--app-layout-picker-icon-width);
    --wcag-ui-icon-height: var(--app-layout-picker-icon-height);
    --wcag-ui-icon-fill: none;
    --wcag-ui-icon-stroke: currentcolor;

    --wcag-ui-button-aria-disabled-opacity: var(--app-layout-picker-disabled-opacity);
  }

  .app-layout-picker__tiles > :global(.app-layout-picker__tile) {
    --wcag-ui-button-height: var(--app-layout-picker-tile-height);
    min-width: var(--app-layout-picker-tile-width);
  }

  .app-layout-picker__value {
    color: var(--app-layout-picker-value-color);
    font-size: var(--app-layout-picker-value-font-size);
    line-height: 1.4;
  }

  /* ── States ── */
  .app-layout-picker[data-disabled] {
    cursor: not-allowed;
  }

  /* Tiles use aria-disabled instead of disabled, so the selected one keeps its colors */
  .app-layout-picker[data-disabled] .app-layout-picker__tiles > :global(.app-layout-picker__tile) {
    pointer-events: none;
  }

  .app-layout-picker[data-disabled] .app-layout-picker__value {
    opacity: var(--app-layout-picker-disabled-opacity);
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    /* Forced colors flatten every tile to the same border, so mark the selected one with system colors */
    .app-layout-picker__tiles > :global(.app-layout-picker__tile[aria-checked="true"]) {
      forced-color-adjust: none;
      background-color: Highlight;
      border-color: Highlight;
      color: HighlightText;
    }

    .app-layout-picker__value {
      color: CanvasText;
    }
  }
</style>
