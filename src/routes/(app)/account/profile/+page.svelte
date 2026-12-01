<script lang="ts">
  import { onMount } from "svelte";
  import { updateProfile } from "#lib/api/account.remote.js";
  import { getProfile } from "#lib/api/settings.remote.js";
  import type { Profile } from "#lib/types/settings.types.js";
  import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "#lib/types/roles.types.js";
  import { updateProfileSchema } from "#lib/schema/account.js";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import { createFormGuard, type GuardedForm } from "#lib/components/app/form-guard.svelte.ts";
  import AvatarUploader from "#lib/components/app/AvatarUploader.svelte";
  import { getInitials } from "#lib/utils/getInitials.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import { getAccountContext } from "#lib/components/app/account/account-context.ts";

  const appState = getAppState();
  const { notify } = getAccountContext();

  const BRAND_LABELS: Record<string, string> = { spencers: "Spencer's", spirit: "Spirit" };
  // The dot beside each brand, the same as the Users page.
  const BRAND_DOTS: Record<string, string> = { spencers: "#0f9d94", spirit: "#e8710a" };

  // raw: it is only read, so it doesn't have to be a reactive proxy.
  let profile = $state.raw<Profile | null>(null);

  async function loadProfile() {
    try {
      profile = await getProfile();
    } catch (error) {
      console.error("Failed to load profile", error);
      notify("Couldn't load your team and brands. Try again.");
    }
  }

  const profileForm = updateProfile.preflight(updateProfileSchema);
  const profileGuard = createFormGuard(profileForm as unknown as GuardedForm);

  // The field starts with the saved name. It runs once, so typing is never overwritten.
  profileForm.fields.name.set(appState.user?.name ?? "");

  onMount(() => {
    // If the field came up empty (a reload that kept the form's old state), fill it.
    if (!profileForm.fields.name.value()) profileForm.fields.name.set(appState.user?.name ?? "");
    loadProfile();
  });

  const handleProfile = profileForm.enhance(async ({ submit }) => {
    try {
      await submit();
    } catch (error) {
      console.error("Failed to update profile", error);
      return void notify("Couldn't save your display name. Try again.");
    }

    const result = profileForm.result;
    if (result?.ok && result.name) {
      appState.updateUser({ name: result.name });
      notify("Your display name was saved.");
    } else {
      notify(result?.error ?? "Couldn't save your display name. Try again.");
    }
  });
</script>

<svelte:head>
  <title>Profile - My account - Page Builder</title>
</svelte:head>

<section class="app-account-page__panel" aria-labelledby="account-heading-profile">
  <header class="app-account-page__header">
    <h2 id="account-heading-profile" class="app-account-page__heading">Profile</h2>
    <p class="app-account-page__hint app-account-page__hint--flush">How you appear to the rest of the team.</p>
  </header>
  <!-- Saves on its own, so it sits outside the name form and doesn't wait for Save name. -->
  <AvatarUploader
    image={appState.user?.image}
    initials={getInitials(appState.user?.name ?? "")}
    onsaved={(image) => appState.updateUser({ image })}
  />
  <form
    class="app-account-page__form"
    {...handleProfile}
    onsubmit={profileGuard.onsubmit}
    oninput={profileGuard.oninput}
    onfocusin={profileGuard.onfocusin}
    onfocusout={profileGuard.onfocusout}
  >
    <div class="app-account-page__pair">
      <Textfield
        label="Display name"
        shape="curved"
        autocomplete="name"
        description="Shown to your teammates on builds, comments and in the header."
        {...profileForm.fields.name.as("text")}
        error={profileGuard.error("name")}
      />
      <Textfield
        label="Email"
        shape="curved"
        type="email"
        readonly
        value={appState.user?.email ?? ""}
        description="This is how you sign in. Ask an admin if it needs to change."
      />
    </div>

    <div class="app-account-page__actions">
      <Button type="submit" loading={Boolean(profileForm.pending)}>Save changes</Button>
    </div>

  </form>

  <!-- Set by an admin, so it is information and not part of the form above. Everyone sees it. -->
  <section class="app-account-page__access" aria-labelledby="account-access-heading">
    <div class="app-account-page__heading-group">
      <h3 id="account-access-heading" class="app-account-page__subheading">Your access</h3>
      <p class="app-account-page__hint app-account-page__hint--flush">
        {#if appState.can("manageUsers")}
          Set yours, and everyone else's, on the <a href="/users" class="app-account-page__link">Users</a> page.
        {:else}
          An admin sets these. Everyone can see every brand.
        {/if}
      </p>
    </div>
    <dl class="app-account-page__facts">
      <div>
        <dt>Role</dt>
        <dd>
          <span class="app-account-page__fact-value">{ROLE_LABELS[appState.role]}</span>
          <span class="app-account-page__hint app-account-page__hint--flush">{ROLE_DESCRIPTIONS[appState.role]}</span>
        </dd>
      </div>
      <div>
        <dt>Team</dt>
        <dd>
          {#if !profile}
            <span class="app-account-page__muted">Loading…</span>
          {:else if profile.team}
            <Chip size="sm">{profile.team}</Chip>
          {:else}
            <span class="app-account-page__muted">Not set</span>
          {/if}
        </dd>
      </div>
      <div>
        <dt>Usually works on</dt>
        <dd>
          {#if !profile}
            <span class="app-account-page__muted">Loading…</span>
          {:else if profile.brands.length > 0}
            <span class="app-account-page__chips">
              {#each profile.brands as brand (brand)}
                <Chip size="sm">
                  {#snippet start()}
                    <span class="app-account-page__dot" style:background-color={BRAND_DOTS[brand] ?? "#8b929c"}></span>
                  {/snippet}
                  {BRAND_LABELS[brand] ?? brand}
                </Chip>
              {/each}
            </span>
          {:else}
            <span class="app-account-page__muted">Not set</span>
          {/if}
        </dd>
      </div>
    </dl>
  </section>
</section>
