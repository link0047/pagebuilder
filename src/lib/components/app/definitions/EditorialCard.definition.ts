import { defineComponent } from "../defineComponent";
import EditorialCard from "#lib/components/spn-ui/EditorialCard.svelte";

export const editorialCard = defineComponent({
  name: "EditorialCard",
  component: EditorialCard,
  schema: {
    sections: [
      {
        title: "Media",
        icon: "image",
        controls: [
          {
            type: "tabs",
            tabs: [
              {
                label: "Mobile",
                controls: [
                  {
                    type: "image-url-field",
                    label: "Image URL",
                    property: "props.images.mobile",
                    placeholder: "https://example.com/mobile.jpg",
                    description: "Used below 668px"
                  }
                ]
              },
              {
                label: "Tablet",
                controls: [
                  {
                    type: "image-url-field",
                    label: "Image URL",
                    property: "props.images.tablet",
                    placeholder: "https://example.com/tablet.jpg",
                    description: "Used from 668px"
                  }
                ]
              },
              {
                label: "Desktop",
                controls: [
                  {
                    type: "image-url-field",
                    label: "Image URL",
                    property: "props.images.desktop",
                    placeholder: "https://example.com/desktop.jpg",
                    description: "Used from 1025px"
                  }
                ]
              }
            ]
          },
          {
            type: "textfield",
            label: "Alt text",
            property: "props.alt",
            badge: "All devices",
            placeholder: "Describe the image for accessibility"
          }
        ]
      },
      {
        title: "Content",
        icon: "content",
        controls: [
          {
            type: "link-field",
            label: "Card URL",
            property: "props.href",
            hrefOnly: true,
            placeholder: "https://example.com",
            description: "Makes the entire card a clickable link"
          },
          {
            type: "hint",
            description: "Headline, Subhead, and Supporting Text appear below the card image. Leave any field empty to hide it."
          },
          {
            type: "textfield",
            label: "Headline",
            property: "props.headline",
            placeholder: "e.g. New Arrivals",
            description: "Primary text — largest and most prominent"
          },
          {
            type: "textfield",
            label: "Subhead",
            property: "props.subhead",
            placeholder: "e.g. Shop the latest styles",
            description: "Secondary text — displayed beneath the headline"
          },
          {
            type: "textarea",
            label: "Supporting Text",
            property: "props.supportingText",
            placeholder: "e.g. Free shipping on orders over $50",
            description: "Additional detail — smaller and less prominent"
          },
          {
            type: "segmentedbutton",
            label: "Text Alignment",
            property: "props.textAlignment",
            options: ["left", "center", "right"],
            defaultValue: "center"
          }
        ]
      },
      {
        title: "Layout",
        icon: "layout",
        collapsed: true,
        controls: [
          {
            // One control for the whole section: Mobile is the base, Tablet inherits Mobile and
            // Desktop inherits Tablet. A value is only stored once it is changed for that device.
            // The paths are the existing ones, so saved builds need no migration.
            type: "device-layout",
            columns: 12,
            maxRows: 2,
            paths: {
              columns: "props.spanColumn",
              rows: "props.spanRow",
              hidden: "props.hidden",
              placement: "props.overlay.placement",
              padding: "props.overlay.padding",
            },
          }
        ]
      },
      {
        title: "Appearance",
        icon: "styling",
        collapsed: true,
        controls: [
          {
            type: "layout-picker",
            label: "Shape",
            property: "props.shape",
            defaultValue: "rounded",
            options: [
              { value: "squared", text: "Squared" },
              { value: "rounded", text: "Rounded" },
              { value: "curved", text: "Curved" },
            ]
          },
          {
            type: "colorpicker",
            label: "Background Color",
            property: "props.backgroundColor",
            defaultValue: "#fff"
          },
          {
            type: "colorpicker",
            label: "Text Color",
            property: "props.textColor",
            defaultValue: "#212121"
          }
        ]
      }
    ]
  },
  addChildren: {
    label: "Add to overlay",
    options: [
      {
        label: "Text",
        icon: "text",
        description: "A heading or a line of copy.",
        childName: "Text",
        defaultProps: {
          text: "",
          size: { mobile: "md" },
          weight: { mobile: "normal" },
          color: { mobile: "inherit" },
          lineHeight: { mobile: "1.2" },
          italic: { mobile: false },
          underline: { mobile: false },
          truncate: false,
        },
        defaultMeta: { label: "Text" },
      },
      {
        label: "Paragraph",
        icon: "text",
        description: "Formatted text with bold, links and lists.",
        childName: "Paragraph",
        defaultProps: { text: "" },
        defaultMeta: { label: "Paragraph" },
      },
      {
        label: "CTA",
        icon: "cta",
        description: "A call to action with a link.",
        childName: "CTAButton",
        defaultProps: {
          href: null,
          text: "Shop Now",
          shape: "pill",
          external: false,
          fullWidth: false,
        },
        defaultMeta: { label: "CTA" },
      },
      {
        label: "Offer Callout",
        icon: "offer-callout",
        description: "A big offer such as 40% off, with fine print.",
        childName: "OfferCallout",
        defaultProps: { heading: "", value: "" },
        defaultMeta: { label: "Offer Callout" },
      },
      {
        label: "Badge",
        icon: "badge",
        description: "A small label such as New or Sale.",
        childName: "Badge",
        defaultProps: {
          text: "New",
          variant: "filled",
          color: "primary",
          shape: "pill",
          size: "md",
          position: { corner: "top-left" }
        },
        defaultMeta: { label: "Badge" },
      },
    ],
  },
});
