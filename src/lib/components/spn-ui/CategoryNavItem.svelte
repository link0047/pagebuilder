<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children"> & {
    /** The category's name. */
    text?: string;
    /** Where it goes. An item with no link draws the same but isn't a link. */
    href?: string;
    /** Image URL (Scene7). */
    image?: string;
    /** The name is already next to the image, so the image is decorative unless this says otherwise. */
    alt?: string;
  };
</script>

<script lang="ts">
  // The look (chip or plain, size, shape) comes from the CategoryNav around it. The element is defined in
  // web-components/spn-ui-category-nav.js, which the nav loads.
  let { text, href, image, alt, ...restProps }: Props = $props();

  const link = $derived(href?.trim() || undefined);
  const source = $derived(image?.trim() || undefined);
</script>

<!-- The editor's data-component-* attributes land on the list item, which is the box it outlines and drags.
     The role is written here so an exported page has it before the script runs. -->
<spn-ui-category-nav-item role="listitem" {...restProps}>
  <svelte:element this={link ? "a" : "span"} class="spn-ui-category-nav__item" href={link}>
    {#if source}
      <img class="spn-ui-category-nav__image" src={source} alt={alt?.trim() ?? ""} width="240" height="240" loading="lazy" decoding="async" />
    {/if}
    <span class="spn-ui-category-nav__label">{text}</span>
  </svelte:element>
</spn-ui-category-nav-item>
