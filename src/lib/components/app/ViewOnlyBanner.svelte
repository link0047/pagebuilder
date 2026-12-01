<script lang="ts">
  import Banner from "#lib/components/wcag-ui/Banner.svelte";
  import { getInitials } from "#lib/utils/getInitials.ts";

  export type Props = {
    /** Name of the person editing the build. */
    holder: string;
    /** They have let go of the lock, so the viewer can take over. */
    free?: boolean;
  };

  let { holder, free = false }: Props = $props();

  const name = $derived(holder || "Someone");
  const initials = $derived(holder ? getInitials(holder) : "?");
</script>

<!-- Banner already announces itself as a status region and draws the forced-colors edge. -->
<Banner class="app-view-only-banner">
  {#snippet icon()}
    <span class="app-view-only-banner__avatar">{initials}</span>
  {/snippet}

  <p class="app-view-only-banner__text">
    {#if free}
      <strong>{name} has stopped editing this build.</strong>
      Use Edit build to take over. What you see here is the last saved version.
    {:else}
      <strong>{name} is editing this build.</strong>
      You can look around, comment and copy code. Their changes show up here as they make them. Panels
      and add buttons are off.
    {/if}
  </p>
</Banner>

<style>
  /* The class is passed to Banner, so it has to be global to reach the element. */
  :global(.app-view-only-banner) {
    --wcag-ui-banner-bg-color: #e8effb;
    --wcag-ui-banner-color: #1f3a6b;
    --wcag-ui-banner-padding-block: .625rem;
    --wcag-ui-banner-padding-inline: 1rem;
    --wcag-ui-banner-gap: .75rem;
    border-block-end: 1px solid #d3dff5;
  }

  .app-view-only-banner__avatar {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border-radius: 50%;
    background-color: #9b3f7c;
    color: #fff;
    font-size: .75rem;
    font-weight: 700;
  }

  .app-view-only-banner__text {
    margin: 0;
    line-height: 1.35;
  }
</style>
