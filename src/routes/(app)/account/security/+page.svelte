<script lang="ts">
  import { onMount } from "svelte";
  import {
    changePassword,
    getDevices,
    getPasswordChanged,
    signOutDevice,
    signOutOtherDevices,
    type Device,
  } from "#lib/api/account.remote.js";
  import { changePasswordSchema } from "#lib/schema/account.js";
  import { createFormGuard, type GuardedForm } from "#lib/components/app/form-guard.svelte.ts";
  import PasswordField from "#lib/components/app/PasswordField.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import DeviceRowsSkeleton from "#lib/components/app/account/DeviceRowsSkeleton.svelte";
  import { getAccountContext } from "#lib/components/app/account/account-context.ts";

  const { notify } = getAccountContext();

  let devices = $state.raw<Device[] | null>(null);
  let passwordChanged = $state<string | null>(null);
  let devicesError = $state("");
  let busyDevice = $state<string | null>(null);

  async function loadDevices() {
    devicesError = "";
    try {
      [devices, passwordChanged] = await Promise.all([getDevices(), getPasswordChanged()]);
    } catch (error) {
      console.error("Failed to load devices", error);
      devicesError = "Couldn't load your devices. Try again.";
    }
  }

  onMount(loadDevices);

  const passwordForm = changePassword.preflight(changePasswordSchema);
  const passwordGuard = createFormGuard(passwordForm as unknown as GuardedForm);

  let passwordFormRef = $state<HTMLFormElement>();
  let changingPassword = $state(false);
  let wrongPassword = $state(false);

  async function signOutOne(device: Device) {
    busyDevice = device.id;
    const result = await signOutDevice({ id: device.id }).catch(() => null);
    busyDevice = null;
    if (result?.ok) {
      devices = (devices ?? []).filter((d) => d.id !== device.id);
      notify(`${device.name} was signed out.`);
    } else {
      notify(result?.error ?? "Couldn't sign that device out. Try again.");
    }
  }

  async function signOutOthers() {
    busyDevice = "all";
    const result = await signOutOtherDevices().catch(() => null);
    busyDevice = null;
    if (result?.ok) {
      devices = (devices ?? []).filter((d) => d.current);
      notify("Your other devices were signed out.");
    } else {
      notify(result?.error ?? "Couldn't sign out your other devices. Try again.");
    }
  }

  const shortDate = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

  // "5 minutes ago", "yesterday", or a date once it is a week old.
  const relative = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });
  function timeAgo(iso: string): string {
    const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
    if (Math.abs(seconds) < 60) return "just now";
    const units: [Intl.RelativeTimeFormatUnit, number][] = [["day", 86400], ["hour", 3600], ["minute", 60]];
    for (const [unit, size] of units) {
      if (Math.abs(seconds) >= size) {
        const value = Math.round(seconds / size);
        // A week or more reads better as a date.
        if (unit === "day" && Math.abs(value) >= 7) break;
        return relative.format(value, unit);
      }
    }
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  const handlePassword = passwordForm.enhance(async ({ submit }) => {
    wrongPassword = false;

    try {
      await submit();
    } catch (error) {
      console.error("Failed to change password", error);
      return void notify("Couldn't change your password. Try again.");
    }

    const result = passwordForm.result;
    if (result?.ok) {
      passwordFormRef?.reset();
      passwordGuard.reset();
      // Back to the Password row. The other devices were just signed out, so the list is out of date.
      changingPassword = false;
      passwordChanged = new Date().toISOString();
      loadDevices();
      notify("Your password was changed. Any other devices have been signed out.");
    } else {
      wrongPassword = Boolean(result?.wrongPassword);
      notify(result?.error ?? "Couldn't change your password. Try again.");
    }
  });

  const currentPasswordError = $derived(
    wrongPassword ? "That isn't your current password." : passwordGuard.error("_currentPassword")
  );
</script>

<svelte:head>
  <title>Security - My account - Page Builder</title>
</svelte:head>

<section class="app-account-page__panel" aria-labelledby="account-heading-security">
  <header class="app-account-page__header">
    <h2 id="account-heading-security" class="app-account-page__heading">Security</h2>
    <p class="app-account-page__hint app-account-page__hint--flush">Keep your account safe.</p>
  </header>

  <div class="app-account-page__block">
    <div class="app-account-page__row">
      <div class="app-account-page__heading-group">
        <h3 class="app-account-page__subheading">Password</h3>
        {#if passwordChanged}
          <p class="app-account-page__hint app-account-page__hint--flush">
            Last changed {shortDate(passwordChanged)}
          </p>
        {/if}
        <p class="app-account-page__hint app-account-page__hint--flush">
          Changing your password signs you out on your other devices.
        </p>
      </div>
      {#if !changingPassword}
        <Button variant="outlined" color="neutral" onclick={() => (changingPassword = true)}>
          Change password
        </Button>
      {/if}
    </div>
    {#if changingPassword}
      <form
        bind:this={passwordFormRef}
        class="app-account-page__form"
        {...handlePassword}
        onsubmit={passwordGuard.onsubmit}
        oninput={passwordGuard.oninput}
        onfocusin={passwordGuard.onfocusin}
        onfocusout={passwordGuard.onfocusout}
      >
        <PasswordField
          label="Current password"
          autocomplete="current-password"
          {...passwordForm.fields._currentPassword.as("password")}
          error={currentPasswordError}
        />
        <PasswordField
          label="New password"
          autocomplete="new-password"
          description="At least 8 characters."
          {...passwordForm.fields._newPassword.as("password")}
          error={passwordGuard.error("_newPassword")}
        />
        <PasswordField
          label="Confirm new password"
          autocomplete="new-password"
          {...passwordForm.fields._confirmPassword.as("password")}
          error={passwordGuard.error("_confirmPassword")}
        />
        <div class="app-account-page__actions">
          <Button type="submit" loading={Boolean(passwordForm.pending)}>Change password</Button>
          <Button
            variant="ghost"
            color="neutral"
            disabled={Boolean(passwordForm.pending)}
            onclick={() => {
              passwordFormRef?.reset();
              passwordGuard.reset();
              wrongPassword = false;
              changingPassword = false;
            }}
          >
            Cancel
          </Button>
        </div>
      </form>
    {/if}
  </div>

  <div class="app-account-page__block">
    <div class="app-account-page__row">
      <div class="app-account-page__heading-group">
        <h3 class="app-account-page__subheading">Where you're signed in</h3>
        <p class="app-account-page__hint app-account-page__hint--flush">
          Devices that are signed in to your account right now.
        </p>
      </div>
      {#if devices && devices.length > 1}
        <Button
          variant="outlined"
          color="neutral"
          loading={busyDevice === "all"}
          disabled={busyDevice !== null}
          onclick={signOutOthers}
        >
          Sign out other devices
        </Button>
      {/if}
    </div>
    {#if devicesError}
      <p class="app-account-page__error" role="alert">
        {devicesError} <Button variant="link" onclick={loadDevices}>Try again</Button>
      </p>
    {:else if !devices}
      <DeviceRowsSkeleton />
    {:else}
      <ul class="app-account-page__list">
        {#each devices as device (device.id)}
          <li class="app-account-page__item">
            <span class="app-account-page__device-icon" aria-hidden="true">
              <Icon size={22}>
                <use href="#device-{device.kind}" />
              </Icon>
            </span>
            <div class="app-account-page__item-main">
              <span class="app-account-page__item-title">
                {device.name}{#if device.current}<span class="app-account-page__badge">This device</span>{/if}
              </span>
              <span class="app-account-page__hint app-account-page__hint--flush">
                {device.current ? "Active now" : `Last active ${timeAgo(device.lastActive)}`}
              </span>
            </div>
            {#if !device.current}
              <Button
                variant="outlined"
                color="neutral"
                size="sm"
                loading={busyDevice === device.id}
                disabled={busyDevice !== null}
                aria-label="Sign out {device.name}"
                onclick={() => signOutOne(device)}
              >
                Sign out
              </Button>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>
