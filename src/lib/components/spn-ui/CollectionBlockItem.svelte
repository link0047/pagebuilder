<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type Props = HTMLAttributes<HTMLElement> & {
    children?: Snippet;
  };

  let { children, ...restProps }: Props = $props();
</script>

<wcag-ui-carousel-item {...restProps}>
  {@render children?.()}
</wcag-ui-carousel-item>
