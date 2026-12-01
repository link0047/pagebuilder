<script lang="ts">
  import Avatar from "#lib/components/wcag-ui/Avatar.svelte";
  import { avatarUrl } from "#lib/utils/avatar.ts";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import AppMenu from "./AppMenu.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";

  export type HelpAction = "account" | "tour" | "shortcuts" | "whats-new" | "contact";

  type Props = {
    name: string;
    email: string;
    initials: string;
    /** The profile photo, if there is one. The initials show when there is none or it fails to load. */
    image?: string | null;
    /** The spread attributes of `signout.enhance(...)`, so Sign out stays a real form post. */
    signoutForm: Record<string, unknown>;
    onaction: (action: HelpAction) => void;
  };

  let { name, email, initials, image = null, signoutForm, onaction }: Props = $props();

  let avatarRef = $state<HTMLButtonElement>();

  // The photo can fail to load. The initials show instead, and the next saved photo gets a fresh try.
  let failedSrc = $state<string | null>(null);
  const src = $derived(image && failedSrc !== image ? avatarUrl(image, 64) : undefined);
</script>

<!-- A wrapper, so the focus ring can be styled without Avatar having to forward a class. -->
<span class="app-account-menu__trigger" onerrorcapture={() => (failedSrc = image)}>
  <Avatar bind:ref={avatarRef} {src} text={initials} shape="circle" tag="button" aria-label="Account menu" />
</span>

{#if avatarRef}
  <AppMenu anchor={avatarRef} placement="right-end" class="app-account-menu">
    <div class="app-account-menu__identity">
      <span class="app-account-menu__name">{name}</span>
      <span class="app-account-menu__email">{email}</span>
    </div>

    <MenuItem onclick={() => onaction("account")}>
      {#snippet leading()}
        <Icon>
          <use href="#account-outline" />
        </Icon>
      {/snippet}
      My account
    </MenuItem>

    <div class="app-account-menu__separator" role="separator"></div>

    <MenuItem>
      {#snippet leading()}
        <Icon>
          <use href="#help-circle-outline" />
        </Icon>
      {/snippet}
      Help
      {#snippet submenu()}
        <MenuItem onclick={() => onaction("tour")}>Replay tour</MenuItem>
        <MenuItem shortcut="?" onclick={() => onaction("shortcuts")}>Keyboard shortcuts</MenuItem>
        <MenuItem onclick={() => onaction("whats-new")}>What is new</MenuItem>
        <MenuItem onclick={() => onaction("contact")}>Contact the Page Builder team</MenuItem>
      {/snippet}
    </MenuItem>

    <div class="app-account-menu__separator" role="separator"></div>

    <form {...signoutForm}>
      <MenuItem type="submit">
        {#snippet leading()}
          <Icon>
            <use href="#logout" />
          </Icon>
        {/snippet}
        <span class="app-account-menu__danger">Sign out</span>
      </MenuItem>
    </form>
  </AppMenu>
{/if}

<style>
  /* The ring sits 2px outside the avatar, and stays while the menu is open. */
  .app-account-menu__trigger {
    display: contents;
  }

  .app-account-menu__trigger > :global(button:focus-visible),
  .app-account-menu__trigger > :global(button[aria-expanded="true"]) {
    outline-offset: 2px;
  }

  /* ── Variables ── */
  :root {
    --app-account-menu-muted-color: #5a6272;
    --app-account-menu-separator-color: #e0e2e7;
    --app-account-menu-danger-color: #b22327;
  }

  /* ── Elements ── */
  .app-account-menu__identity {
    display: grid;
    gap: .125rem;
    padding: .5rem .75rem .625rem;
  }

  .app-account-menu__name {
    font-weight: 700;
  }

  .app-account-menu__email {
    color: var(--app-account-menu-muted-color);
    font-size: .875rem;
  }

  .app-account-menu__separator {
    height: 1px;
    margin-block: .25rem;
    background: var(--app-account-menu-separator-color);
  }

  .app-account-menu__danger {
    color: var(--app-account-menu-danger-color);
  }
</style>
