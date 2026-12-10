<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { BREAKPOINTS } from "#lib/constants/breakpoints.js";
  import { AUTO_IMAGE_WIDTH, AUTO_IMAGE_QUALITY } from "#lib/components/hero-image-defaults.ts";
  import Image from "#lib/components/wcag-ui/Image.svelte";
  import Link from "#lib/components/wcag-ui/Link.svelte";

  export type Alignment = "left" | "center" | "right";

  /** The block's corners, and its header image's. The same three shapes and radii as the hero banner. */
  export type BlockShape = "squared" | "rounded" | "curved";
  const SHAPE_RADIUS: Record<BlockShape, string> = { squared: "0", rounded: "1rem", curved: "1.5rem" };

  export type TitleSize = "sm" | "md" | "lg" | "xl" | "2xl" | string;
  export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
  export type ImagePlacement = "above" | "below";

  // Mirrors Link.svelte's contract: `external` drives both target="_blank"
  // and rel="noopener noreferrer" there, so it stays one flag here too.
  export type LinkValue = { href?: string; external?: boolean };


  export type Spacing = {
    top?: string;
    right?: string;
    bottom?: string;
    left?: string;
  };

  /**
   * One line of heading text. The first entry renders at `headingLevel`; the
   * rest render as spans — they're supporting display copy, not document
   * structure, so they carry no heading semantics. That also makes an
   * <h2> -> <h5> -> <h3> outline unrepresentable.
   */
  export type Heading = {
    text: string;
    size?: TitleSize;
    weight?: string;
    color?: string;
    link?: LinkValue;
  };

  /** Scene7 transform params appended to a source URL as a query string. */
  export type HeroParams = { wid?: string | number; qlt?: string | number };

  /**
   * One breakpoint's image. `url2x` is optional and only for high-density
   * displays; when absent the 1x URL is used at every density.
   */
  export type HeroSource = {
    url?: string;
    url2x?: string;
    params?: HeroParams;
    /** Used when the banner is a video. Same fallback chain as the image: tablet takes mobile's, desktop takes tablet's. */
    video?: HeroVideo;
  };

  /** One breakpoint's video file, and the shape of the player, like "16 / 9". The player has no size until the video loads. */
  export type HeroVideo = { src?: string; aspectRatio?: string };

  export type PausePlacement = "top-left" | "top-right" | "bottom-left" | "bottom-right";

  /**
   * Scene7 hero. Mobile is the base; tablet falls back to mobile, and desktop
   * falls back to tablet (and so to mobile). No `enabled` flag — an absent
   * mobile url means no hero.
   */
  export type HeroImage = {
    mobile?: HeroSource;
    tablet?: HeroSource;
    desktop?: HeroSource;
    alt?: string;
    /** The banner is an image or a video, not both. Without a type it is an image, as in builds saved before video. */
    mediaType?: "image" | "video";
    /** Video only: the image shown until the video plays, and kept for reduced motion and data saver. */
    poster?: string;
    /** Video only. A play and pause ring in a corner. On unless `enabled` is false: moving video that plays for more than five seconds needs a way to stop it (WCAG 2.2.2). */
    pauseControl?: { enabled?: boolean; placement?: PausePlacement };
  };

  export type LayoutSpacing = { padding?: Spacing; margin?: Spacing };

  export const TITLE_SIZES: Record<string, string> = {
    sm: "1.25rem",
    md: "1.5rem",
    lg: "1.75rem",
    xl: "2rem",
    "2xl": "2.5rem",
  };

  export type Props = HTMLAttributes<HTMLElement> & {
    children?: Snippet;
    header?: Snippet;
    footer?: Snippet;
    /** Repeatable headings. First renders at `headingLevel`, rest as spans. */
    headings?: Heading[];
    /** Gap between headings, e.g. "12px". */
    headingGap?: number | string;

    // These stay block-level. Per-heading levels would allow a broken document
    // outline; alignment applies to the heading group, not to single lines.
    titleAlignment?: Alignment;
    headingLevel?: HeadingLevel;

    // --- shim: delete once every build and template is migrated ---
    /** @deprecated Use `headings`. */
    title?: string;
    /** @deprecated Use `headings[0].size`. */
    titleSize?: string;
    /** @deprecated Use `headings[0].color`. */
    titleColor?: string;
    /** @deprecated Use `headings[0].weight`. */
    titleWeight?: string;
    /** @deprecated Use `headings[0].link`. */
    titleLink?: LinkValue;
    // --- end shim ---
    backgroundColor?: string;
    /** Unset is rounded (1rem), as every block saved before shapes looks, and leaves the header image's corners square. */
    shape?: BlockShape;
    layout?: LayoutSpacing;
    hero?: HeroImage;
    imagePlacement?: ImagePlacement;
  };

  let {
    children,
    header,
    footer,
    headings,
    headingGap,
    titleAlignment = "center",
    headingLevel = 2,
    title,
    titleSize,
    titleColor,
    titleWeight,
    titleLink,
    backgroundColor,
    shape,
    layout,
    hero,
    imagePlacement = "above",
    ...restProps
  }: Props = $props();

  // A value the editor doesn't offer (an old or hand-edited build) counts as unset
  const radius = $derived(shape && Object.hasOwn(SHAPE_RADIUS, shape) ? SHAPE_RADIUS[shape] : undefined);

  // Same value on the server and the client, so SSR output hydrates cleanly
  const uid = $props.id();
  const headingId = `spn-ui-block-heading-${uid}`;
  const HeadingTag = $derived(`h${headingLevel}`);

  // --- shim: delete once every build and template is migrated ---
   // Reads `headings` when present, falls back to the old title* props. Both
   // shapes render identically, so there's no window during the migration.
   const resolvedHeadings = $derived.by<Heading[]>(() => {
     // Checked with `!== undefined`, not truthiness: an empty array means the
     // author deleted every heading, which is a real choice. `headings?.length`
     // would treat [] as "unmigrated" and fall through to the title shim,
     // resurrecting a heading the author just removed.
     if (headings !== undefined) return headings.filter((h) => h?.text);
     if (!title) return [];
     return [{
       text: title,
       size: titleSize,
       weight: titleWeight,
       color: titleColor,
       link: titleLink,
     }];
   });
   // --- end shim ---

  /** Resolves both legacy tokens ("md") and raw CSS values ("24px"). */
  function sizeToken(size?: TitleSize): string | undefined {
    if (!size) return undefined;
    return TITLE_SIZES[size as string] ?? (size as string);
  }

  function toDim(v?: string): string | undefined {
    if (v == null || v === "") return undefined;
    // Bare numbers are treated as px; anything with a unit passes through.
    return /^-?\d+(\.\d+)?$/.test(v) ? `${v}px` : v;
  }

  const paddingStyle = $derived(spacingToCss(layout?.padding));
  const marginStyle = $derived(spacingToCss(layout?.margin));

  function spacingToCss(s?: Spacing): string | undefined {
    if (!s) return undefined;
    const t = toDim(s.top) ?? "0";
    const r = toDim(s.right) ?? "0";
    const b = toDim(s.bottom) ?? "0";
    const l = toDim(s.left) ?? "0";
    if (!s.top && !s.right && !s.bottom && !s.left) return undefined;
    return `${t} ${r} ${b} ${l}`;
  }

  type HeroDevice = keyof typeof AUTO_IMAGE_WIDTH;

  /**
   * Compose a Scene7 URL with its transform params appended. A width or quality the author set wins. Without one, a
   * value already in the link is kept, and otherwise the device's own size is asked for (twice that for the 2x image).
   */
  function composeSrc(raw: string | undefined, params: HeroParams | undefined, device: HeroDevice, scale = 1): string | undefined {
    if (!raw?.trim()) return undefined;
    try {
      const url = new URL(raw);
      if (params?.wid) url.searchParams.set("wid", String(params.wid));
      else if (!url.searchParams.has("wid")) url.searchParams.set("wid", String(AUTO_IMAGE_WIDTH[device] * scale));
      if (params?.qlt) url.searchParams.set("qlt", String(params.qlt));
      else if (!url.searchParams.has("qlt")) url.searchParams.set("qlt", String(AUTO_IMAGE_QUALITY));
      return url.toString();
    } catch {
      // Not absolute (a relative path, or mid-typing in the editor) — pass it
      // through rather than dropping the image entirely.
      return raw;
    }
  }

  /** `src` plus an optional 2x descriptor for high-density displays. */
  function srcset(source: HeroSource, device: HeroDevice): string | undefined {
    const src1x = composeSrc(source.url, source.params, device);
    if (!src1x) return undefined;
    const src2x = composeSrc(source.url2x, source.params, device, 2);
    return src2x ? `${src1x} 1x, ${src2x} 2x` : src1x;
  }

  /**
   * Resolve the fallback chain: tablet inherits mobile, desktop inherits
   * tablet. One url covers every breakpoint; adding tablet splits it from
   * desktop; adding desktop gives all three their own.
   */
  const resolvedHero = $derived.by(() => {
    if (hero?.mediaType === "video") return null;
    const mobile = hero?.mobile;
    if (!mobile?.url?.trim()) return null;
    const tablet = hero?.tablet?.url?.trim() ? hero.tablet : mobile;
    const desktop = hero?.desktop?.url?.trim() ? hero.desktop : tablet;
    return { mobile, tablet, desktop };
  });

  // ── Video ──
  // The banner's shape before anything is set: the wide strip the image banner is cropped to.
  const DEFAULT_VIDEO_RATIO = "1400 / 260";
  const PAUSE_PLACEMENTS: readonly PausePlacement[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

  function normalizeRatio(value: string | null | undefined): string | undefined {
    const text = typeof value === "string" ? value.trim() : "";
    if (/^\d+(\.\d+)?$/.test(text) && Number(text) > 0) return text;
    const match = /^(\d+(?:\.\d+)?)\s*[\/:]\s*(\d+(?:\.\d+)?)$/.exec(text);
    return match && Number(match[1]) > 0 && Number(match[2]) > 0 ? `${match[1]} / ${match[2]}` : undefined;
  }

  function videoType(src: string): string | undefined {
    const ext = src.split(/[?#]/)[0].split(".").pop()?.toLowerCase();
    if (ext === "mp4" || ext === "m4v") return "video/mp4";
    if (ext === "webm") return "video/webm";
    if (ext === "mov") return "video/quicktime";
    if (ext === "ogv" || ext === "ogg") return "video/ogg";
    return undefined;
  }

  /**
   * A device with no video of its own uses the nearest one that has, so a video on any one device is enough.
   * It borrows that video's shape too. No video on any device means no banner.
   */
  const resolvedVideo = $derived.by(() => {
    if (hero?.mediaType !== "video") return null;
    const m = hero.mobile?.video?.src?.trim() || undefined;
    const t = hero.tablet?.video?.src?.trim() || undefined;
    const d = hero.desktop?.video?.src?.trim() || undefined;
    if (!m && !t && !d) return null;
    const mobileSrc = (m ?? t ?? d) as string;
    const tabletSrc = (t ?? m ?? d) as string;
    const desktopSrc = (d ?? t ?? m) as string;
    const rm = normalizeRatio(hero.mobile?.video?.aspectRatio);
    const rt = normalizeRatio(hero.tablet?.video?.aspectRatio);
    const rd = normalizeRatio(hero.desktop?.video?.aspectRatio);
    const mobileRatio = rm ?? (m ? undefined : (rt ?? rd)) ?? DEFAULT_VIDEO_RATIO;
    const tabletRatio = rt ?? (t || m ? mobileRatio : (rd ?? mobileRatio));
    const desktopRatio = rd ?? tabletRatio;
    return {
      src: { mobile: mobileSrc, tablet: tabletSrc, desktop: desktopSrc },
      ratio: { mobile: mobileRatio, tablet: tabletRatio, desktop: desktopRatio },
    };
  });

  // The player takes the first <source> whose media query matches, so the widest comes first and the mobile video,
  // with no query, comes last as the default. A tier only gets one where its video changes.
  const videoSources = $derived.by(() => {
    if (!resolvedVideo) return [];
    const { src } = resolvedVideo;
    const sources: { src: string; type?: string; media?: string }[] = [];
    if (src.desktop !== src.tablet) sources.push({ src: src.desktop, type: videoType(src.desktop), media: `(min-width: ${BREAKPOINTS.desktop}px)` });
    if (src.tablet !== src.mobile) sources.push({ src: src.tablet, type: videoType(src.tablet), media: `(min-width: ${BREAKPOINTS.tablet}px)` });
    sources.push({ src: src.mobile, type: videoType(src.mobile) });
    return sources;
  });

  const pauseOn = $derived(hero?.pauseControl?.enabled !== false);
  const pausePlacement = $derived(
    PAUSE_PLACEMENTS.find((placement) => placement === hero?.pauseControl?.placement) ?? "bottom-right",
  );

  // The video parts load in the browser only: the editor's preview and the share page. The exported HTML gets them from
  // the brand's own site (generate-html adds the script tags).
  let videoParts: Promise<unknown> | undefined;
  let pauseParts: Promise<unknown> | undefined;
  $effect(() => {
    if (!resolvedVideo) return;
    videoParts ??= import("#lib/components/web-components/wcag-ui-video.js");
    if (pauseOn) {
      pauseParts ??= Promise.all([
        import("#lib/components/web-components/wcag-ui-progresscontrol.js"),
        import("#lib/components/web-components/hero-video-controls.js"),
      ]);
    }
  });

  const gapCss = $derived(
    headingGap != null && headingGap !== "" ? toDim(String(headingGap)) : undefined
  );

  const hasHeading = $derived(!!header || resolvedHeadings.length > 0);
  const hasImage = $derived(!!resolvedHero || !!resolvedVideo);
  const hasHeader = $derived(hasHeading || hasImage);
</script>

{#snippet linkWrap(link: LinkValue | undefined, content: Snippet)}
  {#if link?.href?.trim()}
    <!-- Link handles target/rel/focus-ring. `color: inherit` + `underline:
         none` keep the heading looking like a heading rather than a link.
         Wrapped in a span because passing `class` to Link would land in its
         restProps and clobber its own `wcag-ui-link` class. -->
    <span class="spn-ui-block__link">
      <Link
        href={link.href}
        external={link.external ?? false}
        color="inherit"
        underline="none"
      >
        {@render content()}
      </Link>
    </span>
  {:else}
    {@render content()}
  {/if}
{/snippet}

{#snippet headerImage()}
  {#if resolvedVideo}
    <!-- Decorative: the video is hidden from screen readers, so anything that needs reading belongs in the headings. -->
    <div
      class="spn-ui-block__video"
      data-spn-hero-video={pauseOn ? "" : undefined}
      style:--spn-ui-block-video-ratio-m={resolvedVideo.ratio.mobile}
      style:--spn-ui-block-video-ratio-t={resolvedVideo.ratio.tablet}
      style:--spn-ui-block-video-ratio-d={resolvedVideo.ratio.desktop}
    >
      <spn-ui-video poster={hero?.poster?.trim() || undefined}>
        {#each videoSources as source (source.media ?? "default")}
          <source src={source.src} type={source.type} media={source.media} />
        {/each}
      </spn-ui-video>
      {#if pauseOn}
        <wcag-ui-progresscontrol
          class={["spn-ui-block__pause", `spn-ui-block__pause--${pausePlacement}`]}
          play-label="Play video"
          pause-label="Pause video"
        ></wcag-ui-progresscontrol>
      {/if}
    </div>
  {:else if resolvedHero}
    <picture class="spn-ui-block__image">
      <source
        media="(min-width: {BREAKPOINTS.desktop}px)"
        srcset={srcset(resolvedHero.desktop, "desktop")}
      />
      <source
        media="(min-width: {BREAKPOINTS.tablet}px)"
        srcset={srcset(resolvedHero.tablet, "tablet")}
      />
      <Image
        src={composeSrc(resolvedHero.mobile.url, resolvedHero.mobile.params, "mobile")}
        srcset={srcset(resolvedHero.mobile, "mobile")}
        alt={hero?.alt ?? ""}
        width={1400}
        height={260}
      />
    </picture>
  {/if}
{/snippet}

{#snippet headerHeading()}
  {#if header}
    <div id={headingId} class="spn-ui-block__header-content">
      {@render header()}
    </div>
  {:else if resolvedHeadings.length}
    <div class="spn-ui-block__headings">
      {#each resolvedHeadings as heading, i}
        {#snippet headingText()}
          {heading.text}
        {/snippet}

        {#if i === 0}
          <!-- Only the first heading is real document structure, and it carries
               headingId so aria-labelledby names the section by its heading. -->
          <svelte:element
            this={HeadingTag}
            id={headingId}
            class="spn-ui-block__title"
            style:--spn-ui-block-title-size={sizeToken(heading.size)}
            style:--spn-ui-block-title-weight={heading.weight}
            style:--spn-ui-block-title-color={heading.color}
          >
            {@render linkWrap(heading.link, headingText)}
          </svelte:element>
        {:else}
          <!-- Spans, not paragraphs: supporting display copy carries no
               semantics, which beats fake <h3>s polluting the outline. They
               block-ify as flex items of .spn-ui-block__headings. -->
          <span
            class="spn-ui-block__subtitle"
            style:--spn-ui-block-subtitle-size={sizeToken(heading.size)}
            style:--spn-ui-block-subtitle-weight={heading.weight}
            style:--spn-ui-block-subtitle-color={heading.color}
          >
            {@render linkWrap(heading.link, headingText)}
          </span>
        {/if}
      {/each}
    </div>
  {/if}
{/snippet}

<section
  class="spn-ui-block"
  aria-labelledby={hasHeading ? headingId : undefined}
  style:--spn-ui-block-bg={backgroundColor}
  style:--spn-ui-block-border-radius={radius}
  style:--spn-ui-block-media-radius={radius}
  style:--spn-ui-block-title-align={titleAlignment}
  style:--spn-ui-block-heading-gap={gapCss}
  style:--spn-ui-block-padding={paddingStyle}
  style:--spn-ui-block-margin={marginStyle}
  {...restProps}
>
  {#if hasHeader}
    <header class="spn-ui-block__header">
      {#if imagePlacement === "above"}
        {@render headerImage()}
        {@render headerHeading()}
      {:else}
        {@render headerHeading()}
        {@render headerImage()}
      {/if}
    </header>
  {/if}

  <div class="spn-ui-block__content">
    {@render children?.()}
  </div>

  {#if footer}
    <footer class="spn-ui-block__footer">
      {@render footer()}
    </footer>
  {/if}
</section>

<style>
  /* --- Variables --- */
  .spn-ui-block {
    --spn-ui-block-bg: transparent;
    --spn-ui-block-title-align: center;
    --spn-ui-block-border-radius: 1rem;
    --spn-ui-block-header-padding-inline: 1rem;
    --spn-ui-block-header-padding-block: 1rem;
    --spn-ui-block-title-size: 1.5rem;
    --spn-ui-block-title-weight: 600;
    --spn-ui-block-title-color: #212121;
    --spn-ui-block-title-line-height: 1.2;
    --spn-ui-block-heading-gap: 0.25rem;
    --spn-ui-block-subtitle-size: 1rem;
    --spn-ui-block-subtitle-weight: 500;
    --spn-ui-block-subtitle-color: inherit;
    --spn-ui-block-padding: 0;
    --spn-ui-block-margin: 0;
  }

  /* --- Base --- */
  .spn-ui-block {
    display: flex;
    flex-direction: column;
    border-radius: var(--spn-ui-block-border-radius);
    background-color: var(--spn-ui-block-bg);
    /* Padding and margin are 0 until the author sets them in Layout. */
    padding: var(--spn-ui-block-padding);
    margin: var(--spn-ui-block-margin, 0);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  }

  .spn-ui-block__header {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  /* The header image follows the block's shape once one is picked. Until then it stays square, as before. */
  .spn-ui-block__image {
    display: block;
    width: 100%;
    overflow: hidden;
    border-radius: var(--spn-ui-block-media-radius, 0);
  }

  .spn-ui-block__video {
    position: relative;
    display: block;
    width: 100%;
    overflow: hidden;
    border-radius: var(--spn-ui-block-media-radius, 0);
  }

  .spn-ui-block__video > :global(spn-ui-video) {
    display: block;
    --spn-ui-video-aspect-ratio: var(--spn-ui-block-video-ratio-m);
  }

  /* Before the script has run: a dark box of the right shape, so the page doesn't jump */
  .spn-ui-block__video > :global(spn-ui-video:not(:defined)) {
    aspect-ratio: var(--spn-ui-video-aspect-ratio, 16 / 9);
    background: #000;
  }

  .spn-ui-block__video > :global(spn-ui-video:not(:defined) > *) {
    display: none;
  }

  /* The pause ring is static: it sits in one of the four corners of the video */
  .spn-ui-block__video > :global(.spn-ui-block__pause) {
    position: absolute;
    z-index: 3;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.45);
    --wcag-ui-progresscontrol-stroke-color: #fff;
    --wcag-ui-progresscontrol-track-color: rgba(255, 255, 255, 0.35);
    --wcag-ui-progresscontrol-outline-color: #fff;
  }

  .spn-ui-block__video > :global(.spn-ui-block__pause--top-left) { top: 1rem; left: 1rem; }
  .spn-ui-block__video > :global(.spn-ui-block__pause--top-right) { top: 1rem; right: 1rem; }
  .spn-ui-block__video > :global(.spn-ui-block__pause--bottom-left) { bottom: 1rem; left: 1rem; }
  .spn-ui-block__video > :global(.spn-ui-block__pause--bottom-right) { right: 1rem; bottom: 1rem; }

  @media (min-width: 668px) {
    .spn-ui-block__video > :global(spn-ui-video) {
      --spn-ui-video-aspect-ratio: var(--spn-ui-block-video-ratio-t);
    }
  }

  @media (min-width: 1025px) {
    .spn-ui-block__video > :global(spn-ui-video) {
      --spn-ui-video-aspect-ratio: var(--spn-ui-block-video-ratio-d);
    }
  }

  .spn-ui-block__headings {
    display: flex;
    flex-direction: column;
    gap: var(--spn-ui-block-heading-gap);
    width: 100%;
    padding-inline: var(--spn-ui-block-header-padding-inline);
    padding-block: var(--spn-ui-block-header-padding-block);
  }

  .spn-ui-block__title {
    margin: 0;
    width: 100%;
    line-height: var(--spn-ui-block-title-line-height);
    font-weight: var(--spn-ui-block-title-weight);
    font-size: var(--spn-ui-block-title-size);
    color: var(--spn-ui-block-title-color);
    text-align: var(--spn-ui-block-title-align);
    overflow-wrap: break-word;
    word-break: break-word;
    --wcag-ui-link-font-weight: var(--spn-ui-block-title-weight);
  }

  .spn-ui-block__subtitle {
    margin: 0;
    width: 100%;
    line-height: 1.3;
    font-size: var(--spn-ui-block-subtitle-size);
    font-weight: var(--spn-ui-block-subtitle-weight);
    color: var(--spn-ui-block-subtitle-color);
    text-align: var(--spn-ui-block-title-align);
    overflow-wrap: break-word;
    word-break: break-word;
    --wcag-ui-link-font-weight: var(--spn-ui-block-subtitle-weight);
  }

  .spn-ui-block__link {
    display: block;
    color: inherit;
  }

  .spn-ui-block__header-content {
    display: block;
  }

  .spn-ui-block__content {
    flex: 1;
  }

  .spn-ui-block__footer {
    margin-block-start: 1rem;
    padding-inline: var(--spn-ui-block-header-padding-inline);
  }

  /* --- Interaction States --- */
  .spn-ui-block__link:hover :global(.spn-ui-block__title),
  .spn-ui-block__link:hover :global(.spn-ui-block__subtitle) {
    text-decoration: underline;
  }
</style>
