/**
 * Shared URL safety helpers. One allowlist used by the panel fields, by
 * `sanitizeValue`, and (later) by server-side content validation, so URL rules
 * can't drift between client and server.
 */

export const LINK_PROTOCOLS = ["http:", "https:", "mailto:", "tel:"] as const;
export const IMAGE_PROTOCOLS = ["http:", "https:"] as const;

export type UrlOptions = {
  /** Allow site-relative paths such as "/category/outdoor-decor". Default true. */
  allowRelative?: boolean;
  /** Absolute-URL protocols to accept. Default is LINK_PROTOCOLS. */
  protocols?: readonly string[];
};

// ASCII control characters (including tab and newline). The URL parser strips
// some of these, which is how "java\nscript:" slips past a naive denylist.
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

/**
 * Allowlist check. Empty means "no URL", which is valid. Anything else must be
 * a site-relative path (when allowed) or an absolute URL with an allowed
 * protocol. Protocol-relative ("//host") and backslash variants are rejected
 * because browsers treat them as absolute URLs on another host.
 */
export function isSafeUrl(value: string, options: UrlOptions = {}): boolean {
  const { allowRelative = true, protocols = LINK_PROTOCOLS } = options;
  const v = value.trim();

  if (!v) return true;
  if (CONTROL_CHARS.test(v)) return false;

  if (v.startsWith("/")) {
    return allowRelative && !v.startsWith("//") && !v.startsWith("/\\");
  }

  if (!URL.canParse(v)) return false;
  return protocols.includes(new URL(v).protocol);
}

// Property names that hold a URL. Once a walk enters one of these keys, every
// string beneath it is treated as a URL, which covers shapes like
// `images: { mobile, tablet, desktop }` and `src: { mobile }`.
const URL_KEYS = new Set(["href", "src", "src2x", "url", "url2x", "image", "images"]);

/**
 * Walks a value about to be written at `property` and blanks every unsafe URL
 * it contains, however deeply nested (objects and arrays included). Safe URLs
 * are trimmed. Non-URL strings are left alone.
 *
 * `onBlocked` is called once per blocked value so the caller can warn.
 */
export function sanitizeUrls(
  property: string,
  value: unknown,
  onBlocked?: (path: string) => void
): unknown {
  const segments = property.split(".");
  const inUrl = segments.some((segment) => URL_KEYS.has(segment));
  return walk(value, inUrl, property, onBlocked);
}

function walk(
  value: unknown,
  inUrl: boolean,
  path: string,
  onBlocked?: (path: string) => void
): unknown {
  if (typeof value === "string") {
    if (!inUrl) return value;
    if (!isSafeUrl(value)) {
      onBlocked?.(path);
      return "";
    }
    return value.trim();
  }

  if (Array.isArray(value)) {
    return value.map((item, index) => walk(item, inUrl, `${path}.${index}`, onBlocked));
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        walk(child, inUrl || URL_KEYS.has(key), `${path}.${key}`, onBlocked),
      ])
    );
  }

  return value;
}
