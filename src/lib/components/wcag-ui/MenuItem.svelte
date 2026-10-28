<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { getMenuState } from "./menu-state.svelte";

  type MenuKind = "menuitem" | "menuitemcheckbox" | "menuitemradio";
  type Size = "xs" | "sm" | "md" | "lg" | "xl";
  type ButtonType = "button" | "submit" | "reset";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children" | "onclick"> & {
    children?: Snippet;
    onclick?: (event: MouseEvent) => void;
    checked?: boolean;
    disabled?: boolean;
    type?: ButtonType;
    href?: string;
    kind?: MenuKind;
    size?: Size;
    as?: "button" | "a";
    shortcut?: string;
    /** Overrides the menu's `closeOnSelect` for this item. */
    closeOnSelect?: boolean;
    leading?: Snippet;
    trailing?: Snippet;
  };

  let {
    as = "button",
    size = "md",
    kind = "menuitem",
    type = "button",
    checked = $bindable(false),
    disabled = false,
    closeOnSelect,
    children,
    onclick,
    shortcut,
    leading,
    trailing,
    class: className,
    ...restProps
  }: Props = $props();

  const menu = getMenuState();

  function handleClick(event: MouseEvent) {
    if (disabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (kind === "menuitemcheckbox") checked = !checked;
    else if (kind === "menuitemradio") checked = true;

    onclick?.(event);
    if (closeOnSelect ?? menu?.closeOnSelect ?? true) menu?.close();
  }

  // A link answers Enter on its own but not Space, which every menu item should.
  function handleKeydown(event: KeyboardEvent) {
    if (as === "a" && event.key === " ") {
      event.preventDefault();
      (event.currentTarget as HTMLElement).click();
    }
  }
</script>

<svelte:element
  this={as}
  role={kind}
  type={as === "button" ? type : undefined}
  aria-checked={kind !== "menuitem" ? checked : undefined}
  aria-disabled={disabled || undefined}
  class={[
    "wcag-ui-menuitem",
    kind === "menuitemradio" && "wcag-ui-menuitem--radio",
    kind === "menuitemcheckbox" && "wcag-ui-menuitem--checkbox",
    size !== "md" && `wcag-ui-menuitem--size-${size}`,
    className,
  ]}
  tabindex="-1"
  disabled={as === "button" ? disabled : undefined}
  onclick={handleClick}
  onkeydown={handleKeydown}
  {...restProps}
>
  {#if leading}
    <span class="wcag-ui-menuitem__leading">
      {@render leading()}
    </span>
  {/if}

  <span class="wcag-ui-menuitem__content">
    {@render children?.()}
  </span>

  {#if shortcut}
    <span class="wcag-ui-menuitem__shortcut">
      {shortcut}
    </span>
  {/if}

  {#if trailing}
    <span class="wcag-ui-menuitem__trailing">
      {@render trailing()}
    </span>
  {/if}
</svelte:element>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-menuitem-disabled-opacity: 0.5;
    --wcag-ui-menuitem-disabled-cursor: not-allowed;
    --wcag-ui-menuitem-height: 2rem;
    --wcag-ui-menuitem-padding-inline: 1rem;
    --wcag-ui-menuitem-font-size: 1rem;
    --wcag-ui-menuitem-bg-color: #fff;
    --wcag-ui-menuitem-hover-bg-color: #f2f2f2;
    --wcag-ui-menuitem-color: #212121;
    --wcag-ui-menuitem-shortcut-color: #5f5f5f;
    --wcag-ui-menuitem-focus-color: #0062d1;
  }

  /* ── Base ── */
  .wcag-ui-menuitem {
    box-sizing: border-box;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 1ch;
    height: var(--wcag-ui-menuitem-height);
    padding-inline: var(--wcag-ui-menuitem-padding-inline);
    border: none;
    appearance: none;
    background-color: var(--wcag-ui-menuitem-bg-color);
    color: var(--wcag-ui-menuitem-color);
    font-family: inherit;
    font-size: var(--wcag-ui-menuitem-font-size);
    text-align: start;
    text-decoration: none;
    white-space: normal;
    word-break: break-word;
    user-select: none;
    cursor: pointer;
  }

  /* ── Elements ── */
  .wcag-ui-menuitem__content {
    flex: 1;
    min-width: 0;
  }

  .wcag-ui-menuitem__leading,
  .wcag-ui-menuitem__trailing {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
  }

  .wcag-ui-menuitem__shortcut {
    flex-shrink: 0;
    margin-inline-start: 1.5rem;
    font-size: .875em;
    color: var(--wcag-ui-menuitem-shortcut-color);
  }

  /* ── Variants ── */
  .wcag-ui-menuitem--checkbox::before,
  .wcag-ui-menuitem--radio::before {
    content: "";
    display: inline-block;
    width: 1em;
    flex-shrink: 0;
    text-align: center;
  }

  .wcag-ui-menuitem--checkbox[aria-checked="true"]::before {
    content: "✓";
  }

  .wcag-ui-menuitem--radio[aria-checked="true"]::before {
    content: "●";
    font-size: .6em;
  }

  /* ── Sizes ── */
  .wcag-ui-menuitem--size-xs {
    --wcag-ui-menuitem-height: 1.5rem;
    --wcag-ui-menuitem-padding-inline: .5rem;
    --wcag-ui-menuitem-font-size: .75rem;
  }

  .wcag-ui-menuitem--size-sm {
    --wcag-ui-menuitem-height: 1.75rem;
    --wcag-ui-menuitem-padding-inline: .75rem;
    --wcag-ui-menuitem-font-size: .875rem;
  }

  .wcag-ui-menuitem--size-lg {
    --wcag-ui-menuitem-height: 2.5rem;
    --wcag-ui-menuitem-padding-inline: 1.25rem;
    --wcag-ui-menuitem-font-size: 1.125rem;
  }

  .wcag-ui-menuitem--size-xl {
    --wcag-ui-menuitem-height: 3rem;
    --wcag-ui-menuitem-padding-inline: 1.5rem;
    --wcag-ui-menuitem-font-size: 1.25rem;
  }

  /* ── States ── */
  .wcag-ui-menuitem:hover,
  .wcag-ui-menuitem:focus-visible {
    background-color: var(--wcag-ui-menuitem-hover-bg-color);
  }

  .wcag-ui-menuitem:focus-visible {
    outline: 2px solid var(--wcag-ui-menuitem-focus-color);
    outline-offset: -2px;
  }

  .wcag-ui-menuitem[aria-disabled="true"] {
    opacity: var(--wcag-ui-menuitem-disabled-opacity);
    cursor: var(--wcag-ui-menuitem-disabled-cursor);
  }

  .wcag-ui-menuitem[aria-disabled="true"]:hover {
    background-color: var(--wcag-ui-menuitem-bg-color);
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .wcag-ui-menuitem:focus-visible {
      outline-color: Highlight;
    }

    .wcag-ui-menuitem[aria-disabled="true"] {
      color: GrayText;
      opacity: 1;
    }
  }
</style>
