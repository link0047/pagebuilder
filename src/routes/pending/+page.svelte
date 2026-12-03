<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { signout } from "#lib/api/auth.remote.js";
  import AuthCard from "#lib/components/app/AuthCard.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const BRAND_LABELS: Record<string, string> = { spencers: "Spencer's", spirit: "Spirit" };

  let checking = $state(false);

  // The server sends an approved person on to the app, so checking again is only a reload of this page's data.
  async function checkAgain() {
    checking = true;
    await invalidateAll();
    checking = false;
  }

  const handleSignout = signout.enhance(async ({ submit }) => {
    await submit();
    window.location.href = "/login";
  });

  const asked = $derived(
    [data.requestedTeam, ...data.requestedBrands.map((brand) => BRAND_LABELS[brand] ?? brand)].filter(Boolean).join(" · ")
  );
</script>

<svelte:head>
  <title>{data.denied ? "No access" : "Waiting for approval"} - Page Builder</title>
</svelte:head>

<AuthCard
  title={data.denied ? "You don't have access" : "Waiting for approval"}
  subtitle={data.denied
    ? "An admin didn't approve your request, or removed your access to Page Builder. Ask an admin if you think this is a mistake."
    : "Your request was sent. An admin needs to approve it before you can use Page Builder."}
>
  {#snippet icon()}
    <Icon size="96px"><use href="/favicon.svg"></use></Icon>
  {/snippet}

  <div class="pending">
    <p class="pending__who">Signed in as <strong>{data.email}</strong></p>
    {#if !data.denied && asked}
      <p class="pending__asked">You asked for: {asked}</p>
    {/if}

    <div class="pending__actions" role="status">
      {#if !data.denied}
        <Button shape="pill" fullWidth loading={checking} onclick={checkAgain}>Check again</Button>
      {/if}
      <form {...handleSignout}>
        <Button type="submit" variant="outlined" color="neutral" shape="pill" fullWidth>Sign out</Button>
      </form>
    </div>
  </div>
</AuthCard>

<style>
  .pending {
    display: flex;
    flex-direction: column;
    gap: .75rem;
  }

  .pending__who,
  .pending__asked {
    margin: 0;
    font-size: .875rem;
    color: #5d5d5d;
    overflow-wrap: anywhere;
  }

  .pending__actions {
    display: flex;
    flex-direction: column;
    gap: .5rem;
    margin-block-start: .5rem;
  }
</style>
