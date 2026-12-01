<script module lang="ts">
  /** A card's footprint on the grid: how many columns wide and how many rows tall. */
  export type Span = { width: number; height: number };

  type Labels = {
    width: string;
    height: string;
    decreaseWidth: string;
    increaseWidth: string;
    decreaseHeight: string;
    increaseHeight: string;
  };

  const DEFAULT_LABELS: Labels = {
    width: "Width",
    height: "Height",
    decreaseWidth: "Decrease width",
    increaseWidth: "Increase width",
    decreaseHeight: "Decrease height",
    increaseHeight: "Increase height",
  };

  type CellState = "on" | "off" | "grow" | "shrink" | "press";
  type Cell = { id: string; state: CellState; /** Column number, shown on the first row only. */ number?: number };
  type Position = { column: number; row: number };

  function clamp(n: number, lower: number, upper: number): number {
    return Math.min(Math.max(n, lower), upper);
  }
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import NumericStepperField from "./NumericStepperField.svelte";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role" | "onchange"> & {
    /** Names the group for assistive technology. Not drawn: Width and Height carry their own visible labels. */
    label?: string;
    /** Sublabel under "Width". Defaults to "Columns it spans, out of {columns}." */
    widthDescription?: string | Snippet;
    /** Sublabel under "Height". Defaults to "Rows it spans." */
    heightDescription?: string | Snippet;
    /** Content after the "Width" label, such as a chip. Give interactive content its own accessible name. */
    widthLabelTrailing?: Snippet;
    /** Content after the "Height" label. */
    heightLabelTrailing?: Snippet;

    /** Current size. Bindable. Values outside the grid are shown clamped but not rewritten. */
    value?: Span;
    /** Fires whenever the size changes, including each new cell crossed during a drag. */
    onchange?: (value: Span) => void;
    /** Number of grid columns, which is also the widest a card can be. */
    columns?: number;
    /** The most rows a card can span. */
    maxRows?: number;
    disabled?: boolean;
    /** Text for the two steppers and their buttons. Override to translate. */
    labels?: Partial<Labels>;
  };

  let {
    label = "Size",
    widthDescription,
    heightDescription,
    widthLabelTrailing,
    heightLabelTrailing,
    id,
    value = $bindable({ width: 1, height: 1 }),
    onchange,
    columns = 12,
    maxRows = 2,
    disabled = false,
    labels,
    class: className,
    ...restProps
  }: Props = $props();

  let grid = $state<HTMLDivElement | null>(null);
  /** The cell under the pointer, for the preview. null when the pointer is away. */
  let hover = $state<Position | null>(null);
  let dragging = $state(false);

  const columnCount = $derived(Math.max(1, Math.floor(columns)));
  const rowCount = $derived(Math.max(1, Math.floor(maxRows)));
  const width = $derived(clamp(Math.round(value.width), 1, columnCount));
  const height = $derived(clamp(Math.round(value.height), 1, rowCount));

  const cells = $derived.by(() => {
    const list: Cell[] = [];

    for (let row = 1; row <= rowCount; row++) {
      for (let column = 1; column <= columnCount; column++) {
        const filled = column <= width && row <= height;
        const previewed = hover !== null && column <= hover.column && row <= hover.row;
        let state: CellState = filled ? "on" : "off";

        if (dragging) {
          state = filled ? "press" : "off";
        } else if (hover !== null) {
          state = filled ? (previewed ? "on" : "shrink") : previewed ? "grow" : "off";
        }

        list.push({ id: `${column}-${row}`, state, number: row === 1 ? column : undefined });
      }
    }

    return list;
  });

  function text(key: keyof Labels): string {
    return labels?.[key] ?? DEFAULT_LABELS[key];
  }

  function update(partial: Partial<Span>): void {
    if (disabled) {
      return;
    }

    const next: Span = {
      width: clamp(partial.width ?? width, 1, columnCount),
      height: clamp(partial.height ?? height, 1, rowCount),
    };

    if (next.width === value.width && next.height === value.height) {
      return;
    }

    value = next;
    onchange?.(next);
  }

  /** The cell under the pointer. Outside the grid it reports the nearest edge cell, so a drag can overshoot. */
  function locate(event: PointerEvent): (Position & { inside: boolean }) | null {
    if (!grid) {
      return null;
    }

    const rect = grid.getBoundingClientRect();

    if (rect.width === 0 || rect.height === 0) {
      return null;
    }

    const style = getComputedStyle(grid);
    const gapX = parseFloat(style.columnGap) || 0;
    const gapY = parseFloat(style.rowGap) || 0;
    // Each cell owns its width plus the gap after it, so the gaps are never dead zones.
    const pitchX = (rect.width + gapX) / columnCount;
    const pitchY = (rect.height + gapY) / rowCount;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    return {
      column: clamp(Math.floor(x / pitchX) + 1, 1, columnCount),
      row: clamp(Math.floor(y / pitchY) + 1, 1, rowCount),
      inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height,
    };
  }

  type GridPointerEvent = PointerEvent & { currentTarget: EventTarget & HTMLDivElement };

  function handlePointerDown(event: GridPointerEvent): void {
    if (disabled || event.button !== 0) {
      return;
    }

    const target = locate(event);

    if (!target) {
      return;
    }

    // Keeps the drag going when the pointer leaves the grid.
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging = true;
    hover = null;
    update({ width: target.column, height: target.row });
  }

  function handlePointerMove(event: GridPointerEvent): void {
    if (disabled) {
      return;
    }

    const target = locate(event);

    if (!target) {
      return;
    }

    if (dragging) {
      update({ width: target.column, height: target.row });
    } else {
      hover = { column: target.column, row: target.row };
    }
  }

  function handlePointerUp(event: GridPointerEvent): void {
    if (!dragging) {
      return;
    }

    dragging = false;

    // A mouse is still over the grid, so keep previewing. Touch and pen have nothing to hover with.
    const target = event.pointerType === "mouse" ? locate(event) : null;
    hover = target?.inside ? { column: target.column, row: target.row } : null;
  }

  function endDrag(): void {
    dragging = false;
  }

  function handlePointerLeave(): void {
    if (!dragging) {
      hover = null;
    }
  }
