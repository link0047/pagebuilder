import { defineComponent } from "../defineComponent";
import { layoutSection, DEFAULT_LAYOUT, headingsSection, heroSection, blockShapeControl } from "../control-schema";
import EditorialBlock from "#lib/components/spn-ui/EditorialBlock.svelte";
import { EditorialThumb } from "../section-thumbnails/index";

export const editorialBlock = defineComponent({
  name: "EditorialBlock",
  component: EditorialBlock,
  schema: {
    sections: [
      layoutSection(),
      headingsSection(),
      heroSection(),
      {
        title: "Appearance",
        icon: "styling",
        collapsed: true,
        controls: [
          blockShapeControl(),
          // Title Color moved into each heading (headingsSection -> Type card).
          {
            type: "colorpicker",
            label: "Background Color",
            property: "props.backgroundColor",
            defaultValue: "#fff"
          }
        ]
      }
    ]
  },
  addChildren: {
    label: "Add Card",
    options: [
      {
        label: "Editorial Card",
        icon: "card",
        description: "An image card with an optional overlay.",
        childName: "EditorialCard",
        defaultProps: {
          images: { desktop: "https://placehold.co/560x560", tablet: "https://placehold.co/560x560", mobile: "https://placehold.co/400x400" },
          backgroundColor: "#fff",
          textAlignment: "center",
        },
        defaultMeta: { label: "Editorial Card" },
        defaultChildren: [],
      },
    ],
  },
  section: {
    label: "Editorial Block",
    description: "Grid of image cards with captions",
    thumbnail: EditorialThumb,
    defaultProps: {
      layout: structuredClone(DEFAULT_LAYOUT),
      // Seed one empty heading so the panel's ArrayField has a row to render
      // and its `min: 1` is satisfiable. "24px" rather than the old "md" token:
      // same rendering (TITLE_SIZES.md = 1.5rem = 24px), but new content
      // shouldn't write a vocabulary we're retiring.
      headings: [
        { text: "", size: "24px", weight: "500", color: "#000000" },
      ],
      titleAlignment: "left",
    },
    defaultData: {},
    defaultChildren: [
      {
        type: "component",
        name: "EditorialCard",
        data: {},
        props: {
          images: { desktop: "https://placehold.co/560x560", tablet: "https://placehold.co/560x560", mobile: "https://placehold.co/400x400" },
        },
        meta: { label: "Editorial Card" },
        children: [],
      },
    ],
  },
});
