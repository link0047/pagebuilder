import { defineComponent } from "../defineComponent";
import Text from "#lib/components/spn-ui/ResponsiveText.svelte";
import type { ControlSchema } from "../control-schema";
import { DEVICES, TEXT_SIZE_TOKENS, TEXT_WEIGHT_OPTIONS, WEIGHT_OPTIONS } from "../typography-options";

// One set of controls per device. Mobile has its own starting values; Tablet and Desktop show what they
// inherit, and a button under each clears the override.
function typeControls(device: (typeof DEVICES)[number]): ControlSchema[] {
  const first = device.key === "mobile";
  const from = (field: string) => device.inheritFrom.map((d) => `props.${field}.${d}`);
  const inherit = (field: string) =>
    first ? {} : { inheritFrom: from(field), inheritLabel: device.inheritLabel };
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
      max: 64,
      step: 1,
      unit: "px",
      legacyTokens: TEXT_SIZE_TOKENS,
      ...inherit("size"),
    },
    {
      type: "segmentedbutton",
      label: "Weight",
      property: `props.weight.${device.key}`,
      // Mobile can also take on the surrounding weight. Tablet and Desktop use the button below instead.
      options: first ? TEXT_WEIGHT_OPTIONS : WEIGHT_OPTIONS,
      showAs: "select",
      defaultValue: first ? "inherit" : undefined,
      ...inherit("weight"),
    },
    {
      type: "textfield",
      label: "Line Height",
      property: `props.lineHeight.${device.key}`,
      defaultValue: first ? "1.2" : undefined,
      placeholder: "e.g. 1.5",
      description: "Unitless values recommended e.g. 1.5",
    },
    {
      type: "switch",
      label: "Italic",
      property: `props.italic.${device.key}`,
      defaultValue: false,
      ...inherit("italic"),
    },
    {
      type: "switch",
      label: "Underline",
      property: `props.underline.${device.key}`,
      defaultValue: false,
      ...inherit("underline"),
    },
  ];
}

export const text = defineComponent({
  name: "Text",
  component: Text,
  schema: {
    sections: [
      {
        title: "Content",
        icon: "content",
        controls: [
          {
            type: "textarea",
            label: "Text",
            property: "props.text",
            placeholder: "Enter text"
          }
        ]
      },
      {
        title: "Type",
        icon: "size",
        controls: [
          {
            type: "hint",
            description: "Mobile values apply to all screen sizes unless overridden per breakpoint."
          },
          {
            type: "tabs",
            tabs: DEVICES.map((device) => ({ label: device.label, controls: typeControls(device) })),
          }
        ]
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
