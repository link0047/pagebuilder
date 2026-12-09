<script lang="ts" module>
  import Hero, {
    isPlacement,
    placementToAlign,
    type HeroSource,
    type Layout,
    type Placement,
    type Props as HeroProps,
    type TextAlign,
  } from "#lib/components/wcag-ui/Hero.svelte";
  import { BREAKPOINTS } from "#lib/constants/breakpoints.js";

  /* ── Types ── */
  export type HeroBannerImage = { src: string; src2x?: string };

  /**
   * "stacked" is the image above the text at any width and "stacked-end" is the image below it. The splits
   * (image left / right) sit side by side from the tablet breakpoint up; below it they stack with the image
   * first, which is how builds saved before layout was per device behave.
   */
  export type HeroBannerLayout = Layout | "stacked" | "stacked-end";

  /** Mobile is the base; tablet inherits mobile and desktop inherits tablet. */
  export type ResponsiveLayout = {
    mobile?: HeroBannerLayout;
    tablet?: HeroBannerLayout;
    desktop?: HeroBannerLayout;
  };

  export type HeroBannerContent = {
    placement?: Placement;
    padding?: string;
    gap?: string;
    textAlign?: TextAlign;
  };

  export type HeroBannerShape = "squared" | "rounded" | "curved";

  /** Corner radius for each shape. "rounded" matches the editorial card. */
  const SHAPE_RADIUS: Record<HeroBannerShape, string> = { squared: "0", rounded: "1rem", curved: "1.5rem" };

  /** A hero shows an image or a video, not both. Without a type it is an image, as in builds saved before video. */
  export type HeroBannerMediaType = "image" | "video";

  export type HeroBannerVideo = {
    /** URL of the video file for this device. */
    src?: string;
    /** Shape of the player, "16 / 9" or "3 / 2". A video has no size until it loads, so this reserves the space. */
    aspectRatio?: string;
  };

  export type PausePlacement = "top-left" | "top-right" | "bottom-left" | "bottom-right";

  export type HeroBannerPauseControl = {
    /** A play and pause ring over the video. Moving video that plays for more than five seconds needs a way to stop it. */
    enabled?: boolean;
    placement?: PausePlacement;
  };

  type DeviceConfig = {
    image?: HeroBannerImage;
    video?: HeroBannerVideo;
    content?: HeroBannerContent;
  };

  /**
   * Mobile is the base. Tablet inherits mobile and desktop inherits tablet, field by field.
   * No mobile image means no hero, the same rule as BlockSection's hero.
   *
   * TODO(wide): a full-bleed "wide" tier was planned but never built (the old Hero accepted
   * a `wide` config and ignored it). To add one: a `wide?: DeviceConfig` here, a third
   * <source> in buildSources() from a BREAKPOINTS.wide value, one more normalizeConfig()
   * step, a fourth set of variables in toVars(), and a media query in <style> below.
   */
  export type HeroBannerConfig = {
    mobile: DeviceConfig;
    tablet?: DeviceConfig;
    desktop?: DeviceConfig;
  };

  // The config owns these, so passing them directly would fight the per-device values
  export type Props = Omit<
    HeroProps,
    "src" | "srcset" | "sources" | "placement" | "textAlign" | "padding" | "gap" | "layout" | "contentPosition" | "shape" | "backgroundColor"
  > & {
    /**
     * Fill behind the text when it sits beside or below the image (the split and stacked layouts, per device).
     * Text over the image (overlay) has no fill, so the picture shows through.
     */
    backgroundColor?: string;
    /** Corners of the banner. Default "squared", which is how every hero saved before this option looks. */
    shape?: HeroBannerShape;
    config: HeroBannerConfig;
    mediaType?: HeroBannerMediaType;
    /** Video only: the image shown until the video plays, and kept for reduced motion and data saver. */
    poster?: string;
    /** Video only. */
    pauseControl?: HeroBannerPauseControl;
    /** One layout (the Mobile value, as saved before layouts were per device) or one per device. Default "overlay". */
    layout?: HeroBannerLayout | ResponsiveLayout;
  };

  type Device = "mobile" | "tablet" | "desktop";
  type ResolvedContent = Required<HeroBannerContent>;
  type ResolvedDevice = { image: HeroBannerImage; content: ResolvedContent };
  type Resolved = Record<Device, ResolvedDevice>;
  type ResolvedVideoDevice = { src: string; ratio: string; content: ResolvedContent };
  type ResolvedVideo = Record<Device, ResolvedVideoDevice>;

  /* ── Constants ── */
  const DEVICES = ["mobile", "tablet", "desktop"] as const;
  const SUFFIX = { mobile: "m", tablet: "t", desktop: "d" } as const;
  const LAYOUTS: readonly HeroBannerLayout[] = ["overlay", "stacked", "stacked-end", "split-start", "split-end"];
  const DEFAULT_LAYOUT: HeroBannerLayout = "overlay";

  /**
   * What a layout means in CSS, as values for the per-device variables. Hero's own layout classes only know one
   * layout per hero, so the banner sets the grid itself. The split width comes from Hero (splitWidth prop).
   */
  type LayoutRules = {
    columns: string;
    areas: string;
    visualArea: string;
    contentArea: string;
    contentPosition: "absolute" | "relative";
    contentInset: string;
    contentEvents: "none" | "auto";
  };

  const SINGLE_COLUMN = "minmax(0, 1fr)";
  const LAYOUT_RULES: Record<"overlay" | HeroBannerLayout, LayoutRules> = {
    // Image and text share one cell. The text covers the image, so clicks go through to a linked image.
    overlay: {
      columns: SINGLE_COLUMN,
      areas: '"stack"',
      visualArea: "stack",
      contentArea: "stack",
      contentPosition: "absolute",
      contentInset: "0",
      contentEvents: "none",
    },
    stacked: {
      columns: SINGLE_COLUMN,
      areas: '"visual" "content"',
      visualArea: "visual",
      contentArea: "content",
      contentPosition: "relative",
      contentInset: "auto",
      contentEvents: "auto",
    },
    "stacked-end": {
      columns: SINGLE_COLUMN,
      areas: '"content" "visual"',
      visualArea: "visual",
      contentArea: "content",
      contentPosition: "relative",
      contentInset: "auto",
      contentEvents: "auto",
    },
    "split-start": {
      columns: `${SINGLE_COLUMN} var(--wcag-ui-hero-split-width)`,
      areas: '"visual content"',
      visualArea: "visual",
      contentArea: "content",
      contentPosition: "relative",
      contentInset: "auto",
      contentEvents: "auto",
    },
    "split-end": {
      columns: `var(--wcag-ui-hero-split-width) ${SINGLE_COLUMN}`,
      areas: '"content visual"',
      visualArea: "visual",
      contentArea: "content",
      contentPosition: "relative",
      contentInset: "auto",
      contentEvents: "auto",
    },
  };

  const PAUSE_PLACEMENTS: readonly PausePlacement[] = ["top-left", "top-right", "bottom-left", "bottom-right"];
  const DEFAULT_PAUSE_PLACEMENT: PausePlacement = "bottom-right";
  const DEFAULT_RATIO = "16 / 9";
  // Width of the content column in a split layout. Hero's own default isn't known here, so a video hero sets it.
  const DEFAULT_SPLIT_WIDTH = "50%";

  const TEXT_ALIGNS: readonly TextAlign[] = ["left", "center", "right"];

  // Mirrors Hero's own CSS defaults, so a config that sets nothing looks like a bare Hero
  const DEFAULT_CONTENT: ResolvedContent = {
    placement: "center",
    textAlign: "left",
    padding: "1rem",
    gap: "0.5rem",
  };

  /* ── Helpers ── */
  const isLayout = (value: unknown): value is HeroBannerLayout =>
    typeof value === "string" && (LAYOUTS as readonly string[]).includes(value);

  /**
   * Resolves `layout` for every device. A plain string is the mobile value, and it cascades up as written, so a
   * build saved as "split-start" is still stacked on a phone and side by side from the tablet breakpoint.
   * Unknown values count as unset and inherit.
   */
  function resolveLayouts(
    layout: HeroBannerLayout | ResponsiveLayout | null | undefined
  ): Record<Device, HeroBannerLayout> {
    const config: ResponsiveLayout = typeof layout === "string" ? { mobile: layout } : (layout ?? {});
    const written = isLayout(config.mobile) ? config.mobile : DEFAULT_LAYOUT;
    const tablet = isLayout(config.tablet) ? config.tablet : written;
    const desktop = isLayout(config.desktop) ? config.desktop : tablet;
    // Below the tablet breakpoint a split has no room for a second column, so it stacks
    const mobile = written === "split-start" || written === "split-end" ? "stacked" : written;
    return { mobile, tablet, desktop };
  }

  const isTextAlign = (value: unknown): value is TextAlign =>
    typeof value === "string" && (TEXT_ALIGNS as readonly string[]).includes(value);

  // Bare numbers are px (same rule as BlockSection and CtaLink); anything with a unit passes through
  function toLength(value: string | number | null | undefined): string | undefined {
    if (value == null) return undefined;
    const trimmed = String(value).trim();
    if (trimmed === "") return undefined;
    return /^-?\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
  }

  function normalizeImage(image: HeroBannerImage | null | undefined): HeroBannerImage | undefined {
    const src = image?.src?.trim();
    if (!src) return undefined;
    const src2x = image?.src2x?.trim();
    return src2x ? { src, src2x } : { src };
  }

  // Unknown or empty values count as unset, so they inherit instead of blanking the hero
  function normalizeContent(content: HeroBannerContent | null | undefined): HeroBannerContent {
    return {
      placement: isPlacement(content?.placement) ? content.placement : undefined,
      textAlign: isTextAlign(content?.textAlign) ? content.textAlign : undefined,
      padding: toLength(content?.padding),
      gap: toLength(content?.gap),
    };
  }

  const inherit = (prev: ResolvedContent, next: HeroBannerContent): ResolvedContent => ({
    placement: next.placement ?? prev.placement,
    textAlign: next.textAlign ?? prev.textAlign,
    padding: next.padding ?? prev.padding,
    gap: next.gap ?? prev.gap,
  });

  function normalizeConfig(config: HeroBannerConfig | null | undefined): Resolved | undefined {
    const mobileImage = normalizeImage(config?.mobile?.image);
    if (!mobileImage) return undefined;

    const tabletImage = normalizeImage(config?.tablet?.image) ?? mobileImage;
    const desktopImage = normalizeImage(config?.desktop?.image) ?? tabletImage;

    const mobile = inherit(DEFAULT_CONTENT, normalizeContent(config?.mobile?.content));
    const tablet = inherit(mobile, normalizeContent(config?.tablet?.content));
    const desktop = inherit(tablet, normalizeContent(config?.desktop?.content));

    return {
      mobile: { image: mobileImage, content: mobile },
      tablet: { image: tabletImage, content: tablet },
      desktop: { image: desktopImage, content: desktop },
    };
  }

  // "16/9", "16:9" and "16 / 9" all mean the same; a bare number is a ratio like 1.5. Anything else counts as unset.
  function normalizeRatio(value: string | null | undefined): string | undefined {
    const text = typeof value === "string" ? value.trim() : "";
    if (/^\d+(\.\d+)?$/.test(text) && Number(text) > 0) return text;
    const match = /^(\d+(?:\.\d+)?)\s*[\/:]\s*(\d+(?:\.\d+)?)$/.exec(text);
    return match && Number(match[1]) > 0 && Number(match[2]) > 0 ? `${match[1]} / ${match[2]}` : undefined;
  }

  const normalizeSrc = (video: HeroBannerVideo | null | undefined) => video?.src?.trim() || undefined;

  // A device with no video of its own uses the nearest one that has: Mobile, Tablet and Desktop each look at the
  // device they are closest to first. So a video on any one device is enough, and a hero with none still draws
  // (see the still below). The src is "" when no device has a video.
  function normalizeVideoConfig(config: HeroBannerConfig | null | undefined): ResolvedVideo {
    const m = normalizeSrc(config?.mobile?.video);
    const t = normalizeSrc(config?.tablet?.video);
    const d = normalizeSrc(config?.desktop?.video);
    const mobileSrc = m ?? t ?? d ?? "";
    const tabletSrc = t ?? m ?? d ?? "";
    const desktopSrc = d ?? t ?? m ?? "";

    // The shape follows the same idea. A device keeps what it set, and one that borrows a video borrows its shape too.
    const rm = normalizeRatio(config?.mobile?.video?.aspectRatio);
    const rt = normalizeRatio(config?.tablet?.video?.aspectRatio);
    const rd = normalizeRatio(config?.desktop?.video?.aspectRatio);
    const mobileRatio = rm ?? (m ? undefined : (rt ?? rd)) ?? DEFAULT_RATIO;
    const tabletRatio = rt ?? (t || m ? mobileRatio : (rd ?? mobileRatio));
    const desktopRatio = rd ?? tabletRatio;

    const mobile = inherit(DEFAULT_CONTENT, normalizeContent(config?.mobile?.content));
    const tablet = inherit(mobile, normalizeContent(config?.tablet?.content));
    const desktop = inherit(tablet, normalizeContent(config?.desktop?.content));

    return {
      mobile: { src: mobileSrc, ratio: mobileRatio, content: mobile },
      tablet: { src: tabletSrc, ratio: tabletRatio, content: tablet },
      desktop: { src: desktopSrc, ratio: desktopRatio, content: desktop },
    };
  }

  type VideoSource = { src: string; type?: string; media?: string };

  // The MIME type lets the browser skip a file it can't play. Unknown extensions get none and the browser sniffs.
  function videoType(src: string): string | undefined {
    const ext = /\.([a-z0-9]+)(?:[?#]|$)/i.exec(src)?.[1]?.toLowerCase();
    if (ext === "mp4" || ext === "m4v") return "video/mp4";
    if (ext === "webm") return "video/webm";
    if (ext === "mov") return "video/quicktime";
    if (ext === "ogv" || ext === "ogg") return "video/ogg";
    return undefined;
  }

  // spn-ui-video takes the first <source> whose media query matches, so the widest comes first and the mobile
  // video, with no query, comes last as the default. A tier only gets one where its video changes.
  function buildVideoSources(resolved: ResolvedVideo): VideoSource[] {
    const sources: VideoSource[] = [];
    if (resolved.desktop.src !== resolved.tablet.src) {
      sources.push({ src: resolved.desktop.src, type: videoType(resolved.desktop.src), media: `(min-width: ${BREAKPOINTS.desktop}px)` });
    }
    if (resolved.tablet.src !== resolved.mobile.src) {
      sources.push({ src: resolved.tablet.src, type: videoType(resolved.tablet.src), media: `(min-width: ${BREAKPOINTS.tablet}px)` });
    }
    sources.push({ src: resolved.mobile.src, type: videoType(resolved.mobile.src) });
    return sources;
  }

  const isPausePlacement = (value: unknown): value is PausePlacement =>
    typeof value === "string" && (PAUSE_PLACEMENTS as readonly string[]).includes(value);

  // The video parts load in the browser only: the editor's preview and the share page. The exported HTML gets them from
  // the brand's own site (generate-html adds the script tags).
  let videoParts: Promise<unknown> | undefined;
  let pauseParts: Promise<unknown> | undefined;
  function loadVideoParts(withPause: boolean) {
    videoParts ??= import("#lib/components/web-components/wcag-ui-video.js");
    if (withPause) {
      pauseParts ??= Promise.all([
        import("#lib/components/web-components/wcag-ui-progresscontrol.js"),
        import("#lib/components/web-components/hero-video-controls.js"),
      ]);
    }
  }

  const sameImage = (a: HeroBannerImage, b: HeroBannerImage) =>
    a.src === b.src && a.src2x === b.src2x;

  const toSrcset = (image: HeroBannerImage) =>
    image.src2x ? `${image.src} 1x, ${image.src2x} 2x` : image.src;

  // A <source> only where the image actually changes from the tier below it
  function buildSources(resolved: Resolved): HeroSource[] {
    const sources: HeroSource[] = [];
    if (!sameImage(resolved.desktop.image, resolved.tablet.image)) {
      sources.push({
        media: `(min-width: ${BREAKPOINTS.desktop}px)`,
        srcset: toSrcset(resolved.desktop.image),
      });
    }
    if (!sameImage(resolved.tablet.image, resolved.mobile.image)) {
      sources.push({
        media: `(min-width: ${BREAKPOINTS.tablet}px)`,
        srcset: toSrcset(resolved.tablet.image),
      });
    }
    return sources;
  }

  // Inline styles can't carry media queries, so each device's values go into their own
  // variables (-m / -t / -d) and the <style> block below picks one per breakpoint.
  function toVars(
    resolved: Record<Device, { content: ResolvedContent }>,
    layouts: Record<Device, HeroBannerLayout>,
    fill?: string,
  ): string[] {
    return DEVICES.flatMap((device) => {
      const rules = LAYOUT_RULES[layouts[device]];
      const { placement, textAlign, padding, gap } = resolved[device].content;
      const { vertical, horizontal } = placementToAlign(placement);
      const s = SUFFIX[device];
      return [
        `--spn-ui-hero-banner-padding-${s}: ${padding}`,
        `--spn-ui-hero-banner-gap-${s}: ${gap}`,
        `--spn-ui-hero-banner-valign-${s}: ${vertical}`,
        `--spn-ui-hero-banner-halign-${s}: ${horizontal}`,
        `--spn-ui-hero-banner-text-align-${s}: ${textAlign}`,
        `--spn-ui-hero-banner-columns-${s}: ${rules.columns}`,
        `--spn-ui-hero-banner-areas-${s}: ${rules.areas}`,
        `--spn-ui-hero-banner-visual-area-${s}: ${rules.visualArea}`,
        `--spn-ui-hero-banner-content-area-${s}: ${rules.contentArea}`,
        `--spn-ui-hero-banner-content-position-${s}: ${rules.contentPosition}`,
        `--spn-ui-hero-banner-content-inset-${s}: ${rules.contentInset}`,
        `--spn-ui-hero-banner-content-events-${s}: ${rules.contentEvents}`,
        `--spn-ui-hero-banner-content-bg-${s}: ${fill && layouts[device] !== "overlay" ? fill : "transparent"}`,
      ];
    });
  }
</script>

<script lang="ts">
  let { config, layout, mediaType, poster, pauseControl, shape, backgroundColor, style, class: className, children, ...restProps }: Props = $props();

  // A value the editor doesn't offer (an old or hand-edited build) counts as squared
  const radius = $derived(shape && shape !== "squared" ? SHAPE_RADIUS[shape] : undefined);
  // Only a plain colour string goes into the style, so a stray value can't add other declarations
  const fill = $derived(typeof backgroundColor === "string" && /^[#a-z0-9(),.%\s/-]+$/i.test(backgroundColor.trim()) ? backgroundColor.trim() : undefined);
  const shapedClass = $derived(radius ? "spn-ui-hero-banner--shaped" : undefined);
  // The image hero is a Hero, which rounds itself with its own variable (0.75rem by default) in a scoped rule that a
  // class from here can't outrank. So the shape goes in through that variable, and squared is an explicit 0.
  const imageRadius = $derived(radius ?? "0");

  const isVideo = $derived(mediaType === "video");

  const resolved = $derived(isVideo ? undefined : normalizeConfig(config));
  const resolvedVideo = $derived(isVideo ? normalizeVideoConfig(config) : undefined);
  const layouts = $derived(resolveLayouts(layout));
  const sources = $derived(resolved ? buildSources(resolved) : []);
  const hasVideo = $derived(Boolean(resolvedVideo?.mobile.src));
  const videoSources = $derived(resolvedVideo && hasVideo ? buildVideoSources(resolvedVideo) : []);
  const posterSrc = $derived(poster?.trim() || undefined);

  const pauseOn = $derived(isVideo && pauseControl?.enabled === true);
  const pausePlacement = $derived(isPausePlacement(pauseControl?.placement) ? pauseControl.placement : DEFAULT_PAUSE_PLACEMENT);

  // Props Hero reads for an image hero. The video hero uses them too, so they are read from what is left over.
  const extras = $derived(restProps as { href?: string; alt?: string; splitWidth?: string });
  const href = $derived(typeof extras.href === "string" && extras.href.trim() ? extras.href.trim() : undefined);
  const linkLabel = $derived(typeof extras.alt === "string" && extras.alt.trim() ? extras.alt.trim() : undefined);

  // The editor finds components by data-component-path (plus label and hidden). The image hero gets them through
  // Hero's rest props, so the video hero has to put them on its own root.
  const dataAttrs = $derived(
    Object.fromEntries(Object.entries(restProps).filter(([name]) => name.startsWith("data-")))
  );

  // Keep any style the caller passed, with the generated variables layered on top
  const mergedStyle = $derived(
    [
      style,
      radius && `--spn-ui-hero-banner-radius: ${radius}`,
      `--wcag-ui-hero-border-radius: ${imageRadius}`,
      ...(resolved ? toVars(resolved, layouts, fill) : []),
    ]
      .filter(Boolean)
      .join("; ") || undefined
  );

  const videoStyle = $derived(
    resolvedVideo
      ? [
          style,
          radius && `--spn-ui-hero-banner-radius: ${radius}`,
          ...toVars(resolvedVideo, layouts, fill),
          `--spn-ui-hero-banner-ratio-m: ${resolvedVideo.mobile.ratio}`,
          `--spn-ui-hero-banner-ratio-t: ${resolvedVideo.tablet.ratio}`,
          `--spn-ui-hero-banner-ratio-d: ${resolvedVideo.desktop.ratio}`,
          `--wcag-ui-hero-split-width: ${extras.splitWidth ?? DEFAULT_SPLIT_WIDTH}`,
        ]
          .filter(Boolean)
          .join("; ")
      : undefined
  );

  $effect(() => {
    if (isVideo) loadVideoParts(pauseOn);
  });
</script>

{#if isVideo}
  {#if resolvedVideo}
    <div {...dataAttrs} class={["spn-ui-hero-video", shapedClass, className]} style={videoStyle}>
      <div class="spn-ui-hero-video__media" data-spn-hero-video={pauseOn && hasVideo ? "" : undefined}>
        {#if hasVideo}
          <spn-ui-video poster={posterSrc}>
            {#each videoSources as source (source.media ?? "default")}
              <source src={source.src} type={source.type} media={source.media} />
            {/each}
          </spn-ui-video>
        {:else}
          <!-- No video on any device yet: the poster stands in for it, or a plain block of the right shape when
               there is no poster either, so the hero and its text don't vanish. -->
          <div class="spn-ui-hero-video__still">
            {#if posterSrc}
              <img src={posterSrc} alt="" />
            {/if}
          </div>
        {/if}

        {#if href}
          <a class="spn-ui-hero-video__link" {href} aria-label={linkLabel}></a>
        {/if}

        {#if pauseOn && hasVideo}
          <wcag-ui-progresscontrol
            class={["spn-ui-hero-video__pause", `spn-ui-hero-video__pause--${pausePlacement}`]}
            play-label="Play video"
            pause-label="Pause video"
          ></wcag-ui-progresscontrol>
        {/if}
      </div>

      <div class="spn-ui-hero-video__content">
        {@render children?.()}
      </div>
    </div>
  {/if}
{:else if resolved}
  <Hero
    {...restProps}
    class={["spn-ui-hero-banner", shapedClass, className]}
    src={resolved.mobile.image.src}
    srcset={resolved.mobile.image.src2x ? toSrcset(resolved.mobile.image) : undefined}
    {sources}
    layout="overlay"
    contentPosition="relative"
    style={mergedStyle}
    {children}
  />
{/if}

<style>
  /* The element is rendered by Hero, so these need :global. The doubled class (0,2,0) beats
     Hero's own placement and variable defaults regardless of stylesheet order. */

  /* --- Shape ---
     Only a shaped banner clips, so a squared one (the default) can't lose a focus ring or content at its edge. */
  :global(.spn-ui-hero-banner--shaped) {
    border-radius: var(--spn-ui-hero-banner-radius);
    overflow: hidden;
  }

  /* --- Mobile (base) --- */
  :global(.wcag-ui-hero.spn-ui-hero-banner) {
    --wcag-ui-hero-content-padding: var(--spn-ui-hero-banner-padding-m);
    --wcag-ui-hero-content-gap: var(--spn-ui-hero-banner-gap-m);
    --wcag-ui-hero-content-justify: var(--spn-ui-hero-banner-valign-m);
    --wcag-ui-hero-content-align: var(--spn-ui-hero-banner-halign-m);
    --wcag-ui-hero-content-text-align: var(--spn-ui-hero-banner-text-align-m);
  }

  /* --- Layout ---
     Hero's own layout classes only know one layout, so it is always given "overlay" and these rules replace
     them per device. The class is tripled so they win over Hero's scoped rules whatever order the stylesheets load. */
  :global(.wcag-ui-hero.spn-ui-hero-banner.spn-ui-hero-banner) {
    grid-template-columns: var(--spn-ui-hero-banner-columns-m);
    grid-template-areas: var(--spn-ui-hero-banner-areas-m);
  }

  :global(.wcag-ui-hero.spn-ui-hero-banner.spn-ui-hero-banner .wcag-ui-hero__visual) {
    grid-area: var(--spn-ui-hero-banner-visual-area-m);
  }

  :global(.wcag-ui-hero.spn-ui-hero-banner.spn-ui-hero-banner .wcag-ui-hero__content) {
    grid-area: var(--spn-ui-hero-banner-content-area-m);
    position: var(--spn-ui-hero-banner-content-position-m);
    inset: var(--spn-ui-hero-banner-content-inset-m);
    background-color: var(--spn-ui-hero-banner-content-bg-m);
    pointer-events: var(--spn-ui-hero-banner-content-events-m);
  }

  /* --- Responsive ---
     668 / 1025 mirror BREAKPOINTS.tablet / .desktop. CSS can't read the JS constant, so keep
     these in sync with #lib/constants/breakpoints.js. A "wide" tier would add a third query
     here (see TODO(wide) on HeroBannerConfig). */
  @media (min-width: 668px) {
    :global(.wcag-ui-hero.spn-ui-hero-banner.spn-ui-hero-banner) {
      grid-template-columns: var(--spn-ui-hero-banner-columns-t);
      grid-template-areas: var(--spn-ui-hero-banner-areas-t);
    }

    :global(.wcag-ui-hero.spn-ui-hero-banner.spn-ui-hero-banner .wcag-ui-hero__visual) {
      grid-area: var(--spn-ui-hero-banner-visual-area-t);
    }

    :global(.wcag-ui-hero.spn-ui-hero-banner.spn-ui-hero-banner .wcag-ui-hero__content) {
      grid-area: var(--spn-ui-hero-banner-content-area-t);
      position: var(--spn-ui-hero-banner-content-position-t);
      inset: var(--spn-ui-hero-banner-content-inset-t);
      background-color: var(--spn-ui-hero-banner-content-bg-t);
      pointer-events: var(--spn-ui-hero-banner-content-events-t);
    }

    :global(.wcag-ui-hero.spn-ui-hero-banner) {
      --wcag-ui-hero-content-padding: var(--spn-ui-hero-banner-padding-t);
      --wcag-ui-hero-content-gap: var(--spn-ui-hero-banner-gap-t);
      --wcag-ui-hero-content-justify: var(--spn-ui-hero-banner-valign-t);
      --wcag-ui-hero-content-align: var(--spn-ui-hero-banner-halign-t);
      --wcag-ui-hero-content-text-align: var(--spn-ui-hero-banner-text-align-t);
    }
  }

  @media (min-width: 1025px) {
    :global(.wcag-ui-hero.spn-ui-hero-banner.spn-ui-hero-banner) {
      grid-template-columns: var(--spn-ui-hero-banner-columns-d);
      grid-template-areas: var(--spn-ui-hero-banner-areas-d);
    }

    :global(.wcag-ui-hero.spn-ui-hero-banner.spn-ui-hero-banner .wcag-ui-hero__visual) {
      grid-area: var(--spn-ui-hero-banner-visual-area-d);
    }

    :global(.wcag-ui-hero.spn-ui-hero-banner.spn-ui-hero-banner .wcag-ui-hero__content) {
      grid-area: var(--spn-ui-hero-banner-content-area-d);
      position: var(--spn-ui-hero-banner-content-position-d);
      inset: var(--spn-ui-hero-banner-content-inset-d);
      background-color: var(--spn-ui-hero-banner-content-bg-d);
      pointer-events: var(--spn-ui-hero-banner-content-events-d);
    }

    :global(.wcag-ui-hero.spn-ui-hero-banner) {
      --wcag-ui-hero-content-padding: var(--spn-ui-hero-banner-padding-d);
      --wcag-ui-hero-content-gap: var(--spn-ui-hero-banner-gap-d);
      --wcag-ui-hero-content-justify: var(--spn-ui-hero-banner-valign-d);
      --wcag-ui-hero-content-align: var(--spn-ui-hero-banner-halign-d);
      --wcag-ui-hero-content-text-align: var(--spn-ui-hero-banner-text-align-d);
    }
  }

  /* --- Video hero ---
     A video hero is its own markup, so it has its own copy of the layout rules. They read the same per-device
     variables as the image hero above. */
  :global(.spn-ui-hero-video) {
    display: grid;
    position: relative;
    width: 100%;
    grid-template-columns: var(--spn-ui-hero-banner-columns-m);
    grid-template-areas: var(--spn-ui-hero-banner-areas-m);
  }

  :global(.spn-ui-hero-video__media) {
    grid-area: var(--spn-ui-hero-banner-visual-area-m);
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  /* The player grows to the height of its cell, so a split with tall content has no gap under the video */
  :global(.spn-ui-hero-video__media > spn-ui-video) {
    flex: 1 1 auto;
    --spn-ui-video-aspect-ratio: var(--spn-ui-hero-banner-ratio-m);
  }

  /* Before the script has run: a dark box of the right shape, so the page doesn't jump */
  :global(.spn-ui-hero-video__media > spn-ui-video:not(:defined)) {
    display: block;
    aspect-ratio: var(--spn-ui-video-aspect-ratio, 16 / 9);
    background: #000;
  }

  :global(.spn-ui-hero-video__media > spn-ui-video:not(:defined) > *) {
    display: none;
  }

  /* With no video yet: the poster, or a plain block, in the same shape the video would have */
  :global(.spn-ui-hero-video__still) {
    position: relative;
    flex: 1 1 auto;
    overflow: hidden;
    aspect-ratio: var(--spn-ui-hero-banner-ratio-m);
    background-color: #e5e6e7;
  }

  :global(.spn-ui-hero-video__still > img) {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  :global(.spn-ui-hero-video__link) {
    position: absolute;
    inset: 0;
    z-index: 1;
  }

  :global(.spn-ui-hero-video__content) {
    grid-area: var(--spn-ui-hero-banner-content-area-m);
    position: var(--spn-ui-hero-banner-content-position-m);
    inset: var(--spn-ui-hero-banner-content-inset-m);
    background-color: var(--spn-ui-hero-banner-content-bg-m);
    pointer-events: var(--spn-ui-hero-banner-content-events-m);
    z-index: 2;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: var(--spn-ui-hero-banner-valign-m);
    align-items: var(--spn-ui-hero-banner-halign-m);
    text-align: var(--spn-ui-hero-banner-text-align-m);
    gap: var(--spn-ui-hero-banner-gap-m);
    padding: var(--spn-ui-hero-banner-padding-m);
    min-width: 0;
  }

  /* The content covers the video in the overlay layout, so only its own children take clicks and the rest goes to the link */
  :global(.spn-ui-hero-video__content > *) {
    pointer-events: auto;
  }

  /* The pause ring is static: it sits in one of the four corners of the video */
  :global(.spn-ui-hero-video__pause) {
    position: absolute;
    z-index: 3;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.45);
    --wcag-ui-progresscontrol-stroke-color: #fff;
    --wcag-ui-progresscontrol-track-color: rgba(255, 255, 255, 0.35);
    --wcag-ui-progresscontrol-outline-color: #fff;
  }

  :global(.spn-ui-hero-video__pause--top-left) { top: 1rem; left: 1rem; }
  :global(.spn-ui-hero-video__pause--top-right) { top: 1rem; right: 1rem; }
  :global(.spn-ui-hero-video__pause--bottom-left) { bottom: 1rem; left: 1rem; }
  :global(.spn-ui-hero-video__pause--bottom-right) { right: 1rem; bottom: 1rem; }

  @media (min-width: 668px) {
    :global(.spn-ui-hero-video) {
      grid-template-columns: var(--spn-ui-hero-banner-columns-t);
      grid-template-areas: var(--spn-ui-hero-banner-areas-t);
    }

    :global(.spn-ui-hero-video__media) {
      grid-area: var(--spn-ui-hero-banner-visual-area-t);
    }

    :global(.spn-ui-hero-video__media > spn-ui-video) {
      --spn-ui-video-aspect-ratio: var(--spn-ui-hero-banner-ratio-t);
    }

    :global(.spn-ui-hero-video__still) {
      aspect-ratio: var(--spn-ui-hero-banner-ratio-t);
    }

    :global(.spn-ui-hero-video__content) {
      grid-area: var(--spn-ui-hero-banner-content-area-t);
      position: var(--spn-ui-hero-banner-content-position-t);
      inset: var(--spn-ui-hero-banner-content-inset-t);
      background-color: var(--spn-ui-hero-banner-content-bg-t);
      pointer-events: var(--spn-ui-hero-banner-content-events-t);
      justify-content: var(--spn-ui-hero-banner-valign-t);
      align-items: var(--spn-ui-hero-banner-halign-t);
      text-align: var(--spn-ui-hero-banner-text-align-t);
      gap: var(--spn-ui-hero-banner-gap-t);
      padding: var(--spn-ui-hero-banner-padding-t);
    }
  }

  @media (min-width: 1025px) {
    :global(.spn-ui-hero-video) {
      grid-template-columns: var(--spn-ui-hero-banner-columns-d);
      grid-template-areas: var(--spn-ui-hero-banner-areas-d);
    }

    :global(.spn-ui-hero-video__media) {
      grid-area: var(--spn-ui-hero-banner-visual-area-d);
    }

    :global(.spn-ui-hero-video__media > spn-ui-video) {
      --spn-ui-video-aspect-ratio: var(--spn-ui-hero-banner-ratio-d);
    }

    :global(.spn-ui-hero-video__still) {
      aspect-ratio: var(--spn-ui-hero-banner-ratio-d);
    }

    :global(.spn-ui-hero-video__content) {
      grid-area: var(--spn-ui-hero-banner-content-area-d);
      position: var(--spn-ui-hero-banner-content-position-d);
      inset: var(--spn-ui-hero-banner-content-inset-d);
      background-color: var(--spn-ui-hero-banner-content-bg-d);
      pointer-events: var(--spn-ui-hero-banner-content-events-d);
      justify-content: var(--spn-ui-hero-banner-valign-d);
      align-items: var(--spn-ui-hero-banner-halign-d);
      text-align: var(--spn-ui-hero-banner-text-align-d);
      gap: var(--spn-ui-hero-banner-gap-d);
      padding: var(--spn-ui-hero-banner-padding-d);
    }
  }
</style>
