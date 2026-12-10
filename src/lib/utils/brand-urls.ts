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

// The hosts of both brand sites, without www
const BRAND_HOSTS = new Set(Object.values(BRAND_ORIGINS).map((origin) => new URL(origin).hostname.replace(/^www\./, "")));

// A separator (start of the value, srcset and url(...) punctuation, quotes), then the scheme and // or just //, the
// host with any port, and the character that follows it ("/", "?" or "#") if there is one
const ABSOLUTE = /(^|[\s,(;'"])(?:https?:)?\/\/([^\s/?#,)'";]+)([/?#]?)/gi;

/**
 * Shortens the absolute links in the exported HTML, since it is pasted into the brand's site:
 *   a link to either brand's site loses the domain:  https://www.spirithalloween.com/c/masks?x=1  ->  /c/masks?x=1
 *   any other link loses the protocol:               https://s7.spirithalloween.com/is/image/a.jpg  ->  //s7.spirithalloween.com/is/image/a.jpg
 *
 * Only attribute values are touched, so visible text that mentions the address stays as written. A brand host must
 * match exactly (with or without www and a port), so shop.spirithalloween.com and notspirithalloween.com keep their
 * domain and lose only the protocol.
 */
export function shortenUrls(html: string): string {
  return html.replace(URL_ATTRIBUTES, (_match, name: string, quote: string, value: string) => {
    const shortened = value.replace(ABSOLUTE, (_m, before: string, authority: string, next: string) => {
      const host = authority.replace(/:\d+$/, "").replace(/^www\./i, "").toLowerCase();
      return BRAND_HOSTS.has(host)
        ? `${before}/${next === "/" ? "" : next}`
        : `${before}//${authority}${next}`;
    });
    return `${name}${quote}${shortened}${quote}`;
  });
}
