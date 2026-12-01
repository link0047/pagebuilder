<script lang="ts" module>
  import Link, { type Props as LinkProps } from "#lib/components/wcag-ui/Link.svelte";

  /* ── Types ── */
  type Variant = NonNullable<LinkProps["variant"]>;

  type StateColors = {
    color?: string;
    bgColor?: string;
    borderColor?: string;
  };

  export type CustomColor = {
    base?: StateColors;
    hover?: StateColors;
    focus?: StateColors;
    /** Focus ring color. Pick one that contrasts with the surface behind the CTA. */
    outlineColor?: string;
  };

  type Accent = { accent: string; hover: string; on: string; outline: string };

  type LinkColor = NonNullable<LinkProps["color"]>;
  /** Link's own colors, plus "on-dark" (white) for sections with a dark or image background. */
  export type CtaColor = Exclude<LinkColor, "inherit"> | "on-dark";
  /** Older saved pages used tone. It maps onto color (and, for outline-on-dark, a style). */
  export type Tone = keyof typeof presets;

  type Device = "mobile" | "tablet" | "desktop";
  type PerDevice<T> = Partial<Record<Device, T>>;

  /**
   * One value (applies to every device) or a per-device map. Same fallback chain
   * as the rest of spn-ui: tablet inherits mobile, desktop inherits tablet.
   */
  export type Responsive<T> = T | PerDevice<T>;

  export type Size = "xs" | "sm" | "md" | "lg" | "xl";

  /**
   * Free-form placement: the CTA leaves the normal flow and sits at x / y, as a percentage across and down
   * its container (the Hero or card overlay). 0 is the left / top edge, 100 the right / bottom edge, and the
   * button stays inside at both ends. Each device inherits the one before it, one field at a time.
   */
  export type FreeformBox = {
    x?: number | string;
    y?: number | string;
  };
  export type Freeform = { enabled?: boolean | string } & PerDevice<FreeformBox>;

  /** Nudge from where the CTA is laid out. Any CSS length ("12px", "-2rem", "10%"); a bare number is px. */
  export type Offset = { x?: string | number; y?: string | number };

  type SizeTokens = { height: string; paddingInline: string; fontSize: string };
  type NormalizedSize = Record<Device, SizeTokens>;
  type NormalizedPosition = Record<Device, { x: string; y: string }>;
  type NormalizedFreeform = Record<Device, { x: string; y: string }>;

  export type Props = Omit<LinkProps, "color" | "variant"> & {
    /** One of Link's colors, or "on-dark". Defaults to "primary". */
    color?: CtaColor;
    /** @deprecated Use color. Kept so saved pages still render. */
    tone?: Tone;
    /** Overrides applied on top of the tone, per state. */
    customColor?: CustomColor;
    variant?: Variant;
    /** "sm" | "md" | "lg", or one per device. Omit to keep Link's default size. */
    size?: Responsive<Size>;
    /** x/y offset from the laid-out position, or one per device. */
    position?: Responsive<Offset>;
    /** Absolute placement on a 12 x 12 grid over the container. Off unless enabled is true. */
    freeform?: Freeform;
  };

  /* ── Constants ── */
  /**
   * Preset text/background pairs are chosen to meet WCAG AA (4.5:1 text, 3:1 for
   * borders and focus rings against the surface they are designed for).
   */
  const presets = {
    // White, for dark or image-backed sections
    "on-dark": { accent: "#ffffff", hover: "#e5e6e7", on: "#111112", outline: "#ffffff" },
    // Old tone values. Primary is Link's own primary now.
    primary: { accent: "#2a508f", hover: "#3f619a", on: "#ffffff", outline: "#5077b5" },
    "outline-on-dark": { accent: "#ffffff", hover: "#ffffff", on: "#111112", outline: "#ffffff", variant: "outlined" },
  } satisfies Record<string, Accent & { variant?: Variant }>;

  /** Turns an accent into the three states for each style. Button fills, Outlined draws, Plain only colours the text. */
  function coloursFor(accent: Accent, variant: Variant): CustomColor {
    if (variant === "button") {
      return {
        base: { color: accent.on, bgColor: accent.accent, borderColor: accent.accent },
        hover: { color: accent.on, bgColor: accent.hover, borderColor: accent.hover },
        outlineColor: accent.outline,
      };
    }
    if (variant === "outlined") {
      return {
        base: { color: accent.accent, bgColor: "transparent", borderColor: accent.accent },
        hover: { color: accent.accent, bgColor: "rgba(127, 127, 127, 0.16)", borderColor: accent.accent },
        outlineColor: accent.outline,
      };
    }
    return {
      base: { color: accent.accent },
      hover: { color: accent.hover },
      outlineColor: accent.outline,
    };
  }

  // "md" matches Link's own defaults, so size="md" and no size look identical.
  const sizes = {
    xs: { height: "1.75rem", paddingInline: "0.5rem", fontSize: "0.75rem" },
    sm: { height: "2rem", paddingInline: "0.625rem", fontSize: "0.875rem" },
    md: { height: "2.5rem", paddingInline: "0.75rem", fontSize: "1rem" },
    lg: { height: "3rem", paddingInline: "1.25rem", fontSize: "1.125rem" },
    xl: { height: "3.5rem", paddingInline: "1.5rem", fontSize: "1.25rem" },
  } satisfies Record<Size, SizeTokens>;

  // Centered until the author moves it, so switching Free-form on shows an obvious change
  const FREEFORM_DEFAULT = 50;

  const DEVICES = ["mobile", "tablet", "desktop"] as const;
  const SUFFIX = { mobile: "m", tablet: "t", desktop: "d" } as const;

  /* ── Helpers ── */
  function isPerDevice<T>(value: Responsive<T>): value is PerDevice<T> {
    return typeof value === "object" && value !== null && DEVICES.some((d) => d in value);
  }

  // A plain value is treated as the mobile value, which then cascades up.
  function perDevice<T>(value: Responsive<T> | undefined): PerDevice<T> {
    if (value == null) return {};
    return isPerDevice(value) ? value : { mobile: value as T };
  }

  function cascade<T>(value: PerDevice<T>, base: T): Record<Device, T> {
    const mobile = value.mobile ?? base;
    const tablet = value.tablet ?? mobile;
    const desktop = value.desktop ?? tablet;
    return { mobile, tablet, desktop };
  }

  // Bare numbers are px (same rule as BlockSection); anything with a unit passes through
  function toLength(value: string | number | undefined): string | undefined {
    if (value == null) return undefined;
    const trimmed = String(value).trim();
    if (trimmed === "") return undefined;
    return /^-?\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
  }

  const isSize = (value: unknown): value is Size =>
    typeof value === "string" && Object.hasOwn(sizes, value);

  /**
   * Resolves `size` to tokens for every device, or undefined when unset. An unknown
   * token (CMS data isn't type-checked) counts as unset for that device, so it
   * inherits the previous device's size instead of blanking the button.
   */
  function normalizeSize(size: Responsive<Size> | null | undefined): NormalizedSize | undefined {
    if (size == null) return undefined;
    const by = perDevice(size);
    const resolved = cascade<Size>(
      {
        mobile: isSize(by.mobile) ? by.mobile : undefined,
        tablet: isSize(by.tablet) ? by.tablet : undefined,
        desktop: isSize(by.desktop) ? by.desktop : undefined,
      },
      "md"
    );
    return {
      mobile: sizes[resolved.mobile],
      tablet: sizes[resolved.tablet],
      desktop: sizes[resolved.desktop],
    };
  }

  /**
   * Resolves `position` to an x/y length for every device, or undefined when unset.
   * Each axis cascades on its own, so { tablet: { x: "8px" } } doesn't reset y.
   */
  function normalizePosition(
    position: Responsive<Offset> | null | undefined
  ): NormalizedPosition | undefined {
    if (position == null) return undefined;
    const by = perDevice(position);
    const axis = (key: "x" | "y") =>
      cascade<string>(
        {
          mobile: toLength(by.mobile?.[key]),
          tablet: toLength(by.tablet?.[key]),
          desktop: toLength(by.desktop?.[key]),
        },
        "0px"
      );
    const x = axis("x");
    const y = axis("y");
    return {
      mobile: { x: x.mobile, y: y.mobile },
      tablet: { x: x.tablet, y: y.tablet },
      desktop: { x: x.desktop, y: y.desktop },
    };
  }

  // CMS data isn't type-checked, so a stored string or an out-of-range number is cleaned up here.
  function toPercent(value: unknown): number | undefined {
    if (value === "" || value == null) return undefined;
    const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : undefined;
  }

  const isOn = (value: unknown) => value === true || value === "true";

  /**
   * Resolves `freeform` to a percentage across and down for every device, or undefined unless it is switched
   * on. Each field cascades on its own, so a Tablet x doesn't reset y.
   */
  function normalizeFreeform(freeform: Freeform | null | undefined): NormalizedFreeform | undefined {
    if (!freeform || !isOn(freeform.enabled)) return undefined;
    const field = (key: keyof FreeformBox) =>
      cascade<number>(
        {
          mobile: toPercent(freeform.mobile?.[key]),
          tablet: toPercent(freeform.tablet?.[key]),
          desktop: toPercent(freeform.desktop?.[key]),
        },
        FREEFORM_DEFAULT
      );
    const x = field("x");
    const y = field("y");
    return {
      mobile: { x: `${x.mobile}%`, y: `${y.mobile}%` },
      tablet: { x: `${x.tablet}%`, y: `${y.tablet}%` },
      desktop: { x: `${x.desktop}%`, y: `${y.desktop}%` },
    };
  }
