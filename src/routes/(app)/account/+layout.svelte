<script lang="ts">
  import { tick } from "svelte";
  import { page } from "$app/state";
  import { signout } from "#lib/api/auth.remote.ts";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import { setAccountContext } from "#lib/components/app/account/account-context.ts";
  import Banner from "#lib/components/wcag-ui/Banner.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();

  const appState = getAppState();

  const SECTIONS = [
    { id: "profile", label: "Profile" },
    { id: "preferences", label: "Preferences" },
    { id: "notifications", label: "Notifications" },
    { id: "security", label: "Security" },
    { id: "activity", label: "Recent activity" },
  ] as const;

  // The Banner stays until it is closed. A new message closes the old one first, so it is announced again.
  let message = $state<string | null>(null);
  async function notify(text: string) {
    message = null;
    await tick();
    message = text;
  }

  // The sections show their results here, in the banner over the grey area.
  setAccountContext({ notify });

  // Same as the avatar menu's Sign out. A form object fits only one <form> element and the avatar menu already
  // uses signout itself, so this one gets its own instance with for().
  const handleSignout = signout.for("account-sidebar").enhance(async ({ submit }) => {
    appState.setUser(null);
    await submit();
    window.location.href = "/login";
  });
</script>

<svelte:head>
  <title>My account - Page Builder</title>
</svelte:head>

<!-- Fills everything right of the navigation rail: a sidebar, then a grey area that scrolls on its own with the card
     centred in it. The banner sits over the grey area only, so the sidebar and Sign out stay in view. Each section is
     its own page under /account, drawn inside the card. -->