</script>

<div
  {...restProps}
  {id}
  role="group"
  class={["app-span-control", className]}
  aria-label={label}
  data-disabled={disabled || undefined}
  style:--_columns={columnCount}
>
  <div class="app-span-control__width">
    <NumericStepperField
      label={text("width")}
      description={widthDescription ?? `Columns it spans, out of ${columnCount}.`}
      labelTrailing={widthLabelTrailing}
      variant="attached"
      min={1}
      max={columnCount}
      value={width}
      {disabled}
      decrementLabel={text("decreaseWidth")}
      incrementLabel={text("increaseWidth")}
      onchange={(next) => update({ width: next })}
    />

    <!--
      Pointer-only: the steppers do the same job for keyboards and assistive tech,
      so the grid is hidden from them instead of adding a second set of controls.
      The numbers on the first row are the column numbers.
    -->
    <div class="app-span-control__picker" aria-hidden="true">
      <div
        bind:this={grid}
        class="app-span-control__grid"
        role="presentation"
        onpointerdown={handlePointerDown}
        onpointermove={handlePointerMove}
        onpointerup={handlePointerUp}
        onpointercancel={endDrag}
        onlostpointercapture={endDrag}
        onpointerleave={handlePointerLeave}
      >
        {#each cells as cell (cell.id)}
          <div class="app-span-control__cell" data-state={cell.state}>{cell.number ?? ""}</div>
        {/each}
      </div>
    </div>
  </div>

  <NumericStepperField
    label={text("height")}
    description={heightDescription ?? "Rows it spans."}
    labelTrailing={heightLabelTrailing}
    variant="attached"
    min={1}
    max={rowCount}
    value={height}
    {disabled}
    decrementLabel={text("decreaseHeight")}
    incrementLabel={text("increaseHeight")}
    onchange={(next) => update({ height: next })}
  />
</div>

<style>
  /* ── Variables ── */
  :root {
    /* Layout */
    --app-span-control-gap: 1rem;
    --app-span-control-picker-gap: .5rem;
    --app-span-control-cell-gap: .25rem;
    --app-span-control-cell-height: 1.5rem;
    --app-span-control-cell-radius: .375rem;

    /* Cells */
    --app-span-control-fill-color: #2a508f;
    --app-span-control-pressed-color: #1e3a6a;
    --app-span-control-empty-color: #e5e6e7;
    --app-span-control-preview-color: #e9edf3;
    --app-span-control-preview-border-color: #2a508f;

    /* Column numbers on the first row */
    --app-span-control-number-font-size: .8125rem;
    --app-span-control-number-color: #5d5d5d;
    --app-span-control-number-on-color: #fff;
    --app-span-control-number-preview-color: #212121;

    /* Whole picker while disabled */
    --app-span-control-disabled-opacity: .5;
  }

  /* ── Base ── */
  .app-span-control {
    display: flex;
    flex-direction: column;
    gap: var(--app-span-control-gap);
  }

  /* The grid sits right under the width row it belongs to */
  .app-span-control__width {
    display: flex;
    flex-direction: column;
    gap: var(--app-span-control-picker-gap);
  }

  .app-span-control__picker {
    /* A card grows from the left, so the picture stays left to right in RTL pages too */
    direction: ltr;
  }

  .app-span-control__grid {
    display: grid;
    grid-template-columns: repeat(var(--_columns), minmax(0, 1fr));
    gap: var(--app-span-control-cell-gap);
    cursor: pointer;
    user-select: none;
    /* The grid handles its own drags, so the browser must not scroll or zoom under a finger */
    touch-action: none;
  }

  .app-span-control__cell {
    box-sizing: border-box;
    display: grid;
    place-items: center;
    height: var(--app-span-control-cell-height);
    border: 1.5px solid transparent;
    border-radius: var(--app-span-control-cell-radius);
    background-color: var(--app-span-control-empty-color);
    color: var(--app-span-control-number-color);
    font-size: var(--app-span-control-number-font-size);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    line-height: 1;
  }

  /* ── States ── */
  .app-span-control__cell[data-state="on"] {
    background-color: var(--app-span-control-fill-color);
    color: var(--app-span-control-number-on-color);
  }

  .app-span-control__cell[data-state="press"] {
    background-color: var(--app-span-control-pressed-color);
    color: var(--app-span-control-number-on-color);
  }

  /* Cells the pointer would add */
  .app-span-control__cell[data-state="grow"] {
    border-color: var(--app-span-control-preview-border-color);
    background-color: var(--app-span-control-preview-color);
    color: var(--app-span-control-number-preview-color);
  }

  /* Cells the pointer would remove */
  .app-span-control__cell[data-state="shrink"] {
    border-color: var(--app-span-control-preview-border-color);
    border-style: dashed;
    background-color: #fff;
  }

  .app-span-control[data-disabled] .app-span-control__picker {
    cursor: not-allowed;
    opacity: var(--app-span-control-disabled-opacity);
  }

  .app-span-control[data-disabled] .app-span-control__grid {
    pointer-events: none;
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .app-span-control__cell {
      forced-color-adjust: none;
      border-color: GrayText;
      background-color: Canvas;
      color: CanvasText;
    }

    .app-span-control__cell[data-state="on"],
    .app-span-control__cell[data-state="press"] {
      border-color: Highlight;
      background-color: Highlight;
      color: HighlightText;
    }

    .app-span-control__cell[data-state="grow"],
    .app-span-control__cell[data-state="shrink"] {
      border-width: 2px;
      border-color: Highlight;
      background-color: Canvas;
      color: CanvasText;
    }
  }
</style>
