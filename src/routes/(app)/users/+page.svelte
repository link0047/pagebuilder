<script lang="ts">
  import { untrack } from "svelte";
  import {
    deleteUser,
    getUsers,
    resolveAccessRequest,
    setUserAccess,
    setUserDetails,
    setUserRole,
  } from "#lib/api/users.remote.js";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import { createSettingsSaver } from "#lib/components/app/settings-saver.svelte.ts";
  import UserDetailsDialog from "#lib/components/app/UserDetailsDialog.svelte";
  import UserRowMenu from "#lib/components/app/UserRowMenu.svelte";
  import UserRowsSkeleton from "#lib/components/app/UserRowsSkeleton.svelte";
  import Disclosure from "#lib/components/app/Disclosure.svelte";
  import Avatar from "#lib/components/wcag-ui/Avatar.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import Select from "#lib/components/wcag-ui/Select.svelte";
  import { avatarUrl } from "#lib/utils/avatar.ts";
  import { getInitials } from "#lib/utils/getInitials.ts";
  import { BRAND_IDS, type BrandId } from "#lib/types/builds.types.js";
  import {
    parseRole,
    ROLES,
    ROLE_DESCRIPTIONS,
    ROLE_LABELS,
    TEAMS,
    type ManagedUser,
  } from "#lib/types/roles.types.js";

  const appState = getAppState();
  const saver = createSettingsSaver();

  const BRAND_LABELS: Record<BrandId, string> = { spencers: "Spencer's", spirit: "Spirit" };
  // The dot beside each brand name, as on the design.
  const BRAND_DOTS: Record<BrandId, string> = { spencers: "#0f9d94", spirit: "#e8710a" };

  let users = $state<ManagedUser[]>([]);
  let loaded = $state(false);
  let loadError = $state("");

  let search = $state("");
  let teamFilter = $state("");
  let brandFilter = $state("");

  let editing = $state<ManagedUser | null>(null);
  let editOpen = $state(false);
  let editSaving = $state(false);
  let editError = $state("");

  // What the admin picked in each pending request, before pressing Approve.
  let requestTeam = $state<Record<string, string>>({});
  let requestBrand = $state<Record<string, string>>({});
  let requestStatus = $state<Record<string, string>>({});

  async function load() {
    loadError = "";
    try {
      // Remote queries are cached by their arguments, so asking again returns the old list. Refresh first, or an
      // answered request comes back and a new one never shows.
      const request = getUsers();
      await request.refresh();
      users = await request;
      loaded = true;
    } catch (error) {
      console.error("Failed to load users", error);
      loadError = "Couldn't load the users. Try again.";
    }
  }

  // Loads once, as soon as it is known that this person is an admin. On a reload that is a moment after the page
  // appears, so this can't wait for the page to mount.
  let started = false;
  $effect(() => {
    if (started || !appState.can("manageUsers")) return;
    started = true;
    untrack(() => void load());
  });

  /** The server's own message (the last admin can't step down, say) beats a generic one. */
  function messageOf(error: unknown): string | null {
    const body = (error as { body?: { message?: unknown } })?.body;
    return typeof body?.message === "string" ? body.message : null;
  }

  const pending = $derived(users.filter((u) => u.status === "pending"));
  const people = $derived(
    users.filter((user) => {
      if (user.status === "pending") return false;
      if (teamFilter && user.team !== teamFilter) return false;
      if (brandFilter && !user.brands.includes(brandFilter)) return false;
      const term = search.trim().toLowerCase();
      return !term || user.name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term);
    }),
  );

  function patchUser(id: string, patch: Partial<ManagedUser>) {
    users = users.map((u) => (u.id === id ? { ...u, ...patch } : u));
  }

  function changeRole(user: ManagedUser, value: string) {
    const role = parseRole(value);
    const before = user.role;
    patchUser(user.id, { role });
    saver.run(
      user.id,
      "the role",
      async () => {
        try {
          await setUserRole({ userId: user.id, role });
          return { ok: true };
        } catch (error) {
          return { ok: false, error: messageOf(error) ?? "Couldn't save the role. Try again." };
        }
      },
      () => patchUser(user.id, { role: before }),
    );
  }

  function toggleAccess(user: ManagedUser) {
    const removed = user.status === "denied";
    const before = user.status;
    patchUser(user.id, { status: removed ? "active" : "denied" });
    saver.run(
      user.id,
      "access",
      async () => {
        try {
          await setUserAccess({ userId: user.id, allowed: removed });
          return { ok: true };
        } catch (error) {
          return { ok: false, error: messageOf(error) ?? "Couldn't change access. Try again." };
        }
      },
      () => patchUser(user.id, { status: before }),
    );
  }

  function openEdit(user: ManagedUser) {
    editing = user;
    editError = "";
    editOpen = true;
  }

  async function saveDetails(details: { team: string | null; brands: BrandId[] }) {
    if (!editing) return;
    editSaving = true;
    editError = "";
    try {
      await setUserDetails({
        userId: editing.id,
        team: details.team as (typeof TEAMS)[number] | null,
        brands: details.brands,
      });
      patchUser(editing.id, { team: details.team, brands: details.brands });
      editOpen = false;
    } catch (error) {
      console.error("Failed to save details", error);
      editError = messageOf(error) ?? "Couldn't save. Try again.";
    } finally {
      editSaving = false;
    }
  }

  function brandsFor(choice: string): BrandId[] {
    if (choice === "both") return [...BRAND_IDS];
    return (BRAND_IDS as readonly string[]).includes(choice) ? [choice as BrandId] : [];
  }

  function defaultBrandChoice(user: ManagedUser): string {
    const asked = user.requestedBrands.filter((b) => (BRAND_IDS as readonly string[]).includes(b));
    if (asked.length > 1) return "both";
    return asked[0] ?? "";
  }

  // Requests being answered right now. Their buttons are off, so a second press can't send it again.
  let answering = $state<string[]>([]);

  async function resolve(user: ManagedUser, decision: "approve" | "deny") {
    if (answering.includes(user.id)) return;
    answering = [...answering, user.id];
    requestStatus[user.id] = "Saving…";
    const team = (requestTeam[user.id] ?? user.requestedTeam ?? "") || null;
    const brands = brandsFor(requestBrand[user.id] ?? defaultBrandChoice(user));
    try {
      await resolveAccessRequest({
        userId: user.id,
        decision,
        team: team as (typeof TEAMS)[number] | null,
        brands,
      });
      // The request closes now, and so does its badge and bell entry. The list is read again afterwards to pick up
      // anything else that changed.
      appState.setAccessRequests(appState.accessRequests.filter((request) => request.id !== user.id));
      patchUser(
        user.id,
        decision === "approve" ? { status: "active", team, brands } : { status: "denied" },
      );
      delete requestStatus[user.id];
      void load();
    } catch (error) {
      console.error("Failed to answer request", error);
      if ((error as { status?: number })?.status === 409) {
        // Another admin got there first. There is nothing left to answer, so show how it ended up.
        delete requestStatus[user.id];
        void load();
      } else {
        requestStatus[user.id] = messageOf(error) ?? "Couldn't save. Try again.";
      }
    } finally {
      answering = answering.filter((id) => id !== user.id);
    }
  }

  // Only the first few requests show, so a pile of them doesn't push the people below the fold.
  const REQUESTS_SHOWN = 3;
  let showAllRequests = $state(false);
  const shownRequests = $derived(showAllRequests ? pending : pending.slice(0, REQUESTS_SHOWN));

  // The live list of requests (the layout reads it) changed: someone new asked, or another admin answered. Read the
  // users again so this page matches. It compares ids, so this page's own changes don't read twice.
  $effect(() => {
    const live = appState.accessRequests.map((request) => request.id).sort().join(",");
    untrack(() => {
      if (!loaded) return;
      const shown = pending.map((user) => user.id).sort().join(",");
      if (live !== shown) void load();
    });
  });

  // ── Deleting a person ──
  let deleting = $state<ManagedUser | null>(null);
  let deleteOpen = $state(false);
  let deleteBusy = $state(false);
  let deleteError = $state("");

  function askDelete(user: ManagedUser) {
    deleting = user;
    deleteError = "";
    deleteOpen = true;
  }

  async function confirmDelete() {
    if (!deleting || deleteBusy) return;
    deleteBusy = true;
    deleteError = "";
    try {
      await deleteUser({ userId: deleting.id });
      users = users.filter((user) => user.id !== deleting?.id);
      deleteOpen = false;
    } catch (error) {
      console.error("Failed to delete the user", error);
      deleteError = messageOf(error) ?? "Couldn't delete this person. Try again.";
    } finally {
      deleteBusy = false;
    }
  }

  function lastActive(iso: string | null): string {
    if (!iso) return "Never";
    const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (minutes < 2) return "Just now";
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    const days = Math.round(hours / 24);
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }
</script>

