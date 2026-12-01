<script lang="ts">
  import type { Snippet } from "svelte";
  import Button, { type Props as ButtonProps } from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import Tooltip from "./Tooltip.svelte";

  export type Props = Omit<ButtonProps, "children" | "variant" | "size" | "shape" | "aria-label" | "aria-pressed"> & {
    /** What the button does. It is the accessible name and the tooltip. */
    label: string;
    /** Sprite id of the icon. Pass children instead for a custom one. */
    icon?: string;
    /** For a toggle (Bold, Italic): is it on? Leave out for a plain button. */
    pressed?: boolean;
    /** Shown in the tooltip after the label, like "Ctrl+B". */
    shortcut?: string;
    children?: Snippet;
  };

  let {
    label,
    icon,
    pressed,
    shortcut,
    children,
    ref = $bindable(),
    class: className,
    ...restProps
  }: Props = $props();
</script>

<Button
  {...restProps}
  bind:ref
  class={["wcag-ui-toolbar-button", className]}
  variant="ghost"
  size="sm"
  shape="rounded-square"
  tabindex={-1}
  aria-label={label}
  aria-pressed={pressed}
  data-wcag-ui-toolbar-item=""
>
  {#if children}
    {@render children()}
  {:else if icon}
    <Icon size={16}><use href="#{icon}" /></Icon>
  {/if}
</Button>
<Tooltip anchor={ref} placement="bottom">{shortcut ? `${label} (${shortcut})` : label}</Tooltip>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-toolbar-button-pressed-bg-color: #2a508f;
    --wcag-ui-toolbar-button-pressed-color: #fff;
  }

  /* ── States ── */
  /* The Button is a child component, so its element needs :global. A solid fill, so "on" does not look like a hover tint. Hover leaves it alone. */
  :global(button.wcag-ui-toolbar-button[aria-pressed="true"]),
  :global(button.wcag-ui-toolbar-button[aria-pressed="true"]:hover) {
    background-color: var(--wcag-ui-toolbar-button-pressed-bg-color);
    color: var(--wcag-ui-toolbar-button-pressed-color);
  }

  @media (forced-colors: active) {
    :global(button.wcag-ui-toolbar-button[aria-pressed="true"]) {
      outline: 2px solid Highlight;
      outline-offset: -2px;
    }
  }
</style>
