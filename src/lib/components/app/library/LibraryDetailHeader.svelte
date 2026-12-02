<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    title: string;
    /** The line under the chips: "Updated Oct 6 by Alex Rivera". */
    byline?: string;
    /** Chips under the title. */
    chips?: Snippet;
    /** Buttons at the end of the header. */
    actions?: Snippet;
  };

  let { title, byline, chips, actions }: Props = $props();
</script>

<header class="app-library-detail-header">
  <div class="app-library-detail-header__text">
    <h2 class="app-library-detail-header__title">{title}</h2>
    {#if chips}
      <div class="app-library-detail-header__chips">{@render chips()}</div>
    {/if}
    {#if byline}
      <p class="app-library-detail-header__byline">{byline}</p>
    {/if}
  </div>

  {#if actions}
    <div class="app-library-detail-header__actions">{@render actions()}</div>
  {/if}
</header>

<style>
  .app-library-detail-header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem 1.5rem;
  }

  .app-library-detail-header__text {
    display: flex;
    flex: 1 1 18rem;
    flex-direction: column;
    gap: .625rem;
    min-width: 0;
  }

  .app-library-detail-header__title {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 700;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }

  .app-library-detail-header__chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .5rem;
  }

  .app-library-detail-header__byline {
    margin: 0;
    color: #5d5d5d;
    font-size: .875rem;
  }

  .app-library-detail-header__actions {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    gap: .5rem;
  }
</style>
