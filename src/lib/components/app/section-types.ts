import type { Component } from "svelte";

/**
 * What the Add section lists read from each section config in the component registry.
 * Only name and label are required.
 */
export type SectionInfo = {
  name: string;
  label: string;
  /** Not available yet. Shows a Soon badge and can't be added. */
  disabled?: boolean;
  description?: string;
  /** The kinds of build it can be added to. Missing means all of them. */
  pageTypes?: readonly string[];
  /** ISO date the section shipped (2026-11-12). It shows a New badge for NEW_DAYS, then stops by itself. */
  addedOn?: string;
  /** Decorative preview from section-thumbnails. Falls back to a generic one. */
  thumbnail?: Component;
};

/** How long a section keeps its New badge. */
export const NEW_DAYS = 60;

export type InsertOption = { index: number; label: string };
