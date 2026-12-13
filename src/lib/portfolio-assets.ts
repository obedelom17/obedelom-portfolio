// Images, the CV and the soundtrack are plain files in public/assets/portfolio.
// The *.asset.json files in src/assets/portfolio only list which files exist; scripts/import-from-lovable.mjs downloads them once.
const known = new Set(
  Object.keys(import.meta.glob("../assets/portfolio/*.asset.json")).map(
    (path) =>
      path
        .split("/")
        .pop()
        ?.replace(/\.asset\.json$/, "") ?? "",
  ),
);

export function asset(file: string): string {
  return known.has(file) ? `/assets/portfolio/${file}` : "";
}

export function gallery(slug: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => asset(`${slug}-${i + 1}.webp`));
}
