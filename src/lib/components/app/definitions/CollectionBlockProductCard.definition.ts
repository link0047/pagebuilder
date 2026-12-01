import { defineComponent } from "../defineComponent";
import CollectionBlockProductCard from "#lib/components/spn-ui/CollectionBlockProductCard.svelte";

export const collectionBlockProductCard = defineComponent({
  name: "CollectionBlockProductCard",
  component: CollectionBlockProductCard,
  schema: {
    sections: [
      {
        title: "Product",
        icon: "content",
        controls: [
          {
            type: "textfield",
            label: "Product Name",
            property: "props.name",
            placeholder: "e.g. Classic White Sneaker"
          },
          {
            type: "link-field",
            label: "Product URL",
            property: "props.href",
            hrefOnly: true,
            placeholder: "/products/example",
            description: "Relative or absolute URL to the product page"
          },
          {
            type: "number",
            label: "Original Price",
            property: "props.price.original",
          },
          {
            type: "number",
            label: "Sale Price",
            property: "props.price.sale",
            description: "Leave empty if not on sale"
          }
        ]
      },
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
                    property: "props.src.mobile",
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
                    property: "props.src.tablet",
                    placeholder: "https://example.com/image.jpg",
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
                    property: "props.src.desktop",
                    placeholder: "https://example.com/image.jpg",
                    description: "Used from 1025px"
                  }
                ]
              }
            ]
          }
        ]
      },
      {
        title: "Promo Badge",
        icon: "styling",
        collapsed: true,
        controls: [
          {
            type: "hint",
            description: "Displays a small label over the product image. Leave Badge Text empty to hide it."
          },
          {
            type: "textfield",
            label: "Badge Text",
            property: "props.badge.text",
            placeholder: "e.g. Sale, New, 20% Off"
          },
          {
            type: "select",
            label: "Position",
            property: "props.badge.position",
            defaultValue: "top-left",
            options: [
              { value: "top-left", text: "Top Left" },
              { value: "top-right", text: "Top Right" },
              { value: "bottom-left", text: "Bottom Left" },
              { value: "bottom-right", text: "Bottom Right" }
            ]
          },
          {
            type: "select",
            label: "Size",
            property: "props.badge.size",
            defaultValue: "sm",
            options: [
              { value: "sm", text: "Small" },
              { value: "md", text: "Medium" },
              { value: "lg", text: "Large" }
            ]
          },
          {
            type: "select",
            label: "Shape",
            property: "props.badge.shape",
            defaultValue: "rounded",
            options: [
              { value: "rounded", text: "Rounded" },
              { value: "pill", text: "Pill" },
              { value: "square", text: "Square" }
            ]
          },
          {
            type: "select",
            label: "Variant",
            property: "props.badge.variant",
            defaultValue: "filled",
            options: [
              { value: "filled", text: "Filled" },
              { value: "outlined", text: "Outlined" },
            ]
          }
        ]
      }
    ]
  },
});
