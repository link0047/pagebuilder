<script lang="ts">
  import Menu, { type Props as MenuProps } from "#lib/components/wcag-ui/Menu.svelte";

  // The editor's menus all use this, so they share one look: the rounded, bordered menu the account menu
  // introduced. Everything Menu takes passes straight through.
  let { class: className, open = $bindable(false), ref = $bindable(), children, ...restProps }: MenuProps = $props();
</script>

<Menu bind:open bind:ref class={["app-menu", className]} {...restProps}>
  {@render children?.()}
</Menu>

<style>
  /* The menu, its submenu and their items take the look from these variables. A submenu is a DOM child of
     its menu, so it inherits them. :global because the class lands on Menu's own element; the doubled class
     beats a menu's own single-class overrides whatever order the styles load in. */
  :global(.wcag-ui-menu.app-menu) {
    --wcag-ui-menu-border-radius: 1rem;
    --wcag-ui-menu-border-width: 1px;
    --wcag-ui-menu-border-color: #d9dce3;
    --wcag-ui-menu-padding-block: .5rem;
    --wcag-ui-menu-padding-inline: .5rem;
    --wcag-ui-menu-box-shadow: 0 8px 24px -6px rgba(30, 40, 70, .22), 0 2px 6px rgba(0, 0, 0, .1);
    --wcag-ui-menuitem-height: 2.5rem;
    --wcag-ui-menuitem-border-radius: .625rem;
    --wcag-ui-menuitem-hover-bg-color: #e4eaf7;
    --wcag-ui-menuitem-shortcut-color: #5f6675;
  }
</style>
