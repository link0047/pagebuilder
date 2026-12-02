<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import Image from "#lib/components/wcag-ui/Image.svelte";
  import Chip, { type Props as ChipProps } from "#lib/components/wcag-ui/Chip.svelte";
  import { BREAKPOINTS } from "#lib/constants/breakpoints.js";

  type BadgePosition = "top-left" | "top-right" | "bottom-left" | "bottom-right";

  type CustomColor = {
    color?: string;
    bgColor?: string;
    borderColor?: string;
  }

  type BadgeConfig = {
    text: string;
    position?: BadgePosition;
    gap?: string;
    size?: ChipProps["size"];
    shape?: ChipProps["shape"];
    color?: ChipProps["color"];
    variant?: ChipProps["variant"];
    customColor?: CustomColor;
  }

  type Variant = "outlined" | "filled" | "elevated";
  type Shape = "squared" | "rounded" | "curved";

  /** Card corners and the corners of its image, which sits inside the padding. "rounded" is the look before shapes. */
  const SHAPE_RADIUS: Record<Shape, { card: string; media: string }> = {
    squared: { card: ".25rem", media: ".125rem" },
    rounded: { card: ".5rem", media: ".25rem" },
    curved: { card: "1rem", media: ".5rem" },
  };

  /** Shadow for each elevation level, used by the elevated variant. */
  const SHADOWS: Record<string, string> = {
    "1": "0 1px 2px rgb(0 0 0 / .12), 0 1px 3px rgb(0 0 0 / .1)",
    "2": "0 2px 4px rgb(0 0 0 / .12), 0 2px 6px rgb(0 0 0 / .1)",
    "3": "0 4px 8px rgb(0 0 0 / .12), 0 3px 10px rgb(0 0 0 / .1)",
    "4": "0 6px 12px rgb(0 0 0 / .14), 0 4px 16px rgb(0 0 0 / .1)",
    "5": "0 10px 20px rgb(0 0 0 / .16), 0 6px 24px rgb(0 0 0 / .1)",
  };

  export type Props = HTMLAttributes<HTMLDivElement> & {
    variant?: Variant;
    shape?: Shape;
    /** "1" to "5". Only the elevated variant has a shadow. */
    elevation?: string;
    href?: string;
    src?: { desktop?: string; tablet?: string; mobile?: string };
    name: string;
    // The editor stores what was typed, so these can be text like "19.99" as well as numbers.
    price: { original: number | string; sale?: number | string | null };
    badge?: BadgeConfig;
  }

  let {
    variant = "outlined",
    shape = "rounded",
    elevation = "1",
    href = "",
    src = { desktop: "", tablet: "", mobile: "" },
    name,
    price = { original: 0, sale: null },
    badge,
    class: className,
    ...restProps
  }: Props = $props();

  const resolvedSrc = $derived.by(() => {
    // || and not ??, so a cleared field (an empty string) falls back to the smaller size like an unset one.
    const mobile = src.mobile || "";
    const tablet = src.tablet || mobile;
    const desktop = src.desktop || tablet;
    return { desktop, tablet, mobile };
  });

  let tag = $derived(href ? "a" : "div");

  // A value the editor doesn't offer falls back to the look before these options
  const radius = $derived(SHAPE_RADIUS[shape] ?? SHAPE_RADIUS.rounded);
  const shadow = $derived(variant === "elevated" ? (SHADOWS[elevation] ?? SHADOWS["1"]) : undefined);

  // A price is a number, or nothing. An empty field is nothing: Number("") is 0, which would read as a real price.
  function toPrice(value: unknown): number | null {
    if (value === null || value === undefined || String(value).trim() === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  const original = $derived(toPrice(price.original) ?? 0);
  const sale = $derived(toPrice(price.sale));
  // On sale only with a real sale price that is lower than the original. A sale price that is empty, zero or not
  // lower would otherwise show a struck-through price that makes no sense.
  const onSale = $derived(sale !== null && sale > 0 && sale < original);
  const current = $derived(onSale && sale !== null ? sale : original);

  // Whole cents, so $19.995 can't show as "$19" and ".00". 24 shows as 24 and 24.5 as 24.50.
  const cents = $derived(Math.round(current * 100));
  const dollars = $derived(Math.floor(cents / 100));
  const centsText = $derived(String(cents % 100).padStart(2, "0"));
  const money = (amount: number) => (Number.isInteger(amount) ? String(amount) : amount.toFixed(2));

  // Chip reads its colors from --wcag-ui-chip-* variables. Setting them on the chip itself
  // (not the wrapper) is what lets them beat the chip's own color classes.
  // borderColor only shows on the outlined variant; the filled chip has a transparent border.
  const badgeStyle = $derived.by(() => {
    const c = badge?.customColor;
    if (!c) return undefined;
    return [
      c.color && `--wcag-ui-chip-color: ${c.color}`,
      c.color && `--wcag-ui-chip-outlined-color: ${c.color}`,
      c.bgColor && `--wcag-ui-chip-bg-color: ${c.bgColor}`,
      c.borderColor && `--wcag-ui-chip-outlined-border-color: ${c.borderColor}`,
    ].filter(Boolean).join("; ") || undefined;
  });
</script>

<div
  {...restProps}
  class={["spn-ui-product-card", variant === "filled" && "spn-ui-product-card--filled", variant === "elevated" && "spn-ui-product-card--elevated", className]}
  style:--spn-ui-product-card-radius={radius.card}
  style:--spn-ui-product-card-media-radius={radius.media}
  style:--spn-ui-product-card-shadow={shadow}
>
  <svelte:element
    this={tag}
    class="spn-ui-product-card__content"
    class:spn-ui-product-card__link={tag === "a"}
    {...(tag === "a" ? { href } : {})}
  >
    <div class="spn-ui-product-card__media-container">
      <picture class="spn-ui-product-card__media">
        <source media="(min-width: {BREAKPOINTS.desktop}px)" srcset={resolvedSrc.desktop} />
        <source media="(min-width: {BREAKPOINTS.tablet}px)" srcset={resolvedSrc.tablet} />
        <Image width={300} height={300} src={resolvedSrc.mobile} alt="" />
      </picture>
      {#if badge?.text?.trim()}
        <div
          class="spn-ui-product-card__badge"
          data-position={badge.position ?? "top-left"}
          style:--spn-ui-product-card-badge-inset-gap={badge.gap ?? ".25rem"}
        >
          <Chip color={badge.color} size={badge.size} shape={badge.shape} variant={badge.variant} style={badgeStyle}>
            {badge.text}
          </Chip>
        </div>
      {/if}
    </div>
    <div class="spn-ui-product-card__description">
      <div class="spn-ui-product-card__price">
        <span class="spn-ui-product-card__price-current" aria-hidden="true">
          <span class="spn-ui-product-card__price-symbol">$</span>
          <span class="spn-ui-product-card__price-dollars">{dollars}</span>
          <span class="spn-ui-product-card__price-cents">{centsText}</span>
        </span>
        {#if onSale}
          <s class="spn-ui-product-card__price-original">
            ${money(original)}
          </s>
        {/if}
        <span class="spn-ui-product-card__sr-only">
          {onSale ? `Sale price $${money(current)}, was $${money(original)}` : `$${money(current)}`}
        </span>
      </div>
      <span class="spn-ui-product-card__name">{name}</span>
    </div>
  </svelte:element>
  <div class="spn-ui-product-card__action"></div>
</div>

<style>
  .spn-ui-product-card__sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }

  .spn-ui-product-card {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    gap: 1rem;
    background-color: #fff;
    padding-block: .5rem;
    padding-inline: .5rem;
    border-radius: var(--spn-ui-product-card-radius, .5rem);
    border: 1px solid #eeeeec;
    transition: border-color .15s ease;
  }

  /* Filled and elevated have no outline, so the card sits on its fill or its shadow */
  .spn-ui-product-card--filled {
    background-color: #f5f5f4;
  }

  .spn-ui-product-card--filled,
  .spn-ui-product-card--elevated,
  .spn-ui-product-card--filled:hover,
  .spn-ui-product-card--elevated:hover {
    border-color: transparent;
  }

  .spn-ui-product-card--elevated {
    box-shadow: var(--spn-ui-product-card-shadow);
  }

  .spn-ui-product-card:hover {
    border-color: #e1e1e1;
  }

  .spn-ui-product-card__content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    outline-offset: 6px;
    outline: 2px dashed transparent;
    border-radius: .25rem;
  }

  .spn-ui-product-card__link:is(:visited, :link) {
    color: #212121;
    text-decoration: none;
  }

  .spn-ui-product-card__link:focus-visible {
    outline-color: #212121;
  }

  .spn-ui-product-card__link:hover .spn-ui-product-card__name {
    text-decoration: underline;
  }

  .spn-ui-product-card__media-container {
    position: relative;
  }

  .spn-ui-product-card__badge {
    --spn-ui-product-card-badge-inset-gap: .25rem;
    --spn-ui-product-card-badge-inset: var(--spn-ui-product-card-badge-inset-gap) auto auto var(--spn-ui-product-card-badge-inset-gap);
    position: absolute;
    inset: var(--spn-ui-product-card-badge-inset);
  }

  [data-position="top-right"].spn-ui-product-card__badge {
    --spn-ui-product-card-badge-inset: var(--spn-ui-product-card-badge-inset-gap) var(--spn-ui-product-card-badge-inset-gap) auto auto;
  }

  [data-position="bottom-left"].spn-ui-product-card__badge {
    --spn-ui-product-card-badge-inset: auto auto var(--spn-ui-product-card-badge-inset-gap) var(--spn-ui-product-card-badge-inset-gap);
  }

  [data-position="bottom-right"].spn-ui-product-card__badge {
    --spn-ui-product-card-badge-inset: auto var(--spn-ui-product-card-badge-inset-gap) var(--spn-ui-product-card-badge-inset-gap) auto;
  }

  .spn-ui-product-card__media {
    overflow: hidden;
    border-radius: var(--spn-ui-product-card-media-radius, .25rem);
    width: 100%;
    aspect-ratio: 1 / 1;
  }

  .spn-ui-product-card__description {
    display: flex;
    flex-direction: column;
    gap: .25rem;
  }

  .spn-ui-product-card__name {
    font-size: 0.875rem;
    line-height: 1.4;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    min-height: 2.4em;
  }

  .spn-ui-product-card__name:empty {
    display: none;
  }

  .spn-ui-product-card__price {
    display: flex;
    flex-direction: row;
    gap: .5rem;
  }

  .spn-ui-product-card__price-current {
    display: flex;
    flex-direction: row;
    gap: 0;
  }

  .spn-ui-product-card__price-symbol,
  .spn-ui-product-card__price-cents {
    font-size: .75rem;
    line-height: 1;
    align-self: start;
    margin-block-start: .125rem;
  }

  .spn-ui-product-card__price-dollars {
    line-height: 1;
    font-size: 1.5rem;
    font-weight: 500;
    align-self: start;
  }

  .spn-ui-product-card__price-original {
    font-size: .75rem;
    font-weight: 500;
    color: #515357;
    text-decoration: line-through;
    align-self: end;
  }

  .spn-ui-product-card__action {
    width: 100%;
    align-self: end;
    justify-self: end;
  }

  .spn-ui-product-card__action:empty {
    display: none;
  }
</style>
