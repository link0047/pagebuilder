import type { RequestHandler } from "./$types";
import type { RootNode, ComponentNode } from "#lib/components/types.ts";

import componentStyles from "#styles/generated/component-styles.json";
import { error } from "@sveltejs/kit";
import { render } from "svelte/server";
import { minify } from "html-minifier-terser";
import { PurgeCSS } from "purgecss";
import { parse } from "node-html-parser";
import { attempt } from "#lib/utils/attempt.js";
import { report, reportMessage } from "#lib/server/report.js";
import { sanitizeUrls } from "#lib/utils/url.ts";
import { shortenUrls } from "#lib/utils/brand-urls.ts";
import PageDocument from "#lib/components/app/PageDocument.svelte";
// Plain script, inlined into the export when a hero video has a pause button
import heroVideoControls from "#lib/components/web-components/hero-video-controls.js?raw";
// Also inlined: the category nav's row (scroll-snap, arrows, edge fades). It has no dependencies, and it is not on
// the brand sites yet, so an export carries its own copy.
import categoryNavScript from "#lib/components/web-components/spn-ui-category-nav.js?raw";

/**
 * What scripts/extract-css.js writes: the CSS of every file that has any, in cascade order, and which files
 * each component (and the page around them) needs.
 */
type ComponentStyles = {
  order: string[];
  files: Record<string, string>;
  shell: string[];
  components: Record<string, string[]>;
};

const styles = componentStyles as ComponentStyles;
const ORDER = new Map(styles.order.map((file, index) => [file, index]));

// The carousel scripts are served by the site the HTML is pasted into, so the tags use a relative /static/js/ path.
const WEB_COMPONENT_SCRIPTS = ["wcag-ui-carousel.js", "wcag-ui-carousel-item.js"];
// A hero set to video needs the video player, and its pause button needs the progress control
const VIDEO_SCRIPTS = ["wcag-ui-video.js"];
const PAUSE_CONTROL_SCRIPTS = ["wcag-ui-progresscontrol.js"];

/** What the page's heroes need: whether any plays a video, and whether any of those has a pause button. */
function heroVideoUse(node: RootNode | ComponentNode): { video: boolean; pause: boolean } {
  const use = { video: false, pause: false };

  function walk(n: RootNode | ComponentNode) {
    if (n.type === "component" && n.name === "Hero") {
      const props = (n.props ?? {}) as { mediaType?: unknown; pauseControl?: { enabled?: unknown } };
      if (props.mediaType === "video") {
        use.video = true;
        if (props.pauseControl?.enabled === true) use.pause = true;
      }
    }
    // The block sections (editorial, collection, recommendation) can have a video banner too
    if (n.type === "component") {
      const hero = ((n.props ?? {}) as { hero?: { mediaType?: unknown; pauseControl?: { enabled?: unknown } } }).hero;
      if (hero?.mediaType === "video") {
        use.video = true;
        // On unless switched off, like the banner itself
        if (hero.pauseControl?.enabled !== false) use.pause = true;
      }
    }
    for (const child of n.children ?? []) walk(child);
  }

  walk(node);
  return use;
}

/**
 * Drop the rules for variants a page doesn't use (colors, sizes, shapes) with PurgeCSS. Off by default.
 *
 * The old export put the stylesheet into the content PurgeCSS scans, so every class name in it counted as
 * used and nothing was ever removed. Turning this on is a real change: compare an exported page before and
 * after, because a class added by script after load (a carousel's state classes, say) is not in the HTML
 * and would be purged. The per-component selection already removes whole components that aren't used.
 */
const PURGE_UNUSED = false;

// Svelte's scope class: "svelte-" or "s-" and a short hash, matched as a whole class name only
const SCOPE_CLASS = /^(?:svelte|s)-[a-z0-9]{5,}$/i;

/**
 * Cleanup for generated HTML:
 * - removes Svelte scope classes, from class attributes only (a URL or text that looks like one is left alone)
 * - removes the image load/error replay handlers
 * Whitespace is left to the minifier, which knows about <pre> and inline elements.
 */
