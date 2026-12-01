// Cleans the HTML of a rich text field (typed, pasted or saved) down to a few tags:
//   p, strong, em, a[href], ul, ol, li, br
// Nothing else survives: no styles, classes, ids, headings or other attributes. There is no DOM here,
// so the same function runs in the editor, in the renderer and in the generate-html route.
// It reads the HTML as tokens and builds the output from scratch, so nothing from the input is copied through.

const MAX_LENGTH = 200_000;
const MAX_HREF_LENGTH = 2048;

/** Starts a new paragraph. Headings, quotes and table rows all become paragraphs. */
const BLOCKS = new Set([
  "p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre", "section", "article", "aside", "header",
  "footer", "main", "nav", "figure", "figcaption", "address", "dl", "dt", "dd", "table", "thead", "tbody", "tfoot",
  "tr", "caption", "form", "fieldset", "details", "summary", "body", "html",
]);

/** No closing tag. */
const VOIDS = new Set(["br", "hr", "img", "input", "meta", "link", "wbr", "area", "base", "col", "embed", "source", "track", "param"]);

/** Dropped with everything inside them. */
const DROP = new Set([
  "script", "style", "iframe", "object", "embed", "noscript", "template", "head", "title", "svg", "math",
  "textarea", "select", "button", "audio", "video", "canvas", "applet", "frameset",
]);

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", ndash: "\u2013", mdash: "\u2014",
  lsquo: "\u2018", rsquo: "\u2019", ldquo: "\u201c", rdquo: "\u201d", hellip: "\u2026", copy: "\u00a9",
  reg: "\u00ae", trade: "\u2122", bull: "\u2022", middot: "\u00b7", laquo: "\u00ab", raquo: "\u00bb", euro: "\u20ac",
};

const BOLD_WEIGHTS = new Set(["bold", "bolder", "600", "700", "800", "900"]);
const PLAIN_WEIGHTS = new Set(["normal", "lighter", "100", "200", "300", "400", "500"]);

type Marks = { bold: boolean; italic: boolean; href: string | null };
type Seg = ({ text: string } & Marks) | { br: true };
type List = { type: "ul" | "ol"; items: Seg[][] };
type Block = { type: "p"; segs: Seg[] } | List;
type Entry = { name: string; marks: Marks };

const NO_MARKS: Marks = { bold: false, italic: false, href: null };
const BR: Seg = { br: true };

// ---- Small helpers ---------------------------------------------------------

const escapeText = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeAttribute = (value: string) => escapeText(value).replace(/"/g, "&quot;");

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (match, body: string) => {
    if (body[0] === "#") {
      const code = body[1].toLowerCase() === "x" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      const valid = code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff);
      return valid ? String.fromCodePoint(code) : "";
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function readAttributes(source: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const match of source.matchAll(ATTRIBUTE)) {
    result[match[1].toLowerCase()] = decode(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return result;
}

// ---- Links -----------------------------------------------------------------

/**
 * A link address that is safe to put in href, or null. Allows http, https, mailto, tel and addresses with no
 * scheme (a path, "#top"). Everything else, javascript: and data: included, is refused. Tabs, newlines and
 * entities are stripped before the check, because browsers ignore them inside a scheme.
 */
export function safeHref(value: string | null | undefined): string | null {
  if (!value) return null;

  const cleaned = value.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200d\u2028\u2029\ufeff]/g, "").trim();
  if (!cleaned || cleaned.length > MAX_HREF_LENGTH || cleaned.startsWith("\\")) return null;

  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(cleaned)?.[1].toLowerCase();
  if (scheme) {
    if (scheme === "http" || scheme === "https") return /^https?:\/\/[^\s/?#]+/i.test(cleaned) ? cleaned.replace(/ /g, "%20") : null;
    return scheme === "mailto" || scheme === "tel" ? (cleaned.length > scheme.length + 1 ? cleaned : null) : null;
  }
  return cleaned.replace(/ /g, "%20");
}

/** What an author typed into a link field, made into an address. "example.com" gets https://, "a@b.com" gets mailto:. */
export function normalizeHref(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(value)) return safeHref(`mailto:${value}`);
    if (/^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(value)) return safeHref(`https://${value}`);
  }
  return safeHref(value);
}

// ---- Marks -----------------------------------------------------------------

