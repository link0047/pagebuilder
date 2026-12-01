<script lang="ts">
  import { BRAND_IDS, type BrandId } from "#lib/types/builds.types.js";
  import { TEAMS, type ManagedUser } from "#lib/types/roles.types.js";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import Select from "#lib/components/wcag-ui/Select.svelte";
  import CheckboxField from "./CheckboxField.svelte";

  const BRAND_LABELS: Record<BrandId, string> = { spencers: "Spencer's", spirit: "Spirit" };
  // The same dots the Users and Profile pages use.
  const BRAND_DOTS: Record<BrandId, string> = { spencers: "#0f9d94", spirit: "#e8710a" };

  type Props = {
    open: boolean;
    user: ManagedUser | null;
    saving?: boolean;
    error?: string;
    onsave: (details: { team: string | null; brands: BrandId[] }) => void;
  };

  let { open = $bindable(false), user, saving = false, error = "", onsave }: Props = $props();

  let team = $state("");
  let brands = $state<BrandId[]>([]);

  // Each time the dialog opens it starts from the person's saved details.
  $effect(() => {
    if (open && user) {
      team = user.team ?? "";
      brands = user.brands.filter((b): b is BrandId => (BRAND_IDS as readonly string[]).includes(b));
    }
  });

  function toggle(brand: BrandId, on: boolean) {
    brands = on ? [...brands, brand] : brands.filter((b) => b !== brand);
  }
</script>

<Dialog title={user ? `Edit ${user.name || user.email}` : "Edit details"} bind:open>
  <form
    id="user-details-form"
    class="app-user-details"
    onsubmit={(event) => {
      event.preventDefault();
      onsave({ team: team || null, brands });
    }}
  >
    {#if user?.name}
      <p class="app-user-details__email">{user.email}</p>
    {/if}

    <Select indicator="chevron" shape="curved" label="Team" bind:value={team}>
      <option value="">No team</option>
      {#each TEAMS as option (option)}
        <option value={option}>{option}</option>
      {/each}
    </Select>

    <fieldset class="app-user-details__brands">
      <legend>Usually works on</legend>
      <p class="app-user-details__hint">Only a label. Everyone can see every brand.</p>
      <div class="app-user-details__options">
        {#each BRAND_IDS as brand (brand)}
          <CheckboxField
            bordered
            label={BRAND_LABELS[brand]}
            checked={brands.includes(brand)}
            onchange={(event) => toggle(brand, event.currentTarget.checked)}
          >
            {#snippet leading()}
              <span class="app-user-details__dot" style:background-color={BRAND_DOTS[brand]}></span>
            {/snippet}
          </CheckboxField>
        {/each}
      </div>
    </fieldset>

    {#if error}
      <p class="app-user-details__error" role="alert">{error}</p>
    {/if}
  </form>

  {#snippet footer()}
    <div class="app-user-details__actions">
      <Button variant="ghost" onclick={() => (open = false)} disabled={saving}>Cancel</Button>
      <Button type="submit" form="user-details-form" color="primary" loading={saving}>Save</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  .app-user-details {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .app-user-details__email {
    margin: 0;
    color: #5d5d5d;
    font-size: .875rem;
  }

  .app-user-details__brands {
    display: flex;
    flex-direction: column;
    gap: .25rem;
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }

  /* Same weight and size as the Team label above it. */
  .app-user-details__brands legend {
    margin-block-end: .25rem;
    padding: 0;
    font: inherit;
    font-weight: 400;
  }

  .app-user-details__hint {
    margin: 0 0 .5rem;
    font-size: .875rem;
    color: #5d5d5d;
  }

  .app-user-details__options {
    display: flex;
    flex-direction: column;
    gap: .5rem;
  }

  .app-user-details__dot {
    flex: none;
    inline-size: .625rem;
    block-size: .625rem;
    border-radius: 50%;
  }

  .app-user-details__actions {
    display: flex;
    justify-content: flex-end;
    gap: .5rem;
    inline-size: 100%;
  }

  .app-user-details__error {
    margin: 0;
    color: #b00020;
  }
</style>
