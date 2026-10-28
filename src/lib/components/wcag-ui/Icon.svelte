<script lang="ts">
  import type { Snippet } from "svelte";
  import type { SVGAttributes } from "svelte/elements";
  import { toCssLength } from "./utils";

  export type Props = SVGAttributes<SVGSVGElement> & {
    children?: Snippet;
    size?: string | number | null;
  };

  let {
    viewBox = "0 0 24 24",
    children,
    size,
    class: className,
    ...restProps
  }: Props = $props();

  let hasAccessibleLabel = $derived(
    !!(restProps["aria-label"] || restProps["aria-labelledby"])
  );
  let cssSize = $derived(toCssLength(size));
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  {viewBox}
  {...restProps}
  class={["wcag-ui-icon", className]}
  aria-hidden={hasAccessibleLabel ? undefined : "true"}
  role={hasAccessibleLabel ? "img" : undefined}
  style:--wcag-ui-icon-width={cssSize}
  style:--wcag-ui-icon-height={cssSize}
>
  {@render children?.()}
</svg>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-icon-width: 1.5rem;
    --wcag-ui-icon-height: 1.5rem;
    --wcag-ui-icon-fill: currentcolor;
    --wcag-ui-icon-stroke: none;
  }

  /* ── Base ── */
  .wcag-ui-icon {
    display: inline-block;
    vertical-align: middle;
    width: var(--wcag-ui-icon-width);
    height: var(--wcag-ui-icon-height);
    fill: var(--wcag-ui-icon-fill);
    stroke: var(--wcag-ui-icon-stroke);
    flex-shrink: 0;
  }
</style>
