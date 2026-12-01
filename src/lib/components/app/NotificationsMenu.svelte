<script lang="ts">
  import type { AppNotification } from "#lib/types/notifications.types.ts";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import Tooltip from "#lib/components/wcag-ui/Tooltip.svelte";

  type Props = {
    notifications?: AppNotification[];
    onmarkallread?: () => void;
    onaction?: (notification: AppNotification, actionId: string) => void;
    onsettings?: () => void;
  };

  let { notifications = [], onmarkallread, onaction, onsettings }: Props = $props();

  const uid = $props.id();
  const popoverId = `${uid}-notifications`;
  const titleId = `${uid}-notifications-title`;

  type Filter = "all" | "mentions";
  let filter = $state<Filter>("all");
  let triggerRef = $state<HTMLButtonElement>();
  let popoverRef = $state<HTMLElement>();
  let isOpen = $state(false);

  const unread = $derived(notifications.filter((n) => !n.read).length);
  const badge = $derived(unread > 9 ? "9+" : String(unread));
  const visible = $derived(
    filter === "mentions"
      ? notifications.filter((n) => n.kind === "review" || n.kind === "comment" || n.kind === "edit-request")
      : notifications,
  );

  function timeAgo(iso: string): string {
    const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (Number.isNaN(seconds)) return "";
    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hr ago`;
    if (hours < 48) return "Yesterday";
    return new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
  }

  // The popover is in the top layer, so it is placed by hand under the bell, right edges lined up.
  function place(event: ToggleEvent) {
    isOpen = event.newState === "open";
    if (event.newState !== "open" || !triggerRef || !popoverRef) return;
    const rect = triggerRef.getBoundingClientRect();
    popoverRef.style.top = `${rect.bottom + 8}px`;
    popoverRef.style.right = `${Math.max(8, window.innerWidth - rect.right)}px`;
  }

  function close() {
    popoverRef?.hidePopover();
  }
</script>

<button
  bind:this={triggerRef}
  class="app-notifications__trigger"
  type="button"
  popovertarget={popoverId}
  aria-expanded={isOpen}
  aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
>
  <Icon>
    <use href="#notifications" />
  </Icon>
  {#if unread > 0}
    <span class="app-notifications__badge" aria-hidden="true">{badge}</span>
  {/if}
</button>

<Tooltip anchor={triggerRef ?? null} placement="bottom-end">
  {unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
</Tooltip>

<section
  bind:this={popoverRef}
  id={popoverId}
  class="app-notifications"
  popover="auto"
  aria-labelledby={titleId}
  ontoggle={place}
>
  <header class="app-notifications__header">
    <h2 id={titleId} class="app-notifications__title">Notifications</h2>
    <button class="app-notifications__link" type="button" disabled={unread === 0} onclick={() => onmarkallread?.()}>
      Mark all as read
    </button>
  </header>

  <div class="app-notifications__filters" role="group" aria-label="Filter notifications">
    <button class="app-notifications__pill" type="button" aria-pressed={filter === "all"} onclick={() => (filter = "all")}>
      All
    </button>
    <button class="app-notifications__pill" type="button" aria-pressed={filter === "mentions"} onclick={() => (filter = "mentions")}>
      Mentions and reviews
    </button>
  </div>

  {#if visible.length === 0}
    <p class="app-notifications__empty">
      {filter === "mentions" ? "No mentions or reviews." : "You're all caught up."}
    </p>
  {:else}
    <ul class="app-notifications__list">
      {#each visible as notification (notification.id)}
        <li class="app-notifications__item" class:app-notifications__item--unread={!notification.read}>
          <span class="app-notifications__dot" aria-hidden="true"></span>
          <span
            class="app-notifications__avatar app-notifications__avatar--{notification.kind}"
            aria-hidden="true"
          >
            {notification.kind === "changed" ? "!" : notification.actor.charAt(0).toUpperCase()}
          </span>
          <div class="app-notifications__body">
            <p class="app-notifications__text">
              {#if !notification.read}<span class="app-notifications__sr">Unread. </span>{/if}
              <strong>{notification.actor}</strong> {notification.text}
            </p>
            <p class="app-notifications__meta">
              {#if notification.target}{notification.target} · {/if}{timeAgo(notification.createdAt)}
            </p>
            {#if notification.actions?.length}
              <div class="app-notifications__actions">
                {#each notification.actions as action (action.id)}
                  <button
                    class="app-notifications__action"
                    class:app-notifications__action--primary={action.primary}
                    type="button"
                    onclick={() => {
                      onaction?.(notification, action.id);
                      close();
                    }}
                  >
                    {action.label}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  {/if}

  <footer class="app-notifications__footer">
    <button
      class="app-notifications__link"
      type="button"
      onclick={() => {
        onsettings?.();
        close();
      }}
    >
      Notification settings (My account)
    </button>
  </footer>
</section>

<style>
  /* ── Variables ── */
  :root {
    --app-notifications-width: 26rem;
    --app-notifications-max-height: min(36rem, calc(100dvh - 5rem));
    --app-notifications-accent-color: #1f3c73;
    --app-notifications-link-color: #1d4ba5;
    --app-notifications-unread-bg-color: #eef2fb;
    --app-notifications-divider-color: #e0e2e7;
    --app-notifications-muted-color: #5a6272;
    --app-notifications-badge-color: #a32a1d;
    --app-notifications-radius: .75rem;
  }

  /* ── Base: trigger ── */
  .app-notifications__trigger {
    position: relative;
    display: inline-grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  .app-notifications__trigger:hover,
  .app-notifications__trigger[aria-expanded="true"],
  .app-notifications__trigger:has(+ :popover-open) {
    background: #e8ebf3;
  }

  .app-notifications__badge {
    position: absolute;
    inset-block-start: .125rem;
    inset-inline-end: .125rem;
    display: grid;
    place-items: center;
    min-width: 1.125rem;
    height: 1.125rem;
    padding-inline: .25rem;
    box-sizing: border-box;
    border-radius: 9999px;
    background: var(--app-notifications-badge-color);
    color: #fff;
    font-size: .6875rem;
    font-weight: 700;
    line-height: 1;
  }

  /* ── Base: popover ── */
  .app-notifications {
    position: fixed;
    inset: auto;
    margin: 0;
    padding: 0;
    width: min(var(--app-notifications-width), calc(100vw - 1rem));
    max-height: var(--app-notifications-max-height);
    overflow: hidden;
    border: 1px solid var(--app-notifications-divider-color);
    border-radius: var(--app-notifications-radius);
    background: #fff;
    color: #212121;
    box-shadow: 0 8px 24px -4px rgba(30, 40, 70, .25), 0 3px 7px -3px rgba(0, 0, 0, .25);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  }

  .app-notifications:popover-open {
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr) auto;
  }

  /* ── Elements ── */
  .app-notifications__header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    padding: 1rem 1rem .5rem;
  }

  .app-notifications__title {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
  }

  .app-notifications__link {
    padding: 0;
    border: none;
    background: none;
    color: var(--app-notifications-link-color);
    font: inherit;
    font-size: .9375rem;
    font-weight: 600;
    cursor: pointer;
  }

  .app-notifications__link:disabled {
    color: var(--app-notifications-muted-color);
    cursor: default;
  }

  .app-notifications__filters {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem;
    padding: .25rem 1rem .75rem;
  }

  .app-notifications__pill {
    padding: .375rem 1rem;
    border: none;
    border-radius: 9999px;
    background: #e8ebf0;
    color: #212121;
    font: inherit;
    font-size: .9375rem;
    font-weight: 600;
    cursor: pointer;
  }

  .app-notifications__pill[aria-pressed="true"] {
    background: var(--app-notifications-accent-color);
    color: #fff;
  }

  .app-notifications__list {
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }

  .app-notifications__item {
    display: grid;
    grid-template-columns: .5rem 2.5rem minmax(0, 1fr);
    gap: .75rem;
    align-items: start;
    padding: .875rem 1rem;
    border-block-start: 1px solid var(--app-notifications-divider-color);
  }

  .app-notifications__dot {
    width: .5rem;
    height: .5rem;
    margin-block-start: .5rem;
    border-radius: 50%;
    background: transparent;
  }

  .app-notifications__avatar {
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 50%;
    background: var(--app-notifications-accent-color);
    color: #fff;
    font-weight: 700;
  }

  .app-notifications__body {
    display: grid;
    gap: .125rem;
    min-width: 0;
  }

  .app-notifications__text,
  .app-notifications__meta {
    margin: 0;
  }

  .app-notifications__text {
    font-size: 1rem;
    line-height: 1.35;
  }

  .app-notifications__meta {
    color: var(--app-notifications-muted-color);
    font-size: .9375rem;
  }

  .app-notifications__actions {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem;
    margin-block-start: .5rem;
  }

  .app-notifications__action {
    padding: .5rem 1rem;
    border: 1px solid #c5c8d0;
    border-radius: .5rem;
    background: #fff;
    color: inherit;
    font: inherit;
    font-size: .9375rem;
    font-weight: 600;
    cursor: pointer;
  }

  .app-notifications__empty {
    margin: 0;
    padding: 1.5rem 1rem;
    border-block-start: 1px solid var(--app-notifications-divider-color);
    color: var(--app-notifications-muted-color);
    text-align: center;
  }

  .app-notifications__footer {
    padding: .875rem 1rem;
    border-block-start: 1px solid var(--app-notifications-divider-color);
  }

  .app-notifications__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* ── Variants ── */
  .app-notifications__avatar--comment { background: #8a3f8f; }
  .app-notifications__avatar--edit-request { background: #2f6b4a; }
  .app-notifications__avatar--approval { background: #1f3c73; }
  .app-notifications__avatar--changed { background: #d08a1e; }

  .app-notifications__action--primary {
    border-color: var(--app-notifications-accent-color);
    background: var(--app-notifications-accent-color);
    color: #fff;
  }

  /* ── States ── */
  .app-notifications__item--unread {
    background: var(--app-notifications-unread-bg-color);
  }

  .app-notifications__item--unread .app-notifications__dot {
    background: var(--app-notifications-accent-color);
  }

  .app-notifications__trigger:focus-visible,
  .app-notifications__link:focus-visible,
  .app-notifications__pill:focus-visible,
  .app-notifications__action:focus-visible {
    outline: 2px solid var(--wcag-ui-focus-color, #007acc);
    outline-offset: 2px;
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .app-notifications {
      border-color: CanvasText;
    }

    .app-notifications__pill[aria-pressed="true"] {
      outline: 2px solid Highlight;
    }
  }
</style>
