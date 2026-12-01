<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  type TitleTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "span" | "div";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children" | "title"> & {
    children?: Snippet;
    action?: Snippet;
    title: string;
    titleTag?: TitleTag;
  };

  let {
    children,
    action,
    title,
    titleTag = "h2",
    class: className,
    ...restProps
  }: Props = $props();
</script>

<header {...restProps} class={["app-sidebar-header", className]}>
  <div class="app-sidebar-header__top">
    <svelte:element this={titleTag} class="app-sidebar-header__title">{title}</svelte:element>
    {#if action}
      <div class="app-sidebar-header__action">
        {@render action()}
      </div>
    {/if}
  </div>
  {#if children}
    <div class="app-sidebar-header__content">
      {@render children()}
    </div>
  {/if}
</header>

<style>
  /* ── Variables ── */
  .app-sidebar-header {
    --app-sidebar-header-height: 3.5rem;
    --app-sidebar-header-padding-inline: .5rem;
    --app-sidebar-header-content-padding-block-end: 1rem;
    --app-sidebar-header-gap: .5rem;
    --app-sidebar-header-border-width: 1px;
    --app-sidebar-header-border-style: solid;
    --app-sidebar-header-border-color: #e0e0e0;
    --app-sidebar-header-title-font-size: 1.115rem;
    --app-sidebar-header-title-font-weight: 700;
    --app-sidebar-header-title-color: #1a1a1a;
  }

  /* ── Base ── */
  .app-sidebar-header {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    border-block-end: var(--app-sidebar-header-border-width) var(--app-sidebar-header-border-style) var(--app-sidebar-header-border-color);
  }

  /* ── Elements ── */
  .app-sidebar-header__top {
    display: grid;
    grid-template-columns: 1fr minmax(0, auto);
    align-items: center;
    height: var(--app-sidebar-header-height);
    padding-inline: var(--app-sidebar-header-padding-inline);
  }

  .app-sidebar-header__title {
    margin: 0;
    font-size: var(--app-sidebar-header-title-font-size);
    font-weight: var(--app-sidebar-header-title-font-weight);
    color: var(--app-sidebar-header-title-color);
  }

  .app-sidebar-header__action {
    display: flex;
    flex-flow: row nowrap;
    align-items: center;
    gap: var(--app-sidebar-header-gap);
  }

  .app-sidebar-header__content {
    padding-inline: var(--app-sidebar-header-padding-inline);
    padding-block-end: var(--app-sidebar-header-content-padding-block-end);
  }
</style>
