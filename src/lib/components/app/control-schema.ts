import { AUTO_IMAGE_WIDTH, AUTO_IMAGE_QUALITY } from "#lib/components/hero-image-defaults.ts";

// Control, section and component schema types, plus the builders that the
// component definitions share. Nothing here depends on a specific component.

/**
 * Where a device-layout control reads and writes. Each path is the object that holds the
 * Mobile, Tablet and Desktop values, so "props.spanColumn" means props.spanColumn.mobile and so on.
 */
export type DeviceLayoutPaths = {
  columns: string;
  rows: string;
  hidden: string;
  placement: string;
  padding: string;
};

export type ControlSchema = {
  type:
    | "textfield"
    | "textarea"
    | "number"
    | "colorpicker"
    | "swatches"          // SwatchGroup: round color swatches, one per entry in `swatches`. Stores the entry's `value`.
    | "switch"            // SwitchField: an on/off toggle with a label and description
    | "select"
    | "segmentedbutton"
    | "group"
    | "tabs"
    | "hint"
    | "slider"            // existing Slider.svelte; `unit` appends a suffix
    | "labelled-card"     // LabelledCard: card + heading, children stack
    | "spacing-field"     // SpacingField: 4-side padding/margin box
    | "link-field"        // LinkField: href + external flag
    | "image-url-field"   // ImageUrlField: URL with advisory validation
    | "device-layout"     // DeviceLayoutField: span, visibility and overlay per device, with override chips
    | "device-segmented"  // DeviceSegmentedField: one choice per device (e.g. button size), with inherit chips
    | "device-position"   // DevicePositionField: free-form grid position per device, behind a switch
    | "anchor-picker"     // AnchorPicker: a 3 x 3 grid for where something sits. `anchors` maps names that differ; `only` limits the places (four corners make 2 x 2).
    | "presets"           // Quick-pick buttons that write a ready-made value to `property`. See `presets`.
    | "preset-tiles"      // PresetTiles: illustrated tiles that write a ready-made length. `presets`, `art`, optional `alsoWrite`.
    | "size-chips"        // SizeChips: a Default chip that clears the value, then chips that write a length. Pairs with a slider.
    | "disclosure"        // Disclosure: a closed row with a one-line `summary`, opening to `controls`. `note` shows while `noteWhen` holds.
    | "layout-picker"     // LayoutPicker: tiles that draw each arrangement (image left, above, behind text...). `options` lists them.
    | "stepper"           // NumericStepperField: a number with - and + buttons. min, max, step; stores a number.
    | "divider"           // Separator: a hairline that splits one group of controls from the next. `label` adds a chip ("All sizes").
    | "apply-shapes"      // ApplyShapes: Page settings only. Sets the corner shape of every card, or every button, on the page.
    | "rich-text"         // RichTextEditor: paragraphs, bold, italic, links and lists. Stores clean HTML (see rich-text.ts).
    | "array-field";      // ArrayField: repeatable sub-form
  property?: string;
  label?: string;
  /**
   * Show this control only while another property has one of the listed values. `default` is what that
   * property counts as while it is unset, so a switch that starts on says `default: true`.
   * Values are compared as text, so `in: ["true"]` matches a stored true.
   * `filled: true` shows the control while the property has any text at all, whatever it says.
   */
  showWhen?: { property: string; in?: string[]; filled?: boolean; default?: string | number | boolean };
  /**
   * stepper: the starting value is the whole-number part of another property (cards per click follows cards
   * visible). Used while this one is unset; `defaultValue` is the fallback when the other is unset too.
   */
  floorOf?: string;
  /** segmentedbutton: "select" shows the same options as a dropdown, for long labels or more than four options. Inheriting from another device works the same. */
  showAs?: "select";
  /** rich-text: false hides the Link button and shows links in the text as plain text. For blocks that have a link of their own. */
  allowLinks?: boolean;
  /**
   * A small chip at the end of the label row, e.g. "All devices" on a value that does not change
   * per breakpoint. Shown on textfield and number controls.
   */
  badge?: string;
  placeholder?: string;
  /** For `presets`: each button's label and the value it writes. The matching one shows as pressed. */
  presets?: { label: string; value: string; hint?: string }[];
  /** preset-tiles: which drawing the tiles get. */
  art?: "spacing" | "edges";
  /** preset-tiles: more properties that receive the same value, and that must all match for a tile to be selected. */
  alsoWrite?: string[];
  /** disclosure: the line shown beside the label while closed. `get` reads a property path. */
  summary?: (get: (path: string) => any) => string;
  /** disclosure: shows `note` at the top of the open body while this returns true. */
  noteWhen?: (get: (path: string) => any) => boolean;
  note?: string;
  description?: string;
  defaultValue?: any;
  options?: string[] | { value: string; text: string; icon?: string }[];
  min?: number;
  max?: number;
  step?: number;
  controls?: ControlSchema[];
  tabs?: {
    label: string;
    icon?: string;
    controls: Omit<ControlSchema, "tabs">[];
  }[];
  /**
   * Suffix appended to the displayed value, e.g. "px". Presence also decides
   * the storage shape: with a unit the panel stores a CSS string ("24px"),
   * without one it stores a raw number.
   */
  unit?: string;
  /**
   * Group lays its children in a row by default. LabelledCard stacks its
   * children, so nest a `group` inside one to pair controls side by side.
   */
  direction?: "horizontal" | "vertical";
  gap?: string;
  /**
   * Which sides to expose, in render order. Omit to use SpacingField's default
   * of ["top", "bottom", "left", "right"], which pairs top/bottom on the first
   * row of the 2-column grid and left/right on the second.
   */
  sides?: ("top" | "right" | "bottom" | "left")[];
  /**
   * Permit negative values. Defaults true in SpacingField — pass false for
   * padding, where negatives are invalid CSS and silently dropped.
   */
  allowNegative?: boolean;
  /** Show the "link all sides" toggle. Defaults false. */
  linkable?: boolean;
  /**
   * `property` points at an ARRAY. `item` describes the sub-form rendered per
   * element; its control properties are item-relative ("text", "link.href")
   * and the panel rebases them onto `${property}.${index}.${childProperty}`.
   */
  item?: { controls: ControlSchema[] };
  /**
   * labelled-card inside an array item: render it as a collapsed row that
   * summarises its current values (e.g. "22px · Medium") and opens on click.
   */
  collapsible?: boolean;
  /** Template for each row's header, e.g. "Subheading ${text}". */
  itemLabel?: string;
  /**
   * Row header when the item's text is empty. A [first, rest] pair labels the
   * first row differently from the others — a heading array's first entry is
   * the real heading element and the rest render as spans.
   */
  itemFallback?: [string, string] | string;
  /**
   * Controls shown ONLY on the first row. For props that belong to the first
   * heading specifically but are stored block-level.
   */
  firstItemControls?: ControlSchema[];
  /**
   * Inside an array item, treat `property` as a full path from the component
   * root rather than item-relative. Needed for firstItemControls, whose props
   * live on the block, not on the item.
   */
  absolute?: boolean;
  /**
   * The starting value depends on another property, e.g. a heading's size and weight depend on its level.
   * `values` maps that property's value to the default, and `fallbackKey` is used while it is unset.
   * It replaces `defaultValue`.
   */
  defaultFrom?: { property: string; fallbackKey: string; values: Record<string, string | number> };
  /**
   * slider: named sizes an older build stored, as the px they mean for this component ({ md: 16 }).
   * Without it the panel uses the block heading scale.
   */
  legacyTokens?: Record<string, number>;
  /**
   * anchor-picker: the picker names its nine cells top-left, top-center, top-right, middle-left, center,
   * middle-right, bottom-left, bottom-center and bottom-right. If the stored value uses another word for one,
   * map it here: { "middle-left": "inline-left" } stores inline-left when the author picks Middle left.
   */
  anchors?: Partial<Record<string, string>>;
  /**
   * swatches: one round swatch per entry. `value` is what is stored (a name like "success", not the color),
   * `color` is any CSS color for the swatch, and `label` is its name, read aloud and shown under the group.
   */
  swatches?: { value: string; label: string; color: string }[];
  /** anchor-picker: offer only these places (stored names, before `anchors` maps them). Four corners draw a 2 x 2 grid. */
  only?: string[];
  /**
   * slider, segmentedbutton, switch, anchor-picker and layout-picker: paths to read, in order, when this one is empty. The control then shows the
   * inherited value, and once a value is set a button (labelled `inheritLabel`) clears it again.
   */
  inheritFrom?: string[];
  inheritLabel?: string;
  /**
   * segmentedbutton and layout-picker: stored values to show as another option, for values an older build saved that the
   * control no longer offers. Display only: { "split-start": "stacked" } highlights Stacked for a stored
   * split-start, and the stored value is left alone until the author picks something.
   */
  aliases?: Record<string, string>;
  /**
   * link-field: the stored value is the href string itself, not { href, external }. The
   * "Open in a new tab" box is hidden because there is nowhere to store it.
   */
  hrefOnly?: boolean;
  /**
   * device-segmented and device-position: `property` is the object that holds the per-device values,
   * so "props.size" means props.size.mobile, props.size.tablet and props.size.desktop. device-position
   * also keeps its on/off switch at "<property>.enabled". `options` and `defaultValue` work as for
   * segmentedbutton, and `columns` sets the size of the layout grid.
   */
  /** device-layout: the storage paths for each setting. See DeviceLayoutPaths. */
  paths?: DeviceLayoutPaths;
  /** device-layout: grid columns, which is also the widest a card can be. Defaults to 12. */
  columns?: number;
  /** device-layout: the most rows a card can span. Defaults to 2. */
  maxRows?: number;
  /** Label for the add button. */
  addLabel?: string;
  /** Shape used for a newly added element. */
  defaultItem?: Record<string, any>;
};

