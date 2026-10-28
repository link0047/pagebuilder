<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes } from "svelte/elements";

  type Variant = "default" | "outlined" | "button";
  type Underline = "always" | "hover" | "none";
  type Color =
    | "inherit"
    | "primary"
    | "secondary"
    | "success"
    | "danger"
    | "warning"
    | "info"
    | "default"
    | "neutral";
  type Shape = "default" | "pill";

  type StateColors = {
    color?: string;
    bgColor?: string;
    borderColor?: string;
  };

  type CustomColor = {
    base?: StateColors;
    hover?: StateColors;
    focus?: StateColors;
  };

  export type Props = Omit<HTMLAnchorAttributes, "href" | "color"> & {
    href: string;
    external?: boolean;
    /** Screen-reader text appended to external links. */
    externalLabel?: string;
    underline?: Underline;
    variant?: Variant;
    color?: Color;
    shape?: Shape;
    customColor?: CustomColor;
    children?: Snippet;
  };

  let {
    href,
    external = false,
    externalLabel = " (opens in new tab)",
    underline = "always",
    variant = "default",
    color = "inherit",
    shape = "default",
    customColor,
    children,
    class: className,
    ...restProps
  }: Props = $props();

  const states = ["base", "hover", "focus"] as const;
  const fields = {
    color: "color",
    bgColor: "bg-color",
    borderColor: "border-color",
  } as const;

  // Build inline CSS custom property overrides from customColor
  function toStyle(colors?: CustomColor): string | undefined {
    if (!colors) return undefined;

    const parts = states.flatMap((state) =>
      (Object.keys(fields) as (keyof typeof fields)[]).flatMap((key) => {
        const value = colors[state]?.[key];
        const prefix = state === "base" ? "" : `${state}-`;
        return value ? [`--wcag-ui-link-${prefix}${fields[key]}: ${value}`] : [];
      })
    );

    return parts.length ? parts.join("; ") : undefined;
  }

  let customStyle = $derived(toStyle(customColor));
</script>

<a
  {...restProps}
  {href}
  target={external ? "_blank" : undefined}
  rel={external ? "noopener noreferrer" : undefined}
  class={[
    "wcag-ui-link",
    `wcag-ui-link--underline-${underline}`,
    variant !== "default" && `wcag-ui-link--${variant}`,
    color !== "inherit" && `wcag-ui-link--color-${color}`,
    shape === "pill" && "wcag-ui-link--shape-pill",
    className,
  ]}
  style={customStyle}
