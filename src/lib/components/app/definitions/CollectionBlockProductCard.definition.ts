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
            placeholder: "e.g. Classic White Sneaker",
            description: "Shown under the price"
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
            type: "group",
            direction: "horizontal",
            controls: [
              {
                type: "number",
                label: "Original Price",
                property: "props.price.original",
                placeholder: "24.99",
                min: 0,
                step: 0.01,
                description: "In dollars"
              },
              {
                type: "number",
                label: "Sale Price",
                property: "props.price.sale",
                placeholder: "19.99",
                min: 0,
                step: 0.01,
                description: "Leave empty if not on sale. Must be lower than the original"
              }
            ]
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
                    property: "props.src.desktop",
                    placeholder: "https://example.com/image.jpg",
                    description: "Used from 1025px — inherits tablet if empty"
                  }
                ]
              }
            ]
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
            type: "segmentedbutton",
            label: "Elevation",
            property: "props.elevation",
            showWhen: { property: "props.variant", in: ["elevated"], default: "outlined" },
            defaultValue: "1",
            aliases: { "0": "1", "2": "1", "4": "3" },
            options: [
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
          }
        ]
      },
      {
        title: "Promo Badge",
        icon: "badge",
        collapsed: true,
        controls: [
          {
            type: "hint",
            description: "A small label over the product image. Add Badge Text to show it. The style options appear once there is text."
          },
          {
            type: "textfield",
            label: "Badge Text",
            property: "props.badge.text",
            placeholder: "e.g. Sale, New, 20% Off"
          },
          {
            type: "anchor-picker",
            label: "Position",
            property: "props.badge.position",
            showWhen: { property: "props.badge.text", filled: true },
            defaultValue: "top-left",
            only: ["top-left", "top-right", "bottom-left", "bottom-right"]
          },
          {
            type: "segmentedbutton",
            label: "Size",
            property: "props.badge.size",
            showWhen: { property: "props.badge.text", filled: true },
            defaultValue: "sm",
            options: [
              { value: "sm", text: "Small" },
              { value: "md", text: "Medium" },
              { value: "lg", text: "Large" }
            ]
          },
          {
            type: "segmentedbutton",
            label: "Shape",
            property: "props.badge.shape",
            showWhen: { property: "props.badge.text", filled: true },
            defaultValue: "pill",
            options: [
              { value: "rounded", text: "Rounded", icon: "shape-rounded" },
              { value: "pill", text: "Pill", icon: "shape-pill" },
              { value: "square", text: "Square", icon: "shape-square" }
            ]
          },
          {
            type: "segmentedbutton",
            label: "Variant",
            property: "props.badge.variant",
            showWhen: { property: "props.badge.text", filled: true },
            defaultValue: "filled",
            options: [
              { value: "filled", text: "Filled" },
              { value: "outlined", text: "Outlined" }
            ]
          },
          {
            type: "swatches",
            label: "Color",
            property: "props.badge.color",
            showWhen: { property: "props.badge.text", filled: true },
            defaultValue: "default",
            swatches: [
              { value: "default", label: "Default (charcoal)", color: "#333335" },
              { value: "primary", label: "Primary (navy)", color: "#2a508f" },
              { value: "info", label: "Info (blue)", color: "#0062d1" },
              { value: "success", label: "Success (green)", color: "#008a00" },
              { value: "warning", label: "Warning (amber)", color: "#ffb224" },
              { value: "danger", label: "Danger (red)", color: "#cb2a2f" },
              { value: "secondary", label: "Secondary (light grey)", color: "#e5e6e7" }
            ]
          }
        ]
      }
    ]
  },
});