export type SectionSchema = {
  title: string;
  icon?:
    | "desktop" | "tablet" | "mobile"
    | "image" | "video" | "styling" | "content"
    | "layout" | "text" | "content-positioning"
    | "heading" | "spacing" | "size" | "position" | "appearance" | "advanced"
    | "carousel" | "arrows" | "dots" | "autoplay" | "cta" | "badge";
  collapsed?: boolean;
  /** A short line under the title while the section is closed, worked out from the current values. `get` reads a property path. */
  summary?: (get: (path: string) => any) => string;
  controls: ControlSchema[];
};

export type ComponentSchema = {
  sections: SectionSchema[];
};

// ---------------------------------------------------------------------------
// Shared heading / layout / hero sections
// ---------------------------------------------------------------------------
//
// EditorialBlock, CollectionBlock, and RecommendationBlock all render through
// BlockSection and share these three sections. They're builders rather than a
// shared const so each block gets its own object (the panel mutates nothing,
// but shared references across schemas invite accidents).

const WEIGHT_OPTIONS = [
  { value: "400", text: "Normal — 400" },
  { value: "500", text: "Medium — 500" },
  { value: "600", text: "Semibold — 600" },
  { value: "700", text: "Bold — 700" },
];

// Heading size is a px slider — px is what non-technical authors think in.
// 12–64px covers fine print through a display headline; step 2 keeps values on
// a sane rhythm rather than letting authors land on 37px.
//
// Trade-off accepted: px does not scale with the reader's browser font-size
// setting the way rem does. If that becomes an accessibility concern the fix is
// display-only — keep this slider in px and divide by 16 on write in
// PropertiesPanel. The read path already converts rem -> px.
const SIZE_SLIDER = {
  min: 12,
  max: 64,
  step: 2,
  unit: "px",
} as const;

