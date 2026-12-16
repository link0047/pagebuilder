export {};

/**
 * @param {TemplateStringsArray} strings
 * @param {any[]} values
 * @returns {string}
 */
const html = (strings, ...values) => String.raw(strings, ...values);

/**
 * wcag-ui-tab-list
 *
 * The `role="tablist"` row that holds the tabs. Its look follows the variant of the parent
 * `wcag-ui-tabs`, which also labels it from its `heading` attribute and handles arrow keys.
 *
 * Slots:
 *   (default) - `wcag-ui-tab` elements.
 *
 * CSS custom properties:
 *   --wcag-ui-tabs-gap               space between tabs (default: 0)
 *   --wcag-ui-tabs-line-color        the rule the "underline" tabs sit on
 *   --wcag-ui-tabs-enclosed-bg-color background of the "enclosed" list
 *   --wcag-ui-tabs-container-radius  corner radius of the "enclosed" list
 *
 * Parts: line (the rule under the "underline" tabs)
 */
class WCAGUITabList extends HTMLElement {
  static #template = document.createElement("template");
  static {
    this.#template.innerHTML = html`
      <style>
        :host {
          position: relative;
          display: flex;
          flex-flow: row wrap;
          box-sizing: border-box;
          gap: var(--wcag-ui-tabs-gap, 0);
          width: fit-content;
          margin-bottom: -1px;
          z-index: 1;
        }

        /* The rule the selected tab sits on. Outlined has none: the panel's top border is that rule. */
        .line {
          display: none;
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          border-bottom: 1px solid var(--wcag-ui-tabs-line-color, #e4e4e7);
          pointer-events: none;
        }

        :host([data-variant="underline"]) {
          width: 100%;
        }

        :host([data-variant="underline"]) .line {
          display: block;
        }

        :host([data-variant="enclosed"]) {
          padding: .25rem;
          border-radius: var(--wcag-ui-tabs-container-radius, .5rem);
          background-color: var(--wcag-ui-tabs-enclosed-bg-color, #f4f4f5);
        }

        :host([data-full-width]) {
          width: 100%;
        }
      </style>
      <div class="line" part="line"></div>
      <slot></slot>
    `;
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.appendChild(WCAGUITabList.#template.content.cloneNode(true));
  }

  connectedCallback() {
    this.setAttribute("role", "tablist");
  }
}

if (!customElements.get("wcag-ui-tab-list")) {
  customElements.define("wcag-ui-tab-list", WCAGUITabList);
}
