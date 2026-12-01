import { defineComponent } from "../defineComponent";
import Heading from "#lib/components/spn-ui/ResponsiveHeading.svelte";
import type { ControlSchema } from "../control-schema";
import {
  DEVICES,
  HEADING_LEVEL_SIZE,
  HEADING_LEVEL_WEIGHT,
  HEADING_SIZE_TOKENS,
  WEIGHT_OPTIONS,
} from "../typography-options";

// Size and weight are per device, like Text. A build saved with one plain size or weight reads as the
// Mobile value, so nothing existing changes. Each control starts at what the heading level uses.
function typeControls(device: (typeof DEVICES)[number]): ControlSchema[] {
  // props.size.mobile, then (when unset) the old plain props.size
  const from = (field: string) => [...device.inheritFrom.map((d) => `props.${field}.${d}`), `props.${field}`];
  const label = device.inheritLabel;
  return [
    {
      type: "slider",
      label: "Size",
      property: `props.size.${device.key}`,
      min: 12,
      max: 64,
      step: 1,
      unit: "px",
      defaultFrom: { property: "props.tag", fallbackKey: "h2", values: HEADING_LEVEL_SIZE },
      legacyTokens: HEADING_SIZE_TOKENS,
      inheritFrom: from("size"),
      inheritLabel: label || "Use the level's size",
    },
    {
      type: "segmentedbutton",
      label: "Weight",
      property: `props.weight.${device.key}`,
      options: WEIGHT_OPTIONS,
      showAs: "select",
      defaultFrom: { property: "props.tag", fallbackKey: "h2", values: HEADING_LEVEL_WEIGHT },
      inheritFrom: from("weight"),
      inheritLabel: label || "Use the level's weight",
    },
  ];
}

export const heading = defineComponent({
  name: "Heading",
  component: Heading,
  schema: {
    sections: [
      {
        title: "Content",
        icon: "text",
        controls: [
          {
            type: "textarea",
            label: "Text",
            property: "props.text",
            placeholder: "Enter heading text"
          },
          {
            type: "select",
            label: "Heading Level",
            property: "props.tag",
            defaultValue: "h2",
            description: "Use the correct level for your page structure — H1 should only appear once per page",
            options: [
              { value: "h1", text: "H1" },
              { value: "h2", text: "H2" },
              { value: "h3", text: "H3" },
              { value: "h4", text: "H4" },
              { value: "h5", text: "H5" },
              { value: "h6", text: "H6" },
            ]
          },
          {
            type: "segmentedbutton",
            label: "Alignment",
            property: "props.alignment",
            options: ["left", "center", "right"],
            defaultValue: "left"
          }
        ]
      },
      {
        title: "Type",
        icon: "size",
        controls: [
          {
            type: "hint",
            description: "Starts at what the heading level uses. Mobile values apply to every screen size unless overridden."
          },
          {
            type: "tabs",
            tabs: DEVICES.map((device) => ({ label: device.label, controls: typeControls(device) })),
          },
        ]
      },
      {
        title: "Appearance",
        icon: "appearance",
        collapsed: true,
        controls: [
          {
            type: "colorpicker",
            label: "Color",
            property: "props.color",
            defaultValue: "inherit"
          }
        ]
      },
      {
        title: "Position",
        icon: "position",
        collapsed: true,
        controls: [
          {
            type: "device-position",
            // props.freeform.enabled, then props.freeform.<device>.x / y, as percentages
            property: "props.freeform"
          }
        ]
      }
    ]
  },
});
