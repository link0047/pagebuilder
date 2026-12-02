<script lang="ts">
  import type { BrandId, SavedSectionVisibility } from "#lib/types/builds.types.ts";
  import { BRANDS } from "#lib/components/app/build-helpers.ts";

  type Props = {
    value: SavedSectionVisibility;
    brand: BrandId;
    /** Read by assistive technology only. */
    legend?: string;
  };

  // Who can find a saved section: the two radio cards the Sharing settings and Save to library dialogs share.
  let { value = $bindable("private"), brand, legend = "Share with" }: Props = $props();

  const uid = $props.id();

  const options = $derived<{ value: SavedSectionVisibility; title: string; description: string }[]>([
    { value: "private", title: "Only me", description: "Private until you share it" },
    {
      value: "brand",
      title: `Everyone on ${BRANDS[brand].label}`,
      description: `Anyone with ${BRANDS[brand].label} access`,
    },
  ]);
</script>

<fieldset class="app-visibility-choice">
  <legend class="app-visibility-choice__legend">{legend}</legend>
  {#each options as option (option.value)}
    <label class="app-visibility-choice__choice">
      <input
        class="app-visibility-choice__radio"
        type="radio"
        name="{uid}-visibility"
        value={option.value}
        checked={value === option.value}
        onchange={() => (value = option.value)}
      />
      <span class="app-visibility-choice__text">
        <span class="app-visibility-choice__title">{option.title}</span>
        <span class="app-visibility-choice__description">{option.description}</span>
      </span>
    </label>
  {/each}
</fieldset>

<style>
  :root {
    --app-visibility-choice-border-color: #8b929c;
    --app-visibility-choice-selected-border-color: #2a508f;
    --app-visibility-choice-selected-bg-color: #f1f5fc;
    --app-visibility-choice-muted-color: #5d5d5d;
  }

  .app-visibility-choice {
    display: flex;
    flex-direction: column;
    gap: .75rem;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .app-visibility-choice__legend {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .app-visibility-choice__choice {
    display: flex;
    align-items: flex-start;
    gap: .75rem;
    padding: .875rem 1rem;
    border: 2px solid var(--app-visibility-choice-border-color);
    border-radius: .75rem;
    cursor: pointer;
  }

  .app-visibility-choice__choice:has(:checked) {
    border-color: var(--app-visibility-choice-selected-border-color);
    background-color: var(--app-visibility-choice-selected-bg-color);
  }

  .app-visibility-choice__choice:has(:focus-visible) {
    outline: 2px solid var(--wcag-ui-focus-color, #007acc);
    outline-offset: 2px;
  }

  .app-visibility-choice__radio {
    flex: none;
    inline-size: 1.25rem;
    block-size: 1.25rem;
    margin: .125rem 0 0;
    accent-color: var(--app-visibility-choice-selected-border-color);
  }

  .app-visibility-choice__text {
    display: flex;
    flex-direction: column;
    gap: .125rem;
  }

  .app-visibility-choice__title {
    font-weight: 600;
  }

  .app-visibility-choice__description {
    color: var(--app-visibility-choice-muted-color);
    font-size: .8125rem;
  }
</style>
