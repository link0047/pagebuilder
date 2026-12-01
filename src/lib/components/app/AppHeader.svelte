<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children"> & {
    leading?: Snippet;
    content?: Snippet;
    trailing?: Snippet;
  };

  let {
    leading,
    content,
    trailing,
    class: className,
    ...restProps
  }: Props = $props();
</script>

<header {...restProps} class={["app-header", className]}>
  <div class="app-header__leading">
    {@render leading?.()}
  </div>
  <div class="app-header__content">
    {@render content?.()}
  </div>
  <div class="app-header__trailing">
    {@render trailing?.()}
  </div>
</header>

<style>
  /* ── Variables ── */
  .app-header {
    --app-header-height: 3.5rem;
    --app-header-padding-inline: .5rem;
    --app-header-gap: .5rem;
    --app-header-bg-color: color-mix(in oklab, #fff 90%, transparent);
    --app-header-box-shadow: 0 .125rem .0625rem #0000000d, 0 0 .0625rem #42474c73;
    --app-header-z-index: 100;
  }

  /* ── Base ── */
  .app-header {
    grid-area: header;
    position: relative;
    z-index: var(--app-header-z-index);
    display: grid;
    grid-template-columns: minmax(0, max-content) 1fr minmax(0, max-content);
    align-items: center;
    height: var(--app-header-height);
    padding-inline: var(--app-header-padding-inline);
    background-color: var(--app-header-bg-color);
    box-shadow: var(--app-header-box-shadow);
  }

  /* ── Elements ── */
  .app-header__leading,
  .app-header__content,
  .app-header__trailing {
    display: flex;
    flex-flow: row nowrap;
    align-items: center;
    gap: var(--app-header-gap);
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    /* Shadows are removed in forced-colors mode, so draw the edge with a border */
    .app-header {
      border-block-end: 1px solid CanvasText;
    }
  }
</style>
