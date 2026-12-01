/**
 * Today as MM.DD.YY, the way builds are usually named here: 12.01.26 Christmas Homepage.
 * Used to start the name field in the New build dialog when "Start new build names with today's date" is on.
 */
export function buildNameDatePrefix(date = new Date()): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(date.getMonth() + 1)}.${two(date.getDate())}.${two(date.getFullYear() % 100)}`;
}

/** "Homepage - Dec 1, 2026", or just "Homepage" when the person turned the date off in Preferences. */
export function generateBuildName(pageType: string, { withDate = true }: { withDate?: boolean } = {}): string {
  if (!withDate) return pageType;

  const date = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return `${pageType} - ${date}`;
}
