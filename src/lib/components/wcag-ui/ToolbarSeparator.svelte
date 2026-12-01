<script lang="ts">
  import Separator from "./Separator.svelte";
  import { getToolbarContext } from "./toolbar-context";

  const toolbar = getToolbarContext();
  // The line runs across the toolbar: vertical in a row, horizontal in a column.
  const orientation = $derived(toolbar?.orientation === "vertical" ? "horizontal" : "vertical");
</script>

<Separator
  {orientation}
  gap=".25rem"
  length={orientation === "vertical" ? "1.75rem" : undefined}
  color="var(--wcag-ui-toolbar-separator-color, #d1d5db)"
/>
