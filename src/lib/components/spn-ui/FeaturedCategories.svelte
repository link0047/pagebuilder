<script lang="ts">
  import type { Snippet } from "svelte";

  import BlockSection, { type Props as BlockSectionProps } from "./BlockSection.svelte";

  // Everything BlockSection takes (headings, layout, hero, background...) passes straight through.
  export type Props = Omit<BlockSectionProps, "children"> & {
    children?: Snippet;
    /** Columns at wide container widths. Defaults to `--spn-ui-featured-categories-columns`. */
    maxColumns?: number;
    /** Gap at every container width. Defaults to the gap tokens. */
    containerGap?: string;
    /** Accessible name of the `<nav>` landmark. */
    ariaLabel?: string;
  };

  let {
    children,
    // The old single-title props. Builds saved before `headings` still use them, and BlockSection reads `headings`
    // first, so these defaults only apply to a build that has none.
    title = "Featured Categories",
    titleSize = "md",
    maxColumns,
    containerGap,
    ariaLabel = "Browse main product categories",
    style: styleProp,
    ...restProps
  }: Props = $props();

  // The container query below needs this on the section, so a consumer's style is merged in, not substituted.
  const style = $derived(["container-type: inline-size", styleProp].filter(Boolean).join("; "));
</script>

<BlockSection {title} {titleSize} {style} {...restProps}>
  <nav
    class="spn-ui-featured-categories"
    aria-label={ariaLabel}
    style:--spn-ui-featured-categories-gap={containerGap}
    style:--spn-ui-featured-categories-columns={maxColumns}
  >
    {@render children?.()}
  </nav>
</BlockSection>

<style>
  /* ── Variables ── */
  :root {
    /* Layout */
    --spn-ui-featured-categories-gap: .5rem;
    --spn-ui-featured-categories-wide-gap: 1rem;
    --spn-ui-featured-categories-columns: 6;
  }

  /* ── Base ── */
  .spn-ui-featured-categories {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spn-ui-featured-categories-gap);
    /* needed to fight the global styling in site 7/29/2026 */
    position: relative !important;
  }

  /* ── Layouts ── */
  /* Wide — the gap is reassigned on the element, so an inline `containerGap` still wins */
  @container (min-width: 768px) {
    .spn-ui-featured-categories {
      --spn-ui-featured-categories-gap: var(--spn-ui-featured-categories-wide-gap);
      grid-template-columns: repeat(var(--spn-ui-featured-categories-columns), 1fr);
    }
  }

  @supports not (container-type: inline-size) {
    @media (min-width: 768px) {
      .spn-ui-featured-categories {
        --spn-ui-featured-categories-gap: var(--spn-ui-featured-categories-wide-gap);
        grid-template-columns: repeat(var(--spn-ui-featured-categories-columns), 1fr);
      }
    }
  }
</style>
