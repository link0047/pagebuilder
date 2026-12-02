<script lang="ts">
  import { tick, untrack } from "svelte";
  import type { PageSection } from "./page-tree.types";
  import type { ControlSchema } from "./component-schema";

  import { getAppState } from "./app-state.svelte";
  import { componentTypeLabel } from "./component-registry";
  import { componentSchemas, sectionSchemas, type ComponentName } from "./component-schema";
  import PropertiesPanelSection from "./PropertiesPanelSection.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import LabelledCard from "#lib/components/wcag-ui/LabelledCard.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import Textarea from "#lib/components/wcag-ui/Textarea.svelte";
  import Tab from "#lib/components/wcag-ui/Tab.svelte";
  import Tabs from "#lib/components/wcag-ui/Tabs.svelte";
  import TabList from "#lib/components/wcag-ui/TabList.svelte";
  import TabPanel from "#lib/components/wcag-ui/TabPanel.svelte";
  import ColorPicker from "#lib/components/wcag-ui/ColorPicker.svelte";
  import SwatchGroup from "#lib/components/wcag-ui/SwatchGroup.svelte";
  import Swatch from "#lib/components/wcag-ui/Swatch.svelte";
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import Select from "#lib/components/wcag-ui/Select.svelte";
  import Group from "#lib/components/wcag-ui/Group.svelte";
  import Note from "#lib/components/wcag-ui/Note.svelte";
  import Checkbox from "#lib/components/wcag-ui/Checkbox.svelte";
  import InlineEditButton from "./InlineEditButton.svelte";
  import AppMenu from "./AppMenu.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";
  import SpacingField from "./SpacingField.svelte";
  import LinkField from "./LinkField.svelte";
  import ImageUrlField from "./ImageUrlField.svelte";
  import ArrayField from "./ArrayField.svelte";
  import DeviceLayoutField from "./DeviceLayoutField.svelte";
  import DeviceSegmentedField from "./DeviceSegmentedField.svelte";
  import DevicePositionField from "./DevicePositionField.svelte";
  import SwitchField from "./SwitchField.svelte";
  import RichTextEditor from "./RichTextEditor.svelte";
  import NumericStepperField from "./NumericStepperField.svelte";
  import SliderField from "./SliderField.svelte";
  import SegmentedField from "./SegmentedField.svelte";
  import SegmentedButton from "#lib/components/wcag-ui/SegmentedButton.svelte";
  import SegmentedControl from "#lib/components/wcag-ui/SegmentedControl.svelte";
  import PresetTiles from "./PresetTiles.svelte";
  import SizeChips from "./SizeChips.svelte";
  import Disclosure from "./Disclosure.svelte";
  import { matchPreset } from "./page-spacing";
  import LayoutPicker from "./LayoutPicker.svelte";
  import AnchorPicker, { ANCHORS, type Anchor } from "./AnchorPicker.svelte";
  import Separator from "#lib/components/wcag-ui/Separator.svelte";
  import { sanitizeUrls } from "#lib/utils/url.ts";

  const BUILD_TYPE_NAMES: Record<string, string> = { homepage: "Homepage", category: "Category page", freeform: "Freeform page" };

  type Props = { title?: string; };

  let { title }: Props = $props();

  let appState = getAppState();
  let optionsButtonRef = $state<HTMLButtonElement | null>(null);
  let editMode = $state(false);
  let ref = $state<HTMLDivElement | undefined>();

  const isOpen = $derived(appState.isPropertiesPanelOpen);
  const selectedComponent = $derived(appState.selectedComponent);
  const schema = $derived(
    selectedComponent && isValidComponentName(selectedComponent.name)
      ? componentSchemas[selectedComponent.name]
      : null
  );
  const selectedSection = $derived(appState.selectedSection);
  const sectionSchema = $derived(
    selectedSection ? sectionSchemas[selectedSection] : null
  );

  const SIMPLE_CONTROLS = [
    "segmentedbutton", "textfield", "textarea", "select",
    "colorpicker", "swatches", "hint", "number", "checkbox", "switch",
    "spacing-field", "link-field", "image-url-field", "slider",
    "group", "labelled-card", "tabs", "device-layout", "device-segmented", "device-position", "anchor-picker", "layout-picker", "presets", "preset-tiles", "size-chips", "disclosure", "divider", "stepper", "rich-text",
  ];

  function isValidComponentName(name: string): name is ComponentName {
    return name in componentSchemas;
  }

  // Walks objects and arrays too, so a value like { href, external } written
  // to `props.headings.0.link` is checked, not just plain string writes.
  function sanitizeValue(property: string, value: unknown): unknown {
    return sanitizeUrls(property, value, (path) => {
      console.warn(`Security: blocked an unsafe URL written to "${path}".`);
    });
  }

  // Section schemas use paths relative to the page or heading. Everything in
  // the store is addressed as "<root>.<rest>", so add the root here.
  function address(property: string): string {
    return selectedSection ? `${selectedSection}.${property}` : property;
  }

  function getValue(property: string): any {
    return appState.getValue(address(property));
  }

  function setValue(property: string, value: unknown): void {
    // A build saved before a setting went per device holds one plain value ("24px"). Keep it as the Mobile
    // value before writing Tablet or Desktop beside it, instead of replacing it.
    const device = property.match(/^(.*)\.(?:mobile|tablet|desktop)$/);
    if (device) {
      const parent = getValue(device[1]);
      if (typeof parent === "string" || typeof parent === "number") {
        appState.updateProperty(address(device[1]), { mobile: parent });
      }
    }
    appState.updateProperty(address(property), sanitizeValue(property, value));
  }

  /** The first stored value among the paths a control inherits from, or undefined. */
  function inheritedValue(control: ControlSchema): any {
    return (control.inheritFrom ?? [])
      .map((path) => getValue(path))
      .find((value) => value !== undefined && value !== null && value !== "");
  }

  /** Whether a control's showWhen condition holds. A control with none is always shown. */
  function showing(when: NonNullable<ControlSchema["showWhen"]>): boolean {
    const value = getValue(when.property) ?? when.default;
    if (when.filled) return value !== undefined && value !== null && String(value).trim() !== "";
    return (when.in ?? []).includes(String(value));
  }

  /** The starting value: a fixed default, or one chosen by another property (a heading's level). */
  function startingValue(control: ControlSchema): any {
    if (control.floorOf) {
      const other = Number(getValue(control.floorOf));
      if (Number.isFinite(other) && other >= 1) return Math.floor(other);
    }
    const from = control.defaultFrom;
    if (!from) return control.defaultValue;
    const key = String(getValue(from.property) || from.fallbackKey);
    return from.values[key] ?? control.defaultValue;
  }

  // Tab and TabPanel pair up by `value`, so each tab in a schema needs a stable one.
  function tabValue(tab: { id?: string; label?: string }, index: number): string {
    return tab.id ?? `${tab.label ?? "tab"}-${index}`;
  }

  function resolveOptionValue(option: string | { value: string; text: string }): string {
    return typeof option === "string" ? option : option.value;
  }

  function resolveOptionLabel(option: string | { value: string; text: string }): string {
    return typeof option === "string" ? option : option.text;
  }

  const ROOT_FONT_SIZE = 16;

  // Legacy token scale, in px. Old token-based sizes ("md") resolve to a
  // slider position so existing content works without migration.
  const LEGACY_SIZE_TOKENS: Record<string, number> = {
    sm: 20, md: 24, lg: 28, xl: 32, "2xl": 40,
  };

  /** Drop trailing zeros: 24.0 -> "24", 1.25 -> "1.25". */
  function trimZeros(n: number): string {
    return String(Number(n.toFixed(2)));
  }

  /**
   * Coerce a stored value into a slider number, in the control's unit.
   * Handles raw numbers (gap), unit-suffixed CSS strings, and legacy tokens.
   * A rem value read into a px slider is converted, so content saved by an
   * earlier rem-based build still lands in the right place.
   */
  function toNumber(raw: unknown, control: ControlSchema, start?: unknown): number {
    const fallback = ((start ?? control.defaultValue) as number) ?? control.min ?? 0;
    if (raw == null || raw === "") return Number(fallback) || 0;
    if (typeof raw === "number") return raw;

    const str = String(raw).trim();
    const tokens = control.legacyTokens ?? LEGACY_SIZE_TOKENS;
    if (str in tokens) return tokens[str];

    const parsed = parseFloat(str);
    if (!Number.isFinite(parsed)) return Number(fallback) || 0;

    // Convert between rem and px when the stored unit differs from the
    // control's unit.
    const storedRem = /rem\s*$/i.test(str);
    if (storedRem && control.unit === "px") return parsed * ROOT_FONT_SIZE;
    if (!storedRem && /px\s*$/i.test(str) && control.unit === "rem") {
      return parsed / ROOT_FONT_SIZE;
    }

    return parsed;
  }

  // The chip after the first heading's title. Only that row is a real heading
  // element, so only it has a level; the rest render as spans.
  function headingBadge(): string {
    return `H${getValue("props.headingLevel") || "2"}`;
  }

  // Rebase an item-relative property onto its array-field index.
  function rebase(base: string | undefined, index: number, prop?: string): string {
    if (!base) return prop ?? "";
    return prop ? `${base}.${index}.${prop}` : `${base}.${index}`;
  }

  function handleDelete() {
    if (appState.selectedComponentPath) {
      appState.removeComponent(appState.selectedComponentPath);
      appState.deselectComponent();
    }
  }

  function handleDuplicate() {
    appState.duplicateComponent();
  }

  $effect(() => {
    if (ref) ref.inert = !isOpen;
  });

  // ---- Focus ----
  // Opening the panel moves focus to its first control. Closing it puts focus back on what opened it.

  const FOCUSABLE = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled]):not([type=hidden])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])",
  ].join(",");

  let opener: HTMLElement | null = null;
  let openerPath = "";
  let wasOpen = false;
  let shownKey: string | null = null;

  const isVisible = (el: HTMLElement) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";

  function focusFirstControl(): void {
    const content = ref?.querySelector<HTMLElement>(".app-properties-panel__content");
    const first = Array.from(content?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).find(isVisible);
    // The panel may still be sliding in, so the browser must not scroll the sidebar to reach it.
    first?.focus({ preventScroll: true });
  }

  function restoreFocus(): void {
    // Something else already has focus (a click in the preview, say): leave it there.
    const active = document.activeElement;
    if (active && active !== document.body && !ref?.contains(active)) return;

    let target = opener?.isConnected ? opener : null;
    // The row was rebuilt or the section is gone: use the row at the same place.
    if (!target && openerPath) {
      target = document.querySelector<HTMLElement>(`[data-tree-item-path="${openerPath}"] button`);
    }
    target?.focus({ preventScroll: true });
    if (target && document.activeElement !== target) requestAnimationFrame(() => target.focus({ preventScroll: true }));
  }

  $effect(() => {
    const open = isOpen;
    // A different section or component counts as a new opening, so focus follows the author there too.
    const key = open ? (appState.selectedComponent?.id ?? appState.selectedSection ?? null) : null;

    untrack(() => {
      if (open && key !== null) {
        if (!wasOpen) {
          const active = document.activeElement as HTMLElement | null;
          opener = active && active !== document.body && !ref?.contains(active) ? active : null;
        }
        if (key !== shownKey) {
          openerPath = appState.selectedComponentPath?.join(",") ?? openerPath;
          tick().then(() => {
            if (appState.isPropertiesPanelOpen) focusFirstControl();
          });
        }
        shownKey = key;
      } else if (!open && wasOpen) {
        tick().then(restoreFocus);
        shownKey = null;
      }
      wasOpen = open;
    });
  });
