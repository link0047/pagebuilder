<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  type LoadingStrategy = "lazy" | "eager";
  type DecodingStrategy = "async" | "sync" | "auto";
  type FetchPriority = "high" | "low" | "auto";
  type Shape = "circle" | "squircle" | "hexagon" | "triangle" | "heart";
  type Size = "xs" | "sm" | "md" | "lg" | "xl";
  type Tag = "div" | "button";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children"> & {
    tag?: Tag;
    /** With `tag="button"`. */
    disabled?: boolean;
    src?: string;
    loading?: LoadingStrategy;
    decoding?: DecodingStrategy;
    fetchpriority?: FetchPriority;
    /** Describes the image. Leave it empty (the default) when the name is shown beside the avatar. */
    alt?: string;
    text?: string;
    size?: Size;
    shape?: Shape;
    ref?: HTMLElement;
  };

  const SIZE_MAP = {
    "xs": 24,
    "sm": 32,
    "md": 48,
    "lg": 56,
    "xl": 64
  };

  let {
    class: className,
    tag = "div",
    src,
    loading = "lazy",
    decoding = "async",
    fetchpriority = "auto",
    alt = "",
    text,
    size = "md",
    shape,
    ref = $bindable(),
    ...restProps
  }: Props = $props();

  let imageSize = $derived(SIZE_MAP[size] || 48);
</script>

<svelte:element
  bind:this={ref}
  this={tag}
  type={tag === "button" ? "button" : undefined}
  {...restProps}
  class={[
    "wcag-ui-avatar",
    size !== "md" && `wcag-ui-avatar--size-${size}`,
    shape && `wcag-ui-avatar--shape-${shape}`,
    className,
  ]}
