/**
 * Looks through the generated HTML for things worth fixing before it is pasted into the CMS.
 * Runs in the browser (it uses DOMParser). Whether a link actually works is checked on the server, because the browser
 * can't read other sites' answers.
 */

export type MissingAlt = {
  /** The image address, shortened for display. */
  src: string;
  /** "missing" when there is no alt attribute at all, "filename" when the alt is just a file name. */
  problem: "missing" | "filename";
};

export type LinkProblem = {
  href: string;
  /** What the link says, so it can be found on the page. */
  text: string;
  problem: "empty" | "not-found" | "server-error" | "unreachable";
};

export type HtmlInspection = {
  images: MissingAlt[];
  /** Links with nothing to go to: no address, "#" or javascript:. */
  emptyLinks: LinkProblem[];
  /** Every other web address, once each, for the server to try. */
  hrefs: string[];
  /** The words of the first link that used each address. */
  textFor: Record<string, string>;
};

const FILE_NAME = /\.(png|jpe?g|gif|webp|svg|avif)$/i;
// These are never fetched. They open an app or jump within the page.
const NOT_WEB = /^(mailto:|tel:|sms:|#)/i;

function shorten(value: string, max = 70): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function inspectHtml(html: string): HtmlInspection {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const images: MissingAlt[] = [];
  const emptyLinks: LinkProblem[] = [];
  const hrefs: string[] = [];
  const textFor: Record<string, string> = {};

  for (const img of doc.querySelectorAll("img")) {
    // A <noscript> copy of an image is the same picture, already counted.
    if (img.closest("noscript")) continue;
    const src = shorten(img.getAttribute("src") ?? "(no address)");
    if (!img.hasAttribute("alt")) {
      images.push({ src, problem: "missing" });
    } else if (FILE_NAME.test((img.getAttribute("alt") ?? "").trim())) {
      images.push({ src, problem: "filename" });
    }
    // alt="" is correct for a decorative image, so it is not flagged.
  }

  for (const link of doc.querySelectorAll("a")) {
    // <a name="top"> and similar are anchors, not links.
    if (!link.hasAttribute("href")) continue;
    const href = (link.getAttribute("href") ?? "").trim();
    const text = shorten(
      (link.textContent ?? "").replace(/\s+/g, " ").trim() || link.querySelector("img")?.getAttribute("alt")?.trim() || "(image link)",
      50
    );

    if (href === "" || href === "#" || /^javascript:/i.test(href)) {
      emptyLinks.push({ href: href || "(empty)", text, problem: "empty" });
      continue;
    }
    if (NOT_WEB.test(href) || href.startsWith("{{") || href.includes("${")) continue;
    if (!(href in textFor)) {
      textFor[href] = text;
      hrefs.push(href);
    }
  }

  return { images, emptyLinks, hrefs, textFor };
}
