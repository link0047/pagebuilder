<script module lang="ts">
  /** The nine places an overlay can sit, in reading order (row by row). */
  export const ANCHORS = [
    "top-left",
    "top-center",
    "top-right",
    "middle-left",
    "center",
    "middle-right",
    "bottom-left",
    "bottom-center",
    "bottom-right",
  ] as const;

  export type Anchor = (typeof ANCHORS)[number];

  const CORNERS: readonly Anchor[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

  /** A list made only of corners is drawn as a 2 x 2 grid, anything else as the full 3 x 3. */
  function columnsFor(cells: readonly Anchor[]): number {
    return cells.every((cell) => CORNERS.includes(cell)) ? 2 : 3;
  }

  /** Path data from the placement-*.svg files: 24 x 18 viewBox, drawn with a 2.4 round stroke. */
  const ICON_PATHS: Record<Anchor, string> = {
    "top-left": "M4 9V4h6",
    "top-center": "M8 4h8",
    "top-right": "M14 4h6v5",
    "middle-left": "M4 6v6",
    center: "M9 6.5h6v5H9z",
    "middle-right": "M20 6v6",
    "bottom-left": "M4 9v5h6",
    "bottom-center": "M8 14h8",
    "bottom-right": "M14 14h6V9",
  };

  const DEFAULT_LABELS: Record<Anchor, string> = {
    "top-left": "Top left",
    "top-center": "Top center",
    "top-right": "Top right",
    "middle-left": "Middle left",
    center: "Center",
    "middle-right": "Middle right",
    "bottom-left": "Bottom left",
    "bottom-center": "Bottom center",
    "bottom-right": "Bottom right",
  };

  /**
   * Where an arrow key (or Home/End) sends focus from `index`. Edges stop instead of wrapping,
   * because the control is a picture of an area. Returns null for keys it doesn't handle.
   */
  function targetIndex(index: number, key: string, columns: number, count: number): number | null {
    switch (key) {
      case "ArrowLeft":
        return index % columns > 0 ? index - 1 : index;
      case "ArrowRight":
        return index % columns < columns - 1 && index + 1 < count ? index + 1 : index;
      case "ArrowUp":
        return index >= columns ? index - columns : index;
      case "ArrowDown":
        return index + columns < count ? index + columns : index;
      case "Home":
        return 0;
      case "End":
        return count - 1;
      default:
        return null;
    }
  }
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Field from "#lib/components/wcag-ui/Field.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";

  type LabelPosition = "above" | "left";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role" | "onchange"> & {
    label: string;
    hideLabel?: boolean;
    /** Only "above" and "left" make sense here. */
    labelPosition?: LabelPosition;
    description?: string | Snippet;
    /** Content on the label row after the label, aligned to the end, e.g. a chip. See Field. */
    labelTrailing?: Snippet;

    /** Current anchor. Bindable. */
    value?: Anchor;
    /** Fires when the user picks a different anchor, by pointer or keyboard. */
    onchange?: (value: Anchor) => void;
    /** Keeps showing the current anchor, but it can't be changed or focused. */
    disabled?: boolean;
    /** Accessible names for the nine cells. Override to translate. */
    labels?: Partial<Record<Anchor, string>>;
    /**
     * Show the name of the selected anchor beside the grid. It is for sighted users only: the radio
     * group already announces the selection, so the text is hidden from assistive tech.
     */
    showValue?: boolean;
    /**
     * Offer only some of the nine places, in the order given. Four corners make a 2 x 2 grid.
     * For things that can only sit in a corner, like a badge on an image.
     */
    only?: readonly Anchor[];
  };

  let {
    label,
    hideLabel = false,
    labelPosition = "above",
    description,
    labelTrailing,
    id,
    value = $bindable("top-left"),
    onchange,
    disabled = false,
    labels,
    showValue = true,
    only,
    class: className,
    ...restProps
  }: Props = $props();

  // Like a native radio group, the selected cell is the single tab stop.
  const cells = $derived<readonly Anchor[]>(only && only.length > 0 ? only : ANCHORS);
  const columns = $derived(columnsFor(cells));
  const tabStop = $derived(Math.max(cells.indexOf(value), 0));

  function nameOf(anchor: Anchor): string {
    return labels?.[anchor] ?? DEFAULT_LABELS[anchor];
  }

  function select(anchor: Anchor): void {
    if (disabled || anchor === value) {
      return;
    }

    value = anchor;
    onchange?.(anchor);
  }

  function handleKeydown(
    event: KeyboardEvent & { currentTarget: EventTarget & HTMLButtonElement },
    index: number,
  ): void {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const target = targetIndex(index, event.key, columns, cells.length);

    if (target === null) {
      return;
    }

    event.preventDefault();

    // Selection follows focus, as in a native radio group. The cells are the grid's only children.
    select(cells[target]);
    (event.currentTarget.parentElement?.children[target] as HTMLElement | undefined)?.focus();
  }
