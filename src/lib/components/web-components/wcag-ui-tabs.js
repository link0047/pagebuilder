export {};

import "./wcag-ui-tab-list.js";
import "./wcag-ui-tab.js";
import "./wcag-ui-tab-panel.js";

/**
 * @param {TemplateStringsArray} strings
 * @param {any[]} values
 * @returns {string}
 */
const html = (strings, ...values) => String.raw(strings, ...values);

/**
 * @typedef {"underline" | "enclosed" | "outlined" | "filled"} TabsVariant
 * @typedef {"sm" | "md" | "lg"} TabsSize
 * @typedef {"default" | "primary"} TabsColor
 * @typedef {"default" | "square" | "pill"} TabsShape
 * @typedef {{ el: HTMLElement, value: string }} TabEntry
 */

const VARIANTS = ["underline", "enclosed", "outlined", "filled"];
const SIZES = ["sm", "md", "lg"];
const COLORS = ["default", "primary"];
const SHAPES = ["default", "square", "pill"];
const HEADING_LEVELS = ["h1", "h2", "h3", "h4", "h5", "h6"];

/** Everything the tabs element needs to react to when it is added, removed or changed. */
const PARTS_SELECTOR = "wcag-ui-tab, wcag-ui-tab-panel, wcag-ui-tab-list";

/**
 * wcag-ui-tabs
 *
 * Tabs with automatic activation: arrow keys, Home and End move focus between the enabled tabs
 * and select the tab that gets focus.
 *
 *   <wcag-ui-tabs value="b" heading="Settings">
 *     <wcag-ui-tab-list>
 *       <wcag-ui-tab value="a">One</wcag-ui-tab>
 *       <wcag-ui-tab value="b">Two</wcag-ui-tab>
 *     </wcag-ui-tab-list>
 *     <wcag-ui-tab-panel value="a">First</wcag-ui-tab-panel>
 *     <wcag-ui-tab-panel value="b">Second</wcag-ui-tab-panel>
 *   </wcag-ui-tabs>
 *
 * Tabs and panels are paired by `value`. The component sets the ids, `aria-selected`,
 * `aria-controls`, `aria-labelledby`, roving `tabindex` and `hidden` for you, and keeps them in
 * step when tabs or panels are added, removed or disabled. When the selected tab is removed the
 * selection moves to its neighbour.
 *
 * Attributes:
 *   value       {string}  - `value` of the selected tab. Without it (or when it names no tab)
 *                           the first enabled tab is selected.
 *   variant     {string}  - "underline" | "enclosed" | "outlined" | "filled"   (default: "outlined")
 *   size        {string}  - "sm" | "md" | "lg"                                  (default: "md")
 *   color       {string}  - "default" | "primary"                               (default: "default")
 *   shape       {string}  - "default" | "square" | "pill"                       (default: "default")
 *   full-width  {boolean} - Tabs share the full width. `full-width="false"` turns it off.
 *   heading     {string}  - Visible heading above the tabs; also names the tab list.
 *   heading-level {string} - "h1" … "h6"                                        (default: "h3")
 *
 * Slots:
 *   (default) - one `wcag-ui-tab-list` and the `wcag-ui-tab-panel` elements.
 *
 * Events:
 *   change - The user selected another tab, or the selected tab was removed.
 *            `detail` is `{ value: string }`. Setting `value` from script does not fire it.
 *
 * Properties: value
 *
 * CSS custom properties: see wcag-ui-tab, wcag-ui-tab-list and wcag-ui-tab-panel. Corner radii
 * (`--wcag-ui-tabs-container-radius`, `--wcag-ui-tabs-panel-radius`) are set here by `shape`.
 *
 * Parts: heading
 */
