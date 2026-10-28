<script lang="ts">
  import { getContext, untrack, type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { navigation } from "./attachments";
  import { indexForKey } from "./core";
  import { ListboxState, setListboxState, type ListboxValue } from "./listbox-state.svelte";

  /** What a combobox puts in context for the listbox it controls. */
  type ComboboxContext = {
    activeKey: string | null;
    activeDescendant: string | null;
  };

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onselect"> & {
    label?: string;
    hideLabel?: boolean;
    children?: Snippet;
    /** The `value` of the selected option; with `multiple`, an array of them. */
    value?: ListboxValue;
    /** Choosing an option toggles it, and `value` is an array. */
    multiple?: boolean;
    /** The id of the active (highlighted) option. Bind it to set it from outside. */
    activeId?: string | null;
    /** Called with the `value` of the option that was chosen. */
    onselect?: (value: string) => void;
    ref?: HTMLElement;
    /** Passing `popover` makes the listbox an overlay; showing it is up to you. */
    popover?: "auto" | "manual" | "hint" | "" | null;
  };

  let {
    label,
    hideLabel = false,
    children,
    value = $bindable(),
    multiple = false,
    activeId = $bindable(null),
    onselect,
    ref = $bindable(),
    class: className,
    ...restProps
  }: Props = $props();

  const combobox = getContext<ComboboxContext | undefined>("combobox");
  const uid = $props.id();
  const id = `wcag-ui-listbox-${uid}`;
  const labelId = `${id}-label`;
  const isOverlay = $derived(restProps.popover !== undefined);

  const state = setListboxState(new ListboxState({
    id,
    value: () => value,
    setValue: (next) => (value = next),
    active: () => activeId,
    setActive: (next) => (activeId = next),
    multiple: () => multiple,
    onSelect: (next) => onselect?.(next),
  }));

  const options = (container: HTMLElement) =>
    Array.from(container.querySelectorAll<HTMLElement>("[role='option']:not([aria-disabled='true'])"));

  // Inside a combobox, focus stays in the input and the combobox sends keys down.
  if (combobox) {
    $effect(() => {
      const key = combobox.activeKey;
      if (!key || !ref) return;

      untrack(() => {
        if (key === "Escape") {
          state.activeId = null;
        } else {
          const all = options(ref!);
          const current = all.findIndex((option) => option.id === state.activeId);
          const next = indexForKey(key, current, all.length);
          if (next !== null) {
            state.activeId = all[next].id;
            all[next].scrollIntoView?.({ block: "nearest" });
          }
        }

        combobox.activeDescendant = state.activeId;
        combobox.activeKey = null; // consume the key
      });
    });
  }

  const attachNavigation = navigation({
    mode: "activedescendant",
    items: options,
    typeahead: true,
    current: () => state.activeId,
    onActivate: (item) => (state.activeId = item.id),
    onSelect: (item) => item.click(),
    label: (item) => item.querySelector(".wcag-ui-listbox__option-content")?.textContent ?? item.textContent ?? "",
  });

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") state.activeId = null;
  }
</script>

{#if label}
  <span id={labelId} class={["wcag-ui-listbox-label", hideLabel && "wcag-ui-listbox-label--hidden"]}>
    {label}
  </span>
{/if}

<div
  bind:this={ref}
  {id}
  class={["wcag-ui-listbox", isOverlay && "wcag-ui-listbox--overlay", className]}
  role="listbox"
  tabindex={combobox ? undefined : 0}
  aria-labelledby={label ? labelId : undefined}
  aria-multiselectable={multiple || undefined}
  aria-activedescendant={combobox ? undefined : (state.activeId ?? undefined)}
  onkeydown={combobox ? undefined : handleKeydown}
  {@attach combobox ? undefined : attachNavigation}
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-listbox-bg-color: #fff;
    --wcag-ui-listbox-border-radius: .75rem;
    --wcag-ui-listbox-box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    --wcag-ui-listbox-max-height: 60vh;
    --wcag-ui-listbox-focus-color: #0066cc;
  }

  /* ── Base ── */
  .wcag-ui-listbox {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
  }

  /* ── Elements ── */
  .wcag-ui-listbox-label--hidden {
    border: 0;
    clip-path: inset(50%);
    height: 1px;
    margin: 0;
    overflow: hidden;
    position: absolute;
    white-space: nowrap;
    width: 1px;
  }

  /* ── Variants ── */
  .wcag-ui-listbox--overlay {
    background: var(--wcag-ui-listbox-bg-color);
    border-radius: var(--wcag-ui-listbox-border-radius);
    box-shadow: var(--wcag-ui-listbox-box-shadow);
    max-height: var(--wcag-ui-listbox-max-height);
    overflow-y: auto;
    will-change: transform;
  }

  /* ── States ── */
  .wcag-ui-listbox:focus-visible {
    outline: 2px solid var(--wcag-ui-listbox-focus-color);
    outline-offset: 2px;
  }

  .wcag-ui-listbox--overlay[popover] {
    opacity: 0;
    pointer-events: none;
    visibility: hidden;
    transition:
      opacity 0.25s ease-out,
      pointer-events 0s,
      display 0.25s ease-out allow-discrete,
      overlay 0.25s ease-out allow-discrete;
  }

  .wcag-ui-listbox--overlay[popover]:popover-open {
    opacity: 1;
    pointer-events: auto;
    visibility: visible;
  }

  @starting-style {
    .wcag-ui-listbox--overlay[popover]:popover-open {
      opacity: 0;
      visibility: hidden;
    }
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-listbox--overlay[popover] {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-listbox--overlay {
      border: 1px solid CanvasText;
      box-shadow: none;
    }
  }
</style>
