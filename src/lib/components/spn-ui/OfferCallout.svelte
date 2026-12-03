<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";
  import { FREEFORM_CLASS, freeformVars, isFreeform, type Freeform } from "./freeform";

  /* ── Types ── */
  export type Size = "sm" | "md" | "lg";
  export type Alignment = "left" | "center" | "right";
  export type CalloutValue = `${number}%` | `${number}% off` | `$${number}` | `$${number}.${number}` | "free" | string;

  /**
   * Mobile is the base. Tablet inherits mobile and desktop inherits tablet, so only the
   * tiers that change need to be set. A bare `Size` applies to every tier.
   */
  export type ResponsiveSize = {
    mobile?: Size;
    tablet?: Size;
    desktop?: Size;
  };

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children" | "color" | "prefix"> & {
    heading?: string;
    prefix?: string;
    value: CalloutValue;
    legalText?: string;
    /** Optional override. The component already reads the offer out, so this is rarely needed. */
    ariaLabel?: string;
    /** Defaults to `--spn-ui-offer-callout-color`. */
    color?: string;
    size?: Size | ResponsiveSize;
    /**
     * Where the lines sit relative to each other: the text above, the offer and the fine print. Left, center
     * and right are each applied as chosen, so left holds even inside a centered container. Unset adds
     * nothing and the callout follows its container, which is how every callout saved before this looks.
     */
    alignment?: Alignment;
    /** Free-form placement over the container, per device. Off unless enabled is true. */
    freeform?: Freeform;
  };

  type CalloutType = "text" | "free" | "percent" | "money" | "money-cents";
  type Device = "mobile" | "tablet" | "desktop";

  type ParsedCalloutValue = {
    type: CalloutType;
    value: string;
    cents?: string;
    symbol?: string;
    suffix?: string;
  };

  /* ── Constants ── */
  const SIZES: readonly Size[] = ["sm", "md", "lg"];
  const DEFAULT_SIZE: Size = "md";

  // The column is as wide as its widest line, so this lines the others up inside it
  const ITEMS: Record<Alignment, string> = { left: "flex-start", center: "center", right: "flex-end" };

  /* ── Helpers ── */
  const isSize = (value: unknown): value is Size =>
    typeof value === "string" && (SIZES as readonly string[]).includes(value);

  // Unknown or missing values count as unset, so they inherit instead of breaking the layout
  function resolveSizes(size: Size | ResponsiveSize | null | undefined): Record<Device, Size> {
    const config: ResponsiveSize = typeof size === "string" ? { mobile: size } : (size ?? {});
    const mobile = isSize(config.mobile) ? config.mobile : DEFAULT_SIZE;
    const tablet = isSize(config.tablet) ? config.tablet : mobile;
    const desktop = isSize(config.desktop) ? config.desktop : tablet;
    return { mobile, tablet, desktop };
  }

  // What a screen reader says: the parts in reading order, as written. The styled layout splits an amount
  // into pieces ("$", "15", "99") that would be read out in bits, so it is hidden from assistive tech
  // and this sentence is read in its place.
  function spokenOffer(parts: { heading?: string; prefix?: string; value?: string; legalText?: string }): string {
    return [parts.heading, parts.prefix, parts.value, parts.legalText]
      .map((part) => part?.trim())
      .filter(Boolean)
      .join(" ");
  }

  // Resolved at the element, so overriding a --spn-ui-offer-callout-size-* token still applies
  const sizeToken = (size: Size) => `var(--spn-ui-offer-callout-size-${size})`;

  function parseCalloutValue(val: CalloutValue): ParsedCalloutValue {
    const trimmed = val?.trim();
    if (!trimmed) return { type: "text", value: "" };
    if (trimmed.toLowerCase() === "free") return { type: "free", value: "Free" };

    const percentOffMatch = trimmed.match(/^(\d+)%\s*off$/i);
    if (percentOffMatch) return { type: "percent", value: percentOffMatch[1], symbol: "%", suffix: "off" };

    const percentMatch = trimmed.match(/^(\d+)%$/i);
    if (percentMatch) return { type: "percent", value: percentMatch[1], symbol: "%" };

    // $15.99, $1,299.00 and $10 off. A trailing "off" shows as small text after the amount.
    const dollarCentsMatch = trimmed.match(/^\$(\d{1,3}(?:,\d{3})*)\.(\d{2})(?:\s*(off))?$/i);
    if (dollarCentsMatch) {
      return {
        type: "money-cents",
        value: dollarCentsMatch[1],
        cents: dollarCentsMatch[2],
        symbol: "$",
        suffix: dollarCentsMatch[3] ? "off" : undefined,
      };
    }

    const dollarMatch = trimmed.match(/^\$(\d{1,3}(?:,\d{3})*|\d+)(?:\s*(off))?$/i);
    if (dollarMatch) {
      return { type: "money", value: dollarMatch[1], symbol: "$", suffix: dollarMatch[2] ? "off" : undefined };
    }

    return { type: "text", value: trimmed };
  }
