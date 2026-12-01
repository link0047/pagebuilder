<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes } from "svelte/elements";

  export type Props = Omit<HTMLAnchorAttributes, "children" | "href"> & {
    children: Snippet;
    icon?: Snippet;
    href: string;
    active?: boolean;
    disabled?: boolean;
  };

  let {
    children,
    icon,
    href,
    active = false,
    disabled = false,
    class: className,
    ...restProps
  }: Props = $props();
</script>

<a
  class={[
    "wcag-ui-navigation-rail-item",
    active && "wcag-ui-navigation-rail-item--active",
    className,
  ]}
  {href}
  aria-current={active ? "page" : undefined}
  aria-disabled={disabled || undefined}
  tabindex={disabled ? -1 : undefined}
  {...restProps}
>
  {#if icon}
    <span class="wcag-ui-navigation-rail-item__icon" aria-hidden="true">
      {@render icon()}
    </span>
  {/if}
  <span class="wcag-ui-navigation-rail-item__label">
    {@render children()}
  </span>
</a>

<style>
  /* ── Variables ── */
  :root {
    /* Base dimensions */
    --wcag-ui-navigation-rail-item-gap: .25rem;
    --wcag-ui-navigation-rail-item-padding-block: .25rem;
    --wcag-ui-navigation-rail-item-border-radius: .5rem;

    /* Typography */
    --wcag-ui-navigation-rail-item-font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    --wcag-ui-navigation-rail-item-font-size: .75rem;
    --wcag-ui-navigation-rail-item-font-weight: 500;
    --wcag-ui-navigation-rail-item-color: #212121;

    /* Icon indicator */
    --wcag-ui-navigation-rail-item-icon-padding: .5rem;
    --wcag-ui-navigation-rail-item-icon-border-radius: .5rem;
    --wcag-ui-navigation-rail-item-icon-bg-color: transparent;

    /* Hover state */
    --wcag-ui-navigation-rail-item-hover-icon-bg-color: #eeeeef;

    /* Active (current page) state */
    --wcag-ui-navigation-rail-item-active-color: #2a508f;
    --wcag-ui-navigation-rail-item-active-icon-bg-color: #e9edf3;
    --wcag-ui-navigation-rail-item-active-hover-icon-bg-color: #d4dce9;

    /* Focus state */
    --wcag-ui-navigation-rail-item-outline-color: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-navigation-rail-item-outline-style: solid;
    --wcag-ui-navigation-rail-item-outline-width: 2px;
    --wcag-ui-navigation-rail-item-outline-offset: -2px;

    /* Disabled state */
    --wcag-ui-navigation-rail-item-disabled-opacity: .5;

    /* Animation */
    --wcag-ui-navigation-rail-item-transition-duration: 0.2s;
    --wcag-ui-navigation-rail-item-transition-timing: ease;
  }

  /* ── Base ── */
  .wcag-ui-navigation-rail-item {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--wcag-ui-navigation-rail-item-gap);
    width: 100%;
    aspect-ratio: 1 / 1;
    padding-block: var(--wcag-ui-navigation-rail-item-padding-block);
    border-radius: var(--wcag-ui-navigation-rail-item-border-radius);
    color: var(--wcag-ui-navigation-rail-item-color);
    font-family: var(--wcag-ui-navigation-rail-item-font-family);
    text-decoration: none;
    cursor: pointer;
  }

  .wcag-ui-navigation-rail-item__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--wcag-ui-navigation-rail-item-icon-padding);
    border-radius: var(--wcag-ui-navigation-rail-item-icon-border-radius);
    background-color: var(--wcag-ui-navigation-rail-item-icon-bg-color);
    transition: background-color var(--wcag-ui-navigation-rail-item-transition-duration) var(--wcag-ui-navigation-rail-item-transition-timing);
  }

  .wcag-ui-navigation-rail-item__label {
    font-size: var(--wcag-ui-navigation-rail-item-font-size);
    font-weight: var(--wcag-ui-navigation-rail-item-font-weight);
    line-height: 1;
  }

  /* ── States ── */
  /* Hover */
  .wcag-ui-navigation-rail-item:hover .wcag-ui-navigation-rail-item__icon {
    background-color: var(--wcag-ui-navigation-rail-item-hover-icon-bg-color);
  }

  /* Focus */
  .wcag-ui-navigation-rail-item:focus-visible {
    outline: var(--wcag-ui-navigation-rail-item-outline-width) var(--wcag-ui-navigation-rail-item-outline-style) var(--wcag-ui-navigation-rail-item-outline-color);
    outline-offset: var(--wcag-ui-navigation-rail-item-outline-offset);
  }

  /* Active — declared after hover so its background wins the cascade */
  .wcag-ui-navigation-rail-item--active {
    color: var(--wcag-ui-navigation-rail-item-active-color);
  }

  .wcag-ui-navigation-rail-item--active .wcag-ui-navigation-rail-item__icon {
    background-color: var(--wcag-ui-navigation-rail-item-active-icon-bg-color);
  }

  .wcag-ui-navigation-rail-item--active:hover .wcag-ui-navigation-rail-item__icon {
    background-color: var(--wcag-ui-navigation-rail-item-active-hover-icon-bg-color);
  }

  /* Disabled */
  .wcag-ui-navigation-rail-item[aria-disabled="true"] {
    opacity: var(--wcag-ui-navigation-rail-item-disabled-opacity);
    pointer-events: none;
    cursor: not-allowed;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-navigation-rail-item__icon {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    /* Background colors are not preserved, so the current page is marked with system colors */
    .wcag-ui-navigation-rail-item--active .wcag-ui-navigation-rail-item__icon {
      background-color: Highlight;
      color: HighlightText;
    }

    .wcag-ui-navigation-rail-item:focus-visible {
      outline-color: Highlight;
    }

    .wcag-ui-navigation-rail-item[aria-disabled="true"] {
      opacity: 1;
      color: GrayText;
    }
  }
</style>
