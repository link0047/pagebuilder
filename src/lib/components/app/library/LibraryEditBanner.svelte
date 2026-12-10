<script lang="ts">
  import Banner from "#lib/components/wcag-ui/Banner.svelte";
  import type { LibraryItem } from "#lib/components/app/app-state.svelte.ts";

  export type Props = {
    kind: LibraryItem["kind"];
    name: string;
    /** Saved sections only: how many builds hold a copy. Shown so it is clear they don't change. */
    usedIn?: number;
  };

  let { kind, name, usedIn }: Props = $props();
</script>

<!-- Banner already announces itself as a status region and draws the forced-colors edge. -->
<Banner class="app-library-edit-banner">
  <p class="app-library-edit-banner__text">
    {#if kind === "section"}
      <strong>You're editing the saved section “{name}”.</strong>
      Save puts your changes in the Library.
      {#if usedIn}
        It is used in {usedIn} {usedIn === 1 ? "build" : "builds"}, and they keep the copy they have.
      {:else}
        Builds that already used it keep the copy they have.
      {/if}
    {:else}
      <strong>You're editing the template “{name}”.</strong>
      Save puts your changes in the Library. New builds start from the saved version, and builds already made from it
      don't change.
    {/if}
  </p>
</Banner>

<style>
  /* The class is passed to Banner, so it has to be global to reach the element. */
  :global(.app-library-edit-banner) {
    --wcag-ui-banner-bg-color: #fdf3d8;
    --wcag-ui-banner-color: #5a4300;
    --wcag-ui-banner-padding-block: .625rem;
    --wcag-ui-banner-padding-inline: 1rem;
    --wcag-ui-banner-gap: .75rem;
    border-block-end: 1px solid #f1deaa;
  }

  .app-library-edit-banner__text {
    margin: 0;
    line-height: 1.35;
  }
</style>