>
  {#if src}
    <img class="wcag-ui-avatar__image" width={imageSize} height={imageSize} {src} {loading} {decoding} {fetchpriority} {alt} />
  {:else if text}
    { text }
  {/if}
</svelte:element>

<style>
  /* ── Base ── */
  .wcag-ui-avatar {
    display: flex;
    aspect-ratio: 1 / 1;
    touch-action: manipulation;
    user-select: none;
    appearance: none;
    border: none;
    overflow: hidden;
    width: 3rem;
    align-items: center;
    justify-content: center;
    border-radius: .25rem;
    background-color: var(--wcag-ui-neutral-color, #333335);
    color: #fff;
  }

  /* ── Elements ── */
  .wcag-ui-avatar__image {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* ── Sizes ── */
  .wcag-ui-avatar--size-xs {
    width: 1.5rem;
  }

  .wcag-ui-avatar--size-sm {
    width: 2rem;
  }

  .wcag-ui-avatar--size-lg {
    width: 3.5rem;
  }

  .wcag-ui-avatar--size-xl {
    width: 4rem;
  }

  /* ── Shapes ── */
  .wcag-ui-avatar--shape-circle {
    border-radius: 50%;
  }

  .wcag-ui-avatar--shape-squircle, .wcag-ui-avatar--shape-hexagon, .wcag-ui-avatar--shape-triangle, .wcag-ui-avatar--shape-heart {
    mask-size: contain;
    mask-repeat: no-repeat;
    mask-position: center;
  }

  .wcag-ui-avatar--shape-squircle {
    mask-image: url(data:image/svg+xml;base64,PHN2ZyB3aWR0aD0nMjAwJyBoZWlnaHQ9JzIwMCcgeG1sbnM9J2h0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnJz48cGF0aCBkPSdNMTAwIDBDMjAgMCAwIDIwIDAgMTAwczIwIDEwMCAxMDAgMTAwIDEwMC0yMCAxMDAtMTAwUzE4MCAwIDEwMCAwWicvPjwvc3ZnPg==)
  }

  .wcag-ui-avatar--shape-hexagon {
    mask-image: url(data:image/svg+xml;base64,PHN2ZyB3aWR0aD0nMTgyJyBoZWlnaHQ9JzIwMScgeG1sbnM9J2h0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnJz48cGF0aCBkPSdNLjMgNjUuNDg2YzAtOS4xOTYgNi42ODctMjAuMDYzIDE0LjIxMS0yNS4wNzhsNjEuODYtMzUuOTQ2YzguMzYtNS4wMTYgMjAuODk5LTUuMDE2IDI5LjI1OCAwbDYxLjg2IDM1Ljk0NmM4LjM2IDUuMDE1IDE0LjIxMSAxNS44ODIgMTQuMjExIDI1LjA3OHY3MS4wNTVjMCA5LjE5Ni02LjY4NyAyMC4wNjMtMTQuMjExIDI1LjA3OWwtNjEuODYgMzUuOTQ1Yy04LjM2IDQuMTgtMjAuODk5IDQuMTgtMjkuMjU4IDBMMTQuNTEgMTYxLjYyQzYuMTUxIDE1Ny40NC4zIDE0NS43MzcuMyAxMzYuNTRWNjUuNDg2WicgZmlsbD0nYmxhY2snIGZpbGwtcnVsZT0nbm9uemVybycvPjwvc3ZnPg==)
  }

  .wcag-ui-avatar--shape-triangle {
    mask-image: url(data:image/svg+xml;base64,PHN2ZyB3aWR0aD0nMTc0JyBoZWlnaHQ9JzE0OScgeG1sbnM9J2h0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnJz48cGF0aCBmaWxsPSdibGFjaycgZD0nbTg3IDE0OC40NzYtODYuNjAzLjE4NUw0My44NiA3NC40MjMgODcgMGw0My4xNCA3NC40MjMgNDMuNDYzIDc0LjIzOHonIGZpbGwtcnVsZT0nZXZlbm9kZCcvPjwvc3ZnPg==)
  }

  .wcag-ui-avatar--shape-heart {
    mask-image: url(data:image/svg+xml;base64,PHN2ZyB3aWR0aD0nMjAwJyBoZWlnaHQ9JzE4NScgeG1sbnM9J2h0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnJz48cGF0aCBkPSdNMTAwIDE4NC42MDZhMTUuMzg0IDE1LjM4NCAwIDAgMS04LjY1My0yLjY3OEM1My41NjUgMTU2LjI4IDM3LjIwNSAxMzguNjk1IDI4LjE4MiAxMjcuNyA4Ljk1MiAxMDQuMjY0LS4yNTQgODAuMjAyLjAwNSA1NC4xNDYuMzA4IDI0LjI4NyAyNC4yNjQgMCA1My40MDYgMGMyMS4xOTIgMCAzNS44NjkgMTEuOTM3IDQ0LjQxNiAyMS44NzlhMi44ODQgMi44ODQgMCAwIDAgNC4zNTYgMEMxMTAuNzI1IDExLjkyNyAxMjUuNDAyIDAgMTQ2LjU5NCAwYzI5LjE0MiAwIDUzLjA5OCAyNC4yODcgNTMuNCA1NC4xNTEuMjYgMjYuMDYxLTguOTU2IDUwLjEyMi0yOC4xNzYgNzMuNTU0LTkuMDIzIDEwLjk5NC0yNS4zODMgMjguNTgtNjMuMTY1IDU0LjIyOGExNS4zODQgMTUuMzg0IDAgMCAxLTguNjUzIDIuNjczWicgZmlsbD0nYmxhY2snIGZpbGwtcnVsZT0nbm9uemVybycvPjwvc3ZnPg==)
  }

  /* ── States ── */
  .wcag-ui-avatar[type="button"] {
    cursor: pointer;
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    /* The fill is removed, so the edge is what shows where the avatar is */
    .wcag-ui-avatar {
      border: 1px solid CanvasText;
    }

    .wcag-ui-avatar[type="button"]:focus-visible {
      outline: 2px solid Highlight;
    }
  }
</style>
