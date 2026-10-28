<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import Menu from "./Menu.svelte";

  type Variant = "filled" | "outlined" | "ghost" | "link";
  type Color = "primary" | "secondary" | "success" | "danger" | "warning" | "info" | "default" | "neutral";
  type Size = "xs" | "sm" | "md" | "lg" | "xl";

  /** Attributes other than the ones below go to the main button. `class` goes to the wrapper. */
  export type Props = Omit<HTMLButtonAttributes, "color" | "type"> & {
    type?: "button" | "submit" | "reset";
    variant?: Variant;
    color?: Color;
    size?: Size;
    /** Accessible name of the main button when it shows only an icon. */
    label?: string;
    loading?: boolean;
    /** Snippet of MenuItems for the menu the second button opens. */
    menuItems?: Snippet;
    /** Replaces the default chevron. */
    menuIcon?: Snippet;
    /** Accessible name of the menu button. */
    menuLabel?: string;
    menuDisabled?: boolean;
    /** Show only the main button. */
    menuHidden?: boolean;
    ref?: HTMLButtonElement | undefined;
  };

  let {
    variant = "filled",
    color = "default",
    size = "md",
    type = "button",
    label,
    disabled,
    loading = false,
    children,
    menuItems,
    menuIcon,
    menuLabel = "Open Menu",
    menuDisabled = false,
    menuHidden = false,
    class: className,
    ref = $bindable(),
    ...restProps
  }: Props = $props();

  let buttonRef = $state<HTMLButtonElement>();
</script>

<div class={["wcag-ui-splitbutton", className]} data-variant={variant} data-menu-hidden={menuHidden || undefined}>
  <Button
    bind:ref
    {variant}
    {color}
    {size}
    {type}
    {disabled}
    aria-label={restProps["aria-label"] ?? label}
    attached={menuHidden ? "none" : "right"}
    {loading}
    indicatorPosition="overlay"
    {...restProps}
  >
    {@render children?.()}
  </Button>
  <hr class="wcag-ui-splitbutton__divider" aria-hidden="true" />
  <Button
    bind:ref={buttonRef}
    {variant}
    {color}
    {size}
    disabled={disabled || menuDisabled}
    aria-label={menuLabel}
    attached="left"
    class="wcag-ui-splitbutton__menu-button"
  >
    {#if menuIcon}
       {@render menuIcon?.()}
    {:else}
      <Icon>
        <path d="M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z" />
      </Icon>
    {/if}
  </Button>
</div>

{#if buttonRef}
  <Menu anchor={buttonRef} placement="bottom-end">
    {@render menuItems?.()}
  </Menu>
{/if}

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-splitbutton-divider-width: 2px;
  }

  /* ── Base ── */
  .wcag-ui-splitbutton {
    display: flex;
    flex-direction: row;
    gap: 0;
  }

  /* ── Elements ── */
  .wcag-ui-splitbutton__divider {
    border: none;
    border-radius: 9999px;
    border-left: var(--wcag-ui-splitbutton-divider-width) solid color-mix(in srgb, currentColor 25%, transparent);
    align-self: stretch;
    margin: 0;
  }

  /* ── Variants ── */
  [data-variant="ghost"] .wcag-ui-splitbutton__divider {
    border-color: transparent;
  }

  /* ── Placement ── */
  /* With no menu, only the main button shows */
  .wcag-ui-splitbutton[data-menu-hidden] .wcag-ui-splitbutton__divider,
  .wcag-ui-splitbutton[data-menu-hidden] > :global(.wcag-ui-splitbutton__menu-button) {
    display: none;
  }
</style>
