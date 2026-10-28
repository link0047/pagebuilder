<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import type { ChoiceColor, ChoiceSize } from "./choice.types";
  import { draggable, type DragChange, type DragMessages } from "./attachments/draggable";
  import {
    setChipGroupState,
    type ChipGroupValue,
    type ChipSelectionMode,
    type ChipVariant,
  } from "./chip-group-state.svelte";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: Snippet;
    /** Names the group for assistive technology. */
    label?: string;
    /**
     * `single` and `multiple` turn the chips into toggle buttons whose `value`s the group collects.
     * `none` (the default) leaves the chips as they are.
     */
    selectionMode?: ChipSelectionMode;
    /** The selected chip `value`: a string in `single` mode, an array in `multiple` mode. */
    value?: ChipGroupValue;
    /** Defaults for every chip in the group. A chip's own prop wins. */
    variant?: ChipVariant;
    color?: ChoiceColor;
    size?: ChoiceSize;
    /** `false` keeps the chips on one row and scrolls sideways. */
    wrap?: boolean;
    /**
     * Chips can be dragged into a new order, or moved with Alt + the arrow keys. The group doesn't
     * reorder anything itself: update your array in `onreorder` (see `reorder()`), and a keyed
     * `{#each}` moves the chips.
     */
    reorderable?: boolean;
    onreorder?: (change: DragChange) => void;
    /** The words announced to screen readers while reordering. */
    reorderMessages?: Partial<DragMessages>;
    ref?: HTMLDivElement | null;
  };

  let {
    children,
    label,
    selectionMode = "none",
    value = $bindable(),
    variant,
    color,
    size,
    wrap = true,
    reorderable = false,
    onreorder,
    reorderMessages,
    ref = $bindable(null),
    class: className,
    onkeydown,
    onfocusin,
    ...restProps
  }: Props = $props();

  const group = setChipGroupState({
    getSelectionMode: () => selectionMode,
    getValue: () => value,
    setValue: (next) => (value = next),
    getDefaults: () => ({ variant, color, size }),
  });

  // Options are read as they are needed, so changing a prop doesn't rebuild the attachment mid-drag.
  const attachReorder = draggable({
    // Wrapping chips need both axes; a single row only needs one.
    get axis() {
      return wrap ? "both" : "x";
    },
    cloneClass: "wcag-ui-chip--dragging",
    // Your state drives the order: the keyed {#each} moves the chips.
    moveElements: false,
    // Every chip is an item, so positions match your array. A disabled chip just stays where it is.
    itemSelector: "[data-wcag-ui-chip]",
    disabled: (item) => item.classList.contains("wcag-ui-chip--disabled"),
    get messages() {
      return reorderMessages;
    },
    onReorder: (change) => onreorder?.(change),
  });

  function isRtl(element: Element) {
    return getComputedStyle(element).direction === "rtl";
  }

  function handleFocusIn(event: FocusEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    const item = group.itemFor(event.target);
    if (item) group.activeId = item.id;
    onfocusin?.(event);
  }

  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onkeydown?.(event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const item = group.itemFor(event.target);
    if (!item) return;

    const forward = isRtl(event.currentTarget) ? "ArrowLeft" : "ArrowRight";
    const backward = isRtl(event.currentTarget) ? "ArrowRight" : "ArrowLeft";

    switch (event.key) {
      case forward:
      case "ArrowDown":
        group.move(item, 1);
        break;
      case backward:
      case "ArrowUp":
        group.move(item, -1);
        break;
      case "Home":
        group.move(item, "first");
        break;
      case "End":
        group.move(item, "last");
        break;
      case "Delete":
      case "Backspace":
        // Only chips that can be closed.
        if (!item.closable || item.disabled) return;
        group.close(item, event);
        break;
      default:
        return;
    }
    event.preventDefault();
  }
</script>

<div
  bind:this={ref}
  {...restProps}
  class={["wcag-ui-chip-group", !wrap && "wcag-ui-chip-group--nowrap", className]}
  role="list"
  aria-label={label ?? restProps["aria-label"]}
  onkeydown={handleKeydown}
  onfocusin={handleFocusIn}
  {@attach reorderable ? attachReorder : undefined}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-chip-group-gap: 0.5rem;
  }

  /* ── Base ── */
  .wcag-ui-chip-group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--wcag-ui-chip-group-gap);
    /* Room for the focus ring, which would otherwise be clipped when the group scrolls. */
    padding: 0.25rem;
    margin: -0.25rem;
  }

  /* ── Layouts ── */
  .wcag-ui-chip-group--nowrap {
    flex-wrap: nowrap;
    overflow-x: auto;
  }

  .wcag-ui-chip-group--nowrap > :global(*) {
    flex-shrink: 0;
  }
</style>