</script>

<script lang="ts">
  let {
    heading,
    prefix,
    value,
    legalText,
    ariaLabel,
    color,
    size = DEFAULT_SIZE,
    alignment,
    freeform,
    style,
    class: className,
    ...restProps
  }: Props = $props();

  const parsed = $derived(parseCalloutValue(value));
  const sizes = $derived(resolveSizes(size));
  // An unset or unknown value adds nothing
  const aligned = $derived(alignment === "left" || alignment === "center" || alignment === "right" ? alignment : undefined);
  const placement = $derived(freeformVars(freeform).join("; "));
  const spoken = $derived(ariaLabel?.trim() || spokenOffer({ heading, prefix, value, legalText }));
</script>

<!--
  Inline styles can't carry media queries, so each device's size goes into its own
  variable (-m / -t / -d) and the <style> block below picks one per breakpoint.
-->
<div
  class={["spn-ui-offer-callout", isFreeform(freeform) && FREEFORM_CLASS, className]}
  style:--spn-ui-offer-callout-color={color}
  style:--spn-ui-offer-callout-display-size-m={sizeToken(sizes.mobile)}
  style:--spn-ui-offer-callout-display-size-t={sizeToken(sizes.tablet)}
  style:--spn-ui-offer-callout-display-size-d={sizeToken(sizes.desktop)}
  style:text-align={aligned}
  style:align-items={aligned && ITEMS[aligned]}
  style={[style, placement].filter(Boolean).join("; ") || undefined}
  {...restProps}