</script>

<Field {label} {hideLabel} {labelPosition} {description} {labelTrailing} id={id ?? undefined} class={className}>
  {#snippet control(field)}
    <div class="app-anchor-picker" data-disabled={disabled || undefined}>
      <div
        {...restProps}
        id={field.id}
        role="radiogroup"
        class="app-anchor-picker__grid"
        style:grid-template-columns="repeat({columns}, var(--app-anchor-picker-cell-width))"
        aria-labelledby="{field.id}-label"
        aria-describedby={field["aria-describedby"]}
        aria-disabled={disabled || undefined}
      >
        {#each cells as anchor, index (anchor)}
          {@const selected = anchor === value}
          <Button
            class="app-anchor-picker__cell"
            role="radio"
            size="sm"
            fullWidth
            truncate={false}
            color={selected ? "primary" : "neutral"}
            variant={selected ? "outlined" : "filled"}
            aria-label={nameOf(anchor)}
            aria-checked={selected}
            aria-disabled={disabled || undefined}
            tabindex={!disabled && index === tabStop ? 0 : -1}
            onclick={() => select(anchor)}
            onkeydown={(event) => handleKeydown(event, index)}
          >
            <Icon viewBox="0 0 24 18" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d={ICON_PATHS[anchor]} />
            </Icon>
          </Button>
        {/each}
      </div>

      {#if showValue}
        <span class="app-anchor-picker__value" aria-hidden="true">{nameOf(value)}</span>
      {/if}
    </div>
  {/snippet}
</Field>

<style>
  /* ── Variables ── */
  :root {
    /* Layout */
    --app-anchor-picker-gap: .375rem;
    --app-anchor-picker-cell-width: 3.5rem;
    --app-anchor-picker-cell-height: 2rem;

    /* Icon, in the 24 x 18 proportions of the placement artwork */
    --app-anchor-picker-icon-width: 1.5rem;
    --app-anchor-picker-icon-height: 1.125rem;

    /* Name of the selected anchor beside the grid */
    --app-anchor-picker-value-gap: 1rem;
    --app-anchor-picker-value-color: #5d5d5d;
    --app-anchor-picker-value-font-size: .875rem;

    /* Whole picker while disabled */
    --app-anchor-picker-disabled-opacity: .5;
  }

  /* ── Base ── */
  .app-anchor-picker {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .5rem var(--app-anchor-picker-value-gap);
  }

  .app-anchor-picker__grid {
    display: grid;
    flex: none;
    grid-template-columns: repeat(3, var(--app-anchor-picker-cell-width));
    gap: var(--app-anchor-picker-gap);
    /* Anchors are physical (left and right of the card), so the grid and its arrow keys stay physical in RTL pages */
    direction: ltr;

    /* The placement icons are strokes, Icon defaults to fills */
    --wcag-ui-icon-width: var(--app-anchor-picker-icon-width);
    --wcag-ui-icon-height: var(--app-anchor-picker-icon-height);
    --wcag-ui-icon-fill: none;
    --wcag-ui-icon-stroke: currentcolor;

    --wcag-ui-button-aria-disabled-opacity: var(--app-anchor-picker-disabled-opacity);
  }

  .app-anchor-picker__grid > :global(.app-anchor-picker__cell) {
    --wcag-ui-button-height: var(--app-anchor-picker-cell-height);
  }

  /*
    Sits beside the grid when there is room for about 6rem of text, otherwise it wraps below the grid.
    It never shrinks below its longest word, so a name is not squeezed into broken letters.
  */
  .app-anchor-picker__value {
    flex: 1 1 6rem;
    color: var(--app-anchor-picker-value-color);
    font-size: var(--app-anchor-picker-value-font-size);
    line-height: 1.4;
    overflow-wrap: break-word;
  }

  /* ── States ── */
  .app-anchor-picker[data-disabled] {
    cursor: not-allowed;
  }

  /* Cells use aria-disabled instead of disabled, so the selected one keeps its colors */
  .app-anchor-picker[data-disabled] .app-anchor-picker__grid > :global(.app-anchor-picker__cell) {
    pointer-events: none;
  }

  .app-anchor-picker[data-disabled] .app-anchor-picker__value {
    opacity: var(--app-anchor-picker-disabled-opacity);
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    /* Forced colors flatten every cell to the same border, so mark the selected one with system colors */
    .app-anchor-picker__grid > :global(.app-anchor-picker__cell[aria-checked="true"]) {
      forced-color-adjust: none;
      background-color: Highlight;
      border-color: Highlight;
      color: HighlightText;
    }

    .app-anchor-picker__value {
      color: CanvasText;
    }
  }
</style>
