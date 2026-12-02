import { componentRegistry, componentTypeLabel } from "#lib/components/app/component-registry.ts";

/**
 * A component's name as a saved-section type: "CollectionBlockProductCard" becomes "collection-block-product-card".
 * The server accepts only lowercase letters, digits and hyphens, up to 64 characters.
 */
export function toSectionType(componentName: string): string {
  return componentName
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

// Type key to the label the editor already uses for that component ("collection-block-product-card" to
// "Product card"). Built once, from the registry.
let labels: Map<string, string> | undefined;

function registryLabels(): Map<string, string> {
  labels ??= new Map(Object.keys(componentRegistry).map((name) => [toSectionType(name), componentTypeLabel(name)]));
  return labels;
}

/** The registry's label for the type, or the key spelled out when the component is gone: "featured-categories" reads as "Featured Categories". */
export function sectionTypeLabel(key: string): string {
  const known = registryLabels().get(key);
  if (known) return known;

  return key
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
