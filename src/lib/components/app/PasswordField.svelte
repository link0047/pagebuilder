<script lang="ts">
  import Textfield, { type Props as TextfieldProps } from "#lib/components/wcag-ui/Textfield.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";

  // `error`, `invalid` and `autocomplete` pass straight through to Textfield.
  // Use autocomplete="current-password" on login and "new-password" on signup
  // and reset so password managers behave.
  type Props = Omit<TextfieldProps, "type" | "leading" | "trailing" | "label"> & {
    label?: string;
  };

  let {
    label = "Password",
    value = $bindable(),
    ref = $bindable(null),
    class: className,
    ...restProps
  }: Props = $props();

  let passwordVisible = $state(false);
  const inputType = $derived(passwordVisible ? "text" : "password");

  // The toggle has nothing to reveal until something is typed. Clearing the field hides the password again,
  // so the next one starts hidden.
  const hasValue = $derived(value !== undefined && value !== null && `${value}`.length > 0);

  $effect(() => {
    if (!hasValue) passwordVisible = false;
  });
</script>

{#snippet toggle()}
  <Button
    shape="rounded-square"
    size="sm"
    variant="ghost"
    class="app-password-field__toggle"
    aria-label={passwordVisible ? "Hide password" : "Show password"}
    onclick={() => (passwordVisible = !passwordVisible)}
  >
    <!-- The eye is shown while the password is hidden (press to show it), the slashed eye while it shows. -->
    <Icon size={20}>
      <g class="app-password-field__glyph">
        {#if passwordVisible}
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          <path d="M3 3l18 18" />
        {:else}
          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        {/if}
      </g>
    </Icon>
  </Button>
{/snippet}

<!-- `type` comes after the spread so a stray `type` in restProps can't win. -->
<Textfield
  {label}
  shape="curved"
  bind:value
  bind:ref
  class={["app-password-field", className]}
  {...restProps}
  type={inputType}
  trailing={hasValue ? toggle : undefined}
/>

<style>
  /* Both classes are passed into child components, so Svelte can't scope them. */

  /* Textfield sizes its end padding for a 1.25rem icon; this button is 2rem. */
  :global(.app-password-field) {
    --wcag-ui-textfield-icon-size: 2rem;
    --wcag-ui-field-label-font-weight: 600;
  }

  /* Field declares its gap on its own element (the class lands there), so this needs two classes to win. */
  :global(.wcag-ui-field.app-password-field) {
    --wcag-ui-field-gap: .375rem;
  }

  /* These are outline icons: stroked, not filled. Icon's fill variable is turned off so it can't fill the shapes in. */
  :global(.app-password-field__toggle) {
    --wcag-ui-icon-fill: none;
  }

  .app-password-field__glyph {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* The extra class raises specificity above Button's ghost variant. */
  :global(.wcag-ui-button.app-password-field__toggle) {
    --wcag-ui-button-hover-bg-color: transparent;
    --wcag-ui-button-hover-border-color: transparent;
  }
</style>
