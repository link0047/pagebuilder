<script lang="ts">
  import { tick } from "svelte";
  import { setLibraryContext } from "#lib/components/app/library/library-context.ts";
  import Banner from "#lib/components/wcag-ui/Banner.svelte";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();

  // The banner stays until it is closed. A new message closes the old one first, so it is announced again.
  let message = $state<string | null>(null);
  async function notify(text: string) {
    message = null;
    await tick();
    message = text;
  }

  setLibraryContext({ notify });
</script>

<!-- Each tab's page renders two things into this grid: the list panel, then the detail area. -->
<div class="app-library">
  <div class="app-library__banner">
    <Banner
      placement="floating-top"
      open={message !== null}
      closable
      onclose={() => (message = null)}
      style="--wcag-ui-banner-float-spacing: 0px; border-radius: 0;"
    >
      {message}
    </Banner>
  </div>

  {@render children?.()}
</div>

<style>
  .app-library {
    position: relative;
    display: grid;
    grid-template-columns: minmax(18rem, 24rem) minmax(0, 1fr);
    grid-column: 2 / -1;
    grid-row: 2;
    min-width: 0;
    min-height: 0;
    background-color: #f1f1f1;
  }

  .app-library__banner {
    position: absolute;
    inset-block-start: 0;
    inset-inline: 0;
    z-index: 2;
  }

  @media (max-width: 52rem) {
    .app-library {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 40%) minmax(0, 1fr);
    }
  }
</style>
