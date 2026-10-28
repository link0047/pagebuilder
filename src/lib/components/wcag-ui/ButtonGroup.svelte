<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { setButtonGroupContext, type ButtonGroupOrientation } from "./button-group-context";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: Snippet;
    orientation?: ButtonGroupOrientation;
    /**
     * Names the group for assistive tech ("Text formatting"). Without a name, or an
     * `aria-labelledby`, the group is a plain layout box with no role.
     */
    label?: string;
  };

  let {
    children,
    orientation = "horizontal",
    label,
    class: className,
    ...restProps
  }: Props = $props();

  const named = $derived(!!(label || restProps["aria-label"] || restProps["aria-labelledby"]));

  setButtonGroupContext({
    get orientation() { return orientation; },
  });
</script>

<div
  role={named ? "group" : undefined}
  aria-label={label}
  {...restProps}
  class={["wcag-ui-button-group", orientation === "vertical" && "wcag-ui-button-group--vertical", className]}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-button-group-gap: 0;
    --wcag-ui-button-group-nested-gap: .5rem;
  }

  /* ── Base ── */
  .wcag-ui-button-group {
    display: inline-flex;
    flex-direction: row;
    align-items: stretch;
    width: fit-content;
    max-width: 100%;
    gap: var(--wcag-ui-button-group-gap);
  }

  /* Groups inside a group are separate clusters, so they get space between them instead of a shared edge */
  .wcag-ui-button-group:has(> :global(.wcag-ui-button-group)) {
    gap: var(--wcag-ui-button-group-nested-gap);
  }

  /* ── Layouts ── */
  .wcag-ui-button-group--vertical {
    flex-direction: column;
    width: fit-content;
  }

  /* Members of a column are as wide as the widest, instead of each fitting its own text */
  .wcag-ui-button-group--vertical > :global(:is(.wcag-ui-button, .wcag-ui-button-group-text)) {
    width: auto;
  }

  /*
    The members share one edge: each overlaps its neighbour by its own border width,
    and the corners that touch lose their radius. Matches Buttons and ButtonGroupText.
  */
  .wcag-ui-button-group:not(.wcag-ui-button-group--vertical) > :global(:is(.wcag-ui-button, .wcag-ui-button-group-text):not(:first-child)) {
    margin-inline-start: calc(-1 * var(--wcag-ui-button-border-width, 1px));
    border-start-start-radius: 0;
    border-end-start-radius: 0;
  }

  .wcag-ui-button-group:not(.wcag-ui-button-group--vertical) > :global(:is(.wcag-ui-button, .wcag-ui-button-group-text):not(:last-child)) {
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }

  .wcag-ui-button-group--vertical > :global(:is(.wcag-ui-button, .wcag-ui-button-group-text):not(:first-child)) {
    margin-block-start: calc(-1 * var(--wcag-ui-button-border-width, 1px));
    border-start-start-radius: 0;
    border-start-end-radius: 0;
  }

  .wcag-ui-button-group--vertical > :global(:is(.wcag-ui-button, .wcag-ui-button-group-text):not(:last-child)) {
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }

  /* A separator is the edge, so the member after it doesn't overlap it */
  .wcag-ui-button-group:not(.wcag-ui-button-group--vertical) > :global(.wcag-ui-button-group-separator + :is(.wcag-ui-button, .wcag-ui-button-group-text):not(:first-child)),
  .wcag-ui-button-group--vertical > :global(.wcag-ui-button-group-separator + :is(.wcag-ui-button, .wcag-ui-button-group-text):not(:first-child)) {
    margin-inline-start: 0;
    margin-block-start: 0;
  }

  /* ── States ── */
  /* Raise the member being used so its whole border and focus ring show over its neighbours */
  .wcag-ui-button-group > :global(:is(.wcag-ui-button, .wcag-ui-button-group-text):is(:hover, :focus-visible)) {
    z-index: 1;
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    /* Buttons draw a 2px border in forced colors, so the shared edge overlaps by 2px instead of 1px */
    .wcag-ui-button-group:not(.wcag-ui-button-group--vertical) > :global(:is(.wcag-ui-button, .wcag-ui-button-group-text):not(:first-child)) {
      margin-inline-start: -2px;
    }

    .wcag-ui-button-group--vertical > :global(:is(.wcag-ui-button, .wcag-ui-button-group-text):not(:first-child)) {
      margin-block-start: -2px;
    }

    .wcag-ui-button-group:not(.wcag-ui-button-group--vertical) > :global(.wcag-ui-button-group-separator + :is(.wcag-ui-button, .wcag-ui-button-group-text):not(:first-child)),
    .wcag-ui-button-group--vertical > :global(.wcag-ui-button-group-separator + :is(.wcag-ui-button, .wcag-ui-button-group-text):not(:first-child)) {
      margin-inline-start: 0;
      margin-block-start: 0;
    }
  }
</style>
