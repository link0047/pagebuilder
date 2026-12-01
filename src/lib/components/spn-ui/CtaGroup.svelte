<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { FREEFORM_CLASS, freeformVars, isFreeform, type Freeform } from "./freeform";

  /** Corner radius of the group's box, which shows when it has a background color. */
  export type CtaGroupShape = "square" | "rounded" | "curve" | "pill";

  type DeviceProps = {
    shape?: CtaGroupShape;
    columns?: number;
    spacing?: string;
    padding?: string;
    bgColor?: string;
  };

  type CTAGroupConfig = {
    mobile?: DeviceProps;
    tablet?: DeviceProps;
    desktop?: DeviceProps;
  };

  export type Props = HTMLAttributes<HTMLDivElement> & {
    children?: Snippet;
    config?: CTAGroupConfig;
    /** Free-form placement over the container, per device. Off unless enabled is true. */
    freeform?: Freeform;
  };

  let { children, config = {}, freeform, style, class: className, ...restProps }: Props = $props();

  // The same radii as Chip's shapes, so a badge and a group set to the same shape match
  const RADII: Record<CtaGroupShape, string> = {
    square: "0",
    rounded: "0.25rem",
    curve: "0.5rem",
    pill: "9999px",
  };

  const radiusOf = (shape: unknown): string | undefined =>
    typeof shape === "string" && Object.hasOwn(RADII, shape) ? RADII[shape as CtaGroupShape] : undefined;

  const DEFAULT_DEVICE: Required<Omit<DeviceProps, "shape">> = {
    columns: 2,
    spacing: "0.5rem",
    padding: "0",
    bgColor: "transparent",
  };

  // Only a device that sets a shape gets a variable. The others fall through the CSS defaults below
  // (tablet takes mobile's, desktop takes tablet's), and a stylesheet can set the variables itself.
  const radii = $derived({
    mobile: radiusOf(config.mobile?.shape),
    tablet: radiusOf(config.tablet?.shape),
    desktop: radiusOf(config.desktop?.shape),
  });

  const resolved = $derived.by(() => {
    const mobile = { ...DEFAULT_DEVICE, ...config.mobile };
    const tablet = { ...mobile, ...config.tablet };
    const desktop = { ...tablet, ...config.desktop };
    return { mobile, tablet, desktop };
  });
</script>

<div
  class={["spn-ui-cta-group", isFreeform(freeform) && FREEFORM_CLASS, className]}
  style={[style, ...freeformVars(freeform)].filter(Boolean).join("; ") || undefined}
  style:--spn-ui-cta-group-border-radius={radii.mobile}
  style:--spn-ui-cta-group-tablet-border-radius={radii.tablet}
  style:--spn-ui-cta-group-desktop-border-radius={radii.desktop}
  style:--spn-ui-cta-group-columns={resolved.mobile.columns}
  style:--spn-ui-cta-group-spacing={resolved.mobile.spacing}
  style:--spn-ui-cta-group-padding={resolved.mobile.padding}
  style:--spn-ui-cta-group-bg-color={resolved.mobile.bgColor}
  style:--spn-ui-cta-group-tablet-columns={resolved.tablet.columns}
  style:--spn-ui-cta-group-tablet-spacing={resolved.tablet.spacing}
  style:--spn-ui-cta-group-tablet-padding={resolved.tablet.padding}
  style:--spn-ui-cta-group-tablet-bg-color={resolved.tablet.bgColor}
  style:--spn-ui-cta-group-desktop-columns={resolved.desktop.columns}
  style:--spn-ui-cta-group-desktop-spacing={resolved.desktop.spacing}
  style:--spn-ui-cta-group-desktop-padding={resolved.desktop.padding}
  style:--spn-ui-cta-group-desktop-bg-color={resolved.desktop.bgColor}
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  .spn-ui-cta-group {
    --spn-ui-cta-group-columns: 2;
    --spn-ui-cta-group-spacing: 0.5rem;
    --spn-ui-cta-group-padding: 0;
    --spn-ui-cta-group-bg-color: transparent;
    --spn-ui-cta-group-border-radius: 0;
    --spn-ui-cta-group-tablet-columns: var(--spn-ui-cta-group-columns);
    --spn-ui-cta-group-tablet-spacing: var(--spn-ui-cta-group-spacing);
    --spn-ui-cta-group-tablet-padding: var(--spn-ui-cta-group-padding);
    --spn-ui-cta-group-tablet-bg-color: var(--spn-ui-cta-group-bg-color);
    --spn-ui-cta-group-tablet-border-radius: var(--spn-ui-cta-group-border-radius);
    --spn-ui-cta-group-desktop-columns: var(--spn-ui-cta-group-tablet-columns);
    --spn-ui-cta-group-desktop-spacing: var(--spn-ui-cta-group-tablet-spacing);
    --spn-ui-cta-group-desktop-padding: var(--spn-ui-cta-group-tablet-padding);
    --spn-ui-cta-group-desktop-bg-color: var(--spn-ui-cta-group-tablet-bg-color);
    --spn-ui-cta-group-desktop-border-radius: var(--spn-ui-cta-group-tablet-border-radius);

    display: grid;
    width: fit-content;
    grid-template-columns: repeat(var(--spn-ui-cta-group-columns), minmax(0, 1fr));
    gap: var(--spn-ui-cta-group-spacing);
    padding: var(--spn-ui-cta-group-padding);
    background-color: var(--spn-ui-cta-group-bg-color);
    border-radius: var(--spn-ui-cta-group-border-radius);
  }

  /* Tablet — 668px+ */
  @media (min-width: 668px) {
    .spn-ui-cta-group {
      grid-template-columns: repeat(var(--spn-ui-cta-group-tablet-columns), minmax(0, 1fr));
      gap: var(--spn-ui-cta-group-tablet-spacing);
      padding: var(--spn-ui-cta-group-tablet-padding);
      background-color: var(--spn-ui-cta-group-tablet-bg-color);
      border-radius: var(--spn-ui-cta-group-tablet-border-radius);
    }
  }

  /* Desktop — 1025px+ */
  @media (min-width: 1025px) {
    .spn-ui-cta-group {
      grid-template-columns: repeat(var(--spn-ui-cta-group-desktop-columns), minmax(0, 1fr));
      gap: var(--spn-ui-cta-group-desktop-spacing);
      padding: var(--spn-ui-cta-group-desktop-padding);
      background-color: var(--spn-ui-cta-group-desktop-bg-color);
      border-radius: var(--spn-ui-cta-group-desktop-border-radius);
    }
  }
</style>