</script>

<!--
  renderControls now takes an optional `basePath`/`index` so the same renderer
  works both at top level (basePath undefined) and inside an ArrayField item
  (basePath = "props.subheadings", index = row). When basePath is set, each
  control's `property` is treated as item-relative and rebased.
-->
<!-- The button under a per-device control that clears its own value, so it inherits again. -->
{#snippet inheritReset(control: ControlSchema, prop: string, overridden: boolean)}
  {#if control.inheritFrom && overridden && !appState.isReadOnly}
    <Button
      class="app-properties-panel__inherit"
      size="sm"
      variant="outlined"
      color="neutral"
      onclick={() => appState.removeProperty(address(prop))}
    >
      {control.inheritLabel ?? "Inherit"}
    </Button>
  {/if}
{/snippet}

{#snippet renderControls(control: ControlSchema, basePath?: string, index?: number)}
  <!-- `absolute` opts a control out of rebasing: firstItemControls render
       inside an array row but write block-level props, so their paths are
       already complete. -->
  {@const prop = basePath != null && index != null && !control.absolute
    ? rebase(basePath, index, control.property)
    : control.property}

  {#if control.showWhen && !showing(control.showWhen)}
    <!-- Hidden until the setting it depends on is on -->

  {:else if control.type === "segmentedbutton"}
    {@const own = getValue(prop as string)}
    {@const options = (control.options || []) as { value: string; text: string; icon?: string }[]}
    {@const shown = (() => {
      const v = (own || inheritedValue(control) || startingValue(control)) as string | undefined;
      return v !== undefined ? (control.aliases?.[v] ?? v) : v;
    })()}
    <div class="app-properties-panel__inheritable">
      {#if control.showAs === "select"}
        <!-- Many or long labels, like font weights, fit better in a dropdown than in a row of buttons. -->
        <Select indicator="chevron" shape="curved"
          label={control.label ?? ""}
          value={shown}
          description={control.description}
          onchange={(event: Event) => prop && setValue(prop, (event.target as HTMLSelectElement).value)}
        >
          {#each options as option (option.value)}
            <option value={option.value}>{option.text}</option>
          {/each}
        </Select>
      {:else if options.some((option) => option.icon)}
        <!-- Options with icons, like Image and Video. SegmentedField only shows text. -->
        <SegmentedControl
          label={control.label ?? ""}
          hideLabel={!control.label}
          value={shown}
          onchange={(event) => prop && setValue(prop, (event.target as HTMLInputElement).value)}
        >
          {#each options as option (option.value)}
            <SegmentedButton value={option.value}>
              <span class="app-properties-panel__segment">
                {#if option.icon}
                  <Icon size={16}><use href="#{option.icon}" /></Icon>
                {/if}
                {option.text}
              </span>
            </SegmentedButton>
          {/each}
        </SegmentedControl>
      {:else}
        <SegmentedField
          label={control.label ?? ""}
          hideLabel={!control.label}
          description={control.description}
          options={control.options || []}
          value={shown}
          onchange={(next) => prop && setValue(prop, next)}
        />
      {/if}
      {@render inheritReset(control, prop as string, own !== undefined && own !== "")}
    </div>

  {:else if control.type === "layout-picker" && prop}
    {@const own = getValue(prop)}
    {@const shown = (own || inheritedValue(control) || startingValue(control)) as string | undefined}
    <div class="app-properties-panel__inheritable">
      <LayoutPicker
        label={control.label ?? ""}
        description={control.description}
        disabled={appState.isReadOnly}
        options={(control.options ?? []).map((option) =>
          typeof option === "string" ? { value: option, text: option } : option
        )}
        value={shown !== undefined ? (control.aliases?.[shown] ?? shown) : shown}
        onchange={(next) => setValue(prop, next)}
      />
      {@render inheritReset(control, prop, Boolean(own))}
    </div>

  {:else if control.type === "preset-tiles" && prop}
    {@const paths = [prop, ...(control.alsoWrite ?? [])]}
    {@const chosen = matchPreset(control.presets ?? [], ...paths.map((path) => getValue(path) ?? control.defaultValue))}
    <PresetTiles
      label={control.label ?? ""}
      description={control.description}
      art={control.art ?? "spacing"}
      options={(control.presets ?? []).map((preset) => ({ value: preset.value, text: preset.label, hint: preset.hint }))}
      value={chosen?.value}
      disabled={appState.isReadOnly}
      onchange={(next) => paths.forEach((path) => setValue(path, next))}
    />

  {:else if control.type === "size-chips" && prop}
    <SizeChips
      label={control.label ?? ""}
      chips={control.presets ?? []}
      value={getValue(prop)}
      legacyTokens={control.legacyTokens}
      clearLabel={control.clearLabel}
      disabled={appState.isReadOnly}
      onpick={(next) => setValue(prop, next)}
      onclear={() => appState.removeProperty(address(prop))}
    />

  {:else if control.type === "disclosure"}
    <Disclosure
      label={control.label ?? ""}
      summary={control.summary?.(getValue)}
      note={control.noteWhen?.(getValue) ? control.note : undefined}
    >
      {#each control.controls || [] as child}
        {@render renderControls(child, basePath, index)}
      {/each}
    </Disclosure>

  {:else if control.type === "anchor-picker" && prop}
    <!-- Stored values can use other words than the picker's (inline-left for Middle left), so map both ways. -->
    {@const toStored = (anchor: Anchor) => control.anchors?.[anchor] ?? anchor}
    {@const offered = (control.only ?? []).filter((name): name is Anchor => (ANCHORS as readonly string[]).includes(name))}
    {@const toAnchor = (stored: unknown): Anchor =>
      ANCHORS.find((anchor) => toStored(anchor) === stored) ?? offered[0] ?? "center"}
    {@const own = getValue(prop)}
    <div class="app-properties-panel__inheritable">
      <AnchorPicker
        label={control.label ?? ""}
        description={control.description}
        disabled={appState.isReadOnly}
        only={offered.length > 0 ? offered : undefined}
        value={toAnchor(own || inheritedValue(control) || startingValue(control))}
        onchange={(next) => setValue(prop, toStored(next))}
      />
      {@render inheritReset(control, prop, Boolean(own))}
    </div>

  {:else if control.type === "presets" && prop}
    {@const current = getValue(prop)}
    <div class="app-properties-panel__presets" role="group" aria-label={control.label}>
      {#if control.label}
        <span class="app-properties-panel__presets-label">{control.label}</span>
      {/if}
      <div class="app-properties-panel__presets-row">
        {#each control.presets ?? [] as preset (preset.label)}
          <button
            type="button"
            class="app-properties-panel__preset"
            aria-pressed={current === preset.value}
            disabled={appState.isReadOnly}
            onclick={() => setValue(prop, preset.value)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    </div>

  {:else if control.type === "divider"}
    <!-- The panel's own gap already spaces controls, so this adds the rest. -->
    {#if control.label}
      <div class="app-properties-panel__divider-label">
        <Chip size="xs">{control.label}</Chip>
        <Separator decorative gap=".5rem" color="var(--app-properties-panel-border-color)" />
      </div>
    {:else}
      <Separator decorative gap=".5rem" color="var(--app-properties-panel-border-color)" />
    {/if}

  {:else if control.type === "stepper" && prop}
    {@const own = getValue(prop)}
    {@const shown = Number(own ?? inheritedValue(control) ?? startingValue(control))}
    <NumericStepperField
      label={control.label ?? ""}
      description={control.description}
      variant="attached"
      min={control.min}
      max={control.max}
      step={control.step}
      value={Number.isFinite(shown) ? shown : (control.min ?? 0)}
      disabled={appState.isReadOnly}
      onchange={(next: number) => setValue(prop, next)}
    />

  {:else if control.type === "hint"}
    <Note variant="info" showIcon>
      <span>{control.description}</span>
    </Note>

  {:else if control.type === "textfield"}
    {#snippet badgeChip()}<Chip size="xs">{control.badge}</Chip>{/snippet}
    <Textfield
      label={control.label || ""}
      hideLabel={control.hideLabel}
      placeholder={control.placeholder}
      description={control.description}
      labelTrailing={control.badge ? badgeChip : undefined}
      shape="curved"
      value={getValue(prop as string) || control.defaultValue}
      oninput={(event: Event) => prop && setValue(prop, (event.target as HTMLInputElement).value)}
    />

  {:else if control.type === "number"}
    {#snippet badgeChip()}<Chip size="xs">{control.badge}</Chip>{/snippet}
    <Textfield
      type="number"
      min={control.min}
      step={control.step}
      label={control.label || ""}
      placeholder={control.placeholder}
      description={control.description}
      labelTrailing={control.badge ? badgeChip : undefined}
      shape="curved"
      value={getValue(prop as string) || control.defaultValue}
      oninput={(event: Event) => {
        if (!prop) return;
        const typed = (event.target as HTMLInputElement).value;
        // An emptied number is no number: the property is removed, not saved as "". A component that asks
        // whether a sale price exists (the product card's struck-through price) would otherwise still see one.
        if (typed.trim() === "") appState.removeProperty(address(prop));
        else setValue(prop, typed);
      }}
    />

  {:else if control.type === "rich-text"}
    {@const stored = getValue(prop as string)}
    <RichTextEditor
      label={control.label ?? ""}
      hideLabel={control.hideLabel}
      description={control.description}
      placeholder={control.placeholder}
      disabled={appState.isReadOnly}
      links={control.allowLinks !== false}
      value={typeof stored === "string" ? stored : ""}
      onchange={(html) => prop && setValue(prop, html)}
    />

  {:else if control.type === "textarea"}
    <Textarea
      label={control.label ?? ""}
      value={getValue(prop as string) || control.defaultValue}
      oninput={(event: Event) => prop && setValue(prop, (event.target as HTMLInputElement).value)}
    />

  {:else if control.type === "select"}
    <Select indicator="chevron" shape="curved"
      label={control.label ?? ""}
      value={getValue(prop as string) || control.defaultValue}
      description={control.description}
      onchange={(event: Event) => prop && setValue(prop, (event.target as HTMLSelectElement).value)}
    >
      {#each control.options || [] as option}
        <option value={resolveOptionValue(option)}>{resolveOptionLabel(option)}</option>
      {/each}
    </Select>

  {:else if control.type === "colorpicker"}
    <ColorPicker
      label={control.label ?? ""}
      value={getValue(prop as string) || control.defaultValue}
      onchange={(value) => prop && setValue(prop, value)}
    />

  {:else if control.type === "swatches" && prop}
    {@const swatches = control.swatches ?? []}
    {@const current = (getValue(prop) || control.defaultValue) as string | undefined}
    <!-- The group shows no text of its own for the chosen swatch, so its name goes in the description line. -->
    <SwatchGroup
      label={control.label ?? ""}
      size="sm"
      disabled={appState.isReadOnly}
      description={swatches.find((swatch) => swatch.value === current)?.label ?? control.description}
      bind:value={() => current, (next) => next !== undefined && setValue(prop, String(next))}
    >
      {#each swatches as swatch (swatch.value)}
        <Swatch value={swatch.value} color={swatch.color} label={swatch.label} />
      {/each}
    </SwatchGroup>

  {:else if control.type === "checkbox"}
    <Checkbox
      checked={getValue(prop as string) ?? control.defaultValue ?? false}
      onchange={(event: Event) => prop && setValue(prop, (event.target as HTMLInputElement).checked)}
    >
      {control.label}
    </Checkbox>

  {:else if control.type === "switch"}
    {@const own = getValue(prop as string)}
    <div class="app-properties-panel__inheritable">
      <SwitchField
        label={control.label ?? ""}
        description={control.description}
        disabled={appState.isReadOnly}
        bind:checked={
          () => Boolean(own ?? inheritedValue(control) ?? control.defaultValue ?? false),
          (next) => prop && setValue(prop, next)
        }
      />
      {@render inheritReset(control, prop as string, own !== undefined && own !== "")}
    </div>

  {:else if control.type === "slider"}
    <!-- SliderField: slider plus number box, with min and max underneath. The
         unit is display-only there, so it is still added on write below. -->
    {@const own = getValue(prop as string)}
    <div class="app-properties-panel__inheritable">
      <SliderField
        label={control.label ?? ""}
        value={toNumber(own || inheritedValue(control), control, startingValue(control))}
        min={control.min}
        max={control.max}
        step={control.step}
        unit={control.unit}
        onchange={(n) => {
          if (!prop) return;
          // When the control declares a unit, store a CSS string ("2rem");
          // otherwise store the raw number (e.g. heading gap in px).
          setValue(prop, control.unit ? `${trimZeros(n)}${control.unit}` : n);
        }}
      />
      {@render inheritReset(control, prop as string, own !== undefined && own !== "")}
    </div>

  {:else if control.type === "spacing-field"}
    <SpacingField
      label={control.label ?? ""}
      sides={control.sides}
      allowNegative={control.allowNegative}
      linkable={control.linkable}
      value={getValue(prop as string) || {}}
      onUpdate={(side, value) => prop && setValue(`${prop}.${side}`, value)}
    />

  {:else if control.type === "link-field"}
    {#if control.hrefOnly}
      <!-- The stored value is the href string itself, so wrap it for LinkField and unwrap on the way back. -->
      <LinkField
        label={control.label ?? ""}
        description={control.description}
        showExternal={false}
        value={{ href: getValue(prop as string) ?? "" }}
        onUpdate={(value) => prop && setValue(prop, value.href ?? "")}
      />
    {:else}
      <LinkField
        label={control.label ?? ""}
        description={control.description}
        value={getValue(prop as string) || {}}
        onUpdate={(value) => prop && setValue(prop, value)}
      />
    {/if}

  {:else if control.type === "image-url-field"}
    <ImageUrlField
      label={control.label ?? ""}
      placeholder={control.placeholder}
      description={control.description}
      value={getValue(prop as string) || ""}
      onUpdate={(value) => prop && setValue(prop, value)}
    />

  {:else if control.type === "device-layout" && control.paths}
    <!-- Reads and writes several props at once, so it takes the section's paths instead of one `property`.
         `address` is applied on clear because setValue and getValue already apply it. -->
    <DeviceLayoutField
      paths={control.paths}
      columns={control.columns}
      maxRows={control.maxRows}
      disabled={appState.isReadOnly}
      read={(path) => getValue(path)}
      write={(path, value) => setValue(path, value)}
      clear={(path) => appState.removeProperty(address(path))}
    />

  {:else if control.type === "device-segmented" && prop}
    <DeviceSegmentedField
      path={prop}
      label={control.label ?? ""}
      options={(control.options || []).map((option) => ({
        value: resolveOptionValue(option),
        text: resolveOptionLabel(option),
      }))}
      fallback={String(control.defaultValue ?? "")}
      description={control.description}
      disabled={appState.isReadOnly}
      read={(path) => getValue(path)}
      write={(path, value) => setValue(path, value)}
      clear={(path) => appState.removeProperty(address(path))}
    />

  {:else if control.type === "device-position" && prop}
    <DevicePositionField
      path={prop}
      disabled={appState.isReadOnly}
      read={(path) => getValue(path)}
      write={(path, value) => setValue(path, value)}
      clear={(path) => appState.removeProperty(address(path))}
    />

  {:else if control.type === "labelled-card"}
    <!-- Handled here rather than only in the section loop so cards also work
         inside an ArrayField item, where basePath/index must propagate to the
         children. LabelledCard stacks its children; use a nested `group` to
         put controls side by side. -->
    <LabelledCard label={control.label ?? ""}>
      {#each control.controls || [] as child}
        {@render renderControls(child, basePath, index)}
      {/each}
    </LabelledCard>

  {:else if control.type === "tabs"}
    <!-- In renderControls, not the section loop, so tabs also work nested and
         so basePath/index reach the tab's children. -->
    <Tabs variant="enclosed" size="md" fullWidth>
      <TabList>
        {#each control.tabs || [] as tab, tabIndex}
          <Tab value={tabValue(tab, tabIndex)}>
            {#if tab.icon}
              <span class="app-properties-panel__tab-icon" aria-hidden="true">
                <Icon size={16}><use href="#{tab.icon}" /></Icon>
              </span>
            {/if}
            {tab.label}
          </Tab>
        {/each}
      </TabList>
      {#each control.tabs || [] as tab, tabIndex}
        <TabPanel value={tabValue(tab, tabIndex)}>
          <Group direction="vertical" gap="1rem">
            {#each tab.controls as tabControl}
              {@render renderControls(tabControl, basePath, index)}
            {/each}
          </Group>
        </TabPanel>
      {/each}
    </Tabs>

  {:else if control.type === "group"}
    {#if (control.direction ?? "horizontal") === "horizontal"}
      <!-- Equal columns, tops aligned: fields whose descriptions differ in length must not shift each other. -->
      <div
        class="app-properties-panel__row"
        style:grid-template-columns="repeat({(control.controls || []).length || 1}, minmax(0, 1fr))"
        style:gap={control.gap}
      >
        {#each control.controls || [] as child}
          <div class="app-properties-panel__row-cell">
            {@render renderControls(child, basePath, index)}
          </div>
        {/each}
      </div>
    {:else}
      <Group direction="vertical" gap={control.gap}>
        {#each control.controls || [] as child}
          {@render renderControls(child, basePath, index)}
        {/each}
      </Group>
    {/if}
  {/if}
{/snippet}

<div
  bind:this={ref}
  class="app-properties-panel"
  role="complementary"
  aria-label={title}
  aria-hidden={!isOpen}
  data-sidebar-panel
>
  <header class="app-properties-panel__header">
    <div class="app-properties-panel__back-button">
      <Button
        size="sm"
        variant="ghost"
        shape="rounded-square"
        onclick={() => appState.deselectComponent()}
        aria-label="Close properties panel"
      >
        <Icon><use href="#chevron-left" /></Icon>
      </Button>
    </div>
    <div class={["app-properties-panel__label", selectedComponent && "app-properties-panel__label--component"]}>
      {#if selectedComponent}
        <InlineEditButton
          size="sm"
          variant="ghost"
          class="app-properties-panel__title"
          value={title}
          truncate
          bind:editMode
          oncommit={(value) => {
            if (appState.selectedComponentPath) {
              appState.updateProperty("meta.label", value);
            }
          }}
        />
        <!-- Fixed text: the title above can be renamed, this says what kind of section it is. -->
        <span class="app-properties-panel__type">{componentTypeLabel(selectedComponent.name)}</span>
      {:else}
        {title}
        {#if selectedSection}
          <span class="app-properties-panel__type app-properties-panel__type--section">{selectedSection === "page" ? (BUILD_TYPE_NAMES[appState.buildType] ?? "Page") : "Page heading"}</span>
        {/if}
      {/if}
    </div>
    {#if selectedComponent}
      <div class="app-properties-panel__options-button">
        <Button size="sm" variant="ghost" shape="rounded-square" bind:ref={optionsButtonRef}>
          <Icon><use href="#dots-vertical" /></Icon>
        </Button>
      </div>
    {/if}
  </header>

  <div class="app-properties-panel__content">
    {#if isOpen && selectedComponent && schema}
      {#each schema.sections as section}
        <PropertiesPanelSection label={section.title} icon={section.icon} summary={section.summary?.(getValue)} open={!section.collapsed}>
          {#each section.controls as control}
            {#if SIMPLE_CONTROLS.includes(control.type)}
              {@render renderControls(control)}

            {:else if control.type === "array-field"}
              <ArrayField
                label={control.label ?? ""}
                addLabel={control.addLabel}
                itemLabel={control.itemLabel}
                max={control.max}
                min={control.min}
                itemFallback={control.itemFallback}
                itemBadge={(_, i) => (i === 0 ? headingBadge() : undefined)}
                items={appState.getArrayValue(control.property as string)}
                itemControls={control.item?.controls ?? []}
                firstItemControls={control.firstItemControls ?? []}
                onAdd={() => control.property && appState.addArrayItem(control.property, control.defaultItem ?? {})}
                onRemove={(i) => control.property && appState.removeArrayItem(control.property, i)}
                onMove={(i, dir) => control.property && appState.moveArrayItem(control.property, i, dir)}
              >
                {#snippet renderItemControl({ control: itemControl, index })}
                  {@render renderControls(itemControl, control.property, index)}
                {/snippet}
              </ArrayField>


            {/if}
          {/each}
        </PropertiesPanelSection>
      {/each}

    {:else if isOpen && selectedSection && sectionSchema}
      {#each sectionSchema.sections as section}
        <PropertiesPanelSection label={section.title} icon={section.icon} open={!section.collapsed}>
          {#each section.controls as control}
            {#if SIMPLE_CONTROLS.includes(control.type)}
              {@render renderControls(control)}
            {/if}
          {/each}
        </PropertiesPanelSection>
      {/each}

    {:else if isOpen && (selectedComponent || selectedSection)}
      <!-- A blank panel looks broken. This says what is missing: a component with no schema entry. -->
      <p class="app-properties-panel__empty">
        There are no properties to edit for “{selectedComponent?.name ?? selectedSection}”.
      </p>
    {/if}
  </div>
</div>

{#if selectedComponent}
  <AppMenu anchor={optionsButtonRef} placement="bottom-end">
    <MenuItem onclick={() => editMode = true}>
      {#snippet leading()}<Icon size={16}><use href="#pencil-outline" /></Icon>{/snippet}
      Rename
    </MenuItem>
    <MenuItem onclick={handleDuplicate}>
      {#snippet leading()}<Icon size={16}><use href="#duplicate" /></Icon>{/snippet}
      Duplicate
    </MenuItem>
    <MenuItem onclick={handleDelete}>
      {#snippet leading()}<Icon size={16}><use href="#delete" /></Icon>{/snippet}
      Delete
    </MenuItem>
  </AppMenu>
{/if}

<style>
  /* A tab's controls line up with the controls above the tabs, and sit a little below the tab bar. */
  :global(.app-properties-panel [role="tabpanel"]) {
    padding-inline: 0;
    padding-block: 1rem 0;
  }

  .app-properties-panel__segment {
    display: inline-flex;
    align-items: center;
    gap: .375rem;
  }

  .app-properties-panel__tab-icon {
    display: inline-flex;
    margin-inline-end: .375rem;
    vertical-align: middle;
  }

  .app-properties-panel__presets {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    min-width: 0;
  }

  .app-properties-panel__presets-label {
    font-size: 0.875rem;
    font-weight: 500;
  }

  /* Seven swatches and their gaps fit one row of the panel. */
  .app-properties-panel :global(.wcag-ui-swatch-group) {
    --wcag-ui-swatch-group-items-gap: .625rem;
  }

  .app-properties-panel__row {
    display: grid;
    align-items: start;
    gap: 0.75rem;
  }

  .app-properties-panel__row-cell {
    min-width: 0;
  }

  .app-properties-panel__presets-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  .app-properties-panel__preset {
    font: inherit;
    font-size: 0.8125rem;
    padding: 0.25rem 0.75rem;
    border: 1px solid var(--app-properties-panel-border-color, currentColor);
    border-radius: 999px;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  .app-properties-panel__preset:hover:not(:disabled, [aria-pressed="true"]) {
    background: color-mix(in srgb, currentColor 8%, transparent);
  }

  /* Explicit colors: background: currentColor would follow the text color set here and come out white on white. */
  .app-properties-panel__preset[aria-pressed="true"] {
    border-color: var(--app-properties-panel-preset-pressed-bg-color, #212121);
    background: var(--app-properties-panel-preset-pressed-bg-color, #212121);
    color: var(--app-properties-panel-preset-pressed-text-color, #fff);
  }

  .app-properties-panel__preset:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }

  .app-properties-panel__preset:disabled {
    opacity: 0.5;
    cursor: default;
  }

  /* ── Variables ── */
  /* Segmented controls with many options wrap onto a second row instead of running past the panel. */
  .app-properties-panel :global(.wcag-ui-segmented__track) {
    flex-wrap: wrap;
  }

  .app-properties-panel :global(.wcag-ui-segmented) {
    --wcag-ui-segmented-padding-inline: .75rem;
  }

  .app-properties-panel {
    --app-properties-panel-bg-color: #fff;
    --app-properties-panel-z-index: 99;
    --app-properties-panel-transition-duration: .2s;
    --app-properties-panel-transition-timing-function: cubic-bezier(.4, 0, .2, 1);
    --app-properties-panel-padding-inline: .5rem;
    --app-properties-panel-header-height: 3rem;
    --app-properties-panel-header-gap: .5rem;
    --app-properties-panel-border-width: .0625rem;
    --app-properties-panel-border-style: solid;
    --app-properties-panel-border-color: #ebebeb;
    --app-properties-panel-label-padding: .25rem;
    --app-properties-panel-type-color: #5d5d5d;
    --app-properties-panel-content-padding-block: 1rem;
    --app-properties-panel-content-gap: .5rem;

    /* One border colour and corner radius for every field in the panel. Textfield, Select
       and ColorPicker read their own tokens, so each is pointed at the shared one here.
       ImageUrlField and LinkField (UrlField) set the same colour themselves. */
    --app-properties-panel-field-border-color: #c9cdd2;
    --app-properties-panel-field-border-radius: .75rem;
    --wcag-ui-textfield-input-border-color: var(--app-properties-panel-field-border-color);
    --wcag-ui-select-border-color: var(--app-properties-panel-field-border-color);
    --wcag-ui-select-border-radius: var(--app-properties-panel-field-border-radius);
    --wcag-ui-color-picker-input-border-color: var(--app-properties-panel-field-border-color);

    /* One weight for every field label in the panel (Field, InlineField and
       SegmentedField all read this token). */
    --wcag-ui-field-label-font-weight: 600;
  }

  /* ── Base ── */
  .app-properties-panel {
    position: absolute;
    inset-block-start: 0;
    inset-inline-start: 0;
    z-index: var(--app-properties-panel-z-index);
    display: grid;
    grid-template-rows: auto 1fr;
    width: 100%;
    height: 100%;
    background-color: var(--app-properties-panel-bg-color);
    transition: opacity var(--app-properties-panel-transition-duration) var(--app-properties-panel-transition-timing-function);
  }

  /* ── Elements ── */
  /* A control with the button that clears its override beneath it. The control keeps the full width. */
  .app-properties-panel__inheritable {
    display: flex;
    flex-flow: column nowrap;
    align-items: stretch;
    gap: .5rem;
    min-width: 0;
  }

  .app-properties-panel__inheritable > :global(.app-properties-panel__inherit) {
    align-self: flex-start;
  }

  .app-properties-panel__header {
    display: grid;
    grid-template-columns: auto 1fr auto;
    grid-template-areas: "back label options";
    align-items: center;
    gap: var(--app-properties-panel-header-gap);
    min-height: var(--app-properties-panel-header-height);
    padding-block: .375rem;
    min-width: 0;
    padding-inline: var(--app-properties-panel-padding-inline);
    overflow: hidden;
    border-block-end: var(--app-properties-panel-border-width) var(--app-properties-panel-border-style) var(--app-properties-panel-border-color);
  }

  .app-properties-panel__back-button {
    grid-area: back;
  }

  .app-properties-panel__label {
    grid-area: label;
    min-width: 0;
    padding: var(--app-properties-panel-label-padding);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* The title is a button, so its text sits inside the button's border and padding. The subheading takes the same
     inset so the two lines start at the same x; the hover pill still reaches the label's edge. */
  .app-properties-panel__label--component {
    --app-properties-panel-title-padding: .5rem;
    --app-properties-panel-title-border: 1px;

    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding-inline-start: 0;

    /* The label's own clipping would cut off the title button's focus outline. The button truncates its own
       text and the subheading truncates itself, so nothing else needs clipping. */
    overflow: visible;
  }

  .app-properties-panel__label--component :global(.wcag-ui-button.app-properties-panel__title) {
    --wcag-ui-button-padding-inline: var(--app-properties-panel-title-padding);
    --wcag-ui-button-border-width: var(--app-properties-panel-title-border);
    --wcag-ui-button-font-size: 1.125rem;
    --wcag-ui-button-font-weight: 700;
    --wcag-ui-button-letter-spacing: 0;

    max-width: 100%;
  }

  .app-properties-panel__type--section { padding-inline-start: 0; }
  .app-properties-panel__type {
    display: block;
    max-width: 100%;
    overflow: hidden;
    padding-inline-start: calc(var(--app-properties-panel-title-padding) + var(--app-properties-panel-title-border));
    color: var(--app-properties-panel-type-color);
    font-size: .75rem;
    line-height: 1.25;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .app-properties-panel__options-button {
    grid-area: options;
  }

  .app-properties-panel__content {
    display: flex;
    flex-flow: column nowrap;
    gap: var(--app-properties-panel-content-gap);
    padding-inline: var(--app-properties-panel-padding-inline);
    padding-block: var(--app-properties-panel-content-padding-block);
    overflow-y: scroll;
  }

  .app-properties-panel__empty {
    margin: 0;
    padding: 1rem .5rem;
    color: #5a6272;
  }

  /* ── States ── */
  .app-properties-panel[aria-hidden="true"] {
    opacity: 0;
    pointer-events: none;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .app-properties-panel {
      transition: none;
    }
  }

  .app-properties-panel__divider-label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .app-properties-panel__divider-label > :global(*:last-child) {
    flex: 1;
  }
</style>
