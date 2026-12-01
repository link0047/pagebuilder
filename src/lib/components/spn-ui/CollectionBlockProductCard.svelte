<script lang="ts">
  import ProductCard, { type Props as ProductCardProps } from "./ProductCard.svelte";

  export type Props = ProductCardProps;

  let {
    ...restProps
  }: Props = $props();
</script>

<wcag-ui-carousel-item>
  <ProductCard {...restProps} />
</wcag-ui-carousel-item>
