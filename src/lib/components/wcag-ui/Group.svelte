<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  type Direction = "vertical" | "horizontal";
  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: Snippet;
    direction?: Direction;
    gap?: string;
    columns?: number | string
  };

  let {
    children,
    direction = "vertical",
    gap = "0",
    columns,
    class: className,
    ...restProps
  }: Props = $props();

  // If columns is provided, create the template.
  // If not, we leave it undefined and let the CSS grid-auto-flow handle it.
  const gridTemplate = $derived(columns ? `repeat(${columns}, minmax(0, 1fr))` : undefined);

  // A group with no name tells a screen reader nothing, so it is a plain layout box until it has one.
  const named = $derived(!!(restProps["aria-label"] || restProps["aria-labelledby"]));
</script>

<div
  role={named ? "group" : undefined}
  data-direction={direction}
  {...restProps}
  class={["wcag-ui-group", className]}
  style:--wcag-ui-group-gap={gap}
  style:grid-template-columns={gridTemplate}>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  .wcag-ui-group {
    --wcag-ui-group-gap: 0;
  }

  /* ── Base ── */
  .wcag-ui-group {
    display: grid;
    gap: var(--wcag-ui-group-gap);
    width: 100%;
    grid-auto-flow: row;
  }

  /* ── Layouts ── */
  .wcag-ui-group[data-direction="horizontal"] {
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
  }

  .wcag-ui-group[style*="grid-template-columns"] {
    grid-auto-flow: row;
    grid-auto-columns: auto;
  }
</style>
