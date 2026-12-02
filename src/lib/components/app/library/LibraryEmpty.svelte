<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";

  type Props = {
    title: string;
    description?: string;
    /** The id of a symbol in the app's icon sprite. */
    icon?: string;
    /** Fills the space around it, for the empty detail area. Compact for the list. */
    large?: boolean;
    /** Buttons, or other content under the text. */
    children?: Snippet;
  };

  let { title, description, icon = "library", large = false, children }: Props = $props();
</script>

<div class="app-library-empty" class:app-library-empty--large={large}>
  <span class="app-library-empty__icon" aria-hidden="true">
    <Icon size={large ? 28 : 22}><use href="#{icon}" /></Icon>
  </span>
  <h2 class="app-library-empty__title">{title}</h2>
  {#if description}
    <p class="app-library-empty__description">{description}</p>
  {/if}
  {@render children?.()}
</div>

<style>
  :root {
    --app-library-empty-icon-bg-color: #e4eaf7;
    --app-library-empty-icon-color: #2a508f;
    --app-library-empty-description-color: #5d5d5d;
  }

  .app-library-empty {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: .75rem;
    max-inline-size: 28rem;
    margin-inline: auto;
    padding: 3rem 1.5rem;
    text-align: center;
  }

  .app-library-empty--large {
    padding-block: 4rem;
  }

  .app-library-empty__icon {
    display: grid;
    place-items: center;
    inline-size: 3rem;
    block-size: 3rem;
    border-radius: 50%;
    background-color: var(--app-library-empty-icon-bg-color);
    color: var(--app-library-empty-icon-color);
  }

  .app-library-empty--large .app-library-empty__icon {
    inline-size: 3.5rem;
    block-size: 3.5rem;
  }

  .app-library-empty__title {
    margin: .25rem 0 0;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.3;
  }

  .app-library-empty--large .app-library-empty__title {
    font-size: 1.25rem;
  }

  .app-library-empty__description {
    margin: 0;
    color: var(--app-library-empty-description-color);
    font-size: .875rem;
    line-height: 1.5;
  }
</style>
