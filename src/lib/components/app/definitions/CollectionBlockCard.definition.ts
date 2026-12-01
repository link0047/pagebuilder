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
            type: "select",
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
            type: "select",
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
            type: "select",
            label: "Layout",
            property: "props.layout",
            defaultValue: "media-top",
            options: [
              { value: "media-top", text: "Media Top" },
              { value: "media-bottom", text: "Media Bottom" },
              { value: "horizontal", text: "Horizontal" },
            ]
          },
          {
            type: "select",
            label: "Elevation",
            property: "props.elevation",
            defaultValue: "0",
            options: [
              { value: "0", text: "None" },
              { value: "1", text: "Level 1" },
              { value: "2", text: "Level 2" },
              { value: "3", text: "Level 3" },
              { value: "4", text: "Level 4" },
              { value: "5", text: "Level 5" },
            ]
          },
          {
            type: "switch",
            label: "Disable hover",
            description: "Turns off the hover and focus effects on linked cards.",
            property: "props.disableHover",
            defaultValue: false,
          }
        ]
      }
    ]
  },
});
