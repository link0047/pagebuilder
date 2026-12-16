export {};

/**
 * @param {TemplateStringsArray} strings
 * @param {any[]} values
 * @returns {string}
 */
const html = (strings, ...values) => String.raw(strings, ...values);

/**
 * wcag-ui-tab
 *
 * A single tab. It is the `role="tab"` element itself (not a button inside its shadow root), so
 * that `aria-controls` can point at the panel in the light DOM. The parent `wcag-ui-tabs` owns
 * all state: it sets `id`, `aria-selected`, `tabindex`, `aria-controls` and the `data-*`
 * attributes the styles key on, and it handles click and keyboard through event delegation.
 *
 * Attributes:
 *   value     {string}  - Identifies the tab. The panel with the same `value` belongs to it.
 *   disabled  {boolean} - Skipped by arrow keys, can't be selected.
 *
 * Slots:
 *   (default) - The tab label.
 *
 * CSS custom properties (set them on the tab or on any ancestor):
 *   --wcag-ui-tabs-tab-color              text colour
 *   --wcag-ui-tabs-tab-selected-color     text and underline colour of the selected tab
 *   --wcag-ui-tabs-tab-selected-bg-color  background of the selected tab
 *   --wcag-ui-tabs-tab-hover-bg-color     background on hover
 *   --wcag-ui-tabs-tab-height             overrides the height that `size` picks
 *   --wcag-ui-tabs-outline-color          border of the selected "outlined" tab
 *   --wcag-ui-tabs-focus-color            focus ring (falls back to --wcag-ui-focus-color)
 *   --wcag-ui-tabs-font-family            (falls back to --wcag-ui-font-family)
 *
 * Parts: indicator (the underline of the selected "underline" tab)
 */
class WCAGUITab extends HTMLElement {
  static #template = document.createElement("template");
  static {
    this.#template.innerHTML = html`
      <style>
        :host {
          /* Private: size, color and variant rules below change these */
          --_height: 2.5rem;
          --_selected-color: var(--wcag-ui-tabs-tab-selected-color, #212121);
          --_selected-bg: var(--wcag-ui-tabs-tab-selected-bg-color, transparent);

          position: relative;
          display: inline-flex;
          box-sizing: border-box;
          margin: 0;
          padding-inline: .75rem;
          align-items: center;
          justify-content: center;
          font-family: var(--wcag-ui-tabs-font-family, var(--wcag-ui-font-family, system-ui, sans-serif));
          font-size: .875rem;
          font-weight: 400;
          height: var(--wcag-ui-tabs-tab-height, var(--_height));
          color: var(--wcag-ui-tabs-tab-color, #52525b);
          border: 1px solid transparent;
          border-radius: .25rem;
          background-color: transparent;
          cursor: pointer;
          user-select: none;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        /* ── Variants ── */
        /* These only choose the selected look; States applies it. */
        :host([data-variant="enclosed"]),
        :host([data-variant="outlined"]) {
          --_selected-bg: var(--wcag-ui-tabs-tab-selected-bg-color, #fff);
        }

        :host([data-variant="filled"]) {
          --_selected-bg: var(--wcag-ui-tabs-tab-selected-bg-color, #f4f4f5);
        }

        /* ── Colors ── */
        :host([data-color="primary"]) {
          --_selected-color: var(--wcag-ui-tabs-tab-selected-color, #2563eb);
        }

        /* ── Sizes ── */
        :host([data-size="sm"]) { --_height: 2rem; }
        :host([data-size="lg"]) { --_height: 3rem; }

        /* ── Shapes ── */
        :host([data-shape="square"]) { border-radius: 0; }
        :host([data-shape="pill"]) { border-radius: 9999px; }

        /* ── Layouts ── */
        :host([data-full-width]) { flex: 1; }

        /* ── States ── */
        :host([aria-selected="true"]) {
          color: var(--_selected-color);
          font-weight: 600;
        }

        .indicator {
          display: none;
          position: absolute;
          bottom: -1px;
          left: 0;
          z-index: 10;
          height: 2px;
          width: 100%;
          background-color: var(--_selected-color);
          pointer-events: none;
        }

        :host([data-variant="underline"][aria-selected="true"]) .indicator {
          display: block;
        }

        :host([data-variant="enclosed"][aria-selected="true"]),
        :host([data-variant="filled"][aria-selected="true"]) {
          background-color: var(--_selected-bg);
          box-shadow: 0 1px 2px color-mix(in srgb, #18181b 10%, transparent), 0 0 1px color-mix(in srgb, #18181b 20%, transparent);
        }

        /* Opens into the panel below: no bottom border, square bottom corners */
        :host([data-variant="outlined"][aria-selected="true"]) {
          border: 1px solid var(--wcag-ui-tabs-outline-color, #c5c5cb);
          border-bottom: none;
          margin-bottom: -1px;
          background-color: var(--_selected-bg);
          border-bottom-left-radius: 0;
          border-bottom-right-radius: 0;
          z-index: 2;
        }

        /* A full pill makes no sense for a tab that joins the panel: use the panel's corner radius instead */
        :host([data-variant="outlined"][data-shape="pill"][aria-selected="true"]) {
          border-top-left-radius: var(--wcag-ui-tabs-panel-radius, .5rem);
          border-top-right-radius: var(--wcag-ui-tabs-panel-radius, .5rem);
        }

        /* Unselected tabs sit above the panel's top border, so the hover background must not paint over it */
        :host([data-variant="outlined"]:not([aria-selected="true"])) {
          background-clip: padding-box;
        }

        /* Pill tabs keep all four rounded corners, so they float just above the line */
        :host([data-variant="outlined"]:not([aria-selected="true"], [data-shape="pill"])) {
          border-bottom-left-radius: 0;
          border-bottom-right-radius: 0;
        }

        :host(:not([aria-selected="true"], [disabled]):hover) {
          background-color: var(--wcag-ui-tabs-tab-hover-bg-color, #eee);
        }

        :host([disabled]) {
          opacity: .5;
          cursor: not-allowed;
        }

        :host(:focus-visible) {
          outline: 2px solid var(--wcag-ui-tabs-focus-color, var(--wcag-ui-focus-color, #007acc));
          outline-offset: -2px;
        }

        /* ── Accessibility ── */
        @media (forced-colors: active) {
          /* Backgrounds are forced away, so mark the selected tab with a system color instead */
          .indicator {
            background-color: Highlight;
          }

          :host([aria-selected="true"]) {
            border-color: Highlight;
          }
        }
      </style>
      <span class="indicator" part="indicator" aria-hidden="true"></span>
      <slot></slot>
    `;
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.appendChild(WCAGUITab.#template.content.cloneNode(true));
  }

  connectedCallback() {
    this.setAttribute("role", "tab");
    // Safe defaults until the parent wcag-ui-tabs has synced this tab
    if (!this.hasAttribute("aria-selected")) this.setAttribute("aria-selected", "false");
    if (!this.hasAttribute("tabindex")) this.setAttribute("tabindex", "-1");
  }

  /** @returns {string} */
  get value() {
    return this.getAttribute("value") ?? "";
  }
  set value(value) {
    this.setAttribute("value", String(value));
  }

  /** @returns {boolean} */
  get disabled() {
    return this.hasAttribute("disabled");
  }
  set disabled(value) {
    this.toggleAttribute("disabled", Boolean(value));
  }
}

if (!customElements.get("wcag-ui-tab")) {
  customElements.define("wcag-ui-tab", WCAGUITab);
}
