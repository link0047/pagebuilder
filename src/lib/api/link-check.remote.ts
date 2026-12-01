import { command } from "$app/server";
import { requireAuth } from "#lib/server/session.js";
import { checkLinksSchema } from "#lib/schema/link-check.js";
import { BRAND_ORIGINS, resolveBrand } from "#lib/utils/brand-urls.ts";

const TIMEOUT_MS = 5000;
const CONCURRENCY = 6;

export type LinkStatus = "ok" | "not-found" | "server-error" | "unreachable" | "unknown";
export type LinkResult = { href: string; status: LinkStatus };

// A name that points inside a network is not a public web page. Refusing these keeps this check from being used to
// probe the servers behind the app.
function isPublicWebUrl(url: URL): boolean {
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const host = url.hostname.toLowerCase();
  if (!host.includes(".") || host === "localhost") return false;
  if (/\.(local|internal|localhost|lan|home|corp)$/.test(host)) return false;
  // IP addresses, including IPv6 in brackets.
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[") || host.includes(":")) return false;
  return true;
}

async function probe(url: URL): Promise<LinkStatus> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    // Redirects are not followed: a 3xx means the address answers, and a redirect is never sent somewhere private.
    const options = { redirect: "manual", signal: controller.signal, headers: { "user-agent": "PageBuilder-LinkCheck/1.0" } } as const;
    let response = await fetch(url, { ...options, method: "HEAD" });
    // Some sites refuse HEAD. Ask for the first byte instead.
    if ([400, 403, 405, 501].includes(response.status)) {
      response = await fetch(url, { ...options, method: "GET", headers: { ...options.headers, range: "bytes=0-0" } });
    }
    const code = response.status;
    if (code < 400) return "ok";
    if (code === 404 || code === 410) return "not-found";
    if (code >= 500) return "server-error";
    // 401, 403, 429 and the like: the page is probably fine but won't answer a robot. Not reported.
    return "unknown";
  } catch (error) {
    // A slow answer says nothing about the link. A name that doesn't exist or a refused connection does.
    return (error as { name?: string })?.name === "AbortError" ? "unknown" : "unreachable";
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Tries each web address from a build's HTML and says which ones are broken. Relative addresses are tried on the
 * brand's own site, because that is where the pasted HTML will live.
 */
export const checkLinks = command(checkLinksSchema, async ({ brand, hrefs }): Promise<LinkResult[]> => {
  requireAuth();
  const origin = BRAND_ORIGINS[resolveBrand(brand)];
  const results: LinkResult[] = [];
  let next = 0;

  async function worker() {
    while (next < hrefs.length) {
      const href = hrefs[next++];
      let url: URL;
      try {
        url = new URL(href, origin);
      } catch {
        results.push({ href, status: "unreachable" });
        continue;
      }
      results.push({ href, status: isPublicWebUrl(url) ? await probe(url) : "unknown" });
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, hrefs.length) }, worker));
  return results;
});