>
  {@render children?.()}
  {#if external}
    <span class="wcag-ui-link__sr-only">{externalLabel}</span>
  {/if}
</a>

<style>
  /* ── Variables ── */
  .wcag-ui-link {
    --wcag-ui-link-height: 2.5rem;
    --wcag-ui-link-padding-inline: 0.75rem;

    /* Typography */
    --wcag-ui-link-font-size: 1rem;
    --wcag-ui-link-font-weight: 400;
    --wcag-ui-link-letter-spacing: 0.04em;
    --wcag-ui-link-font-family: var(--wcag-ui-font-family, system-ui, sans-serif);

    /* Color tokens — inherit by default */
    --wcag-ui-link-color: inherit;
    --wcag-ui-link-bg-color: transparent;
    --wcag-ui-link-decoration: none;

    /* Border / shape */
    --wcag-ui-link-border-width: 0px;
    --wcag-ui-link-border-style: solid;
    --wcag-ui-link-border-color: transparent;
    --wcag-ui-link-border-radius: 0.25rem;

    /* Focus ring */
    --wcag-ui-link-outline-color: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-link-outline-style: solid;
    --wcag-ui-link-outline-width: 2px;
    --wcag-ui-link-outline-offset: 2px;

    /* Hover tokens */
    --wcag-ui-link-hover-color: inherit;
    --wcag-ui-link-hover-bg-color: transparent;
    --wcag-ui-link-hover-border-color: transparent;
    --wcag-ui-link-hover-decoration: underline;

    /* Focus tokens — only set via customColor; fall back in :focus-visible */
    --wcag-ui-link-focus-color: var(--wcag-ui-link-color);
    --wcag-ui-link-focus-bg-color: var(--wcag-ui-link-bg-color);
    --wcag-ui-link-focus-border-color: var(--wcag-ui-link-border-color);
  }

  /* ── Base ── */
  .wcag-ui-link {
    box-sizing: border-box;
    display: inline;
    padding: 0;
    font-family: var(--wcag-ui-link-font-family);
    font-size: var(--wcag-ui-link-font-size);
    font-weight: var(--wcag-ui-link-font-weight);
    background-color: var(--wcag-ui-link-bg-color);
    text-decoration: var(--wcag-ui-link-decoration);
    border: var(--wcag-ui-link-border-width) var(--wcag-ui-link-border-style) var(--wcag-ui-link-border-color);
    border-radius: var(--wcag-ui-link-border-radius);
    transition: background-color 0.2s, color 0.2s, border-color 0.2s;
    cursor: pointer;
  }

  .wcag-ui-link:is(:link, :visited) {
    color: var(--wcag-ui-link-color);
  }

  /* ── Elements ── */
  /* Visually hidden, still read by screen readers */
  .wcag-ui-link__sr-only {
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

  /* ── Variants ── */
  .wcag-ui-link--outlined,
  .wcag-ui-link--button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--wcag-ui-link-height);
    padding-inline: var(--wcag-ui-link-padding-inline);
    --wcag-ui-link-border-radius: 0.5rem;
    --wcag-ui-link-hover-decoration: none;
  }

  .wcag-ui-link--button {
    letter-spacing: var(--wcag-ui-link-letter-spacing);
  }

  .wcag-ui-link--underline-always {
    --wcag-ui-link-decoration: underline;
    --wcag-ui-link-hover-decoration: underline;
  }

  .wcag-ui-link--underline-hover {
    --wcag-ui-link-decoration: none;
    --wcag-ui-link-hover-decoration: underline;
  }

  .wcag-ui-link--underline-none {
    --wcag-ui-link-decoration: none;
    --wcag-ui-link-hover-decoration: none;
  }

  /* Outlined and button links never underline, whatever the underline prop says */
  .wcag-ui-link--outlined,
  .wcag-ui-link--button {
    --wcag-ui-link-decoration: none;
    --wcag-ui-link-hover-decoration: none;
  }

  .wcag-ui-link--outlined {
    --wcag-ui-link-border-width: 2px;
    --wcag-ui-link-border-color: #66676a;
    --wcag-ui-link-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-hover-bg-color: #eeeeef;
    --wcag-ui-link-hover-border-color: #66676a;
  }

  .wcag-ui-link--button {
    --wcag-ui-link-color: #fff;
    --wcag-ui-link-bg-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-border-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-hover-bg-color: #555659;
    --wcag-ui-link-hover-color: #fff;
    --wcag-ui-link-hover-border-color: #555659;
  }

  /* ── Colors ── */
  /* primary */
  .wcag-ui-link--color-primary:not(.wcag-ui-link--outlined):not(.wcag-ui-link--button) {
    --wcag-ui-link-color: #174eab;
    --wcag-ui-link-hover-color: #2a62c4;
  }

  .wcag-ui-link--outlined.wcag-ui-link--color-primary {
    --wcag-ui-link-border-color: #174eab;
    --wcag-ui-link-color: #174eab;
    --wcag-ui-link-hover-color: #2a62c4;
    --wcag-ui-link-hover-bg-color: rgba(23, 78, 171, 0.06);
    --wcag-ui-link-hover-border-color: #174eab;
    --wcag-ui-link-outline-color: #5077b5;
  }

  .wcag-ui-link--button.wcag-ui-link--color-primary {
    --wcag-ui-link-bg-color: #2a508f;
    --wcag-ui-link-border-color: #2a508f;
    --wcag-ui-link-color: #fff;
    --wcag-ui-link-hover-bg-color: #3f619a;
    --wcag-ui-link-hover-border-color: #3f619a;
    --wcag-ui-link-hover-color: #fff;
    --wcag-ui-link-outline-color: #5077b5;
  }

  /* secondary */
  .wcag-ui-link--color-secondary:not(.wcag-ui-link--outlined):not(.wcag-ui-link--button) {
    --wcag-ui-link-color: #555659;
    --wcag-ui-link-hover-color: var(--wcag-ui-neutral-color, #333335);
  }

  .wcag-ui-link--outlined.wcag-ui-link--color-secondary {
    --wcag-ui-link-border-color: #8a8a8d;
    --wcag-ui-link-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-hover-bg-color: #f2f2f2;
    --wcag-ui-link-hover-border-color: #8a8a8d;
    --wcag-ui-link-outline-color: #777779;
  }

  .wcag-ui-link--button.wcag-ui-link--color-secondary {
    --wcag-ui-link-bg-color: #e5e6e7;
    --wcag-ui-link-border-color: #e5e6e7;
    --wcag-ui-link-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-hover-bg-color: #c9c9c9;
    --wcag-ui-link-hover-border-color: #c9c9c9;
    --wcag-ui-link-hover-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-outline-color: #777779;
  }

  /* success */
  .wcag-ui-link--color-success:not(.wcag-ui-link--outlined):not(.wcag-ui-link--button) {
    --wcag-ui-link-color: #076d08;
    --wcag-ui-link-hover-color: #055406;
  }

  .wcag-ui-link--outlined.wcag-ui-link--color-success {
    --wcag-ui-link-border-color: #008a00;
    --wcag-ui-link-color: #076d08;
    --wcag-ui-link-hover-color: #055406;
    --wcag-ui-link-hover-bg-color: #f4f9f4;
    --wcag-ui-link-hover-border-color: #008a00;
    --wcag-ui-link-outline-color: #00a700;
  }

  .wcag-ui-link--button.wcag-ui-link--color-success {
    --wcag-ui-link-bg-color: #076d08;
    --wcag-ui-link-border-color: #076d08;
    --wcag-ui-link-color: #fff;
    --wcag-ui-link-hover-bg-color: #055406;
    --wcag-ui-link-hover-border-color: #055406;
    --wcag-ui-link-hover-color: #fff;
    --wcag-ui-link-outline-color: #00a700;
  }

  /* danger */
  .wcag-ui-link--color-danger:not(.wcag-ui-link--outlined):not(.wcag-ui-link--button) {
    --wcag-ui-link-color: #cb2a2f;
    --wcag-ui-link-hover-color: #a4161b;
  }

  .wcag-ui-link--outlined.wcag-ui-link--color-danger {
    --wcag-ui-link-border-color: #cb2a2f;
    --wcag-ui-link-color: #cb2a2f;
    --wcag-ui-link-hover-color: #a4161b;
    --wcag-ui-link-hover-bg-color: #fff0f0;
    --wcag-ui-link-hover-border-color: #a4161b;
    --wcag-ui-link-outline-color: #f76469;
  }

  .wcag-ui-link--button.wcag-ui-link--color-danger {
    --wcag-ui-link-bg-color: #cb2a2f;
    --wcag-ui-link-border-color: #cb2a2f;
    --wcag-ui-link-color: #fff;
    --wcag-ui-link-hover-bg-color: #a4161b;
    --wcag-ui-link-hover-border-color: #a4161b;
    --wcag-ui-link-hover-color: #fff;
    --wcag-ui-link-outline-color: #f76469;
  }

  /* warning */
  .wcag-ui-link--color-warning:not(.wcag-ui-link--outlined):not(.wcag-ui-link--button) {
    --wcag-ui-link-color: #a35200;
    --wcag-ui-link-hover-color: #7a3d00;
  }

  .wcag-ui-link--outlined.wcag-ui-link--color-warning {
    --wcag-ui-link-border-color: #d98c00;
    --wcag-ui-link-color: #a35200;
    --wcag-ui-link-hover-color: #7a3d00;
    --wcag-ui-link-hover-bg-color: #fff4d6;
    --wcag-ui-link-hover-border-color: #d98c00;
    --wcag-ui-link-outline-color: #d98c00;
  }

  .wcag-ui-link--button.wcag-ui-link--color-warning {
    --wcag-ui-link-bg-color: #ffb224;
    --wcag-ui-link-border-color: #ffb224;
    --wcag-ui-link-color: #4c2100;
    --wcag-ui-link-hover-bg-color: #ffc96b;
    --wcag-ui-link-hover-border-color: #ffc96b;
    --wcag-ui-link-hover-color: #4c2100;
    --wcag-ui-link-outline-color: #d98c00;
  }

  /* info */
  .wcag-ui-link--color-info:not(.wcag-ui-link--outlined):not(.wcag-ui-link--button) {
    --wcag-ui-link-color: #0062d1;
    --wcag-ui-link-hover-color: #004fa8;
  }

  .wcag-ui-link--outlined.wcag-ui-link--color-info {
    --wcag-ui-link-border-color: #0062d1;
    --wcag-ui-link-color: #0062d1;
    --wcag-ui-link-hover-color: #004fa8;
    --wcag-ui-link-hover-bg-color: #e0f0ff;
    --wcag-ui-link-hover-border-color: #004fa8;
    --wcag-ui-link-outline-color: #4a98ff;
  }

  .wcag-ui-link--button.wcag-ui-link--color-info {
    --wcag-ui-link-bg-color: #0062d1;
    --wcag-ui-link-border-color: #0062d1;
    --wcag-ui-link-color: #fff;
    --wcag-ui-link-hover-bg-color: #004fa8;
    --wcag-ui-link-hover-border-color: #004fa8;
    --wcag-ui-link-hover-color: #fff;
    --wcag-ui-link-outline-color: #4a98ff;
  }

  /* default */
  .wcag-ui-link--color-default:not(.wcag-ui-link--outlined):not(.wcag-ui-link--button) {
    --wcag-ui-link-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-hover-color: #555659;
  }

  .wcag-ui-link--outlined.wcag-ui-link--color-default {
    --wcag-ui-link-border-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-hover-bg-color: rgba(0, 0, 0, 0.05);
    --wcag-ui-link-hover-border-color: var(--wcag-ui-neutral-color, #333335);
  }

  .wcag-ui-link--button.wcag-ui-link--color-default {
    --wcag-ui-link-bg-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-border-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-color: #fff;
    --wcag-ui-link-hover-bg-color: #555659;
    --wcag-ui-link-hover-border-color: #555659;
    --wcag-ui-link-hover-color: #fff;
  }

  /* neutral */
  .wcag-ui-link--color-neutral:not(.wcag-ui-link--outlined):not(.wcag-ui-link--button) {
    --wcag-ui-link-color: #555659;
    --wcag-ui-link-hover-color: var(--wcag-ui-neutral-color, #333335);
  }

  .wcag-ui-link--outlined.wcag-ui-link--color-neutral {
    --wcag-ui-link-border-color: #8a8a8d;
    --wcag-ui-link-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-hover-bg-color: #f0f0f0;
    --wcag-ui-link-hover-border-color: #6b6b6e;
    --wcag-ui-link-outline-color: #a8a8a8;
  }

  .wcag-ui-link--button.wcag-ui-link--color-neutral {
    --wcag-ui-link-bg-color: #fafafa;
    --wcag-ui-link-border-color: #8a8a8d;
    --wcag-ui-link-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-hover-bg-color: #f0f0f0;
    --wcag-ui-link-hover-border-color: #6b6b6e;
    --wcag-ui-link-hover-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-link-outline-color: #a8a8a8;
  }

  /* ── Shapes ── */
  /* pill also works on plain default links */
  .wcag-ui-link--outlined.wcag-ui-link--shape-pill,
  .wcag-ui-link--button.wcag-ui-link--shape-pill {
    --wcag-ui-link-border-radius: 9999px;
    padding-inline: calc(var(--wcag-ui-link-padding-inline) * 1.5);
  }

  .wcag-ui-link--shape-pill:not(.wcag-ui-link--outlined):not(.wcag-ui-link--button) {
    border-radius: 9999px;
  }

  /* ── States ── */
  .wcag-ui-link:hover {
    color: var(--wcag-ui-link-hover-color);
    background-color: var(--wcag-ui-link-hover-bg-color);
    border-color: var(--wcag-ui-link-hover-border-color);
    text-decoration: var(--wcag-ui-link-hover-decoration);
  }

  .wcag-ui-link:focus-visible {
    outline: var(--wcag-ui-link-outline-width) var(--wcag-ui-link-outline-style)
      var(--wcag-ui-link-outline-color);
    outline-offset: var(--wcag-ui-link-outline-offset);
    color: var(--wcag-ui-link-focus-color);
    background-color: var(--wcag-ui-link-focus-bg-color);
    border-color: var(--wcag-ui-link-focus-border-color);
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-link {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    /* Fills are removed, so a link must still read as a link: colored text plus an underline or a border */
    .wcag-ui-link:is(:link, :visited) {
      color: LinkText;
    }

    .wcag-ui-link:is(:link, :visited):is(:hover, :focus-visible) {
      color: Highlight;
    }

    .wcag-ui-link:not(.wcag-ui-link--outlined):not(.wcag-ui-link--button) {
      text-decoration: underline;
    }

    .wcag-ui-link--outlined,
    .wcag-ui-link--button {
      border: 2px solid LinkText;
    }

    .wcag-ui-link:is(:hover, :focus-visible) {
      border-color: Highlight;
    }

    .wcag-ui-link:focus-visible {
      outline: 3px solid Highlight;
    }
  }
</style>
