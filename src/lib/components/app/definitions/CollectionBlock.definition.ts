import { defineComponent } from "../defineComponent";
import { layoutSection, DEFAULT_LAYOUT, headingsSection, heroSection, type SectionSchema, type ControlSchema, blockShapeControl } from "../control-schema";
import CollectionBlock from "#lib/components/spn-ui/CollectionBlock.svelte";
import { CollectionThumb } from "../section-thumbnails/index";

// ---------------------------------------------------------------------------
// Carousel sections
// ---------------------------------------------------------------------------

type Device = "mobile" | "tablet" | "desktop";

const DEVICES: { id: Device; label: string; cardsVisible: number }[] = [
  { id: "mobile", label: "Mobile", cardsVisible: 2.5 },
  { id: "tablet", label: "Tablet", cardsVisible: 4 },
  { id: "desktop", label: "Desktop", cardsVisible: 5 },
];

const on = (property: string, fallback: boolean): ControlSchema["showWhen"] => ({
  property,
  in: ["true"],
  default: fallback,
});

/** Cards visible, cards per click and the gap, for one device. Tablet and Desktop inherit the gap. */
function deviceControls(device: Device): Omit<ControlSchema, "tabs">[] {
  const base = `props.breakpoints.${device}`;
  const index = DEVICES.findIndex((d) => d.id === device);
  const earlier = DEVICES.slice(0, index).reverse().map((d) => `props.breakpoints.${d.id}.gap`);
  const visible = DEVICES[index].cardsVisible;

  return [
    {
      type: "stepper",
      label: "Cards visible",
      property: `${base}.slidesPerView`,
      description: "Use 2.5 to show a peek of the next card.",
      defaultValue: visible,
      min: 1,
      max: 8,
      step: 0.5,
    },
    {
      type: "stepper",
      label: "Cards per click",
      property: `${base}.slidesPerGroup`,
      // Follows cards visible until it is set
      floorOf: `${base}.slidesPerView`,
      defaultValue: Math.floor(visible),
      min: 1,
      max: 8,
      step: 1,
    },
    {
      type: "slider",
      label: "Space between cards",
      property: `${base}.gap`,
      description: device === "mobile" ? "Tablet and Desktop use Mobile until you change them." : undefined,
      defaultValue: 16,
      min: 0,
      max: 48,
      step: 2,
      unit: "px",
      ...(earlier.length ? { inheritFrom: earlier, inheritLabel: `Use ${DEVICES[index - 1].label}` } : {}),
    },
  ];
}

function carouselSection(): SectionSchema {
  return {
    title: "Carousel",
    icon: "carousel",
    collapsed: true,
    summary: (get) =>
      DEVICES.map((d) => `${d.label} ${get(`props.breakpoints.${d.id}.slidesPerView`) ?? d.cardsVisible}`).join(" · "),
    controls: [
      {
        type: "tabs",
        tabs: DEVICES.map((d) => ({ label: d.label, controls: deviceControls(d.id) })),
      },
      { type: "divider", label: "All sizes" },
      {
        type: "stepper",
        label: "Start on card",
        property: "props.startingIndex",
        defaultValue: 1,
        min: 1,
        max: 50,
        step: 1,
      },
      {
        type: "switch",
        label: "Loop endlessly",
        property: "props.loop",
        description: "Needs more cards than are visible.",
        defaultValue: false,
      },
      {
        type: "segmentedbutton",
        label: "Equal card height",
        property: "props.equalHeight",
        description:
          "Every card matches the tallest card. First few: match the tallest of the first cards you choose. Fixed: you set the height.",
        defaultValue: "off",
        // Older builds stored true for "match the cards in view"
        aliases: { true: "first", false: "off" },
        options: [
          { value: "off", text: "Off" },
          { value: "tallest", text: "Tallest" },
          { value: "first", text: "First few" },
          { value: "fixed", text: "Fixed" },
        ],
      },
      {
        type: "stepper",
        label: "Cards to measure",
        property: "props.equalHeightCount",
        showWhen: { property: "props.equalHeight", in: ["first", "true"] },
        defaultValue: 3,
        min: 1,
        max: 12,
        step: 1,
      },
      {
        type: "slider",
        label: "Card height",
        property: "props.equalHeightFixed",
        showWhen: { property: "props.equalHeight", in: ["fixed"] },
        defaultValue: 400,
        min: 100,
        max: 800,
        step: 10,
        unit: "px",
      },
      {
        type: "textfield",
        label: "Item aspect ratio",
        property: "props.itemAspectRatio",
        placeholder: "e.g. 3/4 or 1/1",
        description: "Forces a consistent aspect ratio on each slide. Leave empty for natural height.",
      },
      {
        type: "textfield",
        label: "Label for screen readers",
        property: "props.label",
        placeholder: "Defaults to the first heading plus \"carousel\"",
        description: "Read out to people who use a screen reader.",
      },
    ],
  };
}

