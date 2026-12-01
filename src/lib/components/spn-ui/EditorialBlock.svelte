<script lang="ts">
  import BlockSection, { type Props as BlockSectionProps } from "./BlockSection.svelte";

  export type Props = BlockSectionProps;

  let {
    children,
    footer,
    headings,
    headingGap,
    titleAlignment = "left",
    headingLevel = 2,
    title,
    // No default here: the shim must be able to tell "unset" from "md", or a
    // heading whose size was never chosen would migrate as an explicit "md".
    titleSize,
    titleColor,
    titleWeight,
    titleLink,
    backgroundColor,
    layout,
    hero,
    imagePlacement = "below",
    ...restProps
  }: Props = $props();
</script>

<BlockSection
  {headings}
  {headingGap}
  {titleAlignment}
  {headingLevel}
  {title}
  {titleSize}
  {titleColor}
  {titleWeight}
  {titleLink}
  backgroundColor={backgroundColor ?? undefined}
  {layout}
  {hero}
  {imagePlacement}
  {footer}
  {...restProps}
>
  <div class="spn-ui-editorial-block__container">
    {@render children?.()}
  </div>
</BlockSection>

<style>
  .spn-ui-editorial-block__container {
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    gap: 1rem;
    container-type: inline-size;
  }

  @media (max-width: 640px) {
    .spn-ui-editorial-block__container {
      gap: 0.5rem;
    }
  }
</style>
