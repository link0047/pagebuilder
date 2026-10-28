<script lang="ts">
  import { untrack } from "svelte";
  import type { HTMLImgAttributes } from "svelte/elements";

  type WarningType = {
    type: "missingSource" | "missingAlt" | "loadError";
    message: string;
    src?: string;
  };

  export type Props = Omit<HTMLImgAttributes, "src" | "alt" | "width" | "height" | "onerror"> & {
    src: string | undefined;
    /** Use an empty string for decorative images. */
    alt: string;
    width: number;
    height: number;
    onError?: (src?: string) => void;
    onWarning?: (warning: WarningType) => void;
    showWarnings?: boolean;
    useFallback?: boolean;
    fallbackSrc?: string;
  };

  const DEFAULT_PLACEHOLDER = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" fill="lightgray"><text x="50%" y="50%" text-anchor="middle" alignment-baseline="middle" font-family="Arial" font-size="20">No Image</text></svg>`;

  let {
    src,
    alt,
    width,
    height,
    loading = "lazy",
    decoding = "async",
    fetchpriority = loading === "eager" ? "high" : "auto",
    onError,
    onWarning,
    showWarnings = false,
    useFallback = true,
    fallbackSrc = DEFAULT_PLACEHOLDER,
    class: className,
    ...restProps
  }: Props = $props();

  // The src that failed to load. A new `src` stops matching it, which resets the error state.
  let failedSrc = $state<string | undefined>();
  let hasError = $derived(failedSrc !== undefined && failedSrc === src);
  let currentSrc = $derived(hasError && useFallback ? fallbackSrc : src);

  function warn(warning: WarningType) {
    if (showWarnings) console.warn(warning.message);
    onWarning?.(warning);
  }

  $effect(() => {
    if (!src) {
      untrack(() => warn({ type: "missingSource", message: "Image component requires a source (src)." }));
    }
  });

  $effect(() => {
    // An empty string is valid: it marks a decorative image.
    if (alt === undefined) {
      untrack(() => warn({ type: "missingAlt", message: "Accessibility Issue: Missing alt text." }));
    }
  });

  function handleError() {
    if (hasError || !src) return;

    failedSrc = src;
    warn({
      type: "loadError",
      message: `Failed to load image from: ${src}.${useFallback ? " Fallback placeholder will be used." : ""}`,
      src,
    });
    onError?.(src);
  }
</script>

<img
  {...restProps}
  class={["wcag-ui-image", className]}
  src={currentSrc}
  {width}
  {height}
  {loading}
  {decoding}
  {alt}
  {fetchpriority}
  onerror={handleError}
/>

<style>
  /* ── Variables ── */
  .wcag-ui-image {
    /* Image Container Variables */
    --wcag-ui-image-max-width: 100%;
    --wcag-ui-image-height: auto;
    --wcag-ui-image-object-fit: contain;
    --wcag-ui-image-border-radius: 0;

    /* Print Media Variables */
    --wcag-ui-image-print-max-width: 100%;
    --wcag-ui-image-print-color-adjust: exact;
  }

  /* ── Base ── */
  .wcag-ui-image {
    display: block;
    width: 100%;
    max-width: var(--wcag-ui-image-max-width);
    height: var(--wcag-ui-image-height);
    object-fit: var(--wcag-ui-image-object-fit);
    border-radius: var(--wcag-ui-image-border-radius);
    contain: content;
    font-style: italic;
    background-color: #f2f2f2;
  }

  /* ── Print ── */
  @media print {
    .wcag-ui-image {
      max-width: var(--wcag-ui-image-print-max-width) !important;
      break-inside: avoid;
      -webkit-print-color-adjust: var(--wcag-ui-image-print-color-adjust);
      print-color-adjust: var(--wcag-ui-image-print-color-adjust);
    }
  }
</style>
