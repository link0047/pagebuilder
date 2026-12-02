<script lang="ts">
  import type { Snippet } from "svelte";
  import Image from "#lib/components/wcag-ui/Image.svelte";

  type Props = {
    name: string;
    /** The lines under the name. */
    meta: string[];
    selected: boolean;
    thumbnailUrl?: string | null;
    /** An empty page, drawn as a dashed outline (the Blank template). */
    empty?: boolean;
    /** At the end of the row, like the Built in label on Blank. */
    badge?: Snippet;
    onselect: () => void;
  };

  let { name, meta, selected, thumbnailUrl, empty = false, badge, onselect }: Props = $props();
</script>

<li class="app-library-item">
  <button
    type="button"
    class="app-library-item__button"
    aria-current={selected ? "true" : undefined}
    onclick={onselect}
  >
    <span class="app-library-item__thumb" class:app-library-item__thumb--empty={empty}>
      {#if thumbnailUrl}
        <Image src={thumbnailUrl} alt="" width={72} height={52} />
      {:else if !empty}
        <svg class="app-library-item__placeholder" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 12" aria-hidden="true">
          <circle cx="4" cy="6" r="2" />
          <circle cx="10" cy="6" r="2" />
          <circle cx="16" cy="6" r="2" />
          <circle cx="22" cy="6" r="1.2" />
        </svg>
      {/if}
    </span>

    <span class="app-library-item__text">
      <span class="app-library-item__name">{name}</span>
      {#each meta as line (line)}
        <span class="app-library-item__meta">{line}</span>
      {/each}
    </span>

    {#if badge}
      <span class="app-library-item__badge">{@render badge()}</span>
    {/if}
  </button>
</li>

<style>
  :root {
    --app-library-item-selected-bg-color: #e4eaf7;
    --app-library-item-hover-bg-color: #f1f3f8;
    --app-library-item-thumb-border-color: #d9dce3;
    --app-library-item-meta-color: #5d5d5d;
    --app-library-item-focus-color: var(--wcag-ui-focus-color, #007acc);
  }

  .app-library-item {
    list-style: none;
  }

  .app-library-item__button {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: .75rem;
    inline-size: 100%;
    padding: .75rem;
    border: 0;
    border-radius: .75rem;
    background-color: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  .app-library-item__button:hover {
    background-color: var(--app-library-item-hover-bg-color);
  }

  .app-library-item__button[aria-current="true"] {
    background-color: var(--app-library-item-selected-bg-color);
  }

  .app-library-item__button:focus-visible {
    outline: 2px solid var(--app-library-item-focus-color);
    outline-offset: -2px;
  }

  .app-library-item__thumb {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 4.5rem;
    block-size: 3.25rem;
    overflow: hidden;
    border: 1px solid var(--app-library-item-thumb-border-color);
    border-radius: .5rem;
    background-color: #fff;
  }

  .app-library-item__thumb--empty {
    border-style: dashed;
  }

  .app-library-item__thumb :global(img) {
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
  }

  .app-library-item__placeholder {
    inline-size: 2.25rem;
    fill: #b8bcc6;
  }

  .app-library-item__text {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: .125rem;
    min-width: 0;
  }

  .app-library-item__name {
    font-weight: 600;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .app-library-item__meta {
    color: var(--app-library-item-meta-color);
    font-size: .8125rem;
    line-height: 1.35;
  }

  .app-library-item__badge {
    flex: none;
  }

  @media (forced-colors: active) {
    .app-library-item__button[aria-current="true"] {
      outline: 2px solid Highlight;
      outline-offset: -2px;
    }
  }
</style>
