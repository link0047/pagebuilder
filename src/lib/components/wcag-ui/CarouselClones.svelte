<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import { setCarouselClone } from "./carousel-state.svelte";

  /** Internal: one extra render of the carousel's slides, for loop mode. */
  type Props = {
    children?: Snippet;
  };

  let { children }: Props = $props();

  // Every CarouselItem inside knows it is a copy: it takes no part in numbering.
  setCarouselClone();

  let ref: HTMLElement;

  // The copies are real renders of the same markup, so repeated ids would be duplicates.
  onMount(() => {
    for (const element of ref.querySelectorAll("[id]")) element.removeAttribute("id");
  });
</script>

<div bind:this={ref} class="wcag-ui-carousel__clones" aria-hidden="true" inert>
  {@render children?.()}
</div>

<style>
  /* ── Base ── */
  /* The wrapper takes no part in layout: the slides inside are the grid items. */
  .wcag-ui-carousel__clones {
    display: contents;
  }
</style>
