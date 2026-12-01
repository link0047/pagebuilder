<script lang="ts">
  import BlockSection, { type Props as BlockSectionProps } from "./BlockSection.svelte";

  export type Props = BlockSectionProps & {
    blockId?: string;
  };

  const uid = $props.id();

  let {
    headings,
    headingGap,
    titleAlignment = "center",
    headingLevel = 2,
    title,
    // No default: the shim must tell "unset" from "md", or an unset size would
    // migrate as an explicit token.
    titleSize,
    titleColor,
    titleWeight,
    titleLink,
    backgroundColor,
    layout,
    hero,
    imagePlacement = "above",
    blockId = `spn-ui-recblock-${uid}`,
    ...restProps
  }: Props = $props();

  const items = Array(6).fill(null);

  const inlineStyle = $derived(
    [`padding-inline: 1rem`].join("; ")
  );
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
  {backgroundColor}
  {layout}
  {hero}
  {imagePlacement}
  data-component="RecommendationBlock"
  data-block-id={blockId}
  style={inlineStyle}
  {...restProps}
>
  <div class="spn-ui-rec-block__grid">
    {#each items as _}
      <div class="spn-ui-rec-block__card">
        <div class="spn-ui-rec-block__image"></div>
        <div class="spn-ui-rec-block__line spn-ui-rec-block__line--short"></div>
        <div class="spn-ui-rec-block__line spn-ui-rec-block__line--long"></div>
        <div class="spn-ui-rec-block__line spn-ui-rec-block__line--medium"></div>
        <div class="spn-ui-rec-block__footer">
          <div class="spn-ui-rec-block__line spn-ui-rec-block__line--price"></div>
          <div class="spn-ui-rec-block__pill"></div>
        </div>
      </div>
    {/each}
  </div>
</BlockSection>

<style>
  .spn-ui-rec-block__grid {
    --spn-ui-rec-block-columns: 2;
    --spn-ui-rec-block-peek: 0.5;
    --spn-ui-rec-block-gap: 0.75rem;

    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: calc(
      (100% - (var(--spn-ui-rec-block-columns) + var(--spn-ui-rec-block-peek) - 1) * var(--spn-ui-rec-block-gap))
      / (var(--spn-ui-rec-block-columns) + var(--spn-ui-rec-block-peek))
    );
    gap: var(--spn-ui-rec-block-gap);
    overflow-x: hidden;
    overflow-y: hidden;
  }

  .spn-ui-rec-block__card {
    background: #f5f5f5;
    border-radius: 0.75rem;
    padding: 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .spn-ui-rec-block__image {
    width: 100%;
    aspect-ratio: 1;
    background: #e8e8e8;
    border-radius: 0.5rem;
  }

  .spn-ui-rec-block__line {
    height: 0.625rem;
    background: #e8e8e8;
    border-radius: 0.25rem;
  }

  .spn-ui-rec-block__line--short  { width: 50%; }
  .spn-ui-rec-block__line--medium { width: 65%; }
  .spn-ui-rec-block__line--long   { width: 85%; }
  .spn-ui-rec-block__line--price  { width: 35%; height: 0.875rem; }

  .spn-ui-rec-block__pill {
    height: 1.5rem;
    width: 30%;
    background: #e8e8e8;
    border-radius: 99rem;
  }

  .spn-ui-rec-block__footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  @media (min-width: 668px) {
    .spn-ui-rec-block__grid {
      --spn-ui-rec-block-columns: 4;
      --spn-ui-rec-block-peek: 0;
    }
  }

  @media (min-width: 1025px) {
    .spn-ui-rec-block__grid {
      --spn-ui-rec-block-columns: 6;
      --spn-ui-rec-block-peek: 0;
    }
  }
</style>