class WCAGUITabs extends HTMLElement {
  static #counter = 0;
  static #template = document.createElement("template");
  static {
    this.#template.innerHTML = html`
      <style>
        :host {
          display: flex;
          flex-flow: column nowrap;
          gap: 0;
        }

        :host([hidden]) {
          display: none;
        }

        /* The shape also rounds the containers, so the tabs stay concentric with them */
        :host([shape="square"]) {
          --wcag-ui-tabs-container-radius: 0;
          --wcag-ui-tabs-panel-radius: 0;
        }

        :host([shape="pill"]) {
          --wcag-ui-tabs-container-radius: 9999px;
          --wcag-ui-tabs-panel-radius: 1rem;
        }

        .heading {
          margin: 0 0 .5rem;
          font-size: 1.125rem;
          font-weight: 600;
        }
      </style>
      <slot></slot>
    `;
  }

  static get observedAttributes() {
    return [
      "value",
      "variant",
      "size",
      "color",
      "shape",
      "full-width",
      "heading",
      "heading-level",
    ];
  }

  /** @type {ShadowRoot} */
  #root;
  /** @type {HTMLSlotElement} */
  #defaultSlot;
  /** @type {HTMLElement | null} */
  #heading = null;
  /** @type {AbortController | null} */
  #abortController = null;
  /** @type {MutationObserver | null} */
  #observer = null;

  /** Ids are numbered per instance and only assigned to elements that have none. @type {string} */
  #prefix = "";
  #tabCount = 0;
  #panelCount = 0;

  /** Tabs registered by the last sync, in DOM order. @type {TabEntry[]} */
  #entries = [];
  /** @type {string[]} */
  #lastValues = [];
  /** Value of the selected tab, or null when there are no tabs. @type {string | null} */
  #selected = null;
  /** Selection used when `value` is missing or names a tab that does not exist. @type {string | null} */
  #fallback = null;
  #syncQueued = false;
  /** @type {WeakSet<Element>} */
  #warned = new WeakSet();

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: "open" });
    this.#root.appendChild(WCAGUITabs.#template.content.cloneNode(true));
    this.#defaultSlot = /** @type {HTMLSlotElement} */ (this.#root.querySelector("slot"));
    this.#prefix = `wcag-ui-tabs-${WCAGUITabs.#counter++}`;
  }

  connectedCallback() {
    this.#abortController = new AbortController();
    const { signal } = this.#abortController;

    // One listener each, so tabs added later work without any wiring
    this.addEventListener("click", this.#onClick, { signal });
    this.addEventListener("keydown", this.#onKeydown, { signal });

    // Tabs and panels may be added, removed or disabled at any time, and may not be upgraded yet
    this.#observer = new MutationObserver(this.#onMutations);
    this.#observer.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["value", "disabled"],
    });

    this.#renderHeading();
    this.#sync();
  }

  disconnectedCallback() {
    this.#abortController?.abort();
    this.#abortController = null;
    this.#observer?.disconnect();
    this.#observer = null;
  }

  /**
   * @param {string} name
   * @param {string | null} oldValue
   * @param {string | null} newValue
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === "heading" || name === "heading-level") this.#renderHeading();
    this.#scheduleSync();
  }

  // --- Public API ---

  /**
   * The selected tab's value. Setting it selects that tab without firing `change`.
   * @returns {string}
   */
  get value() {
    return this.#selected ?? this.getAttribute("value") ?? "";
  }
  set value(value) {
    this.setAttribute("value", String(value));
  }

  // --- Config ---

  /**
   * @template {string} T
   * @param {string} name
   * @param {readonly T[]} allowed
   * @param {T} fallback
   * @returns {T}
   */
  #choice(name, allowed, fallback) {
    const raw = this.getAttribute(name)?.trim().toLowerCase();
    return /** @type {T} */ (allowed.includes(/** @type {any} */ (raw)) ? raw : fallback);
  }

  #config() {
    const fullWidth = this.getAttribute("full-width");
    return {
      variant: /** @type {TabsVariant} */ (this.#choice("variant", VARIANTS, "outlined")),
      size: /** @type {TabsSize} */ (this.#choice("size", SIZES, "md")),
      color: /** @type {TabsColor} */ (this.#choice("color", COLORS, "default")),
      shape: /** @type {TabsShape} */ (this.#choice("shape", SHAPES, "default")),
      fullWidth: fullWidth !== null && fullWidth.trim().toLowerCase() !== "false",
    };
  }

  /**
   * The children style themselves from these attributes, because a shadow root can't see its
   * parent's attributes.
   * @param {HTMLElement} el
   * @param {{ variant: TabsVariant, size: TabsSize, color: TabsColor, shape: TabsShape, fullWidth: boolean }} config
   */
  #applyConfig(el, config) {
    el.setAttribute("data-variant", config.variant);
    el.setAttribute("data-size", config.size);
    el.setAttribute("data-color", config.color);
    el.setAttribute("data-shape", config.shape);
    el.toggleAttribute("data-full-width", config.fullWidth);
  }

  // --- Heading ---

  #renderHeading() {
    const text = this.getAttribute("heading");
    if (!text) {
      this.#heading?.remove();
      this.#heading = null;
      return;
    }

    const requested = this.getAttribute("heading-level")?.trim().toLowerCase() ?? "";
    const level = HEADING_LEVELS.includes(requested) ? requested : "h3";

    if (!this.#heading || this.#heading.localName !== level) {
      this.#heading?.remove();
      const el = document.createElement(level);
      el.className = "heading";
      el.setAttribute("part", "heading");
      this.#root.insertBefore(el, this.#defaultSlot);
      this.#heading = el;
    }
    this.#heading.textContent = text;
  }

  // --- Syncing the light DOM ---

  /** @param {MutationRecord[]} records */
  #onMutations = (records) => {
    /** @param {Node} node */
    const isRelevant = (node) =>
      node instanceof Element && (node.matches(PARTS_SELECTOR) || node.querySelector(PARTS_SELECTOR) !== null);

    const relevant = records.some((record) => {
      if (record.type === "attributes") {
        // `value` and `disabled` also exist on inputs inside a panel
        return record.target instanceof Element && record.target.matches("wcag-ui-tab, wcag-ui-tab-panel");
      }
      return [...record.addedNodes, ...record.removedNodes].some(isRelevant);
    });
    if (relevant) this.#scheduleSync();
  };

