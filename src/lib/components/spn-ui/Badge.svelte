<script lang="ts" module>
  import Chip, { type Props as ChipProps, type ChipShape } from "#lib/components/wcag-ui/Chip.svelte";

  /* ── Types ── */
  export type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

  export type BadgePosition = {
    /** Where the badge sits over its container. "none", empty or missing leaves it inline. */
    corner?: Corner | "none" | "";
    /**
     * Distance from the corner: any CSS length, or a bare number for px. Missing is 0.5rem. Zero sits the badge
     * flush in the corner, with the corner it touches squared off (see --spn-ui-badge-corner-radius).
     */
    gap?: string | number;
  };

  export type Props = Omit<ChipProps, "children" | "shape"> & {
    /** The label. The children win when both are given. */
    text?: string;
    /** A position object, or just the corner as a string (how some saved builds store it). */
    position?: BadgePosition | Corner | "none" | "";
    shape?: ChipShape | "default";
    children?: ChipProps["children"];
  };

  /* ── Constants ── */
  const CORNERS: readonly Corner[] = ["top-left", "top-right", "bottom-left", "bottom-right"];
  const DEFAULT_GAP = "0.5rem";

  /* ── Helpers ── */
  const isCorner = (value: unknown): value is Corner =>
    typeof value === "string" && (CORNERS as readonly string[]).includes(value);

  // Bare numbers are px (same rule as BlockSection and CtaLink); anything with a unit passes through
  function toLength(value: string | number | null | undefined): string | undefined {
    if (value == null) return undefined;
    const trimmed = String(value).trim();
    if (trimmed === "") return undefined;
    return /^-?\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
  }

  const isZero = (length: string) => /^0+(\.0+)?(px|rem|em|%)?$/i.test(length);

  function resolvePosition(position: Props["position"]): { corner: Corner; gap: string; flush: boolean } | undefined {
    const corner = typeof position === "string" ? position : position?.corner;
    if (!isCorner(corner)) return undefined;
    const gap = toLength(typeof position === "object" ? position?.gap : undefined) ?? DEFAULT_GAP;
    return { corner, gap, flush: isZero(gap) };
  }
</script>

<script lang="ts">
  let {
    text,
    position,
    shape,
    size = "md",
    class: className,
    style,
    children,
    ...restProps
  }: Props = $props();

  const placed = $derived(resolvePosition(position));
  // Older builds saved "default" for Chip's own shape, which is the pill
  const chipShape = $derived<ChipShape>(shape === "default" || shape == null ? "pill" : shape);

  const classes = $derived(
    [
      "spn-ui-badge",
      placed && "spn-ui-badge--placed",
      placed && `spn-ui-badge--${placed.corner}`,
      placed?.flush && "spn-ui-badge--flush",
      typeof className === "string" ? className : "",
    ]
      .filter(Boolean)
      .join(" ")
  );

  const mergedStyle = $derived(
    [style, placed ? `--spn-ui-badge-gap: ${placed.gap}` : ""].filter(Boolean).join("; ") || undefined
  );
</script>

<Chip {...restProps} {size} shape={chipShape} class={classes} style={mergedStyle}>
  {#if children}
    {@render children()}
  {:else}
    {text}
  {/if}
</Chip>

<style>
  /* ── Variables ── */
  :root {
    /* Radius of the corner a flush badge touches. Set it to the container's radius so the badge follows its
       curve. The default of 0 looks right inside a container that clips (overflow: hidden), where the container's
       own rounding trims the corner. */
    --spn-ui-badge-corner-radius: 0;
  }

  /* The element is rendered by Chip, so these need :global. The class is tripled so they win over Chip's own
     `position: relative` and radius whatever order the stylesheets load. The container needs to be
     positioned (position: relative) for the corner to be its own. */
  :global(.wcag-ui-chip.spn-ui-badge.spn-ui-badge--placed) {
    position: absolute;
    z-index: 1;
  }

  :global(.wcag-ui-chip.spn-ui-badge.spn-ui-badge--top-left) {
    inset: var(--spn-ui-badge-gap) auto auto var(--spn-ui-badge-gap);
  }

  :global(.wcag-ui-chip.spn-ui-badge.spn-ui-badge--top-right) {
    inset: var(--spn-ui-badge-gap) var(--spn-ui-badge-gap) auto auto;
  }

  :global(.wcag-ui-chip.spn-ui-badge.spn-ui-badge--bottom-left) {
    inset: auto auto var(--spn-ui-badge-gap) var(--spn-ui-badge-gap);
  }

  :global(.wcag-ui-chip.spn-ui-badge.spn-ui-badge--bottom-right) {
    inset: auto var(--spn-ui-badge-gap) var(--spn-ui-badge-gap) auto;
  }

  /* Flush: the badge becomes a tab in the corner. The corner against the container's corner takes the container's
     radius, the two corners along its edges are square, and the corner facing into the container keeps the
     shape's radius, so it reads as a curve cut into the corner. */
  :global(.wcag-ui-chip.spn-ui-badge--flush.spn-ui-badge--top-left) {
    --wcag-ui-chip-radius-tl: var(--spn-ui-badge-corner-radius);
    --wcag-ui-chip-radius-tr: 0;
    --wcag-ui-chip-radius-bl: 0;
  }

  :global(.wcag-ui-chip.spn-ui-badge--flush.spn-ui-badge--top-right) {
    --wcag-ui-chip-radius-tr: var(--spn-ui-badge-corner-radius);
    --wcag-ui-chip-radius-tl: 0;
    --wcag-ui-chip-radius-br: 0;
  }

  :global(.wcag-ui-chip.spn-ui-badge--flush.spn-ui-badge--bottom-right) {
    --wcag-ui-chip-radius-br: var(--spn-ui-badge-corner-radius);
    --wcag-ui-chip-radius-tr: 0;
    --wcag-ui-chip-radius-bl: 0;
  }

  :global(.wcag-ui-chip.spn-ui-badge--flush.spn-ui-badge--bottom-left) {
    --wcag-ui-chip-radius-bl: var(--spn-ui-badge-corner-radius);
    --wcag-ui-chip-radius-tl: 0;
    --wcag-ui-chip-radius-br: 0;
  }
</style>
