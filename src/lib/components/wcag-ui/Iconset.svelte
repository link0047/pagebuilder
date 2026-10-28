<script lang="ts">
  import type { Snippet } from "svelte";
  import type { SVGAttributes } from "svelte/elements";

  export type Props = Omit<SVGAttributes<SVGSVGElement>, "children"> & {
    /** <symbol> elements; reference them elsewhere with <use href="#id">. */
    children?: Snippet;
  };

  let { children, class: className, ...restProps }: Props = $props();
</script>

<svg {...restProps} class={["wcag-ui-iconset", className]} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs>
    {@render children?.()}
  </defs>
</svg>

<style>
  /* ── Base ── */
  /* Zero-size rather than display:none, which breaks references to gradients and masks in some browsers */
  .wcag-ui-iconset {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
    pointer-events: none;
    margin: 0;
    padding: 0;
  }
</style>
