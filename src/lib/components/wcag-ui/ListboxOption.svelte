<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { getListboxState } from "./listbox-state.svelte";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onselect"> & {
    /** What the listbox's `value` becomes when this is chosen. Defaults to the option's id. */
    value?: string;
    href?: string;
    disabled?: boolean;
    children?: Snippet;
    leading?: Snippet;
    trailing?: Snippet;
  };

  let {
    value,
    href,
    disabled = false,
    children,
    leading,
    trailing,
    class: className,
    onclick,
    ...restProps
  }: Props = $props();

  const listbox = getListboxState();
  const uid = $props.id();
  const id = `${listbox?.id ?? "wcag-ui-listbox"}-option-${uid}`;
  const key = $derived(value ?? id);

  const active = $derived(listbox?.activeId === id);
  const selected = $derived(listbox?.isSelected(key) ?? false);

  function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    if (disabled) return;
    onclick?.(event);
    if (event.defaultPrevented || !listbox) return;

    listbox.activeId = id;
    listbox.select(key);
    if (href) window.location.href = href;
  }
</script>

<div
  {id}
  class={["wcag-ui-listbox__option", className]}
  role="option"
  aria-selected={selected}
  aria-disabled={disabled || undefined}
  data-value={key}
  data-active={active || undefined}
  onclick={handleClick}
  {...restProps}
>
  {#if leading}
    <div class="wcag-ui-listbox__option-prefix">
      {@render leading()}
    </div>
  {/if}
  <div class="wcag-ui-listbox__option-content">
    {@render children?.()}
  </div>
  {#if trailing}
    <div class="wcag-ui-listbox__option-suffix">
      {@render trailing()}
    </div>
  {/if}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-listbox-option-color: #333;
    --wcag-ui-listbox-option-hover-bg-color: #f5f5f5;
    --wcag-ui-listbox-option-selected-bg-color: #e8f0fe;
    --wcag-ui-listbox-option-selected-hover-bg-color: #dbeafe;
    --wcag-ui-listbox-option-active-color: #0066cc;
    --wcag-ui-listbox-option-disabled-opacity: .5;
  }

  /* ── Base ── */
  .wcag-ui-listbox__option {
    box-sizing: border-box;
    display: flex;
    min-height: 2.75rem;
    align-items: center;
    gap: 0.75rem;
    padding-inline: 1rem;
    padding-block: .5rem;
    border-radius: .5rem;
    background-color: transparent;
    cursor: pointer;
    text-decoration: none;
    color: var(--wcag-ui-listbox-option-color);
    transition: background-color 0.12s cubic-bezier(0.4, 0, 0.2, 1);
  }

  /* ── Elements ── */
  .wcag-ui-listbox__option-content {
    flex: 1;
  }

  .wcag-ui-listbox__option-prefix,
  .wcag-ui-listbox__option-suffix {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }

  /* ── States ── */
  .wcag-ui-listbox__option:hover {
    background-color: var(--wcag-ui-listbox-option-hover-bg-color);
  }

  .wcag-ui-listbox__option[aria-selected="true"] {
    background-color: var(--wcag-ui-listbox-option-selected-bg-color);
  }

  .wcag-ui-listbox__option[aria-selected="true"]:hover {
    background-color: var(--wcag-ui-listbox-option-selected-hover-bg-color);
  }

  .wcag-ui-listbox__option[data-active] {
    outline: 2px solid var(--wcag-ui-listbox-option-active-color);
    outline-offset: -2px;
  }

  .wcag-ui-listbox__option[aria-disabled="true"] {
    opacity: var(--wcag-ui-listbox-option-disabled-opacity);
    cursor: not-allowed;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-listbox__option {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-listbox__option[data-active] {
      outline-color: Highlight;
    }

    .wcag-ui-listbox__option[aria-selected="true"] {
      outline: 1px solid Highlight;
      outline-offset: -1px;
    }

    .wcag-ui-listbox__option[data-active][aria-selected="true"] {
      outline: 2px solid Highlight;
      outline-offset: -2px;
    }
  }
</style>
