<script lang="ts">
  import type { InlineEditState } from "./inline-edit-state.svelte";

  type Props = { editor: InlineEditState };

  let { editor }: Props = $props();
</script>

<!--
  Lives next to the button, not inside it, so the hint and the announcement
  don't become part of the button's accessible name.
-->
<span id={editor.liveRegionId} aria-live="polite" aria-atomic="true" class="visually-hidden">
  {editor.announcement}
</span>
<span id={editor.descriptionId} class="visually-hidden">{editor.descriptionText}</span>

<style>
  .visually-hidden {
    clip-path: inset(50%);
    height: 1px;
    width: 1px;
    margin: -1px;
    overflow: hidden;
    padding: 0;
    position: absolute;
    white-space: nowrap;
    border: 0;
  }
</style>
