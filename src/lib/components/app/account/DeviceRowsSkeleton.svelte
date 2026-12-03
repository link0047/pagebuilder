<script lang="ts">
  import "#lib/components/app/skeleton.css";

  type Props = {
    /** How many placeholder devices. */
    count?: number;
  };

  let { count = 2 }: Props = $props();

  const titleWidths = [11, 8, 10];
  const hintWidths = [7, 9, 8];
</script>

<!-- Placeholders for the device rows on the Security page. They reuse the real list's classes, so the border, padding and gaps are the real ones. -->
<p class="app-skeleton-sr" role="status">Loading your devices</p>

<ul class="app-account-page__list" aria-hidden="true">
  {#each { length: count } as _, index (index)}
    <li class="app-account-page__item">
      <span class="app-skeleton app-device-skeleton__icon"></span>
      <div class="app-account-page__item-main">
        <span
          class="app-skeleton app-skeleton-text app-skeleton-text--title"
          style:width="{titleWidths[index % titleWidths.length]}rem"
        ></span>
        <span
          class="app-skeleton app-skeleton-text app-skeleton-text--hint"
          style:width="{hintWidths[index % hintWidths.length]}rem"
        ></span>
      </div>
      <span class="app-skeleton app-device-skeleton__button"></span>
    </li>
  {/each}
</ul>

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

  /* Same box as the real device icon tile. */
  .app-device-skeleton__icon {
    flex: none;
    inline-size: 2.5rem;
    block-size: 2.5rem;
    border-radius: .625rem;
  }

  /* The small outlined "Sign out" button. */
  .app-device-skeleton__button {
    flex: none;
    inline-size: 5rem;
    block-size: 2rem;
    border-radius: .5rem;
  }

  /* The main column is a flex child, so a bar needs to keep its width. */
  .app-account-page__item-main > :global(.app-skeleton-text) {
    flex: none;
    max-inline-size: 100%;
  }
</style>
