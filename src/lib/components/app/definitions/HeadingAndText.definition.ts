import { defineComponent } from "../defineComponent";
import { layoutSection, DEFAULT_LAYOUT } from "../control-schema";
import HeadingAndText from "#lib/components/spn-ui/HeadingAndText.svelte";
import { HeadingAndTextThumb } from "../section-thumbnails/index";
import type { ControlSchema } from "../control-schema";
import { DEVICES, HEADING_LEVEL_SIZE, HEADING_LEVEL_WEIGHT, WEIGHT_OPTIONS } from "../typography-options";

// What a heading looks like at each main level ("2" to "5" in the panel), and what a subheading
// looks like under it, which is one level further down.
const MAIN = ["2", "3", "4", "5"];
const levelValues = (table: Record<string, string | number>, offset: number) =>
  Object.fromEntries(MAIN.map((level) => [level, table[`h${Number(level) + offset}`]]));

// Size is the one setting that changes a lot between phone and desktop, so it is the only one set per
// device. Mobile sets the starting point, and Tablet and Desktop follow it until they are changed.
function sizeTabs(field: "heading" | "subheading" | "text", plainLabel: string): ControlSchema {
  const offset = field === "subheading" ? 1 : 0;
  return {
    type: "tabs",
    tabs: DEVICES.map((device) => {
      const first = device.key === "mobile";
      const inherit = first
        ? {}
        : { inheritFrom: device.inheritFrom.map((d) => `props.${field}Size.${d}`), inheritLabel: device.inheritLabel };
      return {
        label: device.label,
        controls: [
          {
            type: "slider",
            label: plainLabel,
            property: `props.${field}Size.${device.key}`,
            min: 12,
            max: 64,
            step: 1,
            unit: "px",
            ...(field === "text"
              ? { defaultValue: 16 }
              : { defaultFrom: { property: "props.headingLevel", fallbackKey: "2", values: levelValues(HEADING_LEVEL_SIZE, offset) } }),
            ...inherit,
          },
        ],
      } as { label: string; controls: ControlSchema[] };
    }),
  };
}

const weight = (field: "heading" | "subheading" | "text", label: string): ControlSchema => ({
  type: "segmentedbutton",
  label,
  property: `props.${field}Weight`,
  options: field === "text" ? [{ value: "", text: "Inherit" }, ...WEIGHT_OPTIONS] : WEIGHT_OPTIONS,
  showAs: "select",
  ...(field === "text"
    ? { defaultValue: "" }
    : { defaultFrom: { property: "props.headingLevel", fallbackKey: "2", values: levelValues(HEADING_LEVEL_WEIGHT, field === "subheading" ? 1 : 0) } }),
});

const slider = (label: string, property: string, defaultValue: number): ControlSchema => ({
  type: "slider",
  label,
  property,
  defaultValue,
  min: 0,
  max: 96,
  step: 2,
  unit: "px",
});

// How the whole section sits on the page: the shared padding and margin, with alignment, the space
// between blocks and the background on top.
function sectionLayout() {
  const layout = layoutSection();
  layout.controls.unshift(
    {
      type: "segmentedbutton",
      label: "Alignment",
      property: "props.alignment",
      options: [
        { value: "left", text: "Left" },
        { value: "center", text: "Center" },
        { value: "right", text: "Right" },
      ],
      defaultValue: "left",
    },
    slider("Space between blocks", "props.blockGap", 16),
    { type: "colorpicker", label: "Background color", property: "props.backgroundColor", defaultValue: "#fff" },
    { type: "divider" }
  );
  return layout;
}

export const headingAndText = defineComponent({
  name: "HeadingAndText",
  component: HeadingAndText,
  schema: {
    sections: [
      // Everything about the main heading.
      {
        title: "Heading",
        icon: "heading",
        controls: [
          {
            type: "textfield",
            label: "Heading",
            property: "props.headingText",
            placeholder: "e.g. Free shipping on orders over $50",
          },
          {
            type: "select",
            label: "Level",
            property: "props.headingLevel",
            defaultValue: "2",
            description: "Subheadings use the next level down. Keep levels in order so the page outline makes sense.",
            options: [
              { value: "2", text: "H2" },
              { value: "3", text: "H3" },
              { value: "4", text: "H4" },
              { value: "5", text: "H5" },
            ],
          },
          sizeTabs("heading", "Size"),
          weight("heading", "Weight"),
          {
            type: "textfield",
            label: "Line height",
            property: "props.headingLineHeight",
            placeholder: "e.g. 1.2",
            description: "Unitless values recommended, e.g. 1.2. Also used by the subheadings.",
          },
          {
            type: "colorpicker",
            label: "Color",
            property: "props.headingColor",
            description: "Also used by the subheadings.",
          },
          slider("Space below", "props.headingGap", 16),
        ],
      },
      // The blocks under it, and how their subheadings and text look.
      {
        title: "Content",
        icon: "text",
        controls: [
          {
            type: "array-field",
            property: "props.items",
            addLabel: "Add content",
            itemLabel: "${subheading}",
            itemFallback: "Content",
            min: 0,
            max: 12,
            defaultItem: { subheading: "", text: "" },
            item: {
              controls: [
                {
                  type: "textfield",
                  label: "Subheading",
                  property: "subheading",
                  placeholder: "Optional",
                },
                {
                  type: "rich-text",
                  label: "Text",
                  property: "text",
                  placeholder: "Write something",
                },
              ],
            },
          },
          {
            type: "disclosure",
            label: "Subheading style",
            summary: (get) => {
              const size = get("props.subheadingSize.mobile");
              return size ? `${size}px` : "Follows the heading level";
            },
            controls: [
              sizeTabs("subheading", "Size"),
              weight("subheading", "Weight"),
              slider("Space below", "props.subheadingGap", 8),
            ],
          },
          {
            type: "disclosure",
            label: "Text style",
            summary: (get) => {
              const size = get("props.textSize.mobile");
              return size ? `${size}px` : "Inherits from the page";
            },
            controls: [
              sizeTabs("text", "Size"),
              weight("text", "Weight"),
              {
                type: "textfield",
                label: "Line height",
                property: "props.textLineHeight",
                placeholder: "e.g. 1.5",
                description: "Unitless values recommended, e.g. 1.5.",
              },
              { type: "colorpicker", label: "Color", property: "props.textColor" },
            ],
          },
        ],
      },
      sectionLayout(),
    ],
  },
  section: {
    label: "Heading and text",
    description: "A heading, then subheadings with formatted text",
    addedOn: "2026-11-24",
    thumbnail: HeadingAndTextThumb,
    defaultProps: {
      headingText: "",
      headingLevel: "2",
      alignment: "left",
      layout: structuredClone(DEFAULT_LAYOUT),
      items: [{ subheading: "", text: "" }],
    },
    defaultData: {},
    defaultChildren: [],
  },
});
