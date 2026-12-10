<script lang="ts">
  import type { PageTreeNode, RootNode } from "#lib/components/page-tree.types.ts";
  import PageDocument from "#lib/components/app/PageDocument.svelte";

  type Props = {
    /**
     * A saved section (one component) or a template (a whole page). Anything else, such as the empty
     * object the built-in Blank template holds, counts as no sections.
     */
    content: unknown;
    /** What the empty preview says. */
    emptyText?: string;
  };

  let { content, emptyText = "No sections" }: Props = $props();

  // A saved section is a single component, so it is shown on a page of its own.
  const pageTree = $derived.by<RootNode | null>(() => {
    const node = content as PageTreeNode | null | undefined;
    if (node?.type === "root") return node.children?.length ? node : null;
    if (node?.type === "component") return { type: "root", name: "Preview", children: [node] };
    return null;
  });
</script>

{#if pageTree}
  <div class="app-library-preview">
    <PageDocument {pageTree} />
  </div>
{:else}
  <div class="app-library-preview app-library-preview--empty">
    <p class="app-library-preview__empty-text">{emptyText}</p>
  </div>
{/if}

<style>
  :root {
    --app-library-preview-bg-color: #f6f7f9;
    --app-library-preview-border-color: #d9dce3;
    --app-library-preview-max-height: 32rem;
  }

  .app-library-preview {
    box-sizing: border-box;
    max-block-size: var(--app-library-preview-max-height);
    overflow: auto;
    border: 1px solid var(--app-library-preview-border-color);
    border-radius: 1rem;
    background-color: var(--app-library-preview-bg-color);
  }

  .app-library-preview--empty {
    display: grid;
    place-items: center;
    min-block-size: 12rem;
    border-style: dashed;
    border-width: 2px;
    background-color: #fff;
  }

  .app-library-preview__empty-text {
    margin: 0;
    color: #5d5d5d;
    font-size: .875rem;
  }
</style>