</script>

<script lang="ts">
  let {
    color,
    tone,
    customColor,
    variant,
    size,
    position,
    freeform,
    shape = "pill",
    underline = "none",
    style,
    class: className,
    children,
    ...restProps
  }: Props = $props();

  $inspect("CtaLink mounted", { size, freeform });

  const states = ["base", "hover", "focus"] as const;
  const fields = {
    color: "color",
    bgColor: "bg-color",
    borderColor: "border-color",
  } as const;

  // Layer customColor over the preset, state by state
  function mergeColors(base: CustomColor, overrides?: CustomColor): CustomColor {
    return {
      base: { ...base.base, ...overrides?.base },
      hover: { ...base.hover, ...overrides?.hover },
      focus: { ...base.focus, ...overrides?.focus },
      outlineColor: overrides?.outlineColor ?? base.outlineColor,
    };
  }

  // Build inline CSS custom property overrides for the base Link
  function toStyle(colors: CustomColor): string | undefined {
    const parts = states.flatMap((state) =>
      (Object.keys(fields) as (keyof typeof fields)[]).flatMap((key) => {
        const value = colors[state]?.[key];
        const prefix = state === "base" ? "" : `${state}-`;
        return value ? [`--wcag-ui-link-${prefix}${fields[key]}: ${value}`] : [];
      })
    );

    if (colors.outlineColor) {
      parts.push(`--wcag-ui-link-outline-color: ${colors.outlineColor}`);
    }

    return parts.length ? parts.join("; ") : undefined;
  }

  // Inline styles can't carry media queries, so each device's value goes into its own
  // variable (-m / -t / -d) and the <style> block below picks one per breakpoint.
  const normalizedSize = $derived(normalizeSize(size));
  const normalizedPosition = $derived(normalizePosition(position));

  const normalizedFreeform = $derived(normalizeFreeform(freeform));

  const freeformVars = $derived(
    normalizedFreeform
      ? DEVICES.flatMap((device) => {
          const { x, y } = normalizedFreeform[device];
          const s = SUFFIX[device];
          return [`--spn-ui-cta-link-fx-${s}: ${x}`, `--spn-ui-cta-link-fy-${s}: ${y}`];
        })
      : []
  );

  const sizeVars = $derived(
    normalizedSize
      ? DEVICES.flatMap((device) => {
          const { height, paddingInline, fontSize } = normalizedSize[device];
          const s = SUFFIX[device];
          return [
            `--spn-ui-cta-link-height-${s}: ${height}`,
            `--spn-ui-cta-link-padding-inline-${s}: ${paddingInline}`,
            `--spn-ui-cta-link-font-size-${s}: ${fontSize}`,
          ];
        })
      : []
  );

  const positionVars = $derived(
    normalizedPosition
      ? DEVICES.flatMap((device) => [
          `--spn-ui-cta-link-x-${SUFFIX[device]}: ${normalizedPosition[device].x}`,
          `--spn-ui-cta-link-y-${SUFFIX[device]}: ${normalizedPosition[device].y}`,
        ])
      : []
  );

  // color wins; old data only has tone, which maps onto it
  let resolvedColor = $derived<CtaColor>(
    color ?? (tone === "on-dark" || tone === "outline-on-dark" ? "on-dark" : "primary")
  );
  // The Style setting wins. Old data with no style falls back to what its tone implied.
  let resolvedVariant = $derived<Variant>(
    variant ?? (tone === "outline-on-dark" ? "outlined" : "button")
  );
  // On dark is ours, so it is built here. Every other color is Link's own, which handles all three styles.
  let ownColors = $derived(
    resolvedColor === "on-dark" ? coloursFor(presets["on-dark"], resolvedVariant) : {}
  );
  let colorStyle = $derived(toStyle(mergeColors(ownColors, customColor)));

  // Keep any style the caller passed, with the generated variables layered on top
  let mergedStyle = $derived(
    [style, colorStyle, ...sizeVars, ...positionVars, ...freeformVars].filter(Boolean).join("; ") || undefined
  );

  // A plain string, so it works whether Link joins classes itself or hands them to Svelte's class handling
  let classes = $derived(
    [
      "spn-ui-cta-link",
      normalizedSize && "spn-ui-cta-link--sized",
      normalizedPosition && "spn-ui-cta-link--positioned",
      normalizedFreeform && "spn-ui-cta-link--free",
      typeof className === "string" ? className : "",
    ]
      .filter(Boolean)
      .join(" ")
  );
