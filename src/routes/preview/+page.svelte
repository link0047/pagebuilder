<script lang="ts">
  import type { RootNode } from "#lib/components/types.js";
  import { onMount } from "svelte";
  import PageDocument from "#lib/components/app/PageDocument.svelte";

  let tree = $state<RootNode | null>(null);

  onMount(() => {
    import("#lib/components/web-components/pagebuilder-overlay.js");

    // Two outlines: one for the pointer, one for the selection. The selection box is added last, so it paints on top.
    const hoverOverlay = document.createElement("pagebuilder-overlay");
    hoverOverlay.setAttribute("variant", "hover");
    document.body.appendChild(hoverOverlay);

    const overlay = document.createElement("pagebuilder-overlay");
    document.body.appendChild(overlay);

    const controller = new AbortController();
    const { signal } = controller;

    let hoverTimer: ReturnType<typeof setTimeout> | null = null;

    window.addEventListener("message", (event) => {
      if (event.origin !== window.location.origin) return;

      // console.log(event.data?.type);
      switch (event.data?.type) {
        case "tree-update": {
          // While an item is dragged the overlay moves it directly. A copy of the page from a moment ago would
          // snap it back, and the update sent when the pointer is released arrives after the drag has ended.
          if (overlay.hasAttribute("dragging")) break;
          tree = event.data.tree;
          break;
        }
        case "preview-hover": {
          // forwarded back from parent — update overlay
          const path = event.data.path as string | null;
          overlay.setAttribute("hovered-path", path ?? "");
          break;
        }
        case "preview-scroll-to": {
          const path = event.data.path as string | null;
          if (!path) return;
          const el = document.querySelector(`[data-component-path="${path}"]`) as HTMLElement | null;
          el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          break;
        }
      }
    }, { signal });

    // Hover follows the closest component under the pointer. pointerenter and pointerleave don't work for this:
    // moving out of a child back onto its parent never fires pointerenter on the parent (the pointer was already
    // inside it), so the parent would not take over until the pointer left and came back.
    let hoverPath: string | null = null;

    function setHover(path: string | null) {
      if (path === hoverPath) return;
      hoverPath = path;
      if (hoverTimer) {
        clearTimeout(hoverTimer);
        hoverTimer = null;
      }

      // Leaving everything clears at once. Landing on something waits a moment, so crossing the page doesn't flicker.
      if (path === null) {
        window.parent.postMessage({ type: "preview-hover", path: null }, window.location.origin);
        return;
      }
      hoverTimer = setTimeout(() => {
        window.parent.postMessage({ type: "preview-hover", path }, window.location.origin);
      }, 300);
    }

    document.addEventListener("pointerover", ({ target }) => {
      if (!(target instanceof Element)) return;
      const el = target.closest("[data-component-path]") as HTMLElement | null;
      setHover(el?.dataset.componentPath ?? null);
    }, { capture: true, signal });

    // The pointer left the page itself
    document.documentElement.addEventListener("pointerleave", () => setHover(null), { signal });

    document.addEventListener("click", (event) => {
      const { target } = event;
      // prevent link navigation in preview
      const link = target instanceof Element
        ? target.closest("a") as HTMLAnchorElement | null
        : null;

      if (link) {
        event.preventDefault();
        event.stopPropagation();
      }
      const el = target instanceof Element
        ? (target as Element)?.closest("[data-component-path]") as HTMLElement | null
        : null;

      window.parent.postMessage({
        type: "preview-click",
        path: el?.dataset.componentPath ?? null
      }, window.location.origin);
    }, { signal });

    window.parent.postMessage({ type: "preview-ready" }, window.location.origin);

    return () => {
      if (hoverTimer) clearTimeout(hoverTimer);
      controller.abort();
      overlay.remove();
      hoverOverlay.remove();
    };
  });
</script>

<svelte:head>
  <style>
    /* Hidden components stay selectable here so they can be shown again. They are not part of the exported page. */
    [data-component-hidden] {
      opacity: .35;
    }
  </style>
</svelte:head>

{#if tree}
  <PageDocument pageTree={tree} showHidden />
{/if}