<svelte:head>
  <title>Users - Page Builder</title>
</svelte:head>

<div class="app-users-page__frame">
  <main class="app-users-page">
    <!-- Only admins get this far: the server sends everyone else to the builds list. Until the app knows who this is,
         the rows are placeholders. -->
    <header class="app-users-page__header">
      <div>
        <h1 class="app-users-page__title">Users</h1>
        <p class="app-users-page__hint">
          Set each person's team and role. Everyone can see every brand.
        </p>
      </div>
      <!-- Invite user comes with the email flow. It isn't built yet, so the button is off rather than doing nothing. -->
      <Button disabled>Invite user</Button>
    </header>

    {#if loadError}
      <p class="app-users-page__error" role="alert">
        {loadError} <Button variant="link" onclick={load}>Try again</Button>
      </p>
    {:else}
      <!-- Everything below is on screen at once. Only the rows wait for the database. -->
      <span class="app-users-page__sr" role="status">{loaded ? "" : "Loading users…"}</span>

      {#if pending.length > 0}
        <section class="app-users-page__requests" aria-labelledby="app-users-requests-title">
          <h2 id="app-users-requests-title" class="app-users-page__requests-title">
            Access requests
            <span class="app-users-page__requests-count">{pending.length}</span>
          </h2>
          <ul class="app-users-page__requests-list">
            {#each shownRequests as user (user.id)}
              <li class="app-users-page__pending">
          <p class="app-users-page__pending-text">
            <strong>{user.name || user.email}</strong> is waiting for access.
            {#if user.requestedTeam || user.requestedBrands.length > 0}
              <span class="app-users-page__hint">
                Requested {[user.requestedTeam, ...user.requestedBrands.map((b) => BRAND_LABELS[b as BrandId] ?? b)]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            {/if}
          </p>
          <div class="app-users-page__pending-controls">
            <Select indicator="chevron" shape="curved"
              label="Team"
              hideLabel
              value={requestTeam[user.id] ?? user.requestedTeam ?? ""}
              onchange={(e) => (requestTeam[user.id] = e.currentTarget.value)}
            >
              <option value="">No team</option>
              {#each TEAMS as team (team)}
                <option value={team}>{team}</option>
              {/each}
            </Select>
            <Select indicator="chevron" shape="curved"
              label="Brand"
              hideLabel
              value={requestBrand[user.id] ?? defaultBrandChoice(user)}
              onchange={(e) => (requestBrand[user.id] = e.currentTarget.value)}
            >
              <option value="">No brand</option>
              {#each BRAND_IDS as brand (brand)}
                <option value={brand}>{BRAND_LABELS[brand]}</option>
              {/each}
              <option value="both">Both brands</option>
            </Select>
            <Button disabled={answering.includes(user.id)} onclick={() => resolve(user, "approve")}>Approve</Button>
            <Button variant="outlined" color="neutral" disabled={answering.includes(user.id)} onclick={() => resolve(user, "deny")}>Deny</Button>
            {#if requestStatus[user.id]}
              <span class="app-users-page__status" role="status">{requestStatus[user.id]}</span>
            {/if}
          </div>
              </li>

            {/each}
          </ul>
          {#if pending.length > REQUESTS_SHOWN}
            <Button variant="link" onclick={() => (showAllRequests = !showAllRequests)}>
              {showAllRequests ? "Show fewer" : `Show ${pending.length - REQUESTS_SHOWN} more`}
            </Button>
          {/if}
        </section>
      {/if}

      <div class="app-users-page__filters">
        <label class="app-users-page__search">
          <span class="app-users-page__sr">Search people</span>
          <input type="search" placeholder="Search people" bind:value={search} />
        </label>
        <Select indicator="chevron" shape="curved" label="Team" hideLabel bind:value={teamFilter}>
          <option value="">All teams</option>
          {#each TEAMS as team (team)}
            <option value={team}>{team}</option>
          {/each}
        </Select>
        <Select indicator="chevron" shape="curved" label="Brand" hideLabel bind:value={brandFilter}>
          <option value="">All brands</option>
          {#each BRAND_IDS as brand (brand)}
            <option value={brand}>{BRAND_LABELS[brand]}</option>
          {/each}
        </Select>
      </div>

      <div class="app-users-page__table-wrap">
        <table class="app-users-page__table" aria-busy={!loaded}>
          <thead>
            <tr>
              <th scope="col">Person</th>
              <th scope="col">Team</th>
              <th scope="col">Usually works on</th>
              <th scope="col">Role</th>
              <th scope="col">Last active</th>
              <th scope="col"><span class="app-users-page__sr">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {#if !loaded}
              <UserRowsSkeleton />
            {:else}
            {#each people as user (user.id)}
              {@const status = saver.statusFor(user.id)}
              <tr class:app-users-page__removed={user.status === "denied"}>
                <td>
                  <div class="app-users-page__person">
                    <Avatar
                      size="md"
                      src={user.image ? avatarUrl(user.image, 80) : undefined}
                      text={getInitials(user.name || user.email)}
                    />
                    <div class="app-users-page__who">
                      <span class="app-users-page__name">{user.name || user.email}</span>
                      <span class="app-users-page__email">{user.email}</span>
                    </div>
                  </div>
                </td>
                <td>
                  {#if user.team}<Chip size="sm">{user.team}</Chip>{:else}<span class="app-users-page__hint">—</span>{/if}
                </td>
                <td>
                  <div class="app-users-page__brands">
                    {#each user.brands as brand (brand)}
                      <Chip size="sm">
                        {#snippet start()}
                          <span class="app-users-page__dot" style:background-color={BRAND_DOTS[brand as BrandId] ?? "#8b929c"}></span>
                        {/snippet}
                        {BRAND_LABELS[brand as BrandId] ?? brand}
                      </Chip>
                    {:else}
                      <span class="app-users-page__hint">—</span>
                    {/each}
                  </div>
                </td>
                <td>
                  {#if user.status === "denied"}
                    <span class="app-users-page__hint">Access removed</span>
                  {:else}
                    <Select indicator="chevron" shape="curved"
                      label="Role for {user.name || user.email}"
                      hideLabel
                      value={user.role}
                      onchange={(e) => changeRole(user, e.currentTarget.value)}
                      title={ROLE_DESCRIPTIONS[user.role]}
                    >
                      {#each ROLES as role (role)}
                        <option value={role}>{ROLE_LABELS[role]}</option>
                      {/each}
                    </Select>
                  {/if}
                  {#if status}
                    <span
                      class="app-users-page__status"
                      class:app-users-page__status--error={status.kind === "error"}
                      role={status.kind === "error" ? "alert" : "status"}
                    >
                      {status.text}
                    </span>
                  {/if}
                </td>
                <td class="app-users-page__when">{lastActive(user.lastActive)}</td>
                <td>
                  <UserRowMenu
                    name={user.name || user.email}
                    removed={user.status === "denied"}
                    isSelf={user.id === appState.user?.id}
                    onedit={() => openEdit(user)}
                    onaccess={() => toggleAccess(user)}
                    ondelete={() => askDelete(user)}
                  />
                </td>
              </tr>
            {:else}
              <tr>
                <td colspan="6" class="app-users-page__empty">No one matches.</td>
              </tr>
            {/each}
            {/if}
          </tbody>
        </table>
      </div>

      <div class="app-users-page__roles">
        <Disclosure label="What each role can do">
          <dl>
            {#each ROLES as role (role)}
              <dt>{ROLE_LABELS[role]}</dt>
              <dd>{ROLE_DESCRIPTIONS[role]}</dd>
            {/each}
          </dl>
        </Disclosure>
      </div>
    {/if}
  </main>
</div>

<Dialog
  title="Delete {deleting?.name || deleting?.email || 'this person'}?"
  bind:open={deleteOpen}
  closeOnEsc={!deleteBusy}
  closeOnOutsideClick={!deleteBusy}
  hasCloseButton={!deleteBusy}
>
  <p>
    {deleting?.email} is removed for good, along with their sign-ins and settings. Their builds stay.
    To block someone and be able to let them back in, use Remove access instead.
  </p>
  {#if deleteError}
    <p class="app-users-page__error" role="alert">{deleteError}</p>
  {/if}
  {#snippet footer()}
    <div class="app-users-page__dialog-actions">
      <Button variant="ghost" onclick={() => (deleteOpen = false)} disabled={deleteBusy}>Cancel</Button>
      <Button color="danger" loading={deleteBusy} onclick={confirmDelete}>Delete</Button>
    </div>
  {/snippet}
</Dialog>

<UserDetailsDialog bind:open={editOpen} user={editing} saving={editSaving} error={editError} onsave={saveDetails} />

<style>
  .app-users-page__frame {
    grid-column: 2 / -1;
    grid-row: 2;
    min-width: 0;
    min-height: 0;
    background-color: #fff;
  }

  .app-users-page {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    height: 100%;
    padding: 1.5rem;
    padding-block-end: 2rem;
    overflow-y: auto;
  }

  .app-users-page__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
  }

  .app-users-page__title {
    margin: 0;
    font-size: var(--app-heading-page-size, 1.5rem);
    font-weight: var(--app-heading-weight, 700);
  }

  .app-users-page__hint {
    margin: .25rem 0 0;
    font-size: .875rem;
    color: #5d5d5d;
  }

  .app-users-page__error {
    margin: 0;
    color: #b00020;
  }

  .app-users-page__sr {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .app-users-page__dialog-actions {
    display: flex;
    justify-content: flex-end;
    gap: .5rem;
  }

  /* All the requests in one panel, so a pile of them is one block and not one banner each. */
  .app-users-page__requests {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: .5rem;
    padding: .75rem;
    border: 1px solid #f0c36d;
    border-radius: 1rem;
    background-color: #fff6df;
  }

  .app-users-page__requests-title {
    display: flex;
    align-items: center;
    gap: .5rem;
    margin: 0;
    padding-inline: .5rem;
    font-size: 1rem;
    font-weight: 700;
  }

  .app-users-page__requests-count {
    display: inline-grid;
    place-items: center;
    min-inline-size: 1.5rem;
    padding-inline: .375rem;
    border-radius: 999px;
    background-color: #b45f06;
    color: #fff;
    font-size: .75rem;
    font-weight: 700;
    line-height: 1.5rem;
  }

  .app-users-page__requests-list {
    display: flex;
    flex-direction: column;
    gap: .5rem;
    inline-size: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* One request: a row inside the panel. */
  .app-users-page__pending {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: .75rem 1.5rem;
    padding: .625rem .75rem;
    border-radius: .75rem;
    background-color: #fffdf6;
  }

  .app-users-page__pending-text {
    margin: 0;
    min-width: 0;
  }

  .app-users-page__pending-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .5rem;
  }

  .app-users-page__filters {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem;
  }

  /* Wide enough for a name or email, not the whole row. Shrinks on a narrow screen. */
  .app-users-page__search {
    flex: 0 1 22rem;
    min-width: 0;
  }

  .app-users-page__search input {
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: 2.5rem;
    padding-inline: .875rem;
    border: 1px solid #8b929c;
    border-radius: .625rem;
    font: inherit;
  }

  .app-users-page__search input:focus-visible {
    outline: none;
    border-color: #2a508f;
    box-shadow: 0 0 0 1px #2a508f;
  }

  .app-users-page__table-wrap {
    overflow-x: auto;
    border: 1px solid #d9dce3;
    border-radius: 1rem;
  }

  .app-users-page__table {
    inline-size: 100%;
    border-collapse: collapse;
  }

  .app-users-page__table th {
    padding: .75rem 1rem;
    text-align: start;
    font-size: .75rem;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: #5d5d5d;
    background-color: #f7f8fa;
  }

  /* :global because the placeholder rows are drawn by another component, and styles scoped to this page would not reach
     their cells. Without it they lost this padding, the divider and the alignment, and the rows were shorter. */
  .app-users-page__table :global(td) {
    padding: .75rem 1rem;
    border-block-start: 1px solid #e6e8ee;
    vertical-align: middle;
  }

  .app-users-page__removed {
    opacity: .65;
  }

  .app-users-page__person {
    display: flex;
    align-items: center;
    gap: .75rem;
  }

  .app-users-page__who {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .app-users-page__name {
    font-weight: 600;
  }

  .app-users-page__email,
  .app-users-page__when {
    font-size: .875rem;
    color: #5d5d5d;
  }

  .app-users-page__brands {
    display: flex;
    flex-wrap: wrap;
    gap: .375rem;
  }

  .app-users-page__dot {
    display: inline-block;
    inline-size: .5rem;
    block-size: .5rem;
    border-radius: 50%;
  }

  .app-users-page__status {
    display: block;
    margin-block-start: .25rem;
    font-size: .8125rem;
    color: #5d5d5d;
  }

  .app-users-page__status--error {
    color: #b00020;
  }

  .app-users-page__empty {
    text-align: center;
    color: #5d5d5d;
  }

  .app-users-page__roles {
    font-size: .875rem;
  }

  .app-users-page__roles dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: .375rem 1rem;
    margin: 0;
  }

  .app-users-page__roles dt {
    font-weight: 600;
  }

  .app-users-page__roles dd {
    margin: 0;
    color: #5d5d5d;
  }
</style>
