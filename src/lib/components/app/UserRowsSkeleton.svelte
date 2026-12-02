<script lang="ts">
  type Props = {
    /** How many placeholder rows. */
    count?: number;
  };

  let { count = 6 }: Props = $props();

  // Line lengths vary a little, so the placeholders don't read as a repeated stamp.
  const nameWidths = [62, 48, 70, 56, 66, 52];
  const widthAt = (index: number) => nameWidths[index % nameWidths.length];
</script>

<!-- Placeholders for the rows of the users table, under the real header. The page names them for assistive technology once. -->
{#each { length: count } as _, index (index)}
  <tr aria-hidden="true">
    <td>
      <div class="app-user-skeleton__person">
        <span class="app-user-skeleton app-user-skeleton__avatar"></span>
        <span class="app-user-skeleton__lines">
          <span class="app-user-skeleton app-user-skeleton__line" style:width="{widthAt(index)}%"></span>
          <span class="app-user-skeleton app-user-skeleton__line app-user-skeleton__line--short"></span>
        </span>
      </div>
    </td>
    <td><span class="app-user-skeleton app-user-skeleton__pill"></span></td>
    <td><span class="app-user-skeleton app-user-skeleton__pill app-user-skeleton__pill--wide"></span></td>
    <td><span class="app-user-skeleton app-user-skeleton__select"></span></td>
    <td><span class="app-user-skeleton app-user-skeleton__line app-user-skeleton__line--cell"></span></td>
    <td><span class="app-user-skeleton app-user-skeleton__action"></span></td>
  </tr>
{/each}

<style>
  /* ── Variables ── */
  :root {
    --app-user-skeleton-bg-color: #e8ebf2;
    --app-user-skeleton-highlight-color: #f5f7fb;
    --app-user-skeleton-radius: .375rem;
    --app-user-skeleton-duration: 1.4s;
    --app-user-skeleton-line-height: .875rem;
  }

  /* ── Base ── */
  .app-user-skeleton {
    display: block;
    border-radius: var(--app-user-skeleton-radius);
    background-color: var(--app-user-skeleton-bg-color);
    background-image: linear-gradient(
      90deg,
      var(--app-user-skeleton-bg-color) 25%,
      var(--app-user-skeleton-highlight-color) 50%,
      var(--app-user-skeleton-bg-color) 75%
    );
    background-size: 200% 100%;
    animation: app-user-skeleton-shimmer var(--app-user-skeleton-duration) ease-in-out infinite;
  }

  .app-user-skeleton__person {
    display: flex;
    align-items: center;
    gap: .75rem;
    min-width: 0;
  }

  .app-user-skeleton__lines {
    display: grid;
    flex: 1;
    gap: .5rem;
    min-width: 0;
  }

  /* ── Elements ── */
  .app-user-skeleton__avatar {
    flex: none;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 50%;
  }

  .app-user-skeleton__line {
    height: var(--app-user-skeleton-line-height);
  }

  .app-user-skeleton__line--short {
    width: 45%;
  }

  .app-user-skeleton__line--cell {
    width: 5rem;
  }

  .app-user-skeleton__pill {
    width: 4.5rem;
    height: 1.5rem;
    border-radius: 999px;
  }

  .app-user-skeleton__pill--wide {
    width: 6rem;
  }

  .app-user-skeleton__select {
    width: 8rem;
    height: 2.5rem;
    border-radius: .75rem;
  }

  .app-user-skeleton__action {
    width: 2rem;
    height: 2rem;
    border-radius: .5rem;
  }

  @keyframes app-user-skeleton-shimmer {
    from { background-position: 100% 0; }
    to { background-position: -100% 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    .app-user-skeleton {
      animation: none;
      background-image: none;
    }
  }
</style>
