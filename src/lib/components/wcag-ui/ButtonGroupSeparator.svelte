<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { getButtonGroupContext } from "./button-group-context";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children">;

  let { class: className, ...restProps }: Props = $props();

  const group = getButtonGroupContext();
</script>

<!-- A drawn edge between two members. It says nothing a screen reader needs, so it is hidden from them. -->
<div
  aria-hidden="true"
  {...restProps}
  class={["wcag-ui-button-group-separator", group?.orientation === "vertical" && "wcag-ui-button-group-separator--horizontal", className]}
></div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-button-group-separator-color: rgb(255 255 255 / .45);
    --wcag-ui-button-group-separator-width: 1px;
  }

  /* ── Base ── */
  /* Runs the full height of a horizontal group */
  .wcag-ui-button-group-separator {
    flex: none;
    align-self: stretch;
    width: var(--wcag-ui-button-group-separator-width);
    background-color: var(--wcag-ui-button-group-separator-color);
    z-index: 1;
  }

  /* ── Layouts ── */
  /* Runs the full width of a vertical group */
  .wcag-ui-button-group-separator--horizontal {
    width: auto;
    height: var(--wcag-ui-button-group-separator-width);
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .wcag-ui-button-group-separator {
      background-color: ButtonBorder;
    }
  }
</style>
