<script lang="ts" module>
  import type { Snippet } from "svelte";
  import { FREEFORM_CLASS, freeformVars, isFreeform, type Freeform } from "./freeform";
  import { cleanRichText, richTextIsEmpty } from "#lib/utils/rich-text.ts";
  import { DEVICES, SUFFIX, cascade, cleanDevices, toSize, type Responsive } from "./responsive-type";
  import type { TextWrap } from "#lib/components/wcag-ui/P.svelte";
  import Link from "#lib/components/wcag-ui/Link.svelte";

  export type Props = {
    /** The preview passes its children as a snippet. This component draws its own content, so it ignores them. */
    children?: Snippet;
    /** Clean HTML from the rich text editor. Cleaned again here, because what is stored is not trusted. */
    text?: string;
    /** Free-form placement over the container, per device. Off unless enabled is true. */
    freeform?: Freeform;
    /** A px or rem length, or one per device. */
    size?: Responsive<string>;
    /** Unitless, e.g. "1.5", or one per device. */
    lineHeight?: Responsive<string | number>;
    color?: Responsive<string>;
    /** A max width per device: a length such as 40ch, 480px or 60%. Unset means the full width. */
    width?: Responsive<string>;
    /** Makes the whole paragraph a link. Links inside the text are then shown as plain text, because a link cannot sit inside a link. */
    link?: { href?: string; external?: boolean };
    /** How lines break. Defaults to wrap. */
    textWrap?: TextWrap;
    style?: string;
    class?: string;
    /** data-component-path and the other data-* attributes the editor uses to find this element. */
    [key: `data-${string}`]: unknown;
  };

  const NAMED_SIZES = { sm: "0.875rem", md: "1rem", lg: "1.125rem" };
</script>

<script lang="ts">
  let { text = "", freeform, size, lineHeight, color, width, textWrap = "wrap", link, style, class: className, children: _children, ...restProps }: Props = $props();

  const href = $derived(link?.href?.trim() || undefined);
  const cleaned = $derived(cleanRichText(text ?? ""));
  // The cleaned HTML has only plain <a href> tags, so dropping the tags leaves their text.
  const html = $derived(href ? cleaned.replace(/<\/?a(?:\s[^>]*)?>/gi, "") : cleaned);

  // Inline styles can't carry media queries, so each device's value goes into its own variable
  // (-m / -t / -d) and the <style> block below picks one per breakpoint.
  const vars = $derived.by(() => {
    const sizes = cascade(cleanDevices(size), "inherit");
    const lines = cascade(cleanDevices(lineHeight), "1.5");
    const colors = cascade(cleanDevices(color), "inherit");
    const widths = cascade(cleanDevices(width), "none");
    return DEVICES.flatMap((device) => {
      const s = SUFFIX[device];
      return [
        `--spn-ui-paragraph-size-${s}: ${sizes[device] === "inherit" ? "inherit" : toSize(sizes[device], NAMED_SIZES)}`,
        `--spn-ui-paragraph-line-height-${s}: ${lines[device]}`,
        `--spn-ui-paragraph-color-${s}: ${colors[device]}`,
        `--spn-ui-paragraph-width-${s}: ${widths[device] === "none" ? "none" : toSize(widths[device], {})}`,
      ];
    });
  });

  const mergedStyle = $derived([style, `--spn-ui-paragraph-text-wrap: ${textWrap}`, ...vars, ...freeformVars(freeform)].filter(Boolean).join("; ") || undefined);
  const classes = $derived(["spn-ui-paragraph", richTextIsEmpty(html) && "spn-ui-paragraph--empty", isFreeform(freeform) && FREEFORM_CLASS, className].filter(Boolean).join(" "));
</script>

<!-- Always rendered, even when empty, so the editor can still find and select it. -->
<div {...restProps} class={classes} style={mergedStyle}>
  {#if !richTextIsEmpty(html)}
    {#if href}
      <Link {href} external={link?.external} color="inherit">{@html html}</Link>
    {:else}
      {@html html}
    {/if}
  {/if}
</div>

<style>
  /* --- Mobile (base) --- */
  /* The class is doubled so a container rule such as ".content > *" cannot override the width. */
  .spn-ui-paragraph.spn-ui-paragraph {
    /* Fills its container up to the max width, and breaks long words, so text never runs past it. */
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    overflow-wrap: anywhere;
    font-size: var(--spn-ui-paragraph-size-m);
    line-height: var(--spn-ui-paragraph-line-height-m);
    color: var(--spn-ui-paragraph-color-m);
    max-width: var(--spn-ui-paragraph-width-m);
    text-wrap: var(--spn-ui-paragraph-text-wrap, wrap);

    /* What free-form placement reads for its width and max width (see freeform.css). Passing them as variables,
       not as competing rules, means the result no longer depends on which stylesheet comes last. */
    --spn-ui-freeform-width: 100%;
    --spn-ui-freeform-max-width: var(--spn-ui-paragraph-width-m);
  }

  /* 668 / 1025 mirror BREAKPOINTS.tablet / .desktop. CSS can't read the JS constant, so keep these in sync with #lib/constants/breakpoints.js. */
  @media (min-width: 668px) {
    .spn-ui-paragraph.spn-ui-paragraph {
      font-size: var(--spn-ui-paragraph-size-t);
      line-height: var(--spn-ui-paragraph-line-height-t);
      color: var(--spn-ui-paragraph-color-t);
      max-width: var(--spn-ui-paragraph-width-t);
      --spn-ui-freeform-max-width: var(--spn-ui-paragraph-width-t);
    }
  }

  @media (min-width: 1025px) {
    .spn-ui-paragraph.spn-ui-paragraph {
      font-size: var(--spn-ui-paragraph-size-d);
      line-height: var(--spn-ui-paragraph-line-height-d);
      color: var(--spn-ui-paragraph-color-d);
      max-width: var(--spn-ui-paragraph-width-d);
      --spn-ui-freeform-max-width: var(--spn-ui-paragraph-width-d);
    }
  }

  /* An empty paragraph keeps a line of height so it can be seen and selected in the editor. */
  .spn-ui-paragraph--empty {
    min-height: 1.5em;
  }

  /* The cleaned HTML is p, strong, em, a, ul, ol, li and br. */
  .spn-ui-paragraph :global(p) {
    margin: 0 0 0.5em;
  }
  .spn-ui-paragraph :global(ul),
  .spn-ui-paragraph :global(ol) {
    margin: 0 0 0.5em;
    padding-inline-start: 1.5em;
    text-align: start;
  }
  .spn-ui-paragraph :global(:last-child) {
    margin-bottom: 0;
  }
  .spn-ui-paragraph :global(a) {
    color: inherit;
    text-decoration: underline;
  }
</style>
