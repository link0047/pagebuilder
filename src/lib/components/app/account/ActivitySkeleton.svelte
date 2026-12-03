<script lang="ts">
  import "#lib/components/app/skeleton.css";

  type Props = {
    /** How many placeholder rows. */
    count?: number;
  };

  let { count = 5 }: Props = $props();

  const titleWidths = [13, 9, 11, 15, 10];
  const metaWidths = [9, 8, 10, 8, 9];
</script>

<!-- Placeholders for a day heading and its rows on the Recent activity page, built on the real classes. -->
<p class="app-skeleton-sr" role="status">Loading your activity</p>

<div aria-hidden="true">
  <!-- A div with the heading's class, not an h3: an empty heading is flagged, and this whole block is hidden from assistive tech. -->
  <div class="app-account-page__group">
    <span class="app-skeleton app-skeleton-text app-activity-skeleton__heading"></span>
  </div>
  <ul class="app-account-page__activity">
    {#each { length: count } as _, index (index)}
      <li class="app-account-page__activity-row">
        <span class="app-skeleton app-activity-skeleton__icon"></span>
        <div class="app-account-page__item-main">
          <span
            class="app-skeleton app-skeleton-text app-skeleton-text--title app-activity-skeleton__bar"
            style:width="{titleWidths[index % titleWidths.length]}rem"
          ></span>
          <span
            class="app-skeleton app-skeleton-text app-skeleton-text--meta app-activity-skeleton__bar"
            style:width="{metaWidths[index % metaWidths.length]}rem"
          ></span>
        </div>
        <span class="app-skeleton app-skeleton-text app-skeleton-text--meta app-activity-skeleton__time"></span>
        <span class="app-skeleton app-skeleton-text app-skeleton-text--title app-activity-skeleton__open"></span>
      </li>
    {/each}
  </ul>
</div>

<style>
  .app-skeleton-sr {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .app-activity-skeleton__heading {
    inline-size: 4.5rem;
  }

  /* Same box as the real icon tile. */
  .app-activity-skeleton__icon {
    flex: none;
    inline-size: 2.25rem;
    block-size: 2.25rem;
    border-radius: .625rem;
  }

  .app-activity-skeleton__bar {
    flex: none;
    max-inline-size: 100%;
  }

  .app-activity-skeleton__time {
    flex: none;
    inline-size: 3.5rem;
  }

  .app-activity-skeleton__open {
    flex: none;
    inline-size: 2.25rem;
  }
</style>
