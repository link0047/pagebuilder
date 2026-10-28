<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLLiAttributes } from "svelte/elements";

  export type Props = HTMLLiAttributes & {
    leading?: Snippet;
    trailing?: Snippet;
    children?: Snippet;
  };

  let {
    leading,
    trailing,
    children,
    class: className,
    ...restProps
  }: Props = $props();
</script>

<li
  {...restProps}
  class={["wcag-ui-list-item", className]}
>
  {#if leading}
    <div class="wcag-ui-list-item__leading">
      {@render leading()}
    </div>
  {/if}
  <div class="wcag-ui-list-item__content">
    {@render children?.()}
  </div>
  {#if trailing}
    <div class="wcag-ui-list-item__trailing">
      {@render trailing()}
    </div>
  {/if}
</li>

<style>
  /* ── Base ── */
  .wcag-ui-list-item {
    position: relative;
    display: flex;
    box-sizing: border-box;
    align-items: center;
    min-height: var(--wcag-ui-list-item-min-height, 2.5rem);
    padding-inline: var(--wcag-ui-list-item-padding-inline, 0.5rem);
    gap: var(--wcag-ui-list-item-gap, 0.5rem);
    border: var(--wcag-ui-list-item-border-width, 1px) solid var(--wcag-ui-list-item-border-color, #ddd);
    background-color: var(--wcag-ui-list-item-bg-color, #fff);
  }

  /* ── Elements ── */
  .wcag-ui-list-item__content {
    flex: 1;
    min-width: 0;
  }

  /* ── Layouts ── */
  /* Collapse the shared border between neighbouring items */
  .wcag-ui-list-item:not(:first-child) {
    margin-block-start: calc(-1 * var(--wcag-ui-list-item-border-width, 1px));
  }
</style>
