<script lang="ts" module>
  import { FREEFORM_CLASS, freeformVars, isFreeform, type Freeform } from "./freeform";
  import Text, { type Props as TextProps } from "#lib/components/wcag-ui/Text.svelte";
  import {
    DEVICES,
    SUFFIX,
    cascade,
    cleanDevices,
    isOn,
    perDevice,
    toSize,
    toWeight,
    type Device,
    type Responsive,
  } from "./responsive-type";

  /* ── Types ── */
  export type Props = Omit<TextProps, "size" | "weight" | "color" | "italic" | "underline"> & {
    /** Free-form placement over the container, per device. Off unless enabled is true. */
    freeform?: Freeform;
    /** A px or rem length, "sm" | "md" | "lg", or one per device. */
    size?: Responsive<string>;
    /** normal | medium | semibold | bold | extrabold | inherit, or one per device. */
    weight?: Responsive<string>;
    /** Unitless, e.g. "1.5", or one per device. */
    lineHeight?: Responsive<string | number>;
    color?: Responsive<string>;
    italic?: Responsive<boolean | string>;
    underline?: Responsive<boolean | string>;
  };

  /* ── Constants ── */
  // Text's own named sizes, for builds saved before the px slider
  const NAMED_SIZES = { sm: "0.875rem", md: "1rem", lg: "1.125rem" };

  /* ── Helpers ── */
  const flag = (value: Responsive<boolean | string> | undefined): Record<Device, boolean> => {
    const by = perDevice(value);
    const own = (v: boolean | string | undefined) => (v === undefined || v === "" ? undefined : isOn(v));
    return cascade<boolean>({ mobile: own(by.mobile), tablet: own(by.tablet), desktop: own(by.desktop) }, false);
  };
</script>

<script lang="ts">
  let {
    size,
    weight,
    lineHeight,
    color,
    italic,
    underline,
    freeform,
    style,
    class: className,
    children,
    ...restProps
  }: Props = $props();

  // Inline styles can't carry media queries, so each device's value goes into its own variable
  // (-m / -t / -d) and the <style> block below picks one per breakpoint.
  const vars = $derived.by(() => {
    const sizes = cascade(cleanDevices(size), "inherit");
    const weights = cascade(cleanDevices(weight), "inherit");
    const lines = cascade(cleanDevices(lineHeight), "1.5");
    const colors = cascade(cleanDevices(color), "inherit");
    const italics = flag(italic);
    const underlines = flag(underline);

    return DEVICES.flatMap((device) => {
      const s = SUFFIX[device];
      return [
        `--spn-ui-text-size-${s}: ${sizes[device] === "inherit" ? "inherit" : toSize(sizes[device], NAMED_SIZES)}`,
        `--spn-ui-text-weight-${s}: ${toWeight(weights[device])}`,
        `--spn-ui-text-line-height-${s}: ${lines[device]}`,
        `--spn-ui-text-color-${s}: ${colors[device]}`,
        `--spn-ui-text-italic-${s}: ${italics[device] ? "italic" : "normal"}`,
        `--spn-ui-text-decoration-${s}: ${underlines[device] ? "underline" : "none"}`,
      ];
    });
  });

  const mergedStyle = $derived([style, ...vars, ...freeformVars(freeform)].filter(Boolean).join("; ") || undefined);
  const classes = $derived(["spn-ui-text", isFreeform(freeform) && FREEFORM_CLASS, typeof className === "string" ? className : ""].filter(Boolean).join(" "));
</script>

<Text {...restProps} class={classes} style={mergedStyle}>
  {@render children?.()}
</Text>

<style>
  /* The element is rendered by Text, so these need :global. The doubled class (0,2,0) beats Text's
     own size, weight, italic and underline classes regardless of stylesheet order. */

  /* --- Mobile (base) --- */
  :global(.wcag-ui-text.spn-ui-text) {
    --wcag-ui-text-font-size: var(--spn-ui-text-size-m);
    --wcag-ui-text-font-weight: var(--spn-ui-text-weight-m);
    --wcag-ui-text-line-height: var(--spn-ui-text-line-height-m);
    --wcag-ui-text-color: var(--spn-ui-text-color-m);
    font-style: var(--spn-ui-text-italic-m);
    text-decoration: var(--spn-ui-text-decoration-m);
  }

  /* --- Responsive ---
     668 / 1025 mirror BREAKPOINTS.tablet / .desktop. CSS can't read the JS constant,
     so keep these in sync with #lib/constants/breakpoints.js. */
  @media (min-width: 668px) {
    :global(.wcag-ui-text.spn-ui-text) {
      --wcag-ui-text-font-size: var(--spn-ui-text-size-t);
      --wcag-ui-text-font-weight: var(--spn-ui-text-weight-t);
      --wcag-ui-text-line-height: var(--spn-ui-text-line-height-t);
      --wcag-ui-text-color: var(--spn-ui-text-color-t);
      font-style: var(--spn-ui-text-italic-t);
      text-decoration: var(--spn-ui-text-decoration-t);
    }
  }

  @media (min-width: 1025px) {
    :global(.wcag-ui-text.spn-ui-text) {
      --wcag-ui-text-font-size: var(--spn-ui-text-size-d);
      --wcag-ui-text-font-weight: var(--spn-ui-text-weight-d);
      --wcag-ui-text-line-height: var(--spn-ui-text-line-height-d);
      --wcag-ui-text-color: var(--spn-ui-text-color-d);
      font-style: var(--spn-ui-text-italic-d);
      text-decoration: var(--spn-ui-text-decoration-d);
    }
  }
</style>