</script>

<Link
  {...restProps}
  class={classes}
  color={resolvedColor === "on-dark" ? undefined : resolvedColor}
  variant={resolvedVariant}
  {shape}
  {underline}
  style={mergedStyle}
>
  {@render children?.()}
</Link>

<style>
  /* The element is rendered by Link, so these need :global. The doubled class (0,2,0)
     beats Link's own `.wcag-ui-link` variable defaults regardless of stylesheet order. */

  /* --- Mobile (base) --- */
  :global(.wcag-ui-link.spn-ui-cta-link--sized) {
    --wcag-ui-link-height: var(--spn-ui-cta-link-height-m);
    --wcag-ui-link-padding-inline: var(--spn-ui-cta-link-padding-inline-m);
    --wcag-ui-link-font-size: var(--spn-ui-cta-link-font-size-m);
  }

  /* translate rather than top/left: it doesn't affect layout, and it only applies to
     boxed links (button/outlined), not plain inline text links. */
  :global(.wcag-ui-link.spn-ui-cta-link--positioned) {
    translate: var(--spn-ui-cta-link-x-m) var(--spn-ui-cta-link-y-m);
  }

  /* Free-form: x / y are percentages across the container, which is the Hero's content box or the card's
     overlay (both are positioned). The translate pulls the button back by the same share of its own size,
     so 0% sits flush left / top and 100% flush right / bottom. */
  :global(.wcag-ui-link.spn-ui-cta-link--free) {
    position: absolute;
    left: var(--spn-ui-cta-link-fx-m);
    top: var(--spn-ui-cta-link-fy-m);
    translate: calc(-1 * var(--spn-ui-cta-link-fx-m)) calc(-1 * var(--spn-ui-cta-link-fy-m));
    margin: 0;
  }

  /* --- Responsive ---
     668 / 1025 mirror BREAKPOINTS.tablet / .desktop. CSS can't read the JS constant,
     so keep these in sync with #lib/constants/breakpoints.js. */
  @media (min-width: 668px) {
    :global(.wcag-ui-link.spn-ui-cta-link--sized) {
      --wcag-ui-link-height: var(--spn-ui-cta-link-height-t);
      --wcag-ui-link-padding-inline: var(--spn-ui-cta-link-padding-inline-t);
      --wcag-ui-link-font-size: var(--spn-ui-cta-link-font-size-t);
    }

    :global(.wcag-ui-link.spn-ui-cta-link--positioned) {
      translate: var(--spn-ui-cta-link-x-t) var(--spn-ui-cta-link-y-t);
    }

    :global(.wcag-ui-link.spn-ui-cta-link--free) {
      left: var(--spn-ui-cta-link-fx-t);
      top: var(--spn-ui-cta-link-fy-t);
      translate: calc(-1 * var(--spn-ui-cta-link-fx-t)) calc(-1 * var(--spn-ui-cta-link-fy-t));
    }
  }

  @media (min-width: 1025px) {
    :global(.wcag-ui-link.spn-ui-cta-link--sized) {
      --wcag-ui-link-height: var(--spn-ui-cta-link-height-d);
      --wcag-ui-link-padding-inline: var(--spn-ui-cta-link-padding-inline-d);
      --wcag-ui-link-font-size: var(--spn-ui-cta-link-font-size-d);
    }

    :global(.wcag-ui-link.spn-ui-cta-link--positioned) {
      translate: var(--spn-ui-cta-link-x-d) var(--spn-ui-cta-link-y-d);
    }

    :global(.wcag-ui-link.spn-ui-cta-link--free) {
      left: var(--spn-ui-cta-link-fx-d);
      top: var(--spn-ui-cta-link-fy-d);
      translate: calc(-1 * var(--spn-ui-cta-link-fx-d)) calc(-1 * var(--spn-ui-cta-link-fy-d));
    }
  }
</style>
