import type { BrandId } from "#lib/types/builds.types.ts";

/**
 * The site each brand's pages are published on. The exported HTML is pasted into that site, so links to it
 * become relative and the carousel scripts load from it.
 */
export const BRAND_ORIGINS: Record<BrandId, string> = {
  spencers: "https://www.spencersonline.com",
  spirit: "https://www.spirithalloween.com"
};

export const DEFAULT_EXPORT_BRAND: BrandId = "spirit";

/** Only a brand we know. Anything else (missing, misspelled, a URL) gets the default, never the value itself. */
export function resolveBrand(value: unknown): BrandId {
  return typeof value === "string" && Object.hasOwn(BRAND_ORIGINS, value)
    ? (value as BrandId)
    : DEFAULT_EXPORT_BRAND;
}

// Attributes that hold a URL, or (style) CSS with url(...) in it
const URL_ATTRIBUTES = /(\s(?:href|src|srcset|poster|action|style)=)(["'])(.*?)\2/gi;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Turns absolute links to the brand's own site into relative ones:
 *   https://www.spirithalloween.com/c/masks?x=1  ->  /c/masks?x=1
 *   //spirithalloween.com                        ->  /
 *
 * Only attribute values are touched, so visible text that mentions the address stays as written. The host must
 * match exactly (with or without www), so shop.spirithalloween.com and notspirithalloween.com are left alone.
 * Only the brand being exported is stripped: a link to the other brand's site made relative would point at the
 * wrong site once the HTML is pasted in.
 */
export function stripBrandUrls(html: string, brand: BrandId): string {
  const host = new URL(BRAND_ORIGINS[brand]).hostname.replace(/^www\./, "");
  // Start of the value, a separator (srcset, url(...), quotes) and then the scheme-or-// and host
  const absolute = new RegExp(
    `(^|[\\s,(;'"])(?:https?:)?\\/\\/(?:www\\.)?${escapeRegExp(host)}(?::\\d+)?(?:([/?#])|(?=$|[\\s,)'";]))`,
    "gi"
  );

  return html.replace(URL_ATTRIBUTES, (_match, name: string, quote: string, value: string) => {
    const relative = value.replace(absolute, (_m, before: string, next?: string) =>
      next === "/" ? `${before}/` : `${before}/${next ?? ""}`
    );
    return `${name}${quote}${relative}${quote}`;
  });
}
