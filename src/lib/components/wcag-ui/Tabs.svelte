<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { setTabState } from "./tabs-state.svelte";
  import type { TabsVariant, TabsSize, TabsColor, TabsShape } from "./tabs.types";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: Snippet;
    variant?: TabsVariant;
    size?: TabsSize;
    color?: TabsColor;
    shape?: TabsShape;
    fullWidth?: boolean;
    value?: string;
  };

  const idPrefix = $props.id();

  let {
    children,
    variant = "outlined",
    size = "md",
    color = "default",
    shape = "default",
    fullWidth = false,
    value = $bindable(),
    class: className,
    ...restProps
  }: Props = $props();

  setTabState(() => ({
    variant,
    size,
    color,
    shape,
    fullWidth,
    value: value ?? null,
    onValueChange: (v: string) => {
      value = v;
    },
  }), idPrefix);
</script>

<div
  {...restProps}
  class={["wcag-ui-tabs", shape !== "default" && `wcag-ui-tabs--shape-${shape}`, className]}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    /* Corner radius of the enclosed tab list and of the outlined panel */
    --wcag-ui-tabs-container-radius: .5rem;
    --wcag-ui-tabs-panel-radius: .5rem;
  }

  /* ── Base ── */
  .wcag-ui-tabs {
    display: flex;
    flex-flow: column nowrap;
    gap: 0;
  }

  /* ── Shapes ── */
  /* The shape also rounds the containers, so the tabs stay concentric with them */
  .wcag-ui-tabs--shape-square {
    --wcag-ui-tabs-container-radius: 0;
    --wcag-ui-tabs-panel-radius: 0;
  }

  .wcag-ui-tabs--shape-pill {
    --wcag-ui-tabs-container-radius: 9999px;
    --wcag-ui-tabs-panel-radius: 1rem;
  }
</style>
