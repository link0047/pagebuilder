<script lang="ts">
  import { BUILD_STATUSES, BUILD_STATUS_TRANSITIONS, type BuildStatus } from "#lib/types/builds.types.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import AppMenu from "./AppMenu.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";

  type Props = {
    status: BuildStatus;
    disabled?: boolean;
    onchange: (status: BuildStatus) => void;
  };

  let { status: statusProp, disabled = false, onchange }: Props = $props();

  // A build always has a status. This only covers a state that hasn't picked one up yet.
  const status = $derived<BuildStatus>(statusProp ?? "Draft");

  let triggerRef = $state<HTMLButtonElement | null>(null);

  // What choosing the status does, shown at the end of its row.
  const ACTION_HINT: Record<BuildStatus, string> = {
    Draft: "Back to draft",
    "In Review": "Request review",
    Approved: "Approve",
    Ready: "Mark ready",
    Live: "Go live",
  };

  // Why a status can't be picked yet.
  const BLOCKED_HINT: Record<BuildStatus, string> = {
    Draft: "Not available",
    "In Review": "Not available",
    Approved: "Needs an approver",
    Ready: "After approval",
    Live: "After approval",
  };

  const options = $derived(
    BUILD_STATUSES.map((value) => {
      const current = value === status;
      const allowed = BUILD_STATUS_TRANSITIONS[status].includes(value);
      return {
        value,
        current,
        allowed,
        hint: current ? "Current" : allowed ? ACTION_HINT[value] : BLOCKED_HINT[value],
      };
    }),
  );

  const slug = (value: BuildStatus) => value.toLowerCase().replace(/\s+/g, "-");
</script>

<Button
  bind:ref={triggerRef}
  variant="filled"
  color="neutral"
  size="sm"
  shape="pill"
  {disabled}
  aria-label="Build status: {status}"
>
  <span class="app-status-menu__dot app-status-menu__dot--{slug(status)}" aria-hidden="true"></span>
  {status}
  <Icon size="1rem">
    <use href="#chevron-down" />
  </Icon>
</Button>

{#if triggerRef}
  <AppMenu anchor={triggerRef} placement="bottom-start">
    {#each options as option (option.value)}
      <MenuItem
        disabled={!option.allowed && !option.current}
        shortcut={option.hint}
        aria-current={option.current ? "true" : undefined}
        class={option.current ? "app-status-menu__item--current" : undefined}
        onclick={() => {
          if (!option.current) onchange(option.value);
        }}
      >
        {option.value}
      </MenuItem>
    {/each}
  </AppMenu>
{/if}

<style>
  /* ── Variables ── */
  :root {
    --app-status-menu-dot-size: .5rem;
    --app-status-menu-dot-draft-color: #7b8190;
    --app-status-menu-dot-in-review-color: #b7791f;
    --app-status-menu-dot-approved-color: #2f855a;
    --app-status-menu-dot-ready-color: #2a508f;
    --app-status-menu-dot-live-color: #1f7a3d;
  }

  /* ── Elements ── */
  .app-status-menu__dot {
    display: inline-block;
    flex: none;
    width: var(--app-status-menu-dot-size);
    height: var(--app-status-menu-dot-size);
    border-radius: 50%;
    background: var(--app-status-menu-dot-draft-color);
  }

  /* ── Variants ── */
  .app-status-menu__dot--in-review { background: var(--app-status-menu-dot-in-review-color); }
  .app-status-menu__dot--approved { background: var(--app-status-menu-dot-approved-color); }
  .app-status-menu__dot--ready { background: var(--app-status-menu-dot-ready-color); }
  .app-status-menu__dot--live { background: var(--app-status-menu-dot-live-color); }

  /* ── States ── */
  :global(.app-status-menu__item--current) {
    font-weight: 700;
  }
</style>
