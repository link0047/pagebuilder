import { defineComponent } from "../defineComponent";
import CTAGroup from "#lib/components/spn-ui/CtaGroup.svelte";

const CTA_GROUP_SHAPES = [
  { value: "square", text: "Square" },
  { value: "rounded", text: "Rounded" },
  { value: "curve", text: "Curve" },
  { value: "pill", text: "Pill" },
];

export const cTAGroup = defineComponent({
  name: "CTAGroup",
  component: CTAGroup,
  schema: {
    sections: [
      {
        title: "Layout",
        icon: "layout",
        controls: [
          {
            type: "hint",
            description: "Columns sets how many CTAs sit side by side. Spacing is the gap between them."
          },
          {
            type: "tabs",
            tabs: [
              {
                label: "Mobile",
                controls: [
                  {
                    type: "select",
                    label: "Columns",
                    property: "props.config.mobile.columns",
                    defaultValue: "2",
                    options: [
                      { value: "1", text: "1" },
                      { value: "2", text: "2" },
                      { value: "3", text: "3" },
                      { value: "4", text: "4" },
                    ]
                  },
                  {
                    type: "textfield",
                    label: "Spacing",
                    property: "props.config.mobile.spacing",
                    defaultValue: "0.5rem",
                    description: "Gap between CTAs"
                  },
                  {
                    type: "textfield",
                    label: "Padding",
                    property: "props.config.mobile.padding",
                    defaultValue: "0",
                    description: "Space around the CTA group"
                  }
                ]
              },
              {
                label: "Tablet",
                controls: [
                  {
                    type: "select",
                    label: "Columns",
                    property: "props.config.tablet.columns",
                    defaultValue: "2",
                    options: [
                      { value: "1", text: "1" },
                      { value: "2", text: "2" },
                      { value: "3", text: "3" },
                      { value: "4", text: "4" },
                    ]
                  },
                  {
                    type: "textfield",
                    label: "Spacing",
                    property: "props.config.tablet.spacing",
                    defaultValue: "0.5rem",
                    description: "Gap between CTAs"
                  },
                  {
                    type: "textfield",
                    label: "Padding",
                    property: "props.config.tablet.padding",
                    defaultValue: "0",
                    description: "Space around the CTA group"
                  }
                ]
              },
              {
                label: "Desktop",
                controls: [
                  {
                    type: "select",
                    label: "Columns",
                    property: "props.config.desktop.columns",
                    defaultValue: "2",
                    options: [
                      { value: "1", text: "1" },
                      { value: "2", text: "2" },
                      { value: "3", text: "3" },
                      { value: "4", text: "4" },
                    ]
                  },
                  {
                    type: "textfield",
                    label: "Spacing",
                    property: "props.config.desktop.spacing",
                    defaultValue: "0.5rem",
                    description: "Gap between CTAs"
                  },
                  {
                    type: "textfield",
                    label: "Padding",
                    property: "props.config.desktop.padding",
                    defaultValue: "0",
                    description: "Space around the CTA group"
                  }
                ]
              }
            ]
          }
        ]
      },
      {
        title: "Appearance",
        icon: "appearance",
        controls: [
          {
            type: "tabs",
            tabs: [
              {
                label: "Mobile",
                controls: [
                  {
                    type: "colorpicker",
                    label: "Background Color",
                    property: "props.config.mobile.bgColor",
                    defaultValue: "transparent"
                  },
                  {
                    type: "layout-picker",
                    label: "Shape",
                    property: "props.config.mobile.shape",
                    defaultValue: "square",
                    description: "The corners of the group's background.",
                    options: CTA_GROUP_SHAPES
                  }
                ]
              },
              {
                label: "Tablet",
                controls: [
                  {
                    type: "colorpicker",
                    label: "Background Color",
                    property: "props.config.tablet.bgColor",
                    defaultValue: "transparent"
                  },
                  {
                    type: "layout-picker",
                    label: "Shape",
                    property: "props.config.tablet.shape",
                    inheritFrom: ["props.config.mobile.shape"],
                    inheritLabel: "Inherit from Mobile",
                    defaultValue: "square",
                    description: "The corners of the group's background.",
                    options: CTA_GROUP_SHAPES
                  }
                ]
              },
              {
                label: "Desktop",
                controls: [
                  {
                    type: "colorpicker",
                    label: "Background Color",
                    property: "props.config.desktop.bgColor",
                    defaultValue: "transparent"
                  },
                  {
                    type: "layout-picker",
                    label: "Shape",
                    property: "props.config.desktop.shape",
                    inheritFrom: ["props.config.tablet.shape", "props.config.mobile.shape"],
                    inheritLabel: "Inherit from Tablet",
                    defaultValue: "square",
                    description: "The corners of the group's background.",
                    options: CTA_GROUP_SHAPES
                  }
                ]
              }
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
            type: "device-position",
            // props.freeform.enabled, then props.freeform.<device>.x / y, as percentages
            property: "props.freeform"
          }
        ]
      }
    ]
  },
  addChildren: {
    label: "Add CTA",
    options: [
      {
        label: "CTA",
        childName: "Link",
        defaultProps: {
          href: "",
          text: "Shop Now",
          variant: "button",
          shape: "pill",
          color: "default",
        },
        defaultMeta: { label: "CTA" },
      },
    ],
  },
});