const ARROW_POSITIONS: Record<string, string> = {
  inline: "Beside the cards",
  overlay: "Over the cards",
  grouped: "With the dots",
};

function arrowsSection(): SectionSchema {
  const shown = on("props.arrows.show", true);
  return {
    title: "Arrows",
    icon: "arrows",
    collapsed: true,
    summary: (get) =>
      get("props.arrows.show") === false
        ? "Off"
        : `${ARROW_POSITIONS[get("props.arrows.position") ?? "inline"]}, ${
            (get("props.arrows.hoverReveal") ?? true) ? "show on hover" : "always visible"
          }`,
    controls: [
      { type: "switch", label: "Show arrows", property: "props.arrows.show", defaultValue: true },
      {
        type: "segmentedbutton",
        label: "Position",
        property: "props.arrows.position",
        showWhen: shown,
        defaultValue: "inline",
        options: [
          { value: "inline", text: "Beside" },
          { value: "overlay", text: "Over cards" },
          { value: "grouped", text: "With dots" },
        ],
      },
      {
        type: "select",
        label: "Button shape",
        property: "props.arrows.shape",
        showWhen: shown,
        description: "Default is a tall rectangle, or a circle when the arrows sit with the dots.",
        defaultValue: "default",
        options: [
          { value: "default", text: "Default" },
          { value: "circle", text: "Circle" },
          { value: "squared", text: "Square" },
          { value: "squared-rounded", text: "Rounded square" },
        ],
      },
      {
        type: "segmentedbutton",
        label: "Height on the cards",
        property: "props.arrows.vertical",
        showWhen: shown,
        description: "Only when arrows sit over the cards.",
        defaultValue: "center",
        options: [
          { value: "top", text: "Top" },
          { value: "center", text: "Middle" },
          { value: "bottom", text: "Bottom" },
        ],
      },
      {
        type: "slider",
        label: "Distance from the edge",
        property: "props.arrows.inset",
        showWhen: shown,
        defaultValue: 4,
        min: 0,
        max: 32,
        step: 1,
        unit: "px",
      },
      {
        type: "switch",
        label: "Show on hover only",
        property: "props.arrows.hoverReveal",
        showWhen: shown,
        description: "Arrows fade in when the mouse is over the carousel.",
        defaultValue: true,
      },
      {
        type: "switch",
        label: "Keep arrows at the ends",
        property: "props.arrows.persistent",
        showWhen: shown,
        description: "Shown dimmed instead of hidden when there is nowhere to go.",
        defaultValue: false,
      },
    ],
  };
}

const DOT_STYLES: Record<string, string> = { dots: "Dots", pill: "Pill", fraction: "1 / 4" };

function dotsSection(): SectionSchema {
  const shown = on("props.dots.show", true);
  return {
    title: "Dots",
    icon: "dots",
    collapsed: true,
    summary: (get) => {
      if (get("props.dots.show") === false) return "Off";
      const above = get("props.dots.vertical") === "top";
      const align = { start: "left", center: "centered", end: "right" }[get("props.dots.align") as string] ?? "centered";
      return `${DOT_STYLES[get("props.dots.style") ?? "dots"]}, ${align} ${above ? "above" : "below"}`;
    },
    controls: [
      { type: "switch", label: "Show dots", property: "props.dots.show", defaultValue: true },
      {
        type: "segmentedbutton",
        label: "Style",
        property: "props.dots.style",
        showWhen: shown,
        defaultValue: "dots",
        options: [
          { value: "dots", text: "Dots" },
          { value: "pill", text: "Pill" },
          { value: "fraction", text: "1 / 4" },
        ],
      },
      {
        type: "switch",
        label: "Shrink dots at the edges",
        property: "props.dots.shrink",
        showWhen: shown,
        description: "With many cards, only a few dots are full size.",
        defaultValue: true,
      },
      {
        type: "segmentedbutton",
        label: "Above or below the cards",
        property: "props.dots.vertical",
        showWhen: shown,
        defaultValue: "bottom",
        options: [
          { value: "bottom", text: "Below" },
          { value: "top", text: "Above" },
        ],
      },
      {
        type: "segmentedbutton",
        label: "Alignment",
        property: "props.dots.align",
        showWhen: shown,
        defaultValue: "center",
        options: [
          { value: "start", text: "Left" },
          { value: "center", text: "Center" },
          { value: "end", text: "Right" },
        ],
      },
      {
        type: "switch",
        label: "Place over the cards",
        property: "props.dots.overlay",
        showWhen: shown,
        defaultValue: false,
      },
    ],
  };
}

