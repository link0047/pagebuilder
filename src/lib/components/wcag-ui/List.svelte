<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type Props = HTMLAttributes<HTMLUListElement> & {
    ref?: HTMLUListElement | null;
    children?: Snippet;
  };

  let {
    ref = $bindable(),
    children,
    class: className,
    ...restProps
  }: Props = $props();
</script>

<!-- role="list" keeps list semantics in Safari/VoiceOver when list-style is none -->
<ul
  bind:this={ref}
  role="list"
  {...restProps}
  class={["wcag-ui-list", className]}
>
  {@render children?.()}
</ul>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-list-list-style: none;
    --wcag-ui-list-flex-direction: column;
    --wcag-ui-list-padding: 0;
    --wcag-ui-list-margin: 0;
  }

  /* ── Base ── */
  .wcag-ui-list {
    list-style: var(--wcag-ui-list-list-style);
    margin: var(--wcag-ui-list-margin);
    padding: var(--wcag-ui-list-padding);
    display: flex;
    flex-direction: var(--wcag-ui-list-flex-direction);
  }
</style>
