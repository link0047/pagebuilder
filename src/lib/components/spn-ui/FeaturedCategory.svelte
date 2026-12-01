<script lang="ts">
  import type { HTMLAnchorAttributes } from "svelte/elements";
  import Image from "#lib/components/wcag-ui/Image.svelte";

  export type Props = Omit<HTMLAnchorAttributes, "children"> & {
    image?: string;
    width?: number;
    height?: number;
    alt?: string;
    text?: string;
    ariaLabel?: string;
  };

  // 1x1 transparent PNG
  const PLACEHOLDER_SRC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";

  let {
    image,
    width = 232,
    height = 232,
    alt = "",
    text,
    href,
    ariaLabel,
    class: className,
    ...restProps
  }: Props = $props();

  const imageAlt = $derived(alt || (text ? `${text} category image` : ""));
</script>

<a
  class={["spn-ui-featured-category", className]}
  {href}
  aria-label={ariaLabel}
  {...restProps}
>
  <picture class="spn-ui-featured-category__media">
    <source srcset={image} media="(min-width: 561px)" />
    <Image
      src={PLACEHOLDER_SRC}
      {width}
      {height}
      alt={imageAlt}
    />
  </picture>
  <div
    class="spn-ui-featured-category__text"
    aria-hidden={ariaLabel ? "true" : undefined}
  >
    {text}
  </div>
</a>

<style>
  /* ── Variables ── */
  :root {
    /* Base dimensions */
    --spn-ui-featured-category-min-height: 2.5rem;
    --spn-ui-featured-category-border-radius: .25rem;

    /* Colors */
    --spn-ui-featured-category-color: #212121;
    --spn-ui-featured-category-bg-color: #f5f5f5;

    /* Wide (container ≥ 768px) */
    --spn-ui-featured-category-wide-bg-color: #fff;
    --spn-ui-featured-category-wide-font-size: .9375rem;
    --spn-ui-featured-category-wide-font-weight: 500;

    /* Hover state */
    --spn-ui-featured-category-hover-color: #000;

    /* Focus state */
    --spn-ui-featured-category-outline-color: #212121;
    --spn-ui-featured-category-outline-style: dashed;
    --spn-ui-featured-category-outline-width: 2px;
    --spn-ui-featured-category-outline-offset: 0;

    /* Animation */
    --spn-ui-featured-category-transition-duration: 0.2s;
    --spn-ui-featured-category-color-transition-duration: 0.15s;
    --spn-ui-featured-category-transition-timing: cubic-bezier(0.4, 0, 0.2, 1);
  }

  /* ── Base ── */
  /* :visited is repeated so visited links keep the same colors */
  .spn-ui-featured-category,
  .spn-ui-featured-category:visited {
    box-sizing: border-box;
    display: flex;
    flex-flow: column nowrap;
    align-items: center;
    justify-content: center;
    min-height: var(--spn-ui-featured-category-min-height);
    text-align: center;
    color: var(--spn-ui-featured-category-color);
    background-color: var(--spn-ui-featured-category-bg-color);
    border-radius: var(--spn-ui-featured-category-border-radius);
    text-decoration: underline;
    text-decoration-color: transparent;
    transition:
      text-decoration-color var(--spn-ui-featured-category-transition-duration) var(--spn-ui-featured-category-transition-timing),
      color var(--spn-ui-featured-category-color-transition-duration) var(--spn-ui-featured-category-transition-timing);
  }

  .spn-ui-featured-category__media {
    display: none;
  }

  /* ── States ── */
  .spn-ui-featured-category:hover {
    color: var(--spn-ui-featured-category-hover-color);
    text-decoration-color: currentColor;
  }

  .spn-ui-featured-category:focus-visible {
    outline: var(--spn-ui-featured-category-outline-width) var(--spn-ui-featured-category-outline-style) var(--spn-ui-featured-category-outline-color);
    outline-offset: var(--spn-ui-featured-category-outline-offset);
  }

  /* ── Layouts ── */
  @container (min-width: 768px) {
    .spn-ui-featured-category,
    .spn-ui-featured-category:visited {
      background-color: var(--spn-ui-featured-category-wide-bg-color);
    }

    .spn-ui-featured-category__media {
      display: block;
    }

    .spn-ui-featured-category__text {
      font-size: var(--spn-ui-featured-category-wide-font-size);
      font-weight: var(--spn-ui-featured-category-wide-font-weight);
    }
  }

  /* ── Accessibility ── */
  @media (prefers-contrast: more) {
    .spn-ui-featured-category {
      --spn-ui-featured-category-outline-style: solid;
      --spn-ui-featured-category-outline-width: 3px;
      --spn-ui-featured-category-outline-offset: 2px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .spn-ui-featured-category,
    .spn-ui-featured-category:visited {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    /* The tile is only distinguished by its background fill, which is not preserved */
    .spn-ui-featured-category,
    .spn-ui-featured-category:visited {
      border: 1px solid;
    }

    .spn-ui-featured-category:focus-visible {
      outline-color: Highlight;
    }
  }
</style>
