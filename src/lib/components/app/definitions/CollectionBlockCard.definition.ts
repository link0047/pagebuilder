import { defineComponent } from "../defineComponent";
import CollectionBlockCard from "#lib/components/spn-ui/CollectionBlockCard.svelte";

export const collectionBlockCard = defineComponent({
  name: "CollectionBlockCard",
  component: CollectionBlockCard,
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
                    placeholder: "https://example.com/image.jpg",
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
                    placeholder: "https://example.com/image.jpg",
                    description: "Used from 668px — inherits mobile if empty"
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
                    placeholder: "https://example.com/image.jpg",
                    description: "Used from 1025px — inherits tablet if empty"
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
            type: "textfield",
            label: "Headline",
            property: "props.headline",
            placeholder: "e.g. New Arrivals"
          },
          {
            type: "textfield",
            label: "Subhead",
            property: "props.subhead",
            placeholder: "e.g. Shop the latest styles"
          },
          {
            type: "textarea",
            label: "Supporting Text",
            property: "props.supportingText",
            placeholder: "Additional detail"
          },
          {
            type: "link-field",
            label: "Link URL",
            property: "props.href",
            hrefOnly: true,
            placeholder: "https://example.com",
            description: "Makes the card a clickable link"
          }
        ]
      },
      {
        title: "Appearance",
        icon: "styling",
        collapsed: true,
        controls: [
          {
            type: "segmentedbutton",
            label: "Variant",
            property: "props.variant",
            defaultValue: "outlined",
            options: [
              { value: "outlined", text: "Outlined" },
              { value: "filled", text: "Filled" },
              { value: "elevated", text: "Elevated" },
            ]
          },
          {
            // Only the elevated variant has a shadow, so the setting appears with it. Older builds stored 0 to 5:
            // 2 shows as Low and 4 as Medium, and the stored value is left alone until the author picks one.
            type: "segmentedbutton",
            label: "Elevation",
            property: "props.elevation",
            showWhen: { property: "props.variant", in: ["elevated"], default: "outlined" },
            defaultValue: "0",
            aliases: { "2": "1", "4": "3" },
            options: [
              { value: "0", text: "None" },
              { value: "1", text: "Low" },
              { value: "3", text: "Medium" },
              { value: "5", text: "High" },
            ]
          },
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
            type: "layout-picker",
            label: "Layout",
            property: "props.layout",
            defaultValue: "media-top",
            options: [
              { value: "media-top", text: "Media top" },
              { value: "media-bottom", text: "Media bottom" },
              { value: "horizontal", text: "Horizontal" },
            ]
          },
          {
            type: "switch",
            label: "Disable hover",
            description: "Turns off the hover and focus effects on the card.",
            property: "props.disableHover",
            defaultValue: false,
            // Only a linked card has hover and focus effects
            showWhen: { property: "props.href", filled: true },
          }
        ]
      }
    ]
  },
});
