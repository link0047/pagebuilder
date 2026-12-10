import type { PageSection } from "#lib/components/page-tree.types.ts";
import type { ComponentSchema } from "./control-schema";
import type { ComponentDefinition } from "./defineComponent";

import { componentDefinitions, type ComponentName } from "./definitions";
import { HEADING_LEVEL_SIZE, HEADING_LEVEL_WEIGHT, HEADING_SIZE_TOKENS } from "./typography-options";
import {
  SPACING_PRESETS, EDGE_PRESETS, SIZE_CHIPS, DEFAULT_SPACING, DEFAULT_EDGE, pageSummary, pageHasExactValues,
} from "./page-spacing";

// Re-exported so existing imports keep working.
export type { ControlSchema, SectionSchema, ComponentSchema } from "./control-schema";
export { layoutSection, headingsSection, heroSection } from "./control-schema";
export type { ComponentName } from "./definitions";

type SectionSchemaMap = Record<PageSection, ComponentSchema>;

// The page's own settings only apply while the sections sit in a page
const WRAPPED = { property: "wrapper", in: ["true"], default: true };

export const sectionSchemas: SectionSchemaMap = {
  page: {
    sections: [
      {
        title: "Layout",
        icon: "layout",
        controls: [
          {
            type: "switch",
            label: "Wrap in a page",
            property: "wrapper",
            defaultValue: true,
            description: "Off gives just the sections, so the HTML can go into a page that already exists. The settings below are for the page."
          },
          {
            type: "preset-tiles",
            label: "Space between sections",
            property: "spacing",
            showWhen: WRAPPED,
            art: "spacing",
            defaultValue: DEFAULT_SPACING,
            presets: SPACING_PRESETS,
          },
          {
            // Both sides get the same value. Advanced below can set them apart.
            type: "preset-tiles",
            label: "Page edges",
            property: "padding.block",
            showWhen: WRAPPED,
            alsoWrite: ["padding.inline"],
            art: "edges",
            defaultValue: DEFAULT_EDGE,
            presets: EDGE_PRESETS,
          },
          {
            type: "disclosure",
            label: "Advanced",
            showWhen: WRAPPED,
            summary: pageSummary,
            noteWhen: pageHasExactValues,
            note: "Exact values are set, so no preset is selected. Use a preset to go back.",
            controls: [
              { type: "textfield", label: "Spacing", property: "spacing", defaultValue: DEFAULT_SPACING, placeholder: "e.g. 1rem", description: "Gap between page sections" },
              {
                type: "group",
                direction: "horizontal",
                gap: ".5rem",
                controls: [
                  { type: "textfield", label: "Padding block", property: "padding.block", defaultValue: DEFAULT_EDGE, placeholder: "e.g. 1rem" },
                  { type: "textfield", label: "Padding inline", property: "padding.inline", defaultValue: DEFAULT_EDGE, placeholder: "e.g. 1rem" },
                ],
              },
            ],
          },
        ]
      },
      {
        title: "Appearance",
        icon: "styling",
        controls: [
          {
            type: "colorpicker",
            label: "Background Color",
            property: "background",
            showWhen: WRAPPED,
            defaultValue: "#FFFFFF"
          }
        ]
      },
      {
        // Not a setting: it changes the cards and buttons already on the page, in one undo step
        title: "Corners",
        icon: "styling",
        collapsed: true,
        controls: [{ type: "apply-shapes" }]
      }
    ]
  },
  heading: {
    sections: [
      {
        title: "Content",
        icon: "text",
        controls: [
          {
            type: "textfield",
            label: "Text",
            property: "text",
            placeholder: "Page heading text"
          },
          {
            type: "select",
            label: "Heading level",
            property: "tag",
            defaultValue: "h1",
            options: [
              { value: "h1", text: "H1" },
              { value: "h2", text: "H2" },
              { value: "h3", text: "H3" },
            ]
          },
        ]
      },
      {
        title: "Type",
        icon: "heading",
        controls: [
          // Chips write a px length; Default clears it so the size follows the heading level again.
          {
            type: "size-chips",
            label: "Size",
            property: "size",
            presets: SIZE_CHIPS,
            legacyTokens: HEADING_SIZE_TOKENS,
          },
          {
            type: "slider",
            label: "Size in px",
            property: "size",
            min: 16,
            max: 64,
            step: 1,
            unit: "px",
            // A build saved with Small, Medium or Large still opens at the size those meant.
            legacyTokens: HEADING_SIZE_TOKENS,
            defaultFrom: { property: "tag", fallbackKey: "h1", values: HEADING_LEVEL_SIZE },
          },
          {
            type: "segmentedbutton",
            label: "Weight",
            property: "weight",
            options: [
              { value: "normal", text: "Normal" },
              { value: "medium", text: "Medium" },
              { value: "bold", text: "Bold" },
            ],
            defaultFrom: { property: "tag", fallbackKey: "h1", values: HEADING_LEVEL_WEIGHT },
            // Semibold and Extrabold are no longer offered. A build that has one shows the nearest, and keeps the stored value until a pick.
            aliases: { semibold: "bold", extrabold: "bold" },
          },
          {
            type: "segmentedbutton",
            label: "Alignment",
            property: "alignment",
            options: [
              { value: "left", text: "Left" },
              { value: "center", text: "Center" },
              { value: "right", text: "Right" },
            ],
            defaultValue: "left"
          },
        ]
      },
      {
        title: "Appearance",
        icon: "styling",
        controls: [
          {
            type: "colorpicker",
            label: "Color",
            property: "color"
          }
        ]
      }
    ]
  }
};

// Derived from the definitions. A component without a `schema` has no entry.
export const componentSchemas: Partial<Record<ComponentName, ComponentSchema>> = Object.fromEntries(
  (componentDefinitions as readonly ComponentDefinition[]).flatMap((definition) =>
    definition.schema ? [[definition.name, definition.schema]] : []
  )
);
