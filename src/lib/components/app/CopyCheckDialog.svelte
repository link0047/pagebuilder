<script lang="ts">
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import type { LinkProblem, MissingAlt } from "#lib/utils/copy-check.ts";

  export type CopyCheckReport = {
    images: MissingAlt[];
    links: LinkProblem[];
    /** False when the links couldn't be tried, so only the image and empty-link results are shown. */
    linksChecked: boolean;
  };

  type Props = {
    open: boolean;
    report: CopyCheckReport | null;
    /** The person chose to copy with the issues. */
    oncopy: () => void;
  };

  let { open = $bindable(false), report, oncopy }: Props = $props();

  const LINK_REASONS: Record<LinkProblem["problem"], string> = {
    empty: "Goes nowhere",
    "not-found": "Page not found (404)",
    "server-error": "The site returned an error",
    unreachable: "Couldn't reach the site",
  };

  const total = $derived((report?.images.length ?? 0) + (report?.links.length ?? 0));
</script>

<Dialog title={total === 1 ? "1 issue before you copy" : `${total} issues before you copy`} bind:open>
  {#if report}
    <div class="app-copy-check">
      <p class="app-copy-check__intro">
        The code is ready. These are worth a look first, and you can copy it anyway.
      </p>

      {#if report.images.length > 0}
        <section class="app-copy-check__group" aria-labelledby="copy-check-images">
          <h3 id="copy-check-images" class="app-copy-check__heading">Images without alt text · {report.images.length}</h3>
          <ul class="app-copy-check__list">
            {#each report.images as image, index (index)}
              <li>
                <span class="app-copy-check__name">{image.src}</span>
                <span class="app-copy-check__reason">
                  {image.problem === "missing" ? "No alt text" : "Alt text is a file name"}
                </span>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if report.links.length > 0}
        <section class="app-copy-check__group" aria-labelledby="copy-check-links">
          <h3 id="copy-check-links" class="app-copy-check__heading">Links that need attention · {report.links.length}</h3>
          <ul class="app-copy-check__list">
            {#each report.links as link, index (index)}
              <li>
                <span class="app-copy-check__name">{link.text}</span>
                <span class="app-copy-check__reason">{LINK_REASONS[link.problem]} · {link.href}</span>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if !report.linksChecked}
        <p class="app-copy-check__note">Links couldn't be tried just now, so only empty links are shown.</p>
      {/if}
    </div>
  {/if}

  {#snippet footer()}
    <div class="app-copy-check__actions">
      <Button variant="ghost" onclick={() => (open = false)}>Go back and fix</Button>
      <Button
        color="primary"
        onclick={() => {
          open = false;
          oncopy();
        }}
      >
        Copy anyway
      </Button>
    </div>
  {/snippet}
</Dialog>

<style>
  :root {
    --app-copy-check-muted-color: #5d5d5d;
    --app-copy-check-divider-color: #e6e8ee;
  }

  .app-copy-check {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .app-copy-check__intro,
  .app-copy-check__note {
    margin: 0;
    color: var(--app-copy-check-muted-color);
  }

  .app-copy-check__group {
    display: flex;
    flex-direction: column;
    gap: .5rem;
  }

  .app-copy-check__heading {
    margin: 0;
    font-size: var(--app-heading-label-size, .75rem);
    font-weight: var(--app-heading-weight, 700);
    letter-spacing: .06em;
    text-transform: uppercase;
  }

  .app-copy-check__list {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
    max-block-size: 16rem;
    overflow-y: auto;
  }

  .app-copy-check__list li {
    display: flex;
    flex-direction: column;
    gap: .125rem;
    padding-block: .5rem;
    min-width: 0;
  }

  .app-copy-check__list li + li {
    border-block-start: 1px solid var(--app-copy-check-divider-color);
  }

  .app-copy-check__name {
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .app-copy-check__reason {
    font-size: .875rem;
    color: var(--app-copy-check-muted-color);
    overflow-wrap: anywhere;
  }

  .app-copy-check__actions {
    display: flex;
    justify-content: flex-end;
    gap: .5rem;
    inline-size: 100%;
  }
</style>
