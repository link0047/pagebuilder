<script lang="ts">
  import PageDocument from "#lib/components/app/PageDocument.svelte";

  let { data } = $props();
</script>

<!-- The same document the editor preview and Copy code render, so a shared build looks the same. -->
<PageDocument pageTree={data.tree} />