/** What the Layout section starts at: no padding and no margin, so a block sits flush until the author adds some. */
export const DEFAULT_LAYOUT = {
  padding: { top: "0", right: "0", bottom: "0", left: "0" },
  margin: { top: "0", bottom: "0" },
};

/**
 * The Shape control for the Appearance section of a block built on BlockSection: the corners of the block's
 * background and of its header image. Same three shapes as the hero. Not for a component that already has a
 * `shape` of its own (the category nav's is its chips').
 */
export function blockShapeControl(): ControlSchema {
  return {
    type: "layout-picker",
    label: "Shape",
    property: "props.shape",
    defaultValue: "rounded",
    options: [
      { value: "squared", text: "Squared" },
      { value: "rounded", text: "Rounded" },
      { value: "curved", text: "Curved" },
    ],
  };
}

export function layoutSection(): SectionSchema {
  return {
    title: "Layout",
    icon: "spacing",
    collapsed: true,
    controls: [
      {
        type: "spacing-field",
        label: "Padding",
        property: "props.layout.padding",
        // All four sides. Negative padding is invalid CSS, so opt out of the
        // component's permissive default. Linking is offered here because one
        // uniform inset across four sides is a common move.
        allowNegative: false,
        linkable: true,
      },
      {
        type: "spacing-field",
        label: "Margin",
        property: "props.layout.margin",
        // Negative margins are valid and useful, so the permissive default
        // stands. Only two sides, so linking isn't worth the extra control.
        sides: ["top", "bottom"],
      },
    ],
  };
}

