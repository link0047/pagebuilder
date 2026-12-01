<script lang="ts" module>
  import type { Snippet } from "svelte";
  import { DEVICES, SUFFIX, cascade, cleanDevices, toSize, toWeight, type Responsive } from "./responsive-type";

  export type Alignment = "left" | "center" | "right";

  export type Spacing = { top?: string; right?: string; bottom?: string; left?: string };

  /** One block under the main heading: an optional subheading, then rich text. */
  export type ContentItem = {
    subheading?: string;
    /** Clean HTML from the rich text editor. Cleaned again here, because what is stored is not trusted. */
    text?: string;
  };

  export type Props = {
    /** The preview passes its children as a snippet. This component draws its own content, so it ignores them. */
    children?: Snippet;
    /** The main heading. Leave empty for text with no heading. */
    headingText?: string;
    /** "2" to "6". Stored as text because the panel's select stores text. */
    headingLevel?: string | number;
    /** A px or rem length, or one per device. Omit to follow the heading level. */
    headingSize?: Responsive<string>;
    /** normal | medium | semibold | bold | extrabold, or one per device. Omit to follow the heading level. */
    headingWeight?: Responsive<string>;
    /** The same for the subheadings. Omit to follow their level. */
    subheadingSize?: Responsive<string>;
    subheadingWeight?: Responsive<string>;
    /** The text under the headings: a px or rem length, or one per device. Omit to inherit. */
    textSize?: Responsive<string>;
    /** normal | medium | semibold | bold | extrabold, or one per device. Omit to inherit. */
    textWeight?: Responsive<string>;
    items?: ContentItem[];
    /** Unitless, e.g. "1.2". Applies to the heading and the subheadings. */
    headingLineHeight?: string | number;
    /** Unitless, e.g. "1.5". Applies to the text. */
    textLineHeight?: string | number;
    /** Space under the main heading, in px. */
    headingGap?: string | number;
    /** Space under a subheading, before its text, in px. */
    subheadingGap?: string | number;
    /** Space between content blocks, in px. */
    blockGap?: string | number;
    alignment?: Alignment;
    headingColor?: string;
    textColor?: string;
    backgroundColor?: string;
    layout?: { padding?: Spacing; margin?: Spacing };
    /** data-component-path and the other data-* attributes the editor uses to find this element. */
    [key: `data-${string}`]: unknown;
  };
</script>

<script lang="ts">
  import Heading from "./ResponsiveHeading.svelte";
  import { cleanRichText, richTextIsEmpty } from "#lib/utils/rich-text.ts";

  let {
    headingText = "",
    headingLevel = "2",
    headingSize,
    headingWeight,
    subheadingSize,
    subheadingWeight,
    textSize,
    textWeight,
    headingLineHeight,
    textLineHeight,
    headingGap,
    subheadingGap,
    blockGap,
    items = [],
    alignment = "left",
    headingColor,
    textColor,
    backgroundColor,
    layout,
    // The preview passes its children as a snippet. This section draws its own, so they are left out of the attributes.
    children: _children,
    ...restProps
  }: Props = $props();

  type Tag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

  const level = $derived(Math.min(6, Math.max(1, Number.parseInt(String(headingLevel), 10) || 2)));
  const mainTag = $derived(`h${level}` as Tag);
  // A subheading sits one level under the main heading, so the outline stays in order. Without a main heading it takes that level.
  const subTag = $derived(`h${headingText.trim() ? Math.min(6, level + 1) : level}` as Tag);

  // Drop rows with nothing in them, and clean the text.
  const blocks = $derived(
    (items ?? [])
      .map((item) => ({
        subheading: (item?.subheading ?? "").trim(),
        html: cleanRichText(item?.text ?? ""),
      }))
      .filter((block) => block.subheading || !richTextIsEmpty(block.html))
  );

  function dim(value?: string): string {
    if (value == null || value === "") return "0";
    return /^-?\d+(\.\d+)?$/.test(value) ? `${value}px` : value;
  }
  function spacing(s?: Spacing): string | undefined {
    if (!s || (!s.top && !s.right && !s.bottom && !s.left)) return undefined;
    return `${dim(s.top)} ${dim(s.right)} ${dim(s.bottom)} ${dim(s.left)}`;
  }

  // A number or a numeric string is px. Anything else, such as 1.5rem, is used as written.
  const gap = (value?: string | number): string | undefined => {
    if (value == null || value === "") return undefined;
    return /^\d+(\.\d+)?$/.test(String(value)) ? `${value}px` : String(value);
  };
  const lineHeight = (value?: string | number): string | undefined => (value == null || value === "" ? undefined : String(value));

  // Inline styles can't carry media queries, so each device's value goes into its own variable
  // (-m / -t / -d) and the <style> block below picks one per breakpoint.
  const textVars = $derived.by(() => {
    const sizes = cascade(cleanDevices(textSize), "");
    const weights = cascade(cleanDevices(textWeight), "");
    return DEVICES.flatMap((device) => {
      const k = SUFFIX[device];
      return [
        `--spn-ui-heading-text-size-${k}:${sizes[device] ? toSize(sizes[device], {}) : "inherit"}`,
        `--spn-ui-heading-text-weight-${k}:${weights[device] ? toWeight(weights[device]) : "inherit"}`,
      ];
    });
  });

  const style = $derived(
    [
      ...textVars,
      gap(headingGap) && `--spn-ui-heading-text-heading-gap:${gap(headingGap)}`,
      gap(subheadingGap) && `--spn-ui-heading-text-subheading-gap:${gap(subheadingGap)}`,
      gap(blockGap) && `--spn-ui-heading-text-block-gap:${gap(blockGap)}`,
      lineHeight(headingLineHeight) && `--spn-ui-heading-text-heading-line-height:${lineHeight(headingLineHeight)}`,
      lineHeight(textLineHeight) && `--spn-ui-heading-text-line-height:${lineHeight(textLineHeight)}`,
      backgroundColor && `background-color:${backgroundColor}`,
      textColor && `--spn-ui-heading-text-color:${textColor}`,
      spacing(layout?.padding) && `padding:${spacing(layout?.padding)}`,
      spacing(layout?.margin) && `margin:${spacing(layout?.margin)}`,
    ]
      .filter(Boolean)
      .join(";") || undefined
  );
