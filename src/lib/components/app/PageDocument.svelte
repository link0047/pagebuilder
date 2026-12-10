<script lang="ts">
  import type { RootNode } from "#lib/components/page-tree.types.ts";
  import Page from "#lib/components/wcag-ui/Page.svelte";
  import Heading from "#lib/components/wcag-ui/Heading.svelte";
  import Preview from "#lib/components/app/Preview.svelte";

  let { pageTree, showHidden = false }: { pageTree: RootNode; showHidden?: boolean } = $props();
</script>

<!-- A page with no wrapper is the sections alone, so the HTML can go into a page that already exists. The page
     heading goes with the wrapper. -->
{#if pageTree.settings?.wrapper === false}
  <Preview {pageTree} {showHidden} />
{:else}
<Page
  {...pageTree.settings}
  spacing={pageTree.settings?.spacing ?? "1rem"}
  background={pageTree.settings?.background ?? "#FFFFFF"}
  padding={{ block: pageTree.settings?.padding?.block ?? "1rem", inline: pageTree.settings?.padding?.inline ?? "1rem" }}
>
  {#if pageTree.heading}
    <Heading
      visuallyHidden={pageTree.heading.hidden}
      tag={pageTree.heading.tag ?? "h1"}
      size={pageTree.heading.size}
      weight={pageTree.heading.weight}
      alignment={pageTree.heading.alignment}
      color={pageTree.heading.color}
    >
      {pageTree.heading.text ?? ""}
    </Heading>
  {/if}
  <Preview {pageTree} {showHidden} />
</Page>
{/if}
