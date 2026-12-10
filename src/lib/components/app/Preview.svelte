<script lang="ts">
  import Self from "./Preview.svelte";
  import { componentRegistry } from "#lib/components/app/component-registry.ts";
  import type { PageTreeNode } from "#lib/components/page-tree.types.ts";
  import DOMPurify from "dompurify";

  export type Props = {
    pageTree?: PageTreeNode;
    path?: number[];
    /** The editor preview shows hidden components, dimmed, so they can be selected and shown again. Never set for the exported page. */
    showHidden?: boolean;
  };

  let { pageTree, path = [], showHidden = false }: Props = $props();

  const shouldRender = $derived(
    pageTree?.type !== "component" || !pageTree.meta.hidden || showHidden
  );

  // Resolve the Svelte component constructor from the registry, or null if unknown
  const ResolvedComponent = $derived(
    pageTree?.type === "component"
      ? (componentRegistry[pageTree.name] ?? null)
      : null
  );

  // Sanitize data.content once, for components that render rich text
  const safeContent = $derived(
    pageTree?.type === "component" && pageTree.data?.content
      ? DOMPurify.sanitize(pageTree.data.content)
      : null
  );
</script>

{#if pageTree?.type === "root"}
  {#if pageTree.children.length === 0}
    <div class="app-preview__empty">
      <svg class="app-preview__empty-icon" width="64" height="64">
        <use href="/favicon.svg" />
      </svg>
      <h2 class="app-preview__empty-title">Start Building</h2>
      <p class="app-preview__empty-description">
        Select a build from "My Builds" or go to the "Editor" tab to create a new one
      </p>
    </div>
  {:else}
    {#each pageTree.children as child, index}
      <Self pageTree={child} path={[...path, index]} {showHidden} />
    {/each}
  {/if}
{/if}

{#if pageTree?.type === "component" && shouldRender && ResolvedComponent}
  <ResolvedComponent
    {...pageTree.props}
    data-component-path={path.join(",")}
    data-component-label={pageTree.meta?.label}
    data-component-hidden={pageTree.meta?.hidden ? "" : undefined}
  >
    {#if pageTree.children}
      {#each pageTree.children as child, index}
        <Self pageTree={child} path={[...path, index]} {showHidden} />
      {/each}
    {:else if pageTree.props.text}
      {pageTree.props.text}
    {/if}

    {#if safeContent}
      {@html safeContent}
    {/if}
  </ResolvedComponent>
{/if}

<style>
  /* ── Variables ── */
  .app-preview__empty {
    --app-preview-empty-text-color: #212121;
    --app-preview-empty-description-color: #555;
  }

  /* ── Elements ── */
  .app-preview__empty {
    display: flex;
    flex-flow: column;
    align-items: center;
    padding-block: 2rem;
    color: var(--app-preview-empty-text-color);
    user-select: none;
  }

  .app-preview__empty-icon {
    width: 4rem;
    height: 4rem;
    fill: currentColor;
  }

  .app-preview__empty-title {
    font-size: 1.125rem;
    font-weight: 500;
  }

  .app-preview__empty-description {
    color: var(--app-preview-empty-description-color);
    font-size: .875rem;
    text-align: center;
    text-wrap: balance;
  }
</style>