export function headingsSection(): SectionSchema {
  return {
    title: "Headings",
    icon: "heading",
    controls: [
      {
        // One array covers the title and every subheading. The first entry
        // renders at `headingLevel`; the rest render as spans.
        type: "array-field",
        // No label: the section header already says "Headings".
        property: "props.headings",
        addLabel: "Add heading",
        itemLabel: "${text}",
        // Only the first entry becomes a heading element — the rest are spans,
        // so they're subheadings in the UI too.
        itemFallback: ["Heading", "Subheading"],
        max: 4,
        // 0, not 1: a block with no heading is a legitimate layout, and
        // BlockSection already renders no header markup for it. Forcing one
        // row meant the only way to clear a heading was to blank its text,
        // leaving an empty object in the array.
        min: 0,
        defaultItem: {
          text: "",
          size: "24px",
          weight: "500",
          color: "#000000",
          link: { href: "", external: false },
        },
        item: {
          controls: [
            {
              // Visible label: the row title falls back to "Heading" when this
              // is empty, so it can't be what names the field. On the first row
              // the heading level sits beside it (see ArrayField).
              type: "textfield",
              label: "Text",
              property: "text",
              placeholder: "e.g. Haunt Your Own Front Yard!",
            },
            { type: "link-field", label: "Link", property: "link" },
            {
              // Stacked, not paired. Weight is one select but Color is a
              // swatch plus a hex field, so a 50/50 split clipped the hex —
              // and the reorder gutter takes ~28px off the card's width before
              // any of this. LabelledCard's controls are already a flex column,
              // so listing them here is enough; no wrapping group.
              type: "labelled-card",
              label: "Text style",
              // Collapsed by default, with the current size and weight shown.
              collapsible: true,
              controls: [
                { type: "slider", label: "Size", property: "size", defaultValue: 24, ...SIZE_SLIDER },
                { type: "select", label: "Weight", property: "weight", defaultValue: "500", options: WEIGHT_OPTIONS },
                { type: "colorpicker", label: "Color", property: "color" },
              ],
            },
          ],
        },
        // First row only. Stored block-level (props.headingLevel, not per-item)
        // because only one heading element exists — but it reads as that
        // heading's property, so that's where it's edited.
        firstItemControls: [
          {
            type: "select",
            // Short: it shares a line with Text, and the row it sits in is
            // already titled as the heading.
            label: "Level",
            property: "props.headingLevel",
            // Not rebased onto the item: headingLevel is a block prop, so the
            // path is already complete.
            absolute: true,
            // String, not number — the option values below are strings and a
            // numeric default would match none of them, leaving the select blank.
            defaultValue: "2",
            description: "Section title. Keep levels in order so the page outline makes sense.",
            options: [
              { value: "2", text: "H2" },
              { value: "3", text: "H3" },
              { value: "4", text: "H4" },
            ],
          },
        ],
      },
      // The array above edits individual headings; the controls below apply
      // to the group as a whole.
      { type: "divider" },
      {
        type: "slider",
        label: "Spacing between headings",
        property: "props.headingGap",
        min: 0,
        max: 24,
        step: 1,
        unit: "px",
        defaultValue: 4,
      },
      {
        // Block-level, not per-heading: alignment applies to the group.
        type: "segmentedbutton",
        label: "Text alignment",
        property: "props.titleAlignment",
        options: [
          { value: "left", text: "Left" },
          { value: "center", text: "Center" },
          { value: "right", text: "Right" },
        ],
        defaultValue: "center",
      },
    ],
  };
}