</script>

<section {...restProps} class="spn-ui-heading-text" style:text-align={alignment} {style}>
  {#if headingText.trim()}
    <Heading class="spn-ui-heading-text__heading" tag={mainTag} size={headingSize} weight={headingWeight} {alignment} color={headingColor}>{headingText}</Heading>
  {/if}
  {#each blocks as block, index (index)}
    <div class="spn-ui-heading-text__block">
      {#if block.subheading}
        <Heading class="spn-ui-heading-text__heading" tag={subTag} size={subheadingSize} weight={subheadingWeight} {alignment} color={headingColor}>{block.subheading}</Heading>
      {/if}
      {#if !richTextIsEmpty(block.html)}
        <div class="spn-ui-heading-text__body">{@html block.html}</div>
      {/if}
    </div>
  {/each}
</section>

<style>
  /* Spacing and line height are variables, so they can be set from the panel or from CSS. */
  .spn-ui-heading-text {
    --spn-ui-heading-text-heading-gap: 1rem;
    --spn-ui-heading-text-subheading-gap: 0.5rem;
    --spn-ui-heading-text-block-gap: 1rem;
    --spn-ui-heading-text-heading-line-height: 1.2;
    --spn-ui-heading-text-line-height: 1.5;
    display: flex;
    flex-direction: column;
    gap: 0;
    box-sizing: border-box;
  }
  /* The headings are drawn by Heading, so this needs :global. The doubled class beats Heading's own line-height. */
  .spn-ui-heading-text :global(.wcag-ui-heading.spn-ui-heading-text__heading) {
    line-height: var(--spn-ui-heading-text-heading-line-height);
  }
  /* Spacing comes only from the variables, never from the browser's heading margins. */
  .spn-ui-heading-text :global(.wcag-ui-heading.spn-ui-heading-text__heading) {
    margin-block: 0;
  }
  .spn-ui-heading-text > :global(.wcag-ui-heading.spn-ui-heading-text__heading) {
    margin-block-end: var(--spn-ui-heading-text-heading-gap);
  }
  .spn-ui-heading-text__block {
    display: flex;
    flex-direction: column;
    gap: var(--spn-ui-heading-text-subheading-gap);
  }
  .spn-ui-heading-text__block + .spn-ui-heading-text__block {
    margin-block-start: var(--spn-ui-heading-text-block-gap);
  }
  .spn-ui-heading-text__body {
    color: var(--spn-ui-heading-text-color, inherit);
    line-height: var(--spn-ui-heading-text-line-height);
    font-size: var(--spn-ui-heading-text-size-m);
    font-weight: var(--spn-ui-heading-text-weight-m);
  }
  /* 668 / 1025 mirror BREAKPOINTS.tablet / .desktop. Keep in sync with #lib/constants/breakpoints.js. */
  @media (min-width: 668px) {
    .spn-ui-heading-text__body {
      font-size: var(--spn-ui-heading-text-size-t);
      font-weight: var(--spn-ui-heading-text-weight-t);
    }
  }
  @media (min-width: 1025px) {
    .spn-ui-heading-text__body {
      font-size: var(--spn-ui-heading-text-size-d);
      font-weight: var(--spn-ui-heading-text-weight-d);
    }
  }
  .spn-ui-heading-text__body :global(p) {
    margin: 0 0 0.75em;
  }
  .spn-ui-heading-text__body :global(p:last-child),
  .spn-ui-heading-text__body :global(ul:last-child),
  .spn-ui-heading-text__body :global(ol:last-child) {
    margin-bottom: 0;
  }
  .spn-ui-heading-text__body :global(ul),
  .spn-ui-heading-text__body :global(ol) {
    margin: 0 0 0.75em;
    padding-inline-start: 1.5em;
    /* Keep the markers inside the text block when it is centred or right-aligned. */
    text-align: start;
  }
  .spn-ui-heading-text__body :global(a) {
    color: inherit;
    text-decoration: underline;
  }
</style>
