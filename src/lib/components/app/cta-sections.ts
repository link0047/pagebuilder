// The properties panel for a CTA. Link (the Hero's CTA and the CTA Group's CTAs) and CTAButton (the
// card overlay's CTA) both render CtaLink from spn-ui, so they share these sections.

import type { SectionSchema } from "./control-schema";

const SIZE_OPTIONS = [
  { value: "xs", text: "XS" },
  { value: "sm", text: "S" },
  { value: "md", text: "M" },
  { value: "lg", text: "L" },
  { value: "xl", text: "XL" },
];

export function ctaSections(): SectionSchema[] {
  return [
    {
      title: "Content",
      icon: "content",
      controls: [
        {
          type: "textfield",
          label: "Text",
          property: "props.text",
          placeholder: "e.g. Shop Now, Learn More",
        },
        {
          type: "link-field",
          label: "URL",
          property: "props.href",
          // The stored value is the href string itself
          hrefOnly: true,
          placeholder: "https://example.com",
          description: "Leave empty to render as a decorative button with no link",
        },
        {
          type: "switch",
          label: "Open in a new tab",
          property: "props.external",
          defaultValue: false,
        },
      ],
    },
    {
      title: "Size",
      icon: "size",
      controls: [
        {
          type: "device-segmented",
          label: "Button size",
          // props.size.mobile, props.size.tablet and props.size.desktop. M matches Link's own size.
          property: "props.size",
          defaultValue: "md",
          options: SIZE_OPTIONS,
        },
        {
          type: "switch",
          label: "Full width",
          description: "Stretches across the space it sits in.",
          property: "props.fullWidth",
          defaultValue: false,
        },
      ],
    },
    {
      title: "Appearance",
      icon: "appearance",
      controls: [
        {
          // Plain keeps the text link look: Size then only changes the font size, as it has no box.
          type: "segmentedbutton",
          label: "Style",
          property: "props.variant",
          defaultValue: "button",
          options: [
            { value: "default", text: "Plain" },
            { value: "outlined", text: "Outlined" },
            { value: "button", text: "Button" },
          ],
        },
        {
          type: "select",
          label: "Color",
          property: "props.color",
          defaultValue: "primary",
          options: [
            { value: "primary", text: "Primary" },
            { value: "secondary", text: "Secondary" },
            { value: "success", text: "Success" },
            { value: "danger", text: "Danger" },
            { value: "warning", text: "Warning" },
            { value: "info", text: "Info" },
            { value: "default", text: "Default" },
            { value: "neutral", text: "Neutral" },
            { value: "on-dark", text: "On dark (white)" },
          ],
        },
        {
          type: "select",
          label: "Shape",
          property: "props.shape",
          defaultValue: "pill",
          options: [
            { value: "default", text: "Default" },
            { value: "pill", text: "Pill" },
          ],
        },
        {
          type: "select",
          label: "Underline",
          property: "props.underline",
          defaultValue: "none",
          options: [
            { value: "always", text: "Always" },
            { value: "hover", text: "On hover" },
            { value: "none", text: "None" },
          ],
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
          // props.freeform.enabled, then props.freeform.<device>.across / down / width / height
          property: "props.freeform",
        },
      ],
    },
    {
      // Most authors never open this. The Color setting covers the usual cases.
      title: "Advanced",
      icon: "advanced",
      collapsed: true,
      controls: [
        {
          type: "hint",
          description: "Custom colors for each state. They override the Color setting in Appearance. Leave every field empty to use it.",
        },
        {
          type: "tabs",
          tabs: (["base", "hover", "focus"] as const).map((state) => ({
            label: state[0].toUpperCase() + state.slice(1),
            controls: [
              { type: "colorpicker" as const, label: "Text", property: `props.customColor.${state}.color` },
              { type: "colorpicker" as const, label: "Background", property: `props.customColor.${state}.bgColor` },
              { type: "colorpicker" as const, label: "Border", property: `props.customColor.${state}.borderColor` },
            ],
          })),
        },
      ],
    },
  ];
}