// Which media fields show: the ones for the chosen type. A banner with no type is an image, as before video.
const BANNER_IMAGE = { property: "props.hero.mediaType", in: ["image"], default: "image" };
const BANNER_VIDEO = { property: "props.hero.mediaType", in: ["video"], default: "image" };

// The shape of the video player, as the ratio it is stored as. Wide banner is the strip the image banner is cropped to.
const VIDEO_SHAPES = [
  { value: "1400 / 260", text: "Wide banner" },
  { value: "16 / 9", text: "Widescreen (16:9)" },
  { value: "3 / 2", text: "Photo (3:2)" },
  { value: "1 / 1", text: "Square" },
  { value: "9 / 16", text: "Tall (9:16)" },
];

export function heroSection(): SectionSchema {
  // One breakpoint's controls. Property paths are built per tab so the same
  // shape backs mobile/tablet/desktop without three near-copies.
  const sourceControls = (
    bp: "mobile" | "tablet" | "desktop"
  ): Omit<ControlSchema, "tabs">[] => {
    const base = `props.hero.${bp}`;
    const inherits = bp === "tablet" ? "mobile" : "tablet";
    const inheritsTitle = inherits === "mobile" ? "Mobile" : "Tablet";
    const width = AUTO_IMAGE_WIDTH[bp];
    return [
      {
        type: "image-url-field",
        label: "Image URL",
        property: `${base}.url`,
        placeholder: "https://s7.spirithalloween.com/is/image/Spirit/...",
        description: bp === "mobile" ? "Scene7 links work best." : `Empty uses the ${inheritsTitle} image.`,
        showWhen: BANNER_IMAGE,
      },
      {
        type: "image-url-field",
        label: "Image URL 2x",
        property: `${base}.url2x`,
        placeholder: "Optional, for sharper screens",
        showWhen: BANNER_IMAGE,
      },
      {
        // The size is chosen for the device, so most authors never open this. Transforms are per-breakpoint, and they do
        // NOT inherit independently: HeroSource falls back as a unit, so an empty tablet tab uses mobile's url AND
        // mobile's wid. Setting only tablet's width does nothing without a tablet url.
        type: "disclosure",
        label: "Advanced",
        showWhen: BANNER_IMAGE,
        summary: (get) => {
          const wid = get(`${base}.params.wid`);
          const qlt = get(`${base}.params.qlt`);
          return wid || qlt ? `Width ${wid || width}, quality ${qlt || AUTO_IMAGE_QUALITY}` : `Automatic, ${width}px wide`;
        },
        controls: [
          {
            type: "hint",
            description: "The size is chosen for this device. Set a value only to change it.",
          },
          {
            type: "group",
            direction: "horizontal",
            gap: ".75rem",
            controls: [
              { type: "number", label: "Width (px)", property: `${base}.params.wid`, placeholder: String(width) },
              { type: "number", label: "Quality (1–100)", property: `${base}.params.qlt`, placeholder: String(AUTO_IMAGE_QUALITY) },
            ],
          },
        ],
      },
      {
        type: "textfield",
        label: "Video URL",
        property: `${base}.video.src`,
        placeholder: "https://example.com/banner.mp4",
        description: bp === "mobile" ? "MP4 or WebM." : `Empty uses the ${inheritsTitle} video.`,
        showWhen: BANNER_VIDEO,
      },
      {
        type: "select",
        label: "Video shape",
        property: `${base}.video.aspectRatio`,
        // Mobile starts at the wide banner. Tablet and Desktop start at "same as" the one before, which stores nothing.
        ...(bp === "mobile" ? { defaultValue: "1400 / 260" } : {}),
        options: bp === "mobile" ? VIDEO_SHAPES : [{ value: "", text: `Same as ${inheritsTitle}` }, ...VIDEO_SHAPES],
        description: "The video is cropped to fit.",
        showWhen: BANNER_VIDEO,
      },
    ];
  };

  return {
    title: "Banner",
    icon: "image",
    collapsed: true,
    controls: [
      // No "enable" toggle: the URL *is* the switch. An empty mobile url means
      // no banner, which BlockSection already handles. A separate flag would let
      // an author type a valid URL and still render nothing.
      {
        // A banner shows one or the other. Each tab below has both sets of fields, and only the ones for the chosen type show.
        type: "segmentedbutton",
        label: "Media type",
        property: "props.hero.mediaType",
        defaultValue: "image",
        options: [
          { value: "image", text: "Image", icon: "image" },
          { value: "video", text: "Video", icon: "video" },
        ],
      },
      //
      // Mobile is the base. Tablet falls back to mobile, desktop to tablet.
      {
        type: "tabs",
        tabs: [
          { label: "Mobile", icon: "mobile", controls: sourceControls("mobile") },
          { label: "Tablet", icon: "tablet", controls: sourceControls("tablet") },
          { label: "Desktop", icon: "desktop", controls: sourceControls("desktop") },
        ],
      },
      {
        // Alt describes the subject, which doesn't change with the crop, so it
        // sits outside the tabs. Three descriptions of one image is three
        // chances to disagree when a screen reader only hears one.
        type: "textfield",
        label: "Alt text",
        property: "props.hero.alt",
        badge: "All devices",
        placeholder: "Describe the image for accessibility",
        showWhen: BANNER_IMAGE,
      },
      {
        type: "image-url-field",
        label: "Poster image URL",
        property: "props.hero.poster",
        placeholder: "https://example.com/poster.jpg",
        description: "Shown before the video plays and for reduced motion.",
        showWhen: BANNER_VIDEO,
      },
      {
        type: "hint",
        description: "Decorative: hidden from screen readers. Put text in the headings.",
        showWhen: BANNER_VIDEO,
      },
      {
        // Static corner placement, behind a switch. The group hides all of it for an image.
        type: "group",
        direction: "vertical",
        gap: "1rem",
        showWhen: BANNER_VIDEO,
        controls: [
          {
            type: "switch",
            label: "Pause button",
            property: "props.hero.pauseControl.enabled",
            defaultValue: true,
            description: "Lets shoppers stop the video (WCAG 2.2.2).",
          },
          {
            type: "select",
            label: "Pause button position",
            property: "props.hero.pauseControl.placement",
            defaultValue: "bottom-right",
            showWhen: { property: "props.hero.pauseControl.enabled", in: ["true"], default: true },
            options: [
              { value: "top-left", text: "Top left" },
              { value: "top-right", text: "Top right" },
              { value: "bottom-left", text: "Bottom left" },
              { value: "bottom-right", text: "Bottom right" },
            ],
          },
        ],
      },
      {
        // Placement is layout, not source — also outside the tabs.
        type: "segmentedbutton",
        label: "Placement",
        property: "props.imagePlacement",
        options: [
          { value: "above", text: "Above headings" },
          { value: "below", text: "Below headings" },
        ],
        defaultValue: "above",
      },
    ],
  };
}
