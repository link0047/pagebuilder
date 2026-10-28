<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { toCssLength } from "./utils";

  type ResponsiveDirection = { mobile: Direction, tablet: Direction, desktop: Direction };
  type ResponsiveSpacing = { mobile: Spacing, tablet: Spacing, desktop: Spacing };
  type Direction = "column" | "row";
  type Spacing = "sm" | "md" | "lg" | number | string;

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    direction?: Direction | ResponsiveDirection;
    spacing?: Spacing | ResponsiveSpacing;
    /** Draw a line in the middle of the space between neighbouring children. */
    divider?: boolean;
    children?: Snippet;
  };

  let {
    direction = "column",
    spacing = "md",
    divider = false,
    children,
    class: className,
    style,
    ...restProps
  }: Props = $props();

  const spacingMap: Record<string, string> = {
    sm: "0.5rem",
    md: "1rem",
    lg: "2rem",
  };

  function resolveSpacing(s: Spacing): string {
    if (typeof s === "string" && s in spacingMap) return spacingMap[s];
    return toCssLength(s) ?? spacingMap.md;
  }

  const isResponsiveDir = (d: typeof direction): d is ResponsiveDirection =>
    typeof d === "object";
  const isResponsiveSpacing = (s: typeof spacing): s is ResponsiveSpacing =>
    typeof s === "object";

  const mobileDir  = $derived(isResponsiveDir(direction) ? direction.mobile  : direction);
  const tabletDir  = $derived(isResponsiveDir(direction) ? direction.tablet  : direction);
  const desktopDir = $derived(isResponsiveDir(direction) ? direction.desktop : direction);

  const mobileSp  = $derived(isResponsiveSpacing(spacing) ? resolveSpacing(spacing.mobile)  : resolveSpacing(spacing));
  const tabletSp  = $derived(isResponsiveSpacing(spacing) ? resolveSpacing(spacing.tablet)  : resolveSpacing(spacing));
  const desktopSp = $derived(isResponsiveSpacing(spacing) ? resolveSpacing(spacing.desktop) : resolveSpacing(spacing));

  // 1 when the stack runs in a row. The divider's CSS uses it to pick its orientation.
  const row = (d: Direction) => (d === "row" ? 1 : 0);
</script>

<div
  class={["wcag-ui-stack", divider && "wcag-ui-stack--divider", className]}
  style="--dir-mobile:{mobileDir};--dir-tablet:{tabletDir};--dir-desktop:{desktopDir};--gap-mobile:{mobileSp};--gap-tablet:{tabletSp};--gap-desktop:{desktopSp};--row-mobile:{row(mobileDir)};--row-tablet:{row(tabletDir)};--row-desktop:{row(desktopDir)};{style ?? ''}"
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-stack-divider-color: #d1d1d1;
    --wcag-ui-stack-divider-width: 1px;
  }

  /* ── Base ── */
  .wcag-ui-stack {
    --stack-row: var(--row-mobile);
    --stack-gap: var(--gap-mobile);
    display: flex;
    flex-direction: var(--dir-mobile);
    gap: var(--gap-mobile);
    box-sizing: border-box;
    width: 100%;
  }

  /* ── Elements ── */
  .wcag-ui-stack :global([data-separator]) {
    flex-shrink: 0;
  }

  /* ── Variants ── */
  /*
    The line is a ::before on every child but the first, centred in the gap before it.
    Zero specificity, so a child's own `position` still wins. A child that clips its
    overflow, or a replaced element such as <img>, hides it: wrap that child in a <div>.
  */
  :where(.wcag-ui-stack--divider) > :global(:where(* + *)) {
    position: relative;
  }

  :where(.wcag-ui-stack--divider) > :global(:where(* + *)::before) {
    content: "";
    position: absolute;
    pointer-events: none;
    background-color: var(--wcag-ui-stack-divider-color);
    inset-block-start: calc((1 - var(--stack-row)) * var(--stack-gap) * -0.5);
    inset-inline-start: calc(var(--stack-row) * var(--stack-gap) * -0.5);
    inline-size: calc((1 - var(--stack-row)) * 100% + var(--stack-row) * var(--wcag-ui-stack-divider-width));
    block-size: calc(var(--stack-row) * 100% + (1 - var(--stack-row)) * var(--wcag-ui-stack-divider-width));
  }

  /* ── Responsive ── */
  /* Tablet: 640px+ */
  @media (min-width: 640px) {
    .wcag-ui-stack {
      --stack-row: var(--row-tablet);
      --stack-gap: var(--gap-tablet);
      flex-direction: var(--dir-tablet);
      gap: var(--gap-tablet);
    }
  }

  /* Desktop: 1024px+ */
  @media (min-width: 1024px) {
    .wcag-ui-stack {
      --stack-row: var(--row-desktop);
      --stack-gap: var(--gap-desktop);
      flex-direction: var(--dir-desktop);
      gap: var(--gap-desktop);
    }
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    :where(.wcag-ui-stack--divider) > :global(:where(* + *)::before) {
      background-color: CanvasText;
    }
  }
</style>