function autoplaySection(): SectionSchema {
  const shown = on("props.autoplay.enabled", false);
  return {
    title: "Autoplay",
    icon: "autoplay",
    collapsed: true,
    summary: (get) =>
      get("props.autoplay.enabled") ? `On, every ${get("props.autoplay.seconds") ?? 5} seconds` : "Off",
    controls: [
      {
        type: "switch",
        label: "Play automatically",
        property: "props.autoplay.enabled",
        description: "Shoppers who reduce motion on their device will not see it play.",
        defaultValue: false,
      },
      {
        type: "stepper",
        label: "Seconds on each card",
        property: "props.autoplay.seconds",
        showWhen: shown,
        defaultValue: 5,
        min: 1,
        max: 30,
        step: 1,
      },
      {
        type: "switch",
        label: "Show a pause button",
        property: "props.autoplay.button",
        showWhen: shown,
        description: "Recommended so people can stop the movement.",
        defaultValue: true,
      },
      {
        type: "switch",
        label: "Pause when the mouse is over",
        property: "props.autoplay.pauseOnHover",
        showWhen: shown,
        defaultValue: true,
      },
      {
        type: "switch",
        label: "Pause when focus is inside",
        property: "props.autoplay.pauseOnFocus",
        showWhen: shown,
        defaultValue: true,
      },
      {
        type: "switch",
        label: "Stop when a shopper uses the arrows or swipes",
        property: "props.autoplay.stopOnInteraction",
        showWhen: shown,
        defaultValue: true,
      },
      {
        type: "switch",
        label: "Stop on the last card",
        property: "props.autoplay.stopOnLastSlide",
        showWhen: shown,
        description: "Otherwise it goes back to the first card. Ignored when looping.",
        defaultValue: false,
      },
      {
        type: "switch",
        label: "Play backwards",
        property: "props.autoplay.reverse",
        showWhen: shown,
        defaultValue: false,
      },
    ],
  };
}

export const collectionBlock = defineComponent({
  name: "CollectionBlock",
  component: CollectionBlock,
  schema: {
    sections: [
      layoutSection(),
      headingsSection(),
      heroSection(),
      carouselSection(),
      arrowsSection(),
      dotsSection(),
      autoplaySection(),
      {
        title: "Appearance",
        icon: "styling",
        collapsed: true,
        summary: (get) => `Background ${get("props.backgroundColor") ?? "#f6f5f1"}`,
        controls: [
          blockShapeControl(),
          // Title Color moved into each heading (headingsSection -> Type card).
          {
            type: "colorpicker",
            label: "Background Color",
            property: "props.backgroundColor",
            defaultValue: "#f6f5f1"
          }
        ]
      }
    ]
  },
  addChildren: {
    label: "Add item",
    options: [
      {
        label: "Product Card",
        icon: "product-card",
        description: "A product with a photo, name and price.",
        childName: "CollectionBlockProductCard",
        defaultProps: {
          src: { mobile: "https://placehold.co/217x272" },
          href: "",
          name: "",
          price: { original: null, sale: null },
        },
        defaultMeta: { label: "Product Card" },
      },
      {
        label: "Card",
        icon: "card",
        description: "A photo with a headline, text and a link.",
        childName: "CollectionBlockCard",
        defaultProps: {
          headline: "",
          subhead: "",
          supportingText: "",
          href: "",
          variant: "outlined",
          // shape comes from the build's brand when the card is added (see brand-defaults.ts)
          layout: "media-top",
        },
        defaultMeta: { label: "Card" },
      },
    ],
  },
  section: {
    label: "Collection Block",
    description: "Headings with a product carousel",
    thumbnail: CollectionThumb,
    defaultProps: {
      layout: structuredClone(DEFAULT_LAYOUT),
      headings: [
        { text: "", size: "24px", weight: "500", color: "#000000" },
      ],
      titleAlignment: "center",
      backgroundColor: "#f6f5f1",
      equalHeight: "off",
      breakpoints: {
        mobile: { slidesPerView: 2.5 },
        tablet: { slidesPerView: 4 },
        desktop: { slidesPerView: 5 },
      }
    },
    defaultData: {},
    defaultChildren: [],
  },
});
