<script lang="ts">
  import type { Snippet } from "svelte";
  import type { MaybeElement } from "#lib/components/types.ts";

  import Banner from "#lib/components/wcag-ui/Banner.svelte";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";

  export type Props = {
    children?: Snippet;
    maxWidth?: string | null;
    ref?: MaybeElement;
    outerRef?: MaybeElement;
  };

  let {
    ref = $bindable(),
    outerRef = $bindable(),
    children,
    maxWidth = "1400px",
  }: Props = $props();

  const appState = getAppState();
  const hasBanner = $derived(appState.statusMessage !== null);
</script>

<main
  bind:this={outerRef}
  id="preview-pane"
  class="app-preview-pane"
  style:padding-block-start={hasBanner ? "calc(1.5rem + 3rem)" : "1.5rem"}
>
  <Banner
    placement="floating-top"
    open={appState.statusMessage !== null}
    closable
    onclose={() => appState.setStatusMessage(null)}
    style="--wcag-ui-banner-float-spacing: 0px; border-radius: 0;"
  >
    {appState.statusMessage}
  </Banner>
  <div
    bind:this={ref}
    class="app-preview-pane__content"
    style:--app-preview-pane-max-width={maxWidth}
  >
    {@render children?.()}
  </div>
</main>

<style>
  /* ── Variables ── */
  .app-preview-pane {
    --app-preview-pane-bg-color: #fff;
    --app-preview-pane-border-radius: .5rem;
    --app-preview-pane-box-shadow: 0 0 1px 0 rgba(29, 34, 40, .1), 0 2px 4px 0 rgba(29, 34, 40, .08);
  }

  /* ── Base ── */
  .app-preview-pane {
    position: relative;
    grid-area: preview;
    padding: 1.5rem;
    display: inline-flex;
    justify-content: center;
    align-items: center;
    overflow: hidden;
  }

  /* ── Elements ── */
  /* --app-preview-pane-max-width is set inline from the maxWidth prop. */
  .app-preview-pane__content {
    width: 100%;
    max-width: var(--app-preview-pane-max-width);
    height: 100%;
    max-height: 100dvh;
    overflow-y: scroll;
    background-color: var(--app-preview-pane-bg-color);
    border-radius: var(--app-preview-pane-border-radius);
    box-shadow: var(--app-preview-pane-box-shadow);
  }
</style>