function stripSvelteArtifacts(html: string): string {
  return html
    .replace(/\sclass=(["'])([^"']*)\1/g, (_match, quote: string, value: string) => {
      const kept = value
        .split(/\s+/)
        .filter((token) => token && !SCOPE_CLASS.test(token))
        .join(" ");
      return kept ? ` class=${quote}${kept}${quote}` : "";
    })
    .replace(/\sonload="this\.__e=event"/g, "")
    .replace(/\sonerror="this\.__e=event"/g, "")
    .trim();
}

function collectComponentNames(node: RootNode | ComponentNode): Set<string> {
  const names = new Set<string>();

  function walk(n: RootNode | ComponentNode) {
    if (n.type === "component") {
      names.add(n.name);
    }
    if (n.children) {
      for (const child of n.children) {
        walk(child);
      }
    }
  }

  walk(node);
  return names;
}

/** The CSS for the page around the components, plus the components this page uses. Nothing else is included. */
function stylesFor(names: Set<string>): string {
  const files = new Set(styles.shell);

  for (const name of names) {
    const needed = styles.components[name];
    if (!needed) {
      // A component added after the last extract-css run. Its styles are not in the output until it runs again.
      console.warn(`No styles recorded for ${name}. Run scripts/extract-css.js.`);
      reportMessage(`No styles recorded for ${name}`, "generate-html.styles", { name });
      continue;
    }
    for (const file of needed) files.add(file);
  }

  return [...files]
    .sort((a, b) => (ORDER.get(a) ?? 0) - (ORDER.get(b) ?? 0))
    .map((file) => styles.files[file])
    .join("\n");
}

function transformRecommendationBlocks(html: string, pageTree: RootNode): string {
  const recBlocks = pageTree.children.filter(
    (n): n is ComponentNode => n.type === "component" && n.name === "RecommendationBlock"
  );

  if (recBlocks.length === 0) return html;

  const root = parse(html);
  const sections = root.querySelectorAll("[data-block-id]");

  for (const n of recBlocks) {
    const blockId = n.props.blockId as string;
    if (!blockId) continue;

    // Compared as a value, not put into a selector, so an id with quotes or brackets can't break the lookup
    const section = sections.find((element) => element.getAttribute("data-block-id") === blockId);
    if (!section) continue;

    // Remove data-component and data-block-id from section
    section.removeAttribute("data-component");
    section.removeAttribute("data-block-id");

    // Find the content div, add id and empty it
    const contentDiv = section.querySelector(".spn-ui-block__content");
    if (!contentDiv) continue;

    contentDiv.setAttribute("id", blockId);
    contentDiv.innerHTML = "";
  }

  return root.toString();
}

export const POST: RequestHandler = async ({ request }) => {
  // Get form data
  const [formDataError, data] = await attempt(request.formData());
  if (formDataError) {
    throw error(400, "Invalid form data");
  }

  const propsString = data.get("props")?.toString() ?? "{}";

  // Validate JSON props
  const [parseError, props] = await attempt(Promise.resolve(JSON.parse(propsString)));
  if (parseError) {
    throw error(400, "Invalid JSON in props parameter");
  }

  const submitted = props.pageTree as RootNode;
  if (!submitted || submitted.type !== "root" || !Array.isArray(submitted.children)) {
    throw error(400, "Invalid or missing pageTree in props");
  }

  // The tree comes from the request, and its links end up in markup pasted into another site. Same check
  // the properties panel applies on write, run again here because this endpoint can be called without it.
  const pageTree = sanitizeUrls("pageTree", submitted, (path) => {
    console.warn(`Security: blocked an unsafe URL at "${path}" while generating HTML.`);
    // Only the position in the tree is sent, never the URL itself
    reportMessage("Blocked an unsafe URL while generating HTML", "generate-html.unsafe-url", { path });
  }) as RootNode;

  // Detect which components are used
  const componentNames = collectComponentNames(pageTree);
  const hasCarousel = componentNames.has("CollectionBlock");
  const hasRecommendationBlock = componentNames.has("RecommendationBlock");
  const hasCategoryNav = componentNames.has("CategoryNav");
  const heroVideo = heroVideoUse(pageTree);

  // Render the full page document (Page + Heading wrapper around Preview),
  // matching what /preview renders. Synchronous and unlikely to fail.
  const result = render(PageDocument, { props: { pageTree } });
  // Links to either brand site lose the domain and every other absolute link loses the protocol
  let rawHTML = shortenUrls(stripSvelteArtifacts(result.body));

  // Transform recommendation blocks before minification
  if (hasRecommendationBlock) {
    rawHTML = transformRecommendationBlocks(rawHTML, pageTree);
  }

  // Minify HTML (async in html-minifier-terser)
  const [minifyError, minifiedHTML] = await attempt(
    minify(rawHTML, {
      includeAutoGeneratedTags: true,
      removeAttributeQuotes: false,
      removeComments: true,
      removeRedundantAttributes: true,
      removeScriptTypeAttributes: true,
      removeStyleLinkTypeAttributes: true,
      sortClassName: true,
      collapseWhitespace: true
    })
  );

  if (minifyError) {
    console.error("Failed to minify HTML:", minifyError);
    report(minifyError, "generate-html.minify");
    throw error(500, "Failed to minify HTML");
  }

  // Only the CSS of what this page uses, in cascade order
  const pageCSS = stylesFor(componentNames);

  let css = pageCSS;
  if (PURGE_UNUSED) {
    const [purgeCSSError, purgeCSSResult] = await attempt(
      new PurgeCSS().purge({
        content: [{ raw: minifiedHTML, extension: "html" }],
        css: [{ raw: pageCSS }],
        safelist: [],
        // Custom properties are kept: their defaults live on :root
        variables: false,
        keyframes: false,
        fontFace: false
      })
    );

    if (purgeCSSError) {
      console.error("PurgeCSS error:", purgeCSSError);
      report(purgeCSSError, "generate-html.purge");
      throw error(500, "Failed to purge CSS");
    }

    css = purgeCSSResult[0]?.css ?? "";
  }

  const scriptTag = (script: string) =>
    `<script type="module" src="/static/js/${script}"><\/script>`;

  // Comments out of an inlined script, so the page doesn't carry the explanation. Only whole-line // comments and
  // block comments, so a script that inlines must not have a "/*" or a line starting with "//" inside a string.
  const withoutComments = (source: string) =>
    source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "").replace(/\n\s*\n/g, "\n").trim();
  const inlineControls = withoutComments(heroVideoControls);

  const scriptTags = [
    ...(hasCarousel ? WEB_COMPONENT_SCRIPTS.map(scriptTag) : []),
    ...(heroVideo.video ? VIDEO_SCRIPTS.map(scriptTag) : []),
    ...(heroVideo.pause ? PAUSE_CONTROL_SCRIPTS.map(scriptTag) : []),
    ...(heroVideo.pause ? [`<script type="module">${inlineControls}<\/script>`] : []),
    ...(hasCategoryNav ? [`<script type="module">${withoutComments(categoryNavScript)}<\/script>`] : []),
  ].join("");

  // The scripts on one line. A JS minifier does it safely (joining lines by hand breaks on automatic semicolons
  // and on a // comment at the end of a line). What newlines it leaves are inside template literals, which hold
  // CSS in the category nav, where a space is the same as a line break. If it fails the scripts stay as they are.
  const [scriptError, minifiedScripts] = await attempt(
    minify(scriptTags, { minifyJS: { module: true }, collapseWhitespace: true })
  );
  if (scriptError) {
    console.warn("Could not minify the inline scripts, leaving them as they are:", scriptError);
    report(scriptError, "generate-html.scripts");
  }
  const scripts = scriptError ? scriptTags : minifiedScripts.replace(/\s*\n\s*/g, " ");

  // The CSS on one line. A CSS string can't hold a line break, so turning each one into a space changes nothing.
  const oneLineCSS = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, " ").trim();

  // Generate final HTML
  // minifiedHTML already includes the .page wrapper from PageDocument/Page
  const finalHTML = `<style>${oneLineCSS}</style>${minifiedHTML}${scripts}`;

  // Return clean JSON response
  return Response.json({
    success: true,
    html: finalHTML
  });
};
