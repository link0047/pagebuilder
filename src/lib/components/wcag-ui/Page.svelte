<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  type Tag = "div" | "main";

  type Font = {
    family?: string;
    size?: string;
    weight?: string | number;
    lineHeight?: string | number;
  };

  type Padding = {
    block?: string;
    inline?: string;
  };

  type Props = HTMLAttributes<HTMLElement> & {
    children: Snippet;
    tag?: Tag;
    maxWidth?: string;
    background?: string;
    padding?: Padding;
    margin?: string;
    spacing?: string;
    font?: Font;
  };

  let {
    children,
    tag = "main",
    maxWidth,
    background,
    padding,
    margin,
    spacing,
    font,
    class: className,
    ...restProps
  }: Props = $props();
</script>

<svelte:element
  this={tag}
  class={["wcag-ui-page", className]}
  style:--wcag-ui-page-max-width={maxWidth}
  style:--wcag-ui-page-bg={background}
  style:--wcag-ui-page-padding-block={padding?.block}
  style:--wcag-ui-page-padding-inline={padding?.inline}
  style:--wcag-ui-page-margin={margin}
  style:--wcag-ui-page-spacing={spacing}
  style:--wcag-ui-page-font-family={font?.family}
  style:--wcag-ui-page-font-size={font?.size}
  style:--wcag-ui-page-font-weight={font?.weight}
  style:--wcag-ui-page-line-height={font?.lineHeight}
  {...restProps}
>
  {@render children?.()}
</svelte:element>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-page-bg: transparent;
    --wcag-ui-page-font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    --wcag-ui-page-font-size: 1rem;
    --wcag-ui-page-font-weight: 400;
    --wcag-ui-page-line-height: 1.5;
    --wcag-ui-page-max-width: 87.5rem;
    --wcag-ui-page-padding-block: .5rem;
    --wcag-ui-page-padding-inline: .5rem;
    --wcag-ui-page-spacing: 0;
    --wcag-ui-page-margin: 0 auto;
  }

  @media (min-width: 768px) {
    :root {
      --wcag-ui-page-padding-block: 1rem;
      --wcag-ui-page-padding-inline: 1rem;
    }
  }

  /* ── Base ── */
  .wcag-ui-page {
    -moz-osx-font-smoothing: grayscale;
    -webkit-font-smoothing: antialiased;
    -webkit-tap-highlight-color: transparent;
    line-height: var(--wcag-ui-page-line-height);
    font-weight: var(--wcag-ui-page-font-weight);
    font-synthesis: none;
    font-feature-settings: "liga" 1;
    font-kerning: normal;
    font-size: var(--wcag-ui-page-font-size);
    font-family: var(--wcag-ui-page-font-family);
    background: var(--wcag-ui-page-bg);
    display: flex;
    flex-flow: column nowrap;
    width: 100%;
    max-width: var(--wcag-ui-page-max-width);
    flex: 1;
    gap: var(--wcag-ui-page-spacing);
    margin: var(--wcag-ui-page-margin);
    padding-block: var(--wcag-ui-page-padding-block);
    padding-inline: var(--wcag-ui-page-padding-inline);
    direction: ltr;
    text-rendering: optimizeLegibility;
    unicode-bidi: embed;
  }
</style>
