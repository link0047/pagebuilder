<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children"> & {
    children?: Snippet;
  };

  let {
    children,
    class: className,
    ...restProps
  }: Props = $props();
</script>

<aside {...restProps} class={["app-sidebar", className]}>
  {@render children?.()}
</aside>

<style>
  /* ── Variables ── */
  .app-sidebar {
    /* Wide enough for the Add section picker's two columns of cards. */
    --app-sidebar-width: 24rem;
    --app-sidebar-bg-color: #fff;
    --app-sidebar-border-width: .0625rem;
    --app-sidebar-border-style: solid;
    --app-sidebar-border-color: #ebebeb;
  }

  /* ── Base ── */
  .app-sidebar {
    grid-area: sidebar;
    position: relative;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    width: var(--app-sidebar-width);
    height: 100%;
    overflow: hidden;
    background-color: var(--app-sidebar-bg-color);
    border-inline-end: var(--app-sidebar-border-width) var(--app-sidebar-border-style) var(--app-sidebar-border-color);
  }
</style>
