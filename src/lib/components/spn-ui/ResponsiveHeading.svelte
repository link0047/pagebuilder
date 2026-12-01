<script lang="ts" module>
  import { FREEFORM_CLASS, freeformVars, isFreeform, type Freeform } from "./freeform";
  import Heading, { type Props as HeadingProps } from "#lib/components/wcag-ui/Heading.svelte";
  import {
    DEVICES,
    SUFFIX,
    cascade,
    cleanDevices,
    toSize,
    toWeight,
    type Responsive,
  } from "./responsive-type";

  /* ── Types ── */
  type Tag = NonNullable<HeadingProps["tag"]>;

  export type Props = Omit<HeadingProps, "size" | "weight"> & {
    /** Free-form placement over the container, per device. Off unless enabled is true. */
    freeform?: Freeform;
    /** A px or rem length, "xs" | "sm" | "md" | "lg", or one per device. Omit to follow the heading level. */
    size?: Responsive<string>;
    /** normal | medium | semibold | bold | extrabold, or one per device. Omit to follow the heading level. */
    weight?: Responsive<string>;
  };

  /* ── Constants ── */
  // Heading's own named sizes, for builds saved before the px slider
  const NAMED_SIZES = { xs: "1rem", sm: "1.25rem", md: "2.5rem", lg: "4rem" };

  // What each level looks like in Heading.svelte. Repeated here because a per-device value needs a
  // starting point for mobile, and a CSS variable cannot fall back to a rule it replaces.
  const LEVEL_SIZE: Record<Tag, string> = {
    h1: "3rem",
    h2: "2.5rem",
    h3: "2.25rem",
    h4: "2rem",
    h5: "1.75rem",
    h6: "1.5rem",
  };
  const LEVEL_WEIGHT: Record<Tag, string> = {
    h1: "400",
    h2: "400",
    h3: "500",
    h4: "500",
    h5: "600",
    h6: "600",
  };
</script>

<script lang="ts">
  let {
    tag = "h2",
    size,
    weight,
    freeform,
    style,
    class: className,
    children,
    ...restProps
  }: Props = $props();

  // Inline styles can't carry media queries, so each device's value goes into its own variable
  // (-m / -t / -d) and the <style> block below picks one per breakpoint.
  const vars = $derived.by(() => {
    const level = (tag in LEVEL_SIZE ? tag : "h2") as Tag;
    const sizes = cascade(cleanDevices(size), "");
    const weights = cascade(cleanDevices(weight), "");

    return DEVICES.flatMap((device) => {
      const s = SUFFIX[device];
      return [
        `--spn-ui-heading-size-${s}: ${sizes[device] ? toSize(sizes[device], NAMED_SIZES) : LEVEL_SIZE[level]}`,
        `--spn-ui-heading-weight-${s}: ${weights[device] ? toWeight(weights[device]) : LEVEL_WEIGHT[level]}`,
      ];
    });
  });

  const mergedStyle = $derived([style, ...vars, ...freeformVars(freeform)].filter(Boolean).join("; ") || undefined);
  const classes = $derived(["spn-ui-heading", isFreeform(freeform) && FREEFORM_CLASS, typeof className === "string" ? className : ""].filter(Boolean).join(" "));
</script>

<Heading {...restProps} {tag} class={classes} style={mergedStyle}>
  {@render children?.()}
</Heading>

<style>
  /* The element is rendered by Heading, so these need :global. The doubled class (0,2,0) beats the
     level and size classes in Heading regardless of stylesheet order. */

  /* --- Mobile (base) --- */
  :global(.wcag-ui-heading.spn-ui-heading) {
    --wcag-ui-heading-font-size: var(--spn-ui-heading-size-m);
    --wcag-ui-heading-font-weight: var(--spn-ui-heading-weight-m);
  }

  /* --- Responsive ---
     668 / 1025 mirror BREAKPOINTS.tablet / .desktop. CSS can't read the JS constant,
     so keep these in sync with #lib/constants/breakpoints.js. */
  @media (min-width: 668px) {
    :global(.wcag-ui-heading.spn-ui-heading) {
      --wcag-ui-heading-font-size: var(--spn-ui-heading-size-t);
      --wcag-ui-heading-font-weight: var(--spn-ui-heading-weight-t);
    }
  }

  @media (min-width: 1025px) {
    :global(.wcag-ui-heading.spn-ui-heading) {
      --wcag-ui-heading-font-size: var(--spn-ui-heading-size-d);
      --wcag-ui-heading-font-weight: var(--spn-ui-heading-weight-d);
    }
  }
</style>