  #scheduleSync() {
    if (this.#syncQueued) return;
    this.#syncQueued = true;
    queueMicrotask(() => {
      this.#syncQueued = false;
      this.#sync();
    });
  }

  /**
   * Elements of this tabs, not of a tabs nested inside a panel.
   * @param {string} selector
   * @returns {HTMLElement[]}
   */
  #owned(selector) {
    return /** @type {HTMLElement[]} */ (
      Array.from(this.querySelectorAll(selector)).filter((el) => el.closest("wcag-ui-tabs") === this)
    );
  }

  /**
   * @param {Element} el
   * @param {string} message
   */
  #warnOnce(el, message) {
    if (this.#warned.has(el)) return;
    this.#warned.add(el);
    console.warn(`wcag-ui-tabs: ${message}`);
  }

  /** Work out the selection, then bring every tab, panel and tab list in line with it. Safe to call repeatedly. */
  #sync() {
    if (!this.isConnected) return;

    const config = this.#config();
    const tabs = this.#owned("wcag-ui-tab");
    const panels = this.#owned("wcag-ui-tab-panel");
    const lists = this.#owned("wcag-ui-tab-list");

    // Register tabs by value. A duplicate is ignored, and a missing value falls back to the id.
    /** @type {Map<string, HTMLElement>} */
    const byValue = new Map();
    /** @type {TabEntry[]} */
    const entries = [];
    /** @type {HTMLElement[]} */
    const ignored = [];
    for (const el of tabs) {
      el.id ||= `${this.#prefix}-tab-${this.#tabCount++}`;
      let value = el.getAttribute("value");
      if (value === null) {
        this.#warnOnce(el, "<wcag-ui-tab> needs a `value`; its <wcag-ui-tab-panel> pairs with it by that value.");
        value = el.id;
      }
      if (byValue.has(value)) {
        this.#warnOnce(el, `Tab with value "${value}" already exists`);
        ignored.push(el);
        continue;
      }
      byValue.set(value, el);
      entries.push({ el, value });
    }

    // The first panel for a value wins
    /** @type {Map<string, HTMLElement>} */
    const panelByValue = new Map();
    for (const panel of panels) {
      panel.id ||= `${this.#prefix}-panel-${this.#panelCount++}`;
      const value = panel.getAttribute("value");
      if (value === null) {
        this.#warnOnce(panel, "<wcag-ui-tab-panel> needs a `value` matching its <wcag-ui-tab>.");
      } else if (!panelByValue.has(value)) {
        panelByValue.set(value, panel);
      }
    }

    // Selection: `value` if it names a tab, else the neighbour of a tab that just went away,
    // else the previous selection, else the first enabled tab.
    const values = entries.map((entry) => entry.value);
    const wanted = this.getAttribute("value");
    const previous = this.#selected;
    let selected = null;
    let selectionRemoved = false;

    if (entries.length > 0) {
      if (wanted !== null && byValue.has(wanted)) {
        selected = wanted;
      } else if (previous !== null && !byValue.has(previous) && this.#lastValues.includes(previous)) {
        selected = values[Math.min(this.#lastValues.indexOf(previous), values.length - 1)];
        selectionRemoved = true;
      } else if (this.#fallback !== null && byValue.has(this.#fallback)) {
        selected = this.#fallback;
      } else {
        selected = (entries.find((entry) => !entry.el.hasAttribute("disabled")) ?? entries[0]).value;
      }
    }

    this.#entries = entries;
    this.#lastValues = values;
    this.#selected = selected;
    this.#fallback = selected;

    // Tabs
    for (const { el, value } of entries) {
      const isSelected = value === selected;
      const panel = panelByValue.get(value);
      this.#applyConfig(el, config);
      el.setAttribute("role", "tab");
      el.setAttribute("aria-selected", String(isSelected));
      el.setAttribute("tabindex", isSelected ? "0" : "-1");
      if (panel) el.setAttribute("aria-controls", panel.id);
      else el.removeAttribute("aria-controls");
      if (el.hasAttribute("disabled")) el.setAttribute("aria-disabled", "true");
      else el.removeAttribute("aria-disabled");
    }
    for (const el of ignored) {
      this.#applyConfig(el, config);
      el.setAttribute("aria-selected", "false");
      el.setAttribute("tabindex", "-1");
      el.removeAttribute("aria-controls");
    }

    // Panels
    const firstSelected = entries.length > 0 && entries[0].value === selected;
    for (const panel of panels) {
      const value = panel.getAttribute("value");
      const tab = value === null ? undefined : byValue.get(value);
      this.#applyConfig(panel, config);
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("tabindex", "0");
      panel.hidden = !(tab !== undefined && value === selected);
      if (tab) panel.setAttribute("aria-labelledby", tab.id);
      else panel.removeAttribute("aria-labelledby");
      panel.toggleAttribute("data-flush-start", firstSelected);
    }

    // Tab lists: name them from the heading
    const heading = this.getAttribute("heading");
    for (const list of lists) {
      this.#applyConfig(list, config);
      list.setAttribute("role", "tablist");
      if (heading) {
        list.setAttribute("aria-label", heading);
        list.setAttribute("data-auto-label", "");
      } else if (list.hasAttribute("data-auto-label")) {
        list.removeAttribute("aria-label");
        list.removeAttribute("data-auto-label");
      }
    }

    // The selected tab went away: tell the parent about its neighbour, like a click would
    if (selectionRemoved && selected !== null) this.#commit(selected);
  }

  // --- Selecting ---

  /**
   * Make `value` the `value` attribute and announce it.
   * @param {string} value
   */
  #commit(value) {
    this.setAttribute("value", value);
    this.dispatchEvent(new CustomEvent("change", {
      detail: { value },
      bubbles: true,
      composed: true,
    }));
  }

  /** @param {HTMLElement} tab */
  #selectTab(tab) {
    const entry = this.#entries.find((candidate) => candidate.el === tab);
    if (!entry || tab.hasAttribute("disabled") || entry.value === this.#selected) return;

    this.#fallback = entry.value;
    this.setAttribute("value", entry.value);
    // Update the DOM first, so a `change` listener sees the new state
    this.#sync();
    this.dispatchEvent(new CustomEvent("change", {
      detail: { value: entry.value },
      bubbles: true,
      composed: true,
    }));
  }

  /**
   * @param {Event} event
   * @returns {HTMLElement | null} The tab of this tabs the event came from.
   */
  #tabFromEvent(event) {
    const target = event.target instanceof Element ? event.target.closest("wcag-ui-tab") : null;
    return target instanceof HTMLElement && target.closest("wcag-ui-tabs") === this ? target : null;
  }

  /** @param {MouseEvent} event */
  #onClick = (event) => {
    // A click handler on the tab that calls preventDefault() keeps the selection where it is
    if (event.defaultPrevented) return;
    const tab = this.#tabFromEvent(event);
    if (tab) this.#selectTab(tab);
  };

  /** @param {KeyboardEvent} event */
  #onKeydown = (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const tab = this.#tabFromEvent(event);
    // Leave keys alone when focus is on something inside the tab
    if (!tab || event.target !== tab) return;

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.#selectTab(tab);
      return;
    }

    const enabled = this.#entries.filter((entry) => !entry.el.hasAttribute("disabled")).map((entry) => entry.el);
    const index = enabled.indexOf(tab);
    if (index === -1) return;

    const rtl = getComputedStyle(this).direction === "rtl";
    const forwardKey = rtl ? "ArrowLeft" : "ArrowRight";
    const backwardKey = rtl ? "ArrowRight" : "ArrowLeft";

    /** @type {HTMLElement | undefined} */
    let target;
    if (event.key === forwardKey) target = enabled[(index + 1) % enabled.length];
    else if (event.key === backwardKey) target = enabled[(index - 1 + enabled.length) % enabled.length];
    else if (event.key === "Home") target = enabled[0];
    else if (event.key === "End") target = enabled[enabled.length - 1];
    if (!target) return;

    event.preventDefault();
    target.focus();
    this.#selectTab(target);
  };
}

if (!customElements.get("wcag-ui-tabs")) {
  customElements.define("wcag-ui-tabs", WCAGUITabs);
}
