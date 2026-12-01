<script lang="ts">
  import type { ChildOption } from "#lib/components/app/component-registry.ts";

  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import AppMenu from "./AppMenu.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";

  type Props = {
    options: ChildOption[];
    /** The button that opens the menu. */
    anchor?: HTMLElement | null;
    onselect: (option: ChildOption) => void;
  };

  let { options, anchor, onselect }: Props = $props();
</script>

<AppMenu class="app-add-child-menu" {anchor}>
  {#each options as option (option.childName + option.label)}
    <MenuItem class="app-add-child-menu__item" onclick={() => onselect(option)}>
      {#snippet leading()}
        {#if option.icon}
          <span class="app-add-child-menu__icon" aria-hidden="true">
            <Icon size="1.25rem"><use href="#{option.icon}" /></Icon>
          </span>
        {/if}
      {/snippet}
      <span class="app-add-child-menu__text">
        <span class="app-add-child-menu__title">{option.label}</span>
        {#if option.description}
          <span class="app-add-child-menu__description">{option.description}</span>
        {/if}
      </span>
    </MenuItem>
  {/each}
</AppMenu>

<style>
  /* ── Variables ── */
  .app-add-child-menu__text {
    --app-add-child-menu-width: 17rem;
    --app-add-child-menu-icon-color: #2a508f;
    --app-add-child-menu-title-color: #171717;
    --app-add-child-menu-title-font-size: 1rem;
    --app-add-child-menu-title-font-weight: 700;
    --app-add-child-menu-description-color: #525252;
    --app-add-child-menu-description-font-size: .875rem;
  }

  /* ── Elements ── */
  /* The menu's padding insets the rows, so a hovered row stops short of the menu's edge. Its radius
     is the menu's minus that padding, which keeps the two corners concentric. :global because
     both classes land on the library components' own elements; the doubled class beats their
     single-class rules whatever order the styles load in. */
  :global(.wcag-ui-menu.app-add-child-menu) {
    --wcag-ui-menu-min-width: 18rem;
  }

  :global(.wcag-ui-menuitem.app-add-child-menu__item) {
    --wcag-ui-menuitem-height: auto;
    --wcag-ui-menuitem-padding-inline: .75rem;
    --wcag-ui-menuitem-hover-bg-color: #e8eefb;

    align-items: flex-start;
    gap: .875rem;
    padding-block: .625rem;
    border-radius: .625rem;
  }

  .app-add-child-menu__icon {
    display: flex;
    align-self: flex-start;
    padding-block-start: .125rem;
    color: var(--app-add-child-menu-icon-color, #2a508f);
    --wcag-ui-icon-fill: currentColor;
  }

  .app-add-child-menu__text {
    display: flex;
    flex-direction: column;
    gap: .125rem;
    inline-size: var(--app-add-child-menu-width);
    max-inline-size: 100%;
    white-space: normal;
    text-align: start;
  }

  .app-add-child-menu__title {
    color: var(--app-add-child-menu-title-color);
    font-size: var(--app-add-child-menu-title-font-size);
    font-weight: var(--app-add-child-menu-title-font-weight);
    line-height: 1.3;
  }

  .app-add-child-menu__description {
    color: var(--app-add-child-menu-description-color);
    font-size: var(--app-add-child-menu-description-font-size);
    line-height: 1.4;
  }
</style>
