// Builds the CSS that exported pages inline, one piece per component.
//
// For every component the editor can place, it follows the files that component imports (components, helpers
// and imported .css files), compiles each Svelte file with the Svelte compiler, and records the result in
// src/styles/generated/component-styles.json. The generate-html endpoint then picks the files for the
// components a page really uses, so nothing is listed by hand and nothing is missed when a component moves.
//
//   node scripts/extract-css.js            build once
//   node scripts/extract-css.js --watch    rebuild when a component changes (use it next to `vite dev`)
//   node scripts/extract-css.js --lenient  print unresolved imports instead of failing (only for a partial tree)
//   node scripts/extract-css.js --out dir  write somewhere else
//
// Why the Svelte compiler and not a regex over <style>: it understands :global (nested and block forms),
// drops selectors the template can't match, and gives the same CSS the editor gets. The scope class it adds
// is then removed from the CSS, as the exported HTML has no scope classes either.

import { readFile, writeFile, mkdir, readdir, stat } from "node:fs/promises";
import { watch } from "node:fs";
import { join, posix, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import browserslist from "browserslist";
import { compile, preprocess } from "svelte/compiler";
import { transform, browserslistToTargets } from "lightningcss";

/* ── Settings ── */
const ROOT = process.cwd();
const COMPONENTS = "src/lib/components";
const DEFINITIONS = `${COMPONENTS}/app/definitions`;

// The page around the components (Page, the page heading). Start points, then leave the editor out.
const SHELL_ENTRIES = [`${COMPONENTS}/app/PageDocument.svelte`];
const SKIP = [/\/app\/Preview\.svelte$/, /\/component-registry\.ts$/, /\/definitions\//, /\/section-thumbnails\//];

// Import aliases. $lib is SvelteKit's. The # ones are read from "imports" in package.json when it has them
// ("#lib/*": "./src/lib/*"), and these are the fallback.
const ALIASES = [
  ["#lib/", "src/lib/"],
  ["$lib/", "src/lib/"],
];

// Only these are followed. Anything else has no styles of its own.
const FOLLOW = `${COMPONENTS}/`;

// How Svelte compiles a component, mirrored from the sveltekit({ ... }) call in vite.config.ts, which plain Node
// can't read. A svelte.config.js, if the project has one, is read and these are layered on top of it.
const COMPILER_OPTIONS = { experimental: { async: true } };

// vite.config.ts also passes preprocess: vitePreprocess(). It is left out on purpose: components here use plain
// CSS in <style>, and TypeScript in <script> is handled by Svelte itself. Loading vitePreprocess in a script
// resolves the whole Vite config, which is slow and starts the SvelteKit plugin. If a component ever uses
// <style lang="scss"> (or similar), set PREPROCESS = vitePreprocess() with the import from
// "@sveltejs/vite-plugin-svelte".
const PREPROCESS = undefined;

// Cascade order: base components first, then the wrappers that override them
const TIERS = [`/wcag-ui/`, `/spn-ui/`];

async function readPackageAliases() {
  const [error, text] = await attempt(readFile(join(ROOT, "package.json"), "utf8"));
  if (error) return;

  for (const [key, value] of Object.entries(JSON.parse(text).imports ?? {})) {
    // Only the "#name/*": "./path/*" form. A condition object uses its default.
    const target = typeof value === "string" ? value : (value?.default ?? value?.import);
    if (!key.endsWith("/*") || typeof target !== "string" || !target.endsWith("/*")) continue;

    const prefix = key.slice(0, -1);
    const path = posix.normalize(target.slice(0, -1));
    const existing = ALIASES.findIndex(([alias]) => alias === prefix);
    if (existing === -1) ALIASES.push([prefix, path]);
    else ALIASES[existing] = [prefix, path];
  }
}

const args = process.argv.slice(2);
const LENIENT = args.includes("--lenient");
const WATCH = args.includes("--watch");
const OUT_DIR = args.includes("--out") ? args[args.indexOf("--out") + 1] : "src/styles/generated";
const OUT_FILE = "component-styles.json";

/* ── Helpers ── */
async function attempt(promise) {
  try {
    return [null, await promise];
  } catch (error) {
    return [error, null];
  }
}

const isFile = async (path) => {
  const [error, info] = await attempt(stat(join(ROOT, path)));
  return !error && info.isFile();
};

const read = (path) => readFile(join(ROOT, path), "utf8");

const tierOf = (path) => {
  const index = TIERS.findIndex((marker) => path.includes(marker));
  return index === -1 ? TIERS.length : index;
};

/**
 * Turns an import into { path } for a file that exists, { missing } (where it should have been) for one that
 * doesn't, or null for a package.
 */
async function resolveImport(specifier, fromFile) {
  const clean = specifier.split("?")[0];
  const alias = ALIASES.find(([prefix]) => clean.startsWith(prefix));

  let base;
  if (alias) base = alias[1] + clean.slice(alias[0].length);
  else if (clean.startsWith(".")) base = posix.join(posix.dirname(fromFile), clean);
  else return null;

  for (const candidate of [base, `${base}.ts`, `${base}.js`, `${base}.svelte`, `${base}/index.ts`, `${base}/index.js`]) {
    if (await isFile(candidate)) return { path: candidate };
  }

  return { missing: base };
}

const IMPORT =
  /(?:^|[\n;])\s*(?:import|export)\s+(?:type\s+)?(?:[^"';]*?\s+from\s+)?["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g;

/**
 * Every .svelte and .css file reachable from `entries` through imports. Unresolvable imports are added to
 * `unresolved`: a moved or misspelled file must not silently turn into missing styles.
 */
async function collect(entries, unresolved) {
  const seen = new Set();
  const found = new Set();
  const queue = [...entries];

  while (queue.length) {
    const file = queue.shift();
    if (seen.has(file) || SKIP.some((pattern) => pattern.test(file))) continue;
    seen.add(file);

    if (!(await isFile(file))) {
      unresolved.push(`${file} (entry)`);
      continue;
    }

    if (file.endsWith(".svelte") || file.endsWith(".css")) found.add(file);
    if (file.endsWith(".css")) continue;

    const source = await read(file);
    for (const match of source.matchAll(IMPORT)) {
      const specifier = match[1] ?? match[2];
      const target = await resolveImport(specifier, file);

      if (target === null) continue;
      // Only files inside the components can carry styles of ours, so only those are worth reporting
      if (target.missing !== undefined) {
        if (target.missing.startsWith(FOLLOW)) unresolved.push(`${specifier} (imported by ${file})`);
        continue;
      }
      if (target.path.startsWith(FOLLOW)) queue.push(target.path);
    }
  }

  return found;
}

/** Component name -> the file its definition renders, read from the definitions folder. */
async function readDefinitions(problems) {
  const names = (await readdir(join(ROOT, DEFINITIONS))).filter((file) => file.endsWith(".definition.ts"));
  const components = new Map();

  for (const fileName of names) {
    const path = `${DEFINITIONS}/${fileName}`;
    const text = await read(path);

    for (const call of text.matchAll(/defineComponent\(/g)) {
      const head = text.slice(call.index, call.index + 400);
      const name = head.match(/\bname:\s*"([^"]+)"/)?.[1];
      const identifier = head.match(/\bcomponent:\s*(\w+)/)?.[1];
      const specifier = identifier && text.match(new RegExp(`import\\s+${identifier}\\s+from\\s+["']([^"']+)["']`))?.[1];
      const target = specifier ? await resolveImport(specifier, path) : null;

      if (!name || !specifier) {
        problems.push(`${path}: could not read the component name and file from defineComponent(...)`);
        continue;
      }
      if (!target?.path) {
        problems.push(`${path}: ${name} renders ${specifier}, which does not exist`);
        continue;
      }
      components.set(name, target.path);
    }
  }

  return components;
}

/* ── Compiling ── */
async function loadSvelteConfig() {
  let config = {};

  for (const name of ["svelte.config.js", "svelte.config.mjs"]) {
    if (!(await isFile(name))) continue;
    const [error, module] = await attempt(import(pathToFileURL(join(ROOT, name)).href));
    if (error) console.warn(`Could not load ${name}:`, error.message);
    else config = module.default ?? {};
    break;
  }

  return {
    compilerOptions: { ...config.compilerOptions, ...COMPILER_OPTIONS },
    preprocess: PREPROCESS ?? config.preprocess,
  };
}

const targets = browserslistToTargets(browserslist("last 2 years, not dead"));

function minify(css, filename) {
  const result = transform({ filename, code: Buffer.from(css), minify: true, targets });
  for (const warning of result.warnings ?? []) {
    console.warn(`${filename}: ${warning.message}`);
  }
  return result.code.toString();
}

async function cssOf(file, svelteConfig) {
  const source = await read(file);
  if (file.endsWith(".css")) return minify(source, file);

  let code = source;
  if (svelteConfig.preprocess) {
    code = (await preprocess(source, svelteConfig.preprocess, { filename: file })).code;
  }

  // The scope class is known, so it can be removed exactly. Nothing is guessed from the output.
  let scope = "";
  const result = compile(code, {
    ...svelteConfig.compilerOptions,
    filename: file,
    generate: "server",
    css: "external",
    cssHash: ({ hash, filename }) => (scope = `svelte-${hash(filename ?? file)}`),
    warningFilter: () => false,
  });

  if (!result.css?.code) return "";

  // Svelte writes `.a.scope` for the first compound of a selector and `:where(.scope)` for the rest
  const unscoped = result.css.code.replaceAll(`:where(.${scope})`, "").replaceAll(`.${scope}`, "");
  return minify(unscoped, file);
}

/* ── Build ── */
async function build() {
  await readPackageAliases();
  const unresolved = [];
  const problems = [];
  const svelteConfig = await loadSvelteConfig();
  const definitions = await readDefinitions(problems);

  const componentFiles = new Map();
  for (const [name, entry] of definitions) {
    componentFiles.set(name, await collect([entry], unresolved));
  }
  const shellFiles = await collect(SHELL_ENTRIES, unresolved);

  const everything = new Set(shellFiles);
  for (const files of componentFiles.values()) for (const file of files) everything.add(file);

  const order = [...everything].sort((a, b) => tierOf(a) - tierOf(b) || (a < b ? -1 : 1));

  const css = {};
  for (const file of order) {
    const [error, text] = await attempt(cssOf(file, svelteConfig));
    if (error) {
      problems.push(`${file}: ${error.message.split("\n")[0]}`);
      continue;
    }
    if (text.trim()) css[file] = text;
  }

  const withStyles = (files) => [...files].filter((file) => css[file]);
  const output = {
    // Files in cascade order. generate-html sorts the files it picks by this.
    order: order.filter((file) => css[file]),
    files: css,
    shell: withStyles(shellFiles),
    components: Object.fromEntries([...componentFiles].map(([name, files]) => [name, withStyles(files)])),
  };

  await mkdir(resolve(ROOT, OUT_DIR), { recursive: true });
  await writeFile(resolve(ROOT, OUT_DIR, OUT_FILE), `${JSON.stringify(output)}\n`);

  const size = (files) => files.reduce((total, file) => total + css[file].length, 0);
  console.log(`Wrote ${join(OUT_DIR, OUT_FILE)}: ${output.order.length} files with styles, ${Object.keys(css).length ? Math.round(size(output.order) / 1024) : 0} KB`);
  for (const [name, files] of Object.entries(output.components)) {
    console.log(`  ${name.padEnd(24)} ${String(files.length).padStart(2)} files  ${(size(files) / 1024).toFixed(1)} KB`);
  }

  if (unresolved.length) {
    console.warn(`\n${unresolved.length} import(s) could not be found, so their styles are missing:`);
    for (const item of unresolved) console.warn(`  ${item}`);
  }
  if (problems.length) {
    console.error(`\n${problems.length} problem(s):`);
    for (const item of problems) console.error(`  ${item}`);
  }

  return problems.length === 0 && (LENIENT || unresolved.length === 0);
}

/* ── Run ── */
async function run() {
  const [error, ok] = await attempt(build());
  if (error) console.error("Failed to extract CSS:", error.message);
  return !error && ok;
}

if (WATCH) {
  await run();
  console.log(`\nWatching ${COMPONENTS} for changes...`);

  let timer;
  watch(join(ROOT, COMPONENTS), { recursive: true }, (_event, file) => {
    if (!file || !/\.(svelte|css|ts|js)$/.test(file) || file.includes("generated")) return;
    clearTimeout(timer);
    timer = setTimeout(run, 200);
  });
} else if (!(await run())) {
  process.exit(1);
}
