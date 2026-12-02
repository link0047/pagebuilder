<script lang="ts">
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import LayoutPicker from "./LayoutPicker.svelte";
  import { getAppState } from "./app-state.svelte.ts";
  import { CARD_SHAPE_BY_BRAND } from "./brand-defaults.ts";
  import { SHAPE_KINDS, type ShapeKind } from "./shape-bulk";

  /**
   * Page settings, Corners. Two rows, Cards and Buttons. Pick a shape, then press Apply to give it to every one
   * on the page. It changes what is already there once, it is not a setting that new items follow (new cards
   * start with their brand's shape), and it is one undo step.
   */
  const appState = getAppState();

  const GROUPS: { kind: ShapeKind; label: string; noun: [string, string]; options: { value: string; text: string }[]; description: string }[] = [
    {
      kind: "cards",
      label: "Cards",
      noun: ["card", "cards"],
      options: [
        { value: "squared", text: "Squared" },
        { value: "rounded", text: "Rounded" },
        { value: "curved", text: "Curved" },
      ],
      description: "Collection cards, product cards and editorial cards.",
    },
    {
      kind: "buttons",
      label: "Buttons",
      noun: ["button", "buttons"],
      options: [
        { value: "default", text: "Default" },
        { value: "pill", text: "Pill" },
      ],
      description: "Call to action buttons and links.",
    },
  ];

  // What each row has picked, and what was last said about it. Starts on what a new item would get.
  let chosen = $state<Record<ShapeKind, string>>({
    cards: CARD_SHAPE_BY_BRAND[appState.brand],
    buttons: SHAPE_KINDS.buttons.fallback,
  });
  let message = $state<Record<ShapeKind, string>>({ cards: "", buttons: "" });

  const counts = $derived({
    cards: appState.shapeCounts("cards", chosen.cards),
    buttons: appState.shapeCounts("buttons", chosen.buttons),
  });

  const plural = (count: number, [one, many]: [string, string]) => `${count} ${count === 1 ? one : many}`;
  const textOf = (kind: ShapeKind, value: string) =>
    GROUPS.find((group) => group.kind === kind)?.options.find((option) => option.value === value)?.text ?? value;

  function apply(kind: ShapeKind, noun: [string, string]) {
    const shape = chosen[kind];
    const changed = appState.applyShape(kind, shape);
    message[kind] = changed
      ? `Changed ${plural(changed, noun)} to ${textOf(kind, shape)}.`
      : "";
  }
</script>

<div class="app-apply-shapes">
  {#each GROUPS as group (group.kind)}
    {@const count = counts[group.kind]}
    <div class="app-apply-shapes__group">
      <LayoutPicker
        label={group.label}
        description={group.description}
        options={group.options}
        value={chosen[group.kind]}
        disabled={appState.isReadOnly}
        onchange={(next) => {
          chosen[group.kind] = next;
          message[group.kind] = "";
        }}
      />

      <div class="app-apply-shapes__row">
        <Button
          variant="outlined"
          size="sm"
          disabled={appState.isReadOnly || count.change === 0}
          onclick={() => apply(group.kind, group.noun)}
        >
          {count.change === 0 ? "Apply" : `Apply to ${plural(count.change, group.noun)}`}
        </Button>

        <p class="app-apply-shapes__status" role="status">
          {#if message[group.kind]}
            {message[group.kind]}
          {:else if count.total === 0}
            No {group.noun[1]} on this page.
          {:else if count.change === 0}
            {count.total === 1 ? "The" : "All"} {plural(count.total, group.noun)} {count.total === 1 ? "is" : "are"} already {textOf(group.kind, chosen[group.kind])}{count.locked ? `, or locked` : ""}.
          {:else if count.locked}
            {plural(count.locked, group.noun)} locked, so left as {count.locked === 1 ? "it is" : "they are"}.
          {/if}
        </p>
      </div>
    </div>
  {/each}
</div>

<style>
  .app-apply-shapes {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .app-apply-shapes__group {
    display: flex;
    flex-direction: column;
    gap: .5rem;
  }

  .app-apply-shapes__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .5rem .75rem;
  }

  .app-apply-shapes__status {
    flex: 1 1 10rem;
    min-width: 0;
    margin: 0;
    font-size: .75rem;
    color: #5b6068;
  }
</style>