>
  <!-- The offer as one sentence for assistive tech. The styled layout below is hidden from it. -->
  {#if spoken}
    <span class="spn-ui-offer-callout__spoken">{spoken}</span>
  {/if}

  {#if heading}
    <div class="spn-ui-offer-callout__heading" aria-hidden="true">{heading}</div>
  {/if}

  <div class="spn-ui-offer-callout__display" aria-hidden="true">
    {#if prefix}
      <span class="spn-ui-offer-callout__prefix">{prefix}</span>
    {/if}

    {#if parsed.type === "money" || parsed.type === "money-cents"}
      <span class="spn-ui-offer-callout__symbol">{parsed.symbol}</span>
      <span class="spn-ui-offer-callout__value">{parsed.value}</span>
      {#if parsed.cents}
        <span class="spn-ui-offer-callout__cents">{parsed.cents}</span>
      {/if}
      {#if parsed.suffix}
        <span class="spn-ui-offer-callout__suffix spn-ui-offer-callout__suffix--after">{parsed.suffix}</span>
      {/if}
    {:else if parsed.type === "percent"}
      <span class="spn-ui-offer-callout__value">{parsed.value}</span>
      <div class="spn-ui-offer-callout__suffix-stack">
        <span class="spn-ui-offer-callout__symbol">{parsed.symbol}</span>
        {#if parsed.suffix}
          <span class="spn-ui-offer-callout__suffix">{parsed.suffix}</span>
        {/if}
      </div>
    {:else}
      <span
        class={[
          "spn-ui-offer-callout__value",
          parsed.type === "free" && "spn-ui-offer-callout__value--free",
        ]}
      >
        {parsed.value}
      </span>
    {/if}
  </div>

  {#if legalText}
    <div class="spn-ui-offer-callout__legal" aria-hidden="true">{legalText}</div>
  {/if}
</div>

<style>
  /* ── Variables ── */
  :root {
    /* Display size each `size` value maps to */
    --spn-ui-offer-callout-size-sm: 2.5rem;
    --spn-ui-offer-callout-size-md: 4rem;
    --spn-ui-offer-callout-size-lg: 6rem;

    /* Base dimensions */
    --spn-ui-offer-callout-gap: 0.1rem;

    /* Typography */
    --spn-ui-offer-callout-color: #212121;
    --spn-ui-offer-callout-heading-scale: 0.28;
    --spn-ui-offer-callout-secondary-scale: 0.4;
    --spn-ui-offer-callout-free-scale: 0.75;
    --spn-ui-offer-callout-legal-scale: 0.18;
    --spn-ui-offer-callout-legal-max-width: 25ch;
  }

  /* ── Base ── */
  .spn-ui-offer-callout {
    /* Mobile is the base; the Layouts section reassigns this per breakpoint */
    --spn-ui-offer-callout-display-size: var(--spn-ui-offer-callout-display-size-m);

    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--spn-ui-offer-callout-gap);
    width: fit-content;
    color: var(--spn-ui-offer-callout-color);
    font-family: inherit;
    line-height: 1;
  }

  /* ── Elements ── */
  /* Visually hidden, still read by screen readers */
  .spn-ui-offer-callout__spoken {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  .spn-ui-offer-callout__heading {
    /* Scales slightly with the main size */
    font-size: calc(var(--spn-ui-offer-callout-display-size) * var(--spn-ui-offer-callout-heading-scale));
    font-weight: 700;
    margin-bottom: 0.1em;
  }

  .spn-ui-offer-callout__display {
    display: flex;
    align-items: flex-start;
    line-height: 0.85;
  }

  .spn-ui-offer-callout__value {
    font-size: var(--spn-ui-offer-callout-display-size);
    font-weight: 700;
    letter-spacing: -0.04em;
  }

  .spn-ui-offer-callout__prefix {
    font-size: calc(var(--spn-ui-offer-callout-display-size) * var(--spn-ui-offer-callout-secondary-scale) * 0.7);
    margin-right: 0.2em;
    margin-top: 0.15em;
    font-weight: 700;
  }

  .spn-ui-offer-callout__symbol,
  .spn-ui-offer-callout__cents {
    font-size: calc(var(--spn-ui-offer-callout-display-size) * var(--spn-ui-offer-callout-secondary-scale));
    font-weight: 700;
    margin-top: 0.1em;
  }

  .spn-ui-offer-callout__suffix-stack {
    display: flex;
    flex-direction: column;
    margin-left: 0.1em;
    margin-top: 0.15em;
  }

  .spn-ui-offer-callout__suffix {
    font-size: calc(var(--spn-ui-offer-callout-display-size) * var(--spn-ui-offer-callout-secondary-scale) * 0.8);
    font-weight: 700;
    text-transform: lowercase;
    line-height: 1;
  }

  /* "off" after a dollar amount, level with the top of the amount like the percent stack */
  .spn-ui-offer-callout__suffix--after {
    margin-left: 0.15em;
    margin-top: 0.15em;
  }

  .spn-ui-offer-callout__legal {
    font-size: calc(var(--spn-ui-offer-callout-display-size) * var(--spn-ui-offer-callout-legal-scale));
    line-height: 1.2;
    margin-top: 0.3em;
    font-weight: 400;
    max-width: var(--spn-ui-offer-callout-legal-max-width);
  }

  /* ── Variants ── */
  /* 'Free' text is scaled down to keep it from getting too massive */
  .spn-ui-offer-callout__value--free {
    font-size: calc(var(--spn-ui-offer-callout-display-size) * var(--spn-ui-offer-callout-free-scale));
  }

  /* ── Layouts ── */
  /* 668 / 1025 mirror BREAKPOINTS.tablet / .desktop, as in HeroBanner. CSS can't read the JS
     constant, so keep these in sync with #lib/constants/breakpoints.js. */
  @media (min-width: 668px) {
    .spn-ui-offer-callout {
      --spn-ui-offer-callout-display-size: var(--spn-ui-offer-callout-display-size-t);
    }
  }

  @media (min-width: 1025px) {
    .spn-ui-offer-callout {
      --spn-ui-offer-callout-display-size: var(--spn-ui-offer-callout-display-size-d);
    }
  }
</style>
