import { defineComponent } from "../defineComponent";
import { layoutSection, DEFAULT_LAYOUT, headingsSection } from "../control-schema";
import CategoryNav from "#lib/components/spn-ui/CategoryNav.svelte";
import { CategoryNavThumb } from "../section-thumbnails/index";

// Only filled and outlined items sit on a chip, so only they have a shape
const CHIP = { property: "props.variant", in: ["filled", "outlined"], default: "filled" };
const GRID = { property: "props.arrangement", in: ["grid"], default: "row" };
const ROW = { property: "props.arrangement", in: ["row"], default: "row" };

// The most columns the grid takes. CategoryNav.svelte clamps to the same number, so a hand-edited build can't pass it.
const MAX_COLUMNS = 12;

const COLUMN_DEVICES = [
  { id: "mobile", label: "Mobile", columns: 2 },
  { id: "tablet", label: "Tablet", columns: 3 },
  { id: "desktop", label: "Desktop", columns: 5 },
] as const;

// A category link: an image and a name. Add them from the Add menu on the nav.
const PLACEHOLDER_IMAGE = "https://placehold.co/232x232";

export const categoryNav = defineComponent({
  name: "CategoryNav",
  component: CategoryNav,
  schema: {
    sections: [
      layoutSection(),
      headingsSection(),
      {
        title: "Look",
        icon: "appearance",
        controls: [
          {
            type: "segmentedbutton",
            label: "Variant",
            property: "props.variant",
            defaultValue: "filled",
            options: [
              { value: "filled", text: "Filled" },
              { value: "outlined", text: "Outlined" },
              { value: "plain", text: "Plain" },
            ],
            description: "Filled and Outlined put each category on a chip. Plain is a round image with its name beside it."
          },
          {
            type: "segmentedbutton",
            label: "Shape",
            property: "props.shape",
            defaultValue: "pill",
            showWhen: CHIP,
            options: [
              { value: "squared", text: "Squared", icon: "shape-square" },
              { value: "rounded", text: "Rounded", icon: "shape-rounded" },
              { value: "pill", text: "Pill", icon: "shape-pill" },
            ]
          },
          {
            type: "swatches",
            label: "Colors",
            property: "props.palette",
            defaultValue: "spencers",
            swatches: [
              { value: "spencers", label: "Spencer's (warm grey)", color: "#dedbd6" },
              { value: "spirit", label: "Spirit (cream)", color: "#e2d9cc" }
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
          }
        ]
      },
      {
        title: "Arrangement",
        icon: "layout",
        controls: [
          {
            type: "segmentedbutton",
            label: "Arrangement",
            property: "props.arrangement",
            defaultValue: "row",
            options: [
              { value: "row", text: "One row" },
              { value: "grid", text: "Grid" },
            ],
            description: "One row scrolls sideways and snaps to each category, with arrows to page through it (on hover with a mouse, a hint on touch). Grid wraps onto more lines."
          },
          {
            // Per screen size, stored as props.columns.mobile, .tablet and .desktop. A build saved before this
            // (props.maxColumns) reads as Desktop.
            type: "tabs",
            showWhen: GRID,
            tabs: COLUMN_DEVICES.map((device) => ({
              label: device.label,
              controls: [
                {
                  type: "stepper",
                  label: "Columns",
                  property: `props.columns.${device.id}`,
                  defaultValue: device.columns,
                  min: 1,
                  max: MAX_COLUMNS,
                  step: 1,
                  description: device.id === "mobile" ? `Up to ${MAX_COLUMNS}. The grid wraps onto more lines.` : undefined,
                },
              ],
            })),
          },
          {
            type: "link-field",
            label: "Up button link",
            property: "props.parentHref",
            hrefOnly: true,
            placeholder: "/parent-category",
            showWhen: ROW,
            description: "Adds an arrow button at the start that goes up to the parent category. Empty has none."
          },
          {
            type: "textfield",
            label: "Up button name",
            property: "props.parentLabel",
            placeholder: "Up to Costumes",
            showWhen: ROW,
            description: "What a screen reader says for the arrow."
          }
        ]
      },
      {
        title: "Advanced",
        icon: "advanced",
        collapsed: true,
        controls: [
          {
            type: "textfield",
            label: "Navigation name",
            property: "props.ariaLabel",
            placeholder: "Browse categories",
            description: "Read out by screen readers for the whole list of links."
          },
          {
            type: "colorpicker",
            label: "Background Color",
            property: "props.backgroundColor"
          }
        ]
      }
    ]
  },
  addChildren: {
    label: "Add Category",
    options: [
      {
        label: "Category",
        icon: "card",
        description: "An image with a category name and a link.",
        childName: "CategoryNavItem",
        defaultProps: { image: PLACEHOLDER_IMAGE, text: "", href: "" },
        defaultMeta: { label: "Category" },
      },
    ],
  },
  section: {
    label: "Category navigation",
    description: "Links to categories, as chips or round images",
    addedOn: "2026-12-03",
    // For category pages, and for freeform builds that sit inside a page that already exists
    pageTypes: ["category", "freeform"],
    thumbnail: CategoryNavThumb,
    // Shape is left out on purpose: a new one takes its brand's (Spirit pill, Spencer's rounded). See brand-defaults.ts.
    defaultProps: { layout: structuredClone(DEFAULT_LAYOUT), variant: "filled", size: "md", arrangement: "row" },
    defaultData: {},
    defaultChildren: ["Category", "Category", "Category", "Category"].map((label) => ({
      type: "component" as const,
      name: "CategoryNavItem",
      data: {},
      props: { image: PLACEHOLDER_IMAGE, text: "", href: "" },
      meta: { label },
    })),
  },
});
