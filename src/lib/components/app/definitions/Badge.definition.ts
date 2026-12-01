import { defineComponent } from "../defineComponent";
import Badge from "#lib/components/spn-ui/Badge.svelte";

export const badge = defineComponent({
  name: "Badge",
  component: Badge,
  schema: {
    sections: [
      {
        title: "Content",
        icon: "content",
        controls: [
          {
            type: "textfield",
            label: "Text",
            property: "props.text",
            placeholder: "e.g. New, Sale, Hot"
          }
        ]
      },
      {
        title: "Appearance",
        icon: "appearance",
        controls: [
          {
            type: "segmentedbutton",
            label: "Style",
            property: "props.variant",
            defaultValue: "filled",
            options: [
              { value: "filled", text: "Filled" },
              { value: "outlined", text: "Outlined" },
            ]
          },
          {
            type: "select",
            label: "Color",
            property: "props.color",
            defaultValue: "default",
            options: [
              { value: "default", text: "Default" },
              { value: "primary", text: "Primary" },
              { value: "secondary", text: "Secondary" },
              { value: "success", text: "Success" },
              { value: "warning", text: "Warning" },
              { value: "danger", text: "Danger" },
              { value: "info", text: "Info" },
              { value: "neutral", text: "Neutral" },
            ]
          },
          {
            type: "segmentedbutton",
            label: "Size",
            property: "props.size",
            defaultValue: "md",
            options: [
              { value: "sm", text: "S" },
              { value: "md", text: "M" },
              { value: "lg", text: "L" },
            ]
          },
          {
            type: "layout-picker",
            label: "Shape",
            property: "props.shape",
            defaultValue: "pill",
            // Older builds saved "default", which was Chip's own shape: the pill
            aliases: { default: "pill" },
            options: [
              { value: "square", text: "Square" },
              { value: "rounded", text: "Rounded" },
              { value: "curve", text: "Curve" },
              { value: "pill", text: "Pill" },
            ]
          }
        ]
      },
      {
        title: "Position",
        icon: "position",
        collapsed: true,
        controls: [
          {
            type: "layout-picker",
            label: "Corner",
            property: "props.position.corner",
            defaultValue: "none",
            description: "Over a corner of the container it sits in. Inline leaves it in the normal flow.",
            options: [
              { value: "none", text: "Inline" },
              { value: "top-left", text: "Top left" },
              { value: "top-right", text: "Top right" },
              { value: "bottom-left", text: "Bottom left" },
              { value: "bottom-right", text: "Bottom right" },
            ]
          },
          {
            type: "slider",
            label: "Offset",
            property: "props.position.gap",
            defaultValue: 8,
            min: 0,
            max: 32,
            step: 1,
            unit: "px",
            // Nothing in the old scale applies: a saved "0.5rem" converts to px on its own
            legacyTokens: {},
            description: "Distance from the corner. 0 sits the badge flush in the corner."
          }
        ]
      }
    ]
  },
});
