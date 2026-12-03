<script lang="ts">
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import { getInitials } from "#lib/utils/getInitials.ts";
  import type { Handoff } from "#lib/components/app/handoff.svelte.ts";

  type Props = {
    handoff: Handoff;
    /** Name of the build being edited. */
    buildName: string;
  };

  let { handoff, buildName }: Props = $props();
</script>

<!-- Someone has asked to edit the build you are editing. Shown on every page while you hold it. -->
{#if handoff.incoming.length > 0}
  <div class="app-handoff" role="region" aria-label="Requests to edit this build" aria-live="polite">
    {#each handoff.incoming as request (request.id)}
      <div class="app-handoff__card" role="group" aria-label="{request.requesterName} would like to edit">
        <span class="app-handoff__avatar" aria-hidden="true">{getInitials(request.requesterName)}</span>
        <div class="app-handoff__body">
          <p class="app-handoff__title">
            <strong>{request.requesterName}</strong> would like to edit {buildName ? `“${buildName}”` : "this build"}.
          </p>
          <p class="app-handoff__hint">
            If you agree, your changes are saved first and you can still look around and comment.
          </p>
          <div class="app-handoff__actions">
            <Button
              size="sm"
              variant="ghost"
              color="neutral"
              disabled={handoff.busy !== null}
              onclick={() => handoff.respond(request, false)}
            >
              Not now
            </Button>
            <Button
              size="sm"
              color="primary"
              loading={handoff.busy === request.id}
              disabled={handoff.busy !== null}
              onclick={() => handoff.respond(request, true)}
            >
              Let them edit
            </Button>
          </div>
        </div>
      </div>
    {/each}
  </div>
{/if}

<style>
  :root {
    --app-handoff-bg-color: #fff;
    --app-handoff-border-color: #d3dff5;
    --app-handoff-hint-color: #5d5d5d;
    --app-handoff-avatar-bg-color: #9b3f7c;
  }

  .app-handoff {
    position: fixed;
    inset-block-start: 4.5rem;
    inset-inline-end: 1rem;
    z-index: 550;
    display: flex;
    flex-direction: column;
    gap: .75rem;
    inline-size: min(24rem, calc(100vw - 2rem));
  }

  .app-handoff__card {
    display: flex;
    gap: .75rem;
    padding: .875rem 1rem;
    border: 1px solid var(--app-handoff-border-color);
    border-radius: .75rem;
    background-color: var(--app-handoff-bg-color);
    box-shadow: 0 6px 24px rgb(0 0 0 / .14);
  }

  .app-handoff__avatar {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 2rem;
    block-size: 2rem;
    border-radius: 50%;
    background-color: var(--app-handoff-avatar-bg-color);
    color: #fff;
    font-size: .75rem;
    font-weight: 700;
  }

  .app-handoff__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: .375rem;
    min-inline-size: 0;
  }

  .app-handoff__title,
  .app-handoff__hint {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .app-handoff__hint {
    color: var(--app-handoff-hint-color);
    font-size: .8125rem;
  }

  .app-handoff__actions {
    display: flex;
    justify-content: flex-end;
    gap: .5rem;
    margin-block-start: .25rem;
  }
</style>
