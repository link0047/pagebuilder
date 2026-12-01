<script lang="ts">
  import { onMount } from "svelte";
  import { getSettings, saveNotification } from "#lib/api/settings.remote.js";
  import { DEFAULT_NOTIFICATIONS, type EmailChoice, type EmailNotification, type InAppNotification, type Notifications } from "#lib/types/settings.types.js";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import SelectField from "#lib/components/app/SelectField.svelte";
  import SettingRow from "#lib/components/app/SettingRow.svelte";
  import SwitchField from "#lib/components/app/SwitchField.svelte";
  import { createSettingsSaver } from "#lib/components/app/settings-saver.svelte.ts";

  const appState = getAppState();
  let values = $state<Notifications>(structuredClone(DEFAULT_NOTIFICATIONS));
  // Shown in the description of the first email setting.
  const email = $derived(appState.user?.email ?? "");
  const saver = createSettingsSaver();
  const id = $props.id();

  let settingsError = $state("");
  let loaded = $state(false);

  async function loadSettings() {
    settingsError = "";
    try {
      const settings = await getSettings();
      values = $state.snapshot(settings.notifications) as Notifications;
      loaded = true;
    } catch (error) {
      console.error("Failed to load settings", error);
      settingsError = "Couldn't load your settings. Try again.";
    }
  }

  onMount(loadSettings);

  const IN_APP: { key: InAppNotification; label: string; description: string }[] = [
    { key: "editRequests", label: "Someone asks to edit a build you're editing", description: "So you can hand over, save and step away." },
    { key: "lockReleased", label: "Your lock is released for inactivity", description: "After 30 minutes without activity." },
    { key: "comments", label: "Comments and replies", description: "On your builds, builds you edited, and threads you are in." },
    { key: "reviews", label: "Review requests and approvals", description: "When you are asked to approve, or a build you own is approved." },
    { key: "changedAfterApproval", label: "A build changes after it was approved", description: "Only for builds that ask for approval." },
    { key: "editsToCreated", label: "Someone edits a build you created", description: "Includes copies made from your build." },
  ];

  const CHOICE_LABELS: Record<string, string> = { instant: "Instant", daily: "Daily summary", off: "Off", on: "On" };

  // The choices each email setting allows come from the same list the server checks against.
  const EMAIL: {
    key: EmailNotification;
    label: string;
    description: string;
    options: readonly string[];
  }[] = $derived([
    { key: "comments", label: "Email me about comments and review requests", description: email ? `Sent to ${email}.` : "Sent to your sign-in email.", options: ["instant", "daily", "off"] },
    { key: "editsToMine", label: "Email me about edits to my builds", description: "A once-a-day summary of who changed what.", options: ["daily", "off"] },
    { key: "buildLive", label: "Email me when my build goes Live", description: "When someone marks it Live.", options: ["instant", "off"] },
    { key: "goLiveReminder", label: "Email me the day before a go-live date", description: "A reminder only. Nothing publishes by itself.", options: ["on", "off"] },
  ]);

  function changeInApp(key: InAppNotification, label: string, next: boolean) {
    const previous = values.inApp[key];
    if (previous === next) return;
    values.inApp[key] = next;
    saver.run(
      `inApp.${key}`,
      label,
      () => saveNotification({ group: "inApp", key, value: next }),
      () => (values.inApp[key] = previous)
    );
  }

  function changeEmail(key: EmailNotification, label: string, next: string) {
    const previous = values.email[key];
    if (previous === next) return;
    (values.email as Record<string, string>)[key] = next;
    saver.run(
      `email.${key}`,
      label,
      () => saveNotification({ group: "email", key, value: next } as Parameters<typeof saveNotification>[0]),
      () => ((values.email as Record<string, string>)[key] = previous)
    );
  }
</script>

<svelte:head>
  <title>Notifications - My account - Page Builder</title>
</svelte:head>

<div class="app-account-page__panel">
  {#if settingsError}
    <p class="app-account-page__error" role="alert">
      {settingsError} <Button variant="link" onclick={loadSettings}>Try again</Button>
    </p>
  {:else if !loaded}
    <p class="app-account-page__hint" role="status">Loading…</p>
  {:else}
    <section class="app-notifications" aria-labelledby="{id}-title">
      <h2 id="{id}-title" class="app-notifications__title">Notifications</h2>
      <p class="app-notifications__intro">The bell always works. Choose what also reaches your email.</p>

      <h3 class="app-notifications__group">In the app</h3>
      <div class="app-notifications__list">
        {#each IN_APP as item (item.key)}
          <SettingRow status={saver.statusFor(`inApp.${item.key}`)}>
            <SwitchField
              size="lg"
              color="primary"
              label={item.label}
              description={item.description}
              bind:checked={() => values.inApp[item.key], (next) => changeInApp(item.key, item.label, next)}
            />
          </SettingRow>
        {/each}
      </div>

      <h3 class="app-notifications__group">Email</h3>
      <div class="app-notifications__list">
        {#each EMAIL as item (item.key)}
          <SettingRow status={saver.statusFor(`email.${item.key}`)}>
            <SelectField
              label={item.label}
              description={item.description}
              value={values.email[item.key]}
              onchange={(event: Event) => changeEmail(item.key, item.label, (event.target as HTMLSelectElement).value)}
            >
              {#each item.options as option (option)}
                <option value={option}>{CHOICE_LABELS[option]}</option>
              {/each}
            </SelectField>
          </SettingRow>
        {/each}
      </div>
    </section>
  {/if}
</div>

<style>
  .app-notifications {
    --app-notifications-intro-color: #5d5d5d;
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .app-notifications__title {
    margin: 0;
    font-size: var(--app-heading-page-size, 1.5rem);
    font-weight: var(--app-heading-weight, 700);
  }

  .app-notifications__intro {
    margin: 0 0 0.5rem;
    color: var(--app-notifications-intro-color);
  }

  /* A real heading that looks like the small label in the design. */
  .app-notifications__group {
    margin: 0.75rem 0 0;
    font-size: var(--app-heading-label-size, 0.75rem);
    font-weight: var(--app-heading-weight, 700);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--app-notifications-intro-color);
  }

  /* The row labels are drawn by InlineField, so they are reached from here. The description stays regular. */
  .app-notifications__list :global(label) {
    font-weight: var(--app-field-label-weight, 700);
  }
</style>
