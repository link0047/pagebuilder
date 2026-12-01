<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ControlSchema } from "./component-schema";

  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Collapse from "#lib/components/wcag-ui/Collapse.svelte";
  import List from "#lib/components/wcag-ui/List.svelte";
  import ListItem from "#lib/components/wcag-ui/ListItem.svelte";
  import { draggable, type DragSource } from "#lib/components/wcag-ui/attachments/draggable.ts";
  import ArrayFieldItem from "./ArrayFieldItem.svelte";

  type Props = {
    label?: string;
    addLabel?: string;
    /** Delete button text. Defaults to the add label with "Add" swapped for "Delete". */
    removeLabel?: string;
    /**
     * Header for each row. `${key}` interpolates from the item, so
     * "${text}" shows the heading's own text. Falls back to `itemFallback`
     * when the referenced value is empty.
     */
    itemLabel?: string;
    /**
     * Row header when the item has no text yet. Index 0 uses the first entry,
     * every later row uses the second — a heading array's first item is the
     * real heading and the rest are subheadings.
     */
    itemFallback?: [string, string] | string;
    /** Optional small pill after the row label, e.g. the heading level. */
    itemBadge?: (item: Record<string, any>, index: number) => string | undefined;
    /** The array of item objects (already resolved from AppState). */
    items: Record<string, any>[];
    /** Controls describing one item's sub-form. */
    itemControls: ControlSchema[];
    /**
     * Controls shown only on the first row. Heading level lives here: it
     * belongs to the heading that actually renders as a heading element, and
     * would be meaningless on the spans below it.
     */
    firstItemControls?: ControlSchema[];
    max?: number;
    min?: number;
    onAdd?: () => void;
    onRemove?: (index: number) => void;
    /** Preferred. The item at `from` now belongs at `to` (both 0-based). */
    onReorder?: (from: number, to: number) => void;
    /** Fallback when `onReorder` isn't given: called once per single-step move. */
    onMove?: (index: number, direction: "up" | "down") => void;
    /**
     * Renders a single control for a given item index. The parent supplies this
     * so ArrayField can reuse the panel's existing control renderer with
     * property paths rebased onto `${property}.${index}.${childProperty}`.
     */
    renderItemControl: Snippet<[{ control: ControlSchema; index: number }]>;
  };

  let {
    label,
    addLabel = "Add item",
    removeLabel,
    itemLabel,
    itemFallback = "Item",
    itemBadge,
    items = [],
    itemControls,
    firstItemControls = [],
    max,
    min = 0,
    onAdd,
    onRemove,
    onReorder,
    onMove,
    renderItemControl,
  }: Props = $props();

  const uid = $props.id();
  const hintId = `${uid}-hint`;

  let listRef = $state<HTMLUListElement | null>(null);

  /**
   * Index of the expanded row, or null when all are closed. One number rather
   * than a boolean per row: only one can be open, and a single value can't
   * drift out of sync with `items.length` the way a parallel array does.
   *
   * Critically, this is NOT derived from `items` via an $effect. Effects run
   * after the DOM updates, and Collapse reads `open` once in onMount — it
   * snapshots the value into `shouldHideContent`, `detailsRef.open`, and the
   * animation's currentTime, none of which re-run when the prop later changes.
   * A row that mounts with open=false is therefore stuck shut even after the
   * effect flips the flag, and the next click flips it back to false (no
   * visible change) so it takes two clicks to open. Setting this in `add()`,
   * before the new row renders, means it mounts with the right value.
   */
  // Starts at 0 rather than null: arriving at a panel where every row is shut
  // hides the content behind a click that isn't obviously there. Set as the
  // initial value, not in an $effect — Collapse reads `open` once at mount and
  // snapshots it, so a later flip leaves the row visually shut while `open` is
  // true, and the next click just closes it again.
  let openIndex = $state<number | null>(0);

  // The list needs a name even when no visible label is shown above it.
  const listLabel = $derived(
    label || `${typeof itemFallback === "string" ? itemFallback : itemFallback[0]} list`
  );

  const deleteLabel = $derived(removeLabel ?? addLabel.replace(/^Add\b/, "Delete"));

  const canAdd = $derived(max == null || items.length < max);

  function add() {
    // Set first, so the row about to be created mounts already open.
    openIndex = items.length;
    onAdd?.();
  }

  function remove(index: number) {
    // Keep the same row expanded where possible; the one below shifts up into
    // this index, so staying put is the least surprising behaviour.
    if (openIndex === index) openIndex = null;
    else if (openIndex !== null && openIndex > index) openIndex -= 1;
    onRemove?.(index);
  }

  /** Keeps the same row expanded after `from` moved to `to`. */
  function followOpen(from: number, to: number) {
    if (openIndex === null) return;
    if (openIndex === from) openIndex = to;
    else if (from < to && openIndex > from && openIndex <= to) openIndex -= 1;
    else if (from > to && openIndex >= to && openIndex < from) openIndex += 1;
  }

  function commit(from: number, to: number) {
    if (onReorder) return onReorder(from, to);
    // No bulk callback: walk it there one step at a time.
    const direction = to > from ? "down" : "up";
    const step = to > from ? 1 : -1;
    for (let i = from; i !== to; i += step) onMove?.(i, direction);
  }

  /**
   * Rows are keyed by index, so after a reorder the DOM node at `from` is
   * still there, now showing the other item's data. That means the focused
   * summary stays put while the item the user is moving goes elsewhere.
   * Put focus on the row that now holds it. This waits a macrotask on
   * purpose: draggable re-focuses the element it started from one microtask
   * after onReorder and would otherwise undo this.
   */
  function focusRow(index: number) {
    setTimeout(() => {
      const summary = listRef?.children[index]?.querySelector<HTMLElement>("summary");
      summary?.focus();
    }, 0);
  }

  const dnd = draggable({
    itemSelector: "[data-array-field-row]",
    // Only the header starts a drag, so the sliders, selects and text fields
    // in an open row are never mistaken for one.
    handle: "summary",
    // Svelte owns the DOM order here. If draggable also moved the <li>, the
    // row would be reordered twice.
    moveElements: false,
    // The default label is the item's whole text, which for an open row is
    // every control label in it.
    label: (el) => el.dataset.label || "Item",
    disabled: () => items.length < 2,
    onReorder: ({ from, to, source }: { from: number; to: number; source: DragSource }) => {
      followOpen(from, to);
      commit(from, to);
      if (source === "keyboard") focusRow(to);
    },
  });

  function fallbackFor(index: number): string {
    if (typeof itemFallback === "string") return itemFallback;
    return index === 0 ? itemFallback[0] : itemFallback[1];
  }

  function rowLabel(item: Record<string, any>, index: number): string {
    const fallback = fallbackFor(index);
    if (!itemLabel) return fallback;

    return itemLabel.replace(/\$\{(\w+)\}/g, (_, key) => {
      const value = item?.[key];
      return value ? String(value) : fallback;
    });
  }

  /**
   * One line describing a collapsed group's current values, e.g. "22px · Medium"
   * with the colour as a swatch. Read from the item itself, so it needs no help
   * from the parent.
   */
  function summarize(card: ControlSchema, item: Record<string, any>) {
    const parts: string[] = [];
    let color: string | undefined;
    for (const child of card.controls ?? []) {
      if (!child.property) continue;
      const value = item?.[child.property] ?? child.defaultValue;
      if (value == null || value === "") continue;
      if (child.type === "colorpicker") {
        color = String(value);
      } else if (child.type === "slider") {
        parts.push(typeof value === "number" && child.unit ? `${value}${child.unit}` : String(value));
      } else if (child.type === "select") {
        const option = (child.options ?? []).find((o) => (typeof o === "string" ? o : o.value) === String(value));
        const text = typeof option === "string" || !option ? String(value) : option.text;
        parts.push(text.split(" — ")[0]);
      } else {
        parts.push(String(value));
      }
    }
    return { color, text: parts.join(" · ") };
  }

  /**
   * ListItem's own border, padding and fill are switched off. This is inline
   * on each row rather than on the wrapper because the lifted copy of a row
   * is moved to <body> while it's dragged, where inherited variables no
   * longer reach it.
   */
  const ROW_STYLE = [
    "--wcag-ui-list-item-min-height:0px",
    "--wcag-ui-list-item-padding-inline:0px",
    "--wcag-ui-list-item-gap:0px",
    "--wcag-ui-list-item-border-width:0px",
    "--wcag-ui-list-item-bg-color:transparent",
  ].join(";");
