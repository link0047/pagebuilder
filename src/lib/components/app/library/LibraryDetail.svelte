<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** Names the area for assistive tech: the heading of what is shown, or "Detail". */
    label: string;
    children?: Snippet;
  };

  let { label, children }: Props = $props();
</script>

<!-- The grey area beside the list, with the chosen item on a white card that fills it up to 1100px. -->
<section class="app-library-detail" aria-label={label}>
  <div class="app-library-detail__card">
    {@render children?.()}
  </div>
</section>

<style>
  .app-library-detail {
    box-sizing: border-box;
    min-width: 0;
    min-height: 0;
    padding: 2rem 1.5rem;
    overflow-y: auto;
  }

  .app-library-detail__card {
    box-sizing: border-box;
    min-block-size: 100%;
    max-inline-size: 1100px;
    margin-inline: auto;
    padding: 2rem;
    border: 1px solid #d9dce3;
    border-radius: 1rem;
    background-color: #fff;
  }
</style>
