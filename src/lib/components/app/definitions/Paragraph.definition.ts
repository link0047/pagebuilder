import { defineComponent } from "../defineComponent";
import Paragraph from "#lib/components/spn-ui/ResponsiveParagraph.svelte";
import type { ControlSchema } from "../control-schema";
import { DEVICES } from "../typography-options";

// One set of controls per device. Mobile has its own starting values; Tablet and Desktop show what they
// inherit, and a button under each clears the override.
function typeControls(device: (typeof DEVICES)[number]): ControlSchema[] {
  const first = device.key === "mobile";
  const inherit = (field: string) =>
    first ? {} : { inheritFrom: device.inheritFrom.map((d) => `props.${field}.${d}`), inheritLabel: device.inheritLabel };
  return [
    ...(first
      ? []
      : [{ type: "hint" as const, description: `Only set values you want to change. Everything else follows ${device.inheritFrom[0]}.` }]),
    {
      type: "slider",
      label: "Size",
      property: `props.size.${device.key}`,
      defaultValue: 16,
      min: 12,
      max: 40,
      step: 1,
      unit: "px",
      ...inherit("size"),
    },
    {
      type: "textfield",
      label: "Line Height",
      property: `props.lineHeight.${device.key}`,
      defaultValue: first ? "1.5" : undefined,
      placeholder: "e.g. 1.5",
      description: "Unitless values recommended e.g. 1.5",
    },
  ];
}

export const paragraph = defineComponent({
  name: "Paragraph",
  component: Paragraph,
  schema: {
    sections: [
      {
        title: "Content",
        icon: "content",
        controls: [
          {
            type: "rich-text",
            label: "Text",
            property: "props.text",
            placeholder: "Write something",
            // The Link section makes the whole paragraph a link, and a link cannot sit inside a link.
            allowLinks: false,
          },
        ],
      },
      {
        title: "Link",
        icon: "cta",
        collapsed: true,
        controls: [
          {
            type: "link-field",
            label: "Link",
            property: "props.link",
            description: "Makes the whole paragraph a link. Links inside the text then show as plain text.",
          },
        ],
      },
      {
        title: "Type",
        icon: "size",
        controls: [
          { type: "hint", description: "Mobile values apply to all screen sizes unless overridden per breakpoint." },
          { type: "tabs", tabs: DEVICES.map((device) => ({ label: device.label, controls: typeControls(device) })) },
        ],
      },
      {
        title: "Layout",
        icon: "layout",
        collapsed: true,
        controls: [
          {
            type: "tabs",
            tabs: DEVICES.map((device) => ({
              label: device.label,
              controls: [
                {
                  type: "textfield",
                  label: "Max width",
                  property: `props.width.${device.key}`,
                  placeholder: "e.g. 40ch, 480px or 60%",
                  description: device.key === "mobile" ? "Leave empty for the full width." : `Leave empty to follow ${device.inheritFrom[0]}.`,
                },
              ],
            })),
          },
          {
            type: "segmentedbutton",
            label: "Text wrap",
            property: "props.textWrap",
            options: [
              { value: "wrap", text: "Wrap" },
              { value: "nowrap", text: "No wrap" },
              { value: "balance", text: "Balance" },
              { value: "pretty", text: "Pretty" },
              { value: "stable", text: "Stable" },
            ],
            defaultValue: "wrap",
            description: "Balance evens out short text. Pretty avoids a single word on the last line. Stable keeps lines from jumping while you type.",
          },
        ],
      },
      {
        title: "Appearance",
        icon: "appearance",
        collapsed: true,
        controls: [
          {
            type: "tabs",
            tabs: DEVICES.map((device) => ({
              label: device.label,
              controls: [
                {
                  type: "colorpicker",
                  label: "Color",
                  property: `props.color.${device.key}`,
                  defaultValue: device.key === "mobile" ? "inherit" : undefined,
                },
              ],
            })),
          },
        ],
      },
      {
        title: "Position",
        icon: "position",
        collapsed: true,
        controls: [
          {
            type: "device-position",
            // props.freeform.enabled, then props.freeform.<device>.x / y, as percentages
            property: "props.freeform",
          },
        ],
      },
    ],
  },
});