/** The bold, italic and link state inside an element, from its tag and from a font-weight or font-style in its style. */
function marksFor(name: string, attributes: Record<string, string>, parent: Marks): Marks {
  let { bold, italic, href } = parent;

  if (name === "b" || name === "strong") bold = true;
  if (name === "i" || name === "em") italic = true;
  if (name === "a") href = safeHref(attributes.href) ?? href;

  // Google Docs and Word say bold and italic with styles. The leading boundary skips "mso-bidi-font-weight".
  const style = (attributes.style ?? "").toLowerCase();
  const weight = /(?:^|;)\s*font-weight\s*:\s*([a-z0-9]+)/.exec(style)?.[1];
  const fontStyle = /(?:^|;)\s*font-style\s*:\s*([a-z]+)/.exec(style)?.[1];
  if (weight && BOLD_WEIGHTS.has(weight)) bold = true;
  else if (weight && PLAIN_WEIGHTS.has(weight)) bold = false;
  if (fontStyle === "italic" || fontStyle === "oblique") italic = true;
  else if (fontStyle === "normal") italic = false;

  return { bold, italic, href };
}

// ---- Inline runs -----------------------------------------------------------

function trimTrailingSpace(segs: Seg[]): void {
  while (segs.length) {
    const last = segs[segs.length - 1];
    if ("br" in last) return;
    const trimmed = last.text.replace(/ +$/, "");
    if (trimmed) {
      last.text = trimmed;
      return;
    }
    segs.pop();
  }
}

/** One space between words, none at the start or end of a line, no empty text, and no leading, trailing or doubled line breaks. */
function tidy(input: Seg[]): Seg[] {
  const out: Seg[] = [];

  for (const seg of input) {
    if ("br" in seg) {
      trimTrailingSpace(out);
      if (out.length && !("br" in out[out.length - 1])) out.push(seg);
      continue;
    }

    let text = seg.text;
    const last = out[out.length - 1];
    if (!last || "br" in last || last.text.endsWith(" ")) text = text.replace(/^ /, "");
    if (text) out.push({ ...seg, text });
  }

  trimTrailingSpace(out);
  while (out.length && "br" in out[out.length - 1]) out.pop();
  return out;
}

function renderLevel(segs: Seg[], level: 0 | 1 | 2 | 3): string {
  if (level === 3) return segs.map((seg) => ("br" in seg ? "<br>" : escapeText(seg.text))).join("");

  // Link, then bold, then italic: each level wraps the runs that share its value.
  const key = (seg: Seg): string | boolean | null => {
    if ("br" in seg) return null;
    return level === 0 ? (seg.href ?? "") : level === 1 ? seg.bold : seg.italic;
  };

  let out = "";
  let start = 0;
  while (start < segs.length) {
    const value = key(segs[start]);
    let end = start + 1;
    if (value !== null) while (end < segs.length && key(segs[end]) === value) end++;

    const inner = renderLevel(segs.slice(start, end), (level + 1) as 1 | 2 | 3);
    if (!value) out += inner;
    else if (level === 0) out += `<a href="${escapeAttribute(String(value))}">${inner}</a>`;
    else out += level === 1 ? `<strong>${inner}</strong>` : `<em>${inner}</em>`;
    start = end;
  }
  return out;
}

const renderInline = (segs: Seg[]) => renderLevel(segs, 0);

// ---- The cleaner -----------------------------------------------------------

const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/y;

