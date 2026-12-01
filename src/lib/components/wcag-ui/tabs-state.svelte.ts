import { getContext, setContext } from "svelte";
import type { Panel, Tab, TabsConfig } from "./tabs.types";

const TABS_KEY = Symbol("TABS");

class TabState {
  #tabs = $state<Tab[]>([]);
  #panels = $state<Panel[]>([]);
  /** Selection used when `config.value` is empty or names a tab that does not exist. */
  #fallbackValue = $state<string | null>(null);
  #config: () => TabsConfig;
  #idPrefix: string;
  // Counters are per instance, so ids are the same on the server and the client.
  #tabCount = 0;
  #panelCount = 0;

  constructor(config: () => TabsConfig, idPrefix: string) {
    this.#config = config;
    this.#idPrefix = idPrefix;
  }

  get config() {
    return this.#config();
  }

  get tabs(): Tab[] {
    return this.#tabs;
  }

  get panels(): Panel[] {
    return this.#panels;
  }

  get headingId(): string {
    return `${this.#idPrefix}-heading`;
  }

  get selectedTabValue(): string | null {
    const value = this.#config().value;
    if (value !== null && this.#tabs.some((t) => t.value === value)) return value;
    return this.#fallbackValue;
  }

  get isFirstTabSelected(): boolean {
    return this.#tabs.length > 0 && this.#tabs[0].value === this.selectedTabValue;
  }

  isTabSelected(tabValue: string): boolean {
    return this.selectedTabValue === tabValue;
  }

  registerTabElement(tabId: string, element: HTMLElement): void {
    const tab = this.#tabs.find((t) => t.id === tabId);
    if (tab) {
      tab.element = element;
    }
  }

  /** `registered` is false for a duplicate value; the caller must not remove it later. */
  addTab(value: string): { id: string; value: string; registered: boolean } {
    const id = `${this.#idPrefix}-tab-${this.#tabCount++}`;
    const resolvedValue = value ?? id;
    if (value == null) console.warn("<Tab> needs a `value`; its <TabPanel> pairs with it by that value.");

    if (this.#tabs.some((t) => t.value === resolvedValue)) {
      console.warn(`Tab with value "${resolvedValue}" already exists`);
      return { id, value: resolvedValue, registered: false };
    }

    this.#tabs.push({ id, value: resolvedValue, element: null });

    if (this.#fallbackValue === null) {
      this.#fallbackValue = resolvedValue;
    }

    return { id, value: resolvedValue, registered: true };
  }

  removeTab(tabId: string): void {
    const tabIndex = this.#tabs.findIndex((t) => t.id === tabId);
    if (tabIndex === -1) return;

    const wasSelected = this.selectedTabValue === this.#tabs[tabIndex].value;
    this.#tabs.splice(tabIndex, 1);
    if (!wasSelected) return;

    // The selected tab went away: move to its neighbour and tell the parent.
    const next = this.#tabs[Math.min(tabIndex, this.#tabs.length - 1)]?.value ?? null;
    this.#fallbackValue = next;
    if (next !== null) this.#config().onValueChange(next);
  }

  setSelectedTab(tabValue: string): void {
    if (!this.#tabs.some((t) => t.value === tabValue)) {
      console.warn(`Tab with value "${tabValue}" does not exist`);
      return;
    }
    if (tabValue === this.selectedTabValue) return;

    this.#fallbackValue = tabValue;
    // Notify the parent so bind:value works.
    this.#config().onValueChange(tabValue);
  }

  /** Select the tab that owns `element`. Arrow keys call this after moving focus to it. */
  selectTabElement(element: HTMLElement): void {
    const tab = this.#tabs.find((t) => t.element === element);
    if (tab) this.setSelectedTab(tab.value);
  }

  addPanel(value: string): string {
    if (value == null) console.warn("<TabPanel> needs a `value` matching its <Tab>.");
    const id = `${this.#idPrefix}-panel-${this.#panelCount++}`;
    this.#panels.push({ id, value });
    return id;
  }

  removePanel(panelId: string): void {
    const panelIndex = this.#panels.findIndex((p) => p.id === panelId);
    if (panelIndex === -1) return;
    this.#panels.splice(panelIndex, 1);
  }

  getPanelIdForTab(tabValue: string): string | undefined {
    return this.#panels.find((p) => p.value === tabValue)?.id;
  }

  getTabForPanel(panelId: string): Tab | undefined {
    const panel = this.#panels.find((p) => p.id === panelId);
    return panel ? this.#tabs.find((t) => t.value === panel.value) : undefined;
  }
}

export type { TabState };

export function setTabState(config: () => TabsConfig, idPrefix: string) {
  return setContext(TABS_KEY, new TabState(config, idPrefix));
}

export function getTabState(): TabState {
  const state = getContext<TabState | undefined>(TABS_KEY);
  if (!state) {
    throw new Error("Tab, TabList and TabPanel must be used inside <Tabs>.");
  }
  return state;
}