<div class="app-account-page__frame">
  <aside class="app-account-page__sidebar">
    <h1 class="app-account-page__title">My account</h1>
    <nav class="app-account-page__nav" aria-label="My account">
      {#each SECTIONS as item (item.id)}
        <a
          href="/account/{item.id}"
          class="app-account-page__nav-link"
          aria-current={page.url.pathname === `/account/${item.id}` ? "page" : undefined}
        >
          {item.label}
        </a>
      {/each}
    </nav>
    <form class="app-account-page__signout" {...handleSignout}>
      <Button type="submit" variant="outlined" color="neutral" class="app-account-page__signout-button">Sign out</Button>
    </form>
  </aside>

  <div class="app-account-page__area">
    <div class="app-account-page__banner">
      <Banner
        placement="floating-top"
        open={message !== null}
        closable
        onclose={() => (message = null)}
        style="--wcag-ui-banner-float-spacing: 0px; border-radius: 0;"
      >
        {message}
      </Banner>
    </div>

    <main class="app-account-page">
      <div class="app-account-page__card">
        {@render children()}
      </div>
    </main>
  </div>
</div>

<style>
  :root {
    --app-account-page-card-border: 1px solid #d9dce3;
    --app-account-page-hint-color: #5d5d5d;
  }

  /* ── Base ── */
  .app-account-page__frame {
    display: grid;
    grid-template-columns: 22rem minmax(0, 1fr);
    grid-column: 2 / -1;
    grid-row: 2;
    min-width: 0;
    min-height: 0;
    background-color: #f1f1f1;
  }

  .app-account-page__sidebar {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-height: 0;
    padding: 1.5rem 1rem;
    border-inline-end: 1px solid #d9dce3;
    background-color: #fff;
  }

  .app-account-page__area {
    position: relative;
    min-width: 0;
    min-height: 0;
  }

  .app-account-page__banner {
    position: absolute;
    inset-block-start: 0;
    inset-inline: 0;
    z-index: 2;
  }

  .app-account-page {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 2rem 1.5rem;
    overflow-y: auto;
  }

  /* Fills the grey area, top to bottom and side to side, up to 1200px wide, and sits in the middle of it. */
  .app-account-page__card {
    box-sizing: border-box;
    flex: 1 0 auto;
    inline-size: 100%;
    max-inline-size: 1200px;
    margin-inline: auto;
    padding: 2rem;
    border: var(--app-account-page-card-border);
    border-radius: 1rem;
    background-color: #fff;
  }

  /* ── Sidebar ── */
  .app-account-page__title {
    margin: 0;
    padding-inline: .875rem;
    font-size: var(--app-heading-page-size, 1.5rem);
    font-weight: var(--app-heading-weight, 700);
  }

  .app-account-page__nav {
    display: flex;
    flex-direction: column;
    gap: .25rem;
  }

  .app-account-page__nav-link {
    padding: .625rem .875rem;
    border-radius: .625rem;
    font-weight: 400;
    color: #212121;
    text-decoration: none;
  }

  .app-account-page__nav-link:hover {
    background-color: #f2f2f2;
  }

  .app-account-page__nav-link[aria-current="page"] {
    background-color: #e4eaf7;
    color: #2a508f;
    font-weight: 700;
  }

  .app-account-page__nav-link:focus-visible {
    outline: 2px solid #0062d1;
    outline-offset: 2px;
  }

  /* At the bottom of the sidebar, whatever its height. */
  .app-account-page__signout {
    margin-block-start: auto;
  }

  .app-account-page__signout :global(.app-account-page__signout-button) {
    inline-size: 100%;
  }

  /* One column on a narrow screen: the sidebar becomes a block above the card. */
  @media (max-width: 52rem) {
    .app-account-page__frame {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr);
      overflow-y: auto;
    }

    .app-account-page__sidebar {
      border-inline-end: 0;
      border-block-end: 1px solid #d9dce3;
    }

    .app-account-page__nav {
      flex-direction: row;
      flex-wrap: wrap;
    }

    .app-account-page__signout {
      margin-block-start: 0;
    }

    .app-account-page {
      height: auto;
      padding-inline: 1rem;
    }

    .app-account-page__card {
      flex: none;
    }

    .app-account-page__card {
      padding: 1.25rem;
    }
  }

  /* ── Sections ──
     The classes below are used by the section pages and components drawn inside the card, which are not part of this
     file, so they are global. They all start with app-account-page__ and are used nowhere else. */
  :global {
  /* ── Panels ── */
  .app-account-page__panel {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-width: 0;
  }

  .app-account-page__heading {
    margin: 0;
    font-size: var(--app-heading-page-size, 1.5rem);
    font-weight: var(--app-heading-weight, 700);
  }

  /* A heading and its description sit close together. */
  .app-account-page__header,
  .app-account-page__heading-group {
    display: flex;
    flex-direction: column;
    gap: .125rem;
    min-width: 0;
  }

  .app-account-page__device-icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: 2.5rem;
    block-size: 2.5rem;
    border-radius: .625rem;
    background-color: #f1f3f7;
    color: #3d4452;
  }

  .app-account-page__subheading {
    margin: 0;
    font-size: var(--app-heading-section-size, 1.125rem);
    font-weight: var(--app-heading-weight, 700);
  }

  .app-account-page__block {
    display: flex;
    flex-direction: column;
    gap: .625rem;
    padding-block-start: 1rem;
    border-block-start: 1px solid #e6e8ee;
  }

  .app-account-page__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: .75rem 1rem;
  }

  .app-account-page__hint {
    margin: 0;
    font-size: .875rem;
    color: var(--app-account-page-hint-color);
  }

  .app-account-page__hint--flush {
    margin: 0;
  }

  .app-account-page__error {
    margin: 0;
    color: #b00020;
  }

  .app-account-page__form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .app-account-page__actions {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem;
    justify-content: flex-start;
  }

  /* Name and email side by side, one column on a narrow screen. */
  .app-account-page__pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem 1.5rem;
    align-items: start;
  }

  @media (max-width: 40rem) {
    .app-account-page__pair {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  /* Information, not fields: a separator above, then label and value rows with lines between them. */
  .app-account-page__access {
    display: flex;
    flex-direction: column;
    gap: .75rem;
    padding-block-start: 1.25rem;
    border-block-start: 1px solid #e6e8ee;
  }

  .app-account-page__facts {
    display: flex;
    flex-direction: column;
    margin: 0;
  }

  .app-account-page__facts div {
    display: grid;
    grid-template-columns: 12rem minmax(0, 1fr);
    gap: .25rem 1.5rem;
    align-items: start;
    padding-block: .75rem;
    border-block-start: 1px solid #eef0f4;
  }

  .app-account-page__facts div:first-child {
    border-block-start: 0;
  }

  /* The label and the value are the same size, so neither shouts. */
  .app-account-page__facts dt {
    font-size: .875rem;
    color: var(--app-account-page-hint-color);
  }

  .app-account-page__facts dd {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: .125rem;
    margin: 0;
    font-size: .875rem;
  }

  .app-account-page__muted {
    color: var(--app-account-page-hint-color);
  }

  @media (max-width: 40rem) {
    .app-account-page__facts div {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .app-account-page__link {
    color: #2a508f;
    font-weight: 600;
  }

  .app-account-page__fact-value {
    font-weight: 600;
    color: #212121;
  }

  .app-account-page__chips {
    display: flex;
    flex-wrap: wrap;
    gap: .375rem;
  }

  .app-account-page__dot {
    display: inline-block;
    inline-size: .5rem;
    block-size: .5rem;
    border-radius: 50%;
  }

  /* Devices and activity. */
  .app-account-page__list {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
    border: 1px solid #e6e8ee;
    border-radius: .75rem;
  }

  .app-account-page__item {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: .75rem 1rem;
  }

  .app-account-page__item + .app-account-page__item {
    border-block-start: 1px solid #e6e8ee;
  }

  .app-account-page__item-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: .125rem;
    min-width: 0;
  }

  .app-account-page__item-title {
    font-weight: 600;
  }

  .app-account-page__badge {
    margin-inline-start: .5rem;
    padding: .125rem .5rem;
    border-radius: 999px;
    background-color: #e4eaf7;
    color: #2a508f;
    font-size: .75rem;
    font-weight: 600;
  }

  /* Recent activity. */
  .app-account-page__filters {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem;
  }

  .app-account-page__filter {
    padding: .25rem .875rem;
    border: 0;
    border-radius: 999px;
    background-color: #eceef2;
    color: #1a1a1a;
    font: inherit;
    font-size: .8125rem;
    font-weight: 600;
    cursor: pointer;
  }

  .app-account-page__filter[aria-pressed="true"] {
    background-color: #1f4a8c;
    color: #fff;
  }

  .app-account-page__filter:focus-visible {
    outline: 2px solid #2a508f;
    outline-offset: 2px;
  }

  .app-account-page__group {
    margin: .75rem 0 0;
    font-size: .75rem;
    font-weight: 600;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: var(--app-account-page-hint-color);
  }

  .app-account-page__activity {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .app-account-page__activity-row {
    display: flex;
    align-items: center;
    gap: .875rem;
    padding: .75rem 0;
  }

  .app-account-page__activity-row + .app-account-page__activity-row {
    border-block-start: 1px solid #e6e8ee;
  }

  .app-account-page__activity-icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: 2.25rem;
    block-size: 2.25rem;
    border-radius: .625rem;
    background-color: #e4eaf7;
    color: #2a508f;
  }

  .app-account-page__activity-meta {
    display: inline-flex;
    align-items: center;
    gap: .375rem;
    color: var(--app-account-page-hint-color);
    font-size: .8125rem;
  }

  .app-account-page__activity-time {
    flex: none;
    color: var(--app-account-page-hint-color);
    font-size: .8125rem;
    font-variant-numeric: tabular-nums;
  }

  .app-account-page__activity-footer {
    margin-block-start: .5rem;
  }
  }
</style>
