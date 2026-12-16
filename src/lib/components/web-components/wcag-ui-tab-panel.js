export {};

/**
 * @param {TemplateStringsArray} strings
 * @param {any[]} values
 * @returns {string}
 */
const html = (strings, ...values) => String.raw(strings, ...values);

/**
 * wcag-ui-tab-panel
 *
 * The content for one tab. The parent `wcag-ui-tabs` pairs it with the `wcag-ui-tab` that has
 * the same `value`, shows it while that tab is selected and hides it otherwise (`hidden`).
 *
 * Attributes:
 *   value  {string} - The `value` of the tab this panel belongs to.
 *
 * Slots:
 *   (default) - The panel content.
 *
 * CSS custom properties:
 *   --wcag-ui-tabs-panel-padding-inline  (default: .5rem, 0 for "underline")
 *   --wcag-ui-tabs-panel-padding-block   (default: .5rem)
 *   --wcag-ui-tabs-panel-radius          corner radius of the "outlined" panel
 *   --wcag-ui-tabs-outline-color         border of the "outlined" panel
 */
class WCAGUITabPanel extends HTMLElement {
  static #template = document.createElement("template");
  static {
    this.#template.innerHTML = html`
      <style>
        :host {
          --_padding-inline: .5rem;

          display: block;
          box-sizing: border-box;
          padding-inline: var(--wcag-ui-tabs-panel-padding-inline, var(--_padding-inline));
          padding-block: var(--wcag-ui-tabs-panel-padding-block, .5rem);
        }

        /* ── Variants ── */
        :host([data-variant="underline"]) {
          --_padding-inline: 0;
        }

        /* The top border is the rule the tabs sit on (the list overlaps it by 1px) */
        :host([data-variant="outlined"]) {
          border: 1px solid var(--wcag-ui-tabs-outline-color, #c5c5cb);
          border-radius: var(--wcag-ui-tabs-panel-radius, .5rem);
        }

        /* The first tab is selected, so its edge continues into the panel's: no rounded corner there */
        :host([data-variant="outlined"][data-flush-start]) {
          border-top-left-radius: 0;
        }

        /* ── States ── */
        :host([hidden]) {
          display: none;
        }
      </style>
      <slot></slot>
    `;
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.appendChild(WCAGUITabPanel.#template.content.cloneNode(true));
  }

  connectedCallback() {
    this.setAttribute("role", "tabpanel");
    this.setAttribute("tabindex", "0");
  }

  /** @returns {string} */
  get value() {
    return this.getAttribute("value") ?? "";
  }
  set value(value) {
    this.setAttribute("value", String(value));
  }
}

if (!customElements.get("wcag-ui-tab-panel")) {
  customElements.define("wcag-ui-tab-panel", WCAGUITabPanel);
}
