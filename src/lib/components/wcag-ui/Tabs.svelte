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

<div {...restProps} class={["wcag-ui-tabs", className]}>
  {@render children?.()}
</div>

<style>
  /* ── Base ── */
  .wcag-ui-tabs {
    display: flex;
    flex-flow: column nowrap;
    gap: 0;
  }
</style>
