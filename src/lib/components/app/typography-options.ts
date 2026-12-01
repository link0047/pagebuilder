// Shared by the Text and Heading definitions, so both name and order their options the same way.

/** The weights both components know, by the names they store. */
export const WEIGHT_OPTIONS = [
  { value: "normal", text: "Normal" },
  { value: "medium", text: "Medium" },
  { value: "semibold", text: "Semibold" },
  { value: "bold", text: "Bold" },
  { value: "extrabold", text: "Extrabold" },
];

/** Text can also take on whatever surrounds it. */
export const TEXT_WEIGHT_OPTIONS = [{ value: "inherit", text: "Inherit" }, ...WEIGHT_OPTIONS];

/** What each heading level looks like before an author changes it, from Heading.svelte, in px and weight names. */
export const HEADING_LEVEL_SIZE = { h1: 48, h2: 40, h3: 36, h4: 32, h5: 28, h6: 24 };
export const HEADING_LEVEL_WEIGHT = {
  h1: "normal",
  h2: "normal",
  h3: "medium",
  h4: "medium",
  h5: "semibold",
  h6: "semibold",
};

/** Older builds stored a named size. These are the px each name means for the component. */
export const HEADING_SIZE_TOKENS = { xs: 16, sm: 20, md: 40, lg: 64 };
export const TEXT_SIZE_TOKENS = { sm: 14, md: 16, lg: 18 };

export const DEVICES = [
  { label: "Mobile", key: "mobile", inheritFrom: [] as string[], inheritLabel: "" },
  { label: "Tablet", key: "tablet", inheritFrom: ["mobile"], inheritLabel: "Inherit from Mobile" },
  { label: "Desktop", key: "desktop", inheritFrom: ["tablet", "mobile"], inheritLabel: "Inherit from Tablet" },
] as const;