/** HTML in, clean HTML out. Anything that is not text, a paragraph, a list, bold, italic or a safe link is dropped or flattened. */
export function cleanRichText(input: unknown): string {
  if (typeof input !== "string" || !input) return "";
  const html = input.length > MAX_LENGTH ? input.slice(0, MAX_LENGTH) : input;

  const blocks: Block[] = [];
  const stack: Entry[] = [];
  let segs: Seg[] = [];
  let list: List | null = null;
  let listDepth = 0;
  let inItem = false;

  const current = (): Marks => stack[stack.length - 1]?.marks ?? NO_MARKS;

  function flushParagraph(): void {
    // A paragraph inside a list item is part of the item: keep the words apart.
    if (inItem) {
      if (segs.length) segs.push({ text: " ", ...NO_MARKS });
      return;
    }
    const clean = tidy(segs);
    segs = [];
    if (clean.length) blocks.push({ type: "p", segs: clean });
  }

  function startItem(): void {
    inItem = true;
    segs = [];
  }

  function endItem(): void {
    if (!inItem) return;
    const clean = tidy(segs);
    if (clean.length && list) list.items.push(clean);
    segs = [];
    inItem = false;
  }

  function endList(): void {
    endItem();
    if (list?.items.length) blocks.push(list);
    list = null;
    listDepth = 0;
  }

  // An <li> with no <ul> around it makes a list that nothing closes.
  const closeImplicitList = () => {
    if (list && listDepth === 0) endList();
  };

  function closeElement(name: string): void {
    if (BLOCKS.has(name)) flushParagraph();
    else if (name === "li") endItem();
    else if (name === "ul" || name === "ol") {
      listDepth = Math.max(0, listDepth - 1);
      if (listDepth === 0) endList();
      else endItem();
    }
  }

  function addText(raw: string): void {
    const text = decode(raw).replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ");
    if (!text) return;
    if (list && !inItem) {
      if (!text.trim()) return;
      startItem();
    }
    segs.push({ text, ...current() });
  }

  function openElement(name: string, attributes: Record<string, string>): void {
    if (name === "br") {
      if (!list || inItem) segs.push(BR);
      return;
    }
    if (name === "hr") {
      closeImplicitList();
      flushParagraph();
      return;
    }
    if (VOIDS.has(name)) return;

    if (name === "ul" || name === "ol") {
      closeImplicitList();
      if (listDepth === 0) {
        flushParagraph();
        list = { type: name, items: [] };
      } else {
        // A list inside a list item is flattened into the same list.
        endItem();
      }
      listDepth++;
    } else if (name === "li") {
      if (!list) {
        flushParagraph();
        list = { type: "ul", items: [] };
      }
      endItem();
      startItem();
    } else if (BLOCKS.has(name)) {
      closeImplicitList();
      flushParagraph();
    }

    stack.push({ name, marks: marksFor(name, attributes, current()) });
  }

  let index = 0;
  while (index < html.length) {
    const open = html.indexOf("<", index);
    if (open === -1) {
      addText(html.slice(index));
      break;
    }
    if (open > index) addText(html.slice(index, open));

    // Comments, doctypes and processing instructions
    if (html.startsWith("<!--", open)) {
      const end = html.indexOf("-->", open + 4);
      index = end === -1 ? html.length : end + 3;
      continue;
    }
    if (html[open + 1] === "!" || html[open + 1] === "?") {
      const end = html.indexOf(">", open);
      index = end === -1 ? html.length : end + 1;
      continue;
    }

    TAG.lastIndex = open;
    const match = TAG.exec(html);
    if (!match) {
      // A "<" that does not start a tag is just text.
      addText("<");
      index = open + 1;
      continue;
    }

    index = open + match[0].length;
    const closing = match[1] === "/";
    const name = match[2].toLowerCase();

    if (closing) {
      const at = stack.map((entry) => entry.name).lastIndexOf(name);
      if (at === -1) continue;
      // Anything left open inside it ends with it.
      while (stack.length > at) closeElement(stack.pop()!.name);
      continue;
    }

    if (DROP.has(name)) {
      if (!VOIDS.has(name) && !match[3].trimEnd().endsWith("/")) {
        const skip = html.slice(index).search(new RegExp(`</${name}[\\s>/]`, "i"));
        if (skip === -1) {
          index = html.length;
        } else {
          const end = html.indexOf(">", index + skip);
          index = end === -1 ? html.length : end + 1;
        }
      }
      continue;
    }

    openElement(name, readAttributes(match[3]));
  }

  while (stack.length) closeElement(stack.pop()!.name);
  closeImplicitList();
  endList();
  flushParagraph();

  return blocks
    .map((block) => {
      if (block.type === "p") return `<p>${renderInline(block.segs)}</p>`;
      return `<${block.type}>${block.items.map((item) => `<li>${renderInline(item)}</li>`).join("")}</${block.type}>`;
    })
    .join("");
}

/** True when there is nothing to show: no text and no list items. */
export function richTextIsEmpty(value: unknown): boolean {
  return cleanRichText(value) === "";
}

/** Plain text from a rich text value, one line per paragraph or list item. */
export function richTextToPlain(value: unknown): string {
  return cleanRichText(value)
    .replace(/<\/(p|li)>/g, "\n")
    .replace(/<br>/g, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&amp;/g, "&")
    .trim();
}