</script>

{#snippet field(control: ControlSchema, index: number, item: Record<string, any>)}
  {#if control.type === "labelled-card" && control.collapsible}
    {@const summary = summarize(control, item)}
    <!-- Nested Collapse: kept out of the row's drag handling, so its own
         header toggles instead of picking the row up. -->
    <div class="app-array-field__group">
      <Collapse variant="filled" size="md" expandIconPosition="end" data-wcag-ui-no-drag>
        {#snippet title()}
          <span class="app-array-field__group-title">
            <span class="app-array-field__group-label">{control.label}</span>
            {#if summary.color}
              <span class="app-array-field__swatch" style:background-color={summary.color} aria-hidden="true"></span>
            {/if}
            {#if summary.text}
              <span class="app-array-field__group-summary">{summary.text}</span>
            {/if}
          </span>
        {/snippet}
        <div class="app-array-field__group-body">
          {#each control.controls ?? [] as child}
            {@render renderItemControl({ control: child, index })}
          {/each}
        </div>
      </Collapse>
    </div>
  {:else}
    {@render renderItemControl({ control, index })}
  {/if}
{/snippet}

<div class="app-array-field">
  {#if label}
    <span class="app-array-field__label">{label}</span>
  {/if}

  <p id={hintId} class="app-array-field__hint">
    Hold Alt and press the up or down arrow key to move the focused item.
  </p>

  <List bind:ref={listRef} aria-label={listLabel} aria-describedby={hintId} {@attach dnd}>
    {#each items as item, index (index)}
      <ListItem data-array-field-row data-label={rowLabel(item, index)} style={ROW_STYLE}>
        <ArrayFieldItem
          label={rowLabel(item, index)}
          badge={itemBadge?.(item, index)}
          bind:open={
            () => openIndex === index,
            (v) => { openIndex = v ? index : null; }
          }
          removeLabel={deleteLabel}
          canRemove={items.length > min}
          onRemove={() => remove(index)}
        >
          {#if index === 0}
            {@render field(itemControls[0], index, item)}

            <!-- Heading level: a short select with its hint beside it. -->
            {#each firstItemControls as control}
              <div class="app-array-field__level">
                <div class="app-array-field__level-control">
                  {@render renderItemControl({ control: { ...control, description: undefined }, index })}
                </div>
                {#if control.description}
                  <p class="app-array-field__level-hint">{control.description}</p>
                {/if}
              </div>
            {/each}

            {#each itemControls.slice(1) as control}
              {@render field(control, index, item)}
            {/each}
          {:else}
            {#each itemControls as control}
              {@render field(control, index, item)}
            {/each}
          {/if}
        </ArrayFieldItem>
      </ListItem>
    {/each}
  </List>

  <Button
    color="primary"
    variant="outlined"
    class="app-array-field__add"
    onclick={add}
    fullWidth
    disabled={!canAdd}
  >
    <Icon size="0.875rem"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z" /></Icon>
    {addLabel}
  </Button>
</div>

<style>
  /* ── Variables ── */
  .app-array-field {
    --app-array-field-gap: .5rem;
    --app-array-field-label-font-size: .8125rem;
    --app-array-field-label-color: var(--wcag-ui-textfield-label-color, #4d4d4d);
    --app-array-field-level-width: 5.5rem;
    --app-array-field-level-gap: .75rem;
    --app-array-field-hint-color: #5d6678;
    --app-array-field-title-color: #1c2230;
    --app-array-field-group-bg-color: #f4f5f7;
    --app-array-field-group-border-color: #e6e8ed;
    --app-array-field-add-border-color: #8a93a6;

    /* The slot left behind while a row is being dragged. */
    --wcag-ui-drag-placeholder-bg-color: #eaf0ff;
    --wcag-ui-drag-placeholder-border-color: #2b4ba6;
  }

  /* ── Base ── */
  .app-array-field {
    display: flex;
    flex-direction: column;
    gap: var(--app-array-field-gap);
  }

  /* List has no gap variable of its own. */
  .app-array-field :global(.wcag-ui-list) {
    gap: var(--app-array-field-gap);
  }

  /* ── Elements ── */
  .app-array-field__label {
    font-size: var(--app-array-field-label-font-size);
    color: var(--app-array-field-label-color);
  }

  /* Level: the select stays narrow and its hint sits beside it. */
  .app-array-field__level {
    display: flex;
    align-items: flex-end;
    gap: var(--app-array-field-level-gap);
  }

  .app-array-field__level-control {
    flex: none;
    width: var(--app-array-field-level-width);
  }

  .app-array-field__level-hint {
    flex: 1;
    min-width: 0;
    margin: 0;
    padding-block-end: .5rem;
    font-size: .8125rem;
    line-height: 1.35;
    color: var(--app-array-field-hint-color);
  }

  /* Collapsed "Text style" group. */
  .app-array-field__group :global(.wcag-ui-collapse) {
    margin-block-end: 0;
    --wcag-ui-collapse-border-color: var(--app-array-field-group-border-color);
    --wcag-ui-collapse-bg-color-filled: var(--app-array-field-group-bg-color);
    --wcag-ui-collapse-bg-color-active: var(--app-array-field-group-bg-color);
    --wcag-ui-collapse-accent-color: var(--app-array-field-title-color);
  }

  .app-array-field__group-title {
    display: flex;
    align-items: center;
    gap: .625rem;
    min-width: 0;
  }

  .app-array-field__group-label {
    font-weight: 600;
  }

  .app-array-field__swatch {
    flex: none;
    width: 1rem;
    height: 1rem;
    border-radius: 50%;
    border: 1px solid var(--app-array-field-group-border-color);
  }

  .app-array-field__group-summary {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--app-array-field-hint-color);
    font-weight: 400;
  }

  .app-array-field__group-body {
    display: flex;
    flex-flow: column;
    gap: .75rem;
    padding: .75rem;
  }

  /* Dashed, as on the board. */
  .app-array-field :global(.app-array-field__add) {
    --wcag-ui-button-border-style: dashed;
    --wcag-ui-button-border-width: 1.5px;
    --wcag-ui-button-border-color: var(--app-array-field-add-border-color);
    --wcag-ui-button-outline-offset: -2px;
  }

  /* Read by screen readers when the list is entered, never shown. */
  .app-array-field__hint {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
