// Every uploaded image/PDF lives on the Lovable CDN; this maps "obext-1.webp" -> its URL.
const pointers = import.meta.glob<{ url: string }>("../assets/portfolio/*.asset.json", {
  eager: true,
  import: "default",
});

const urls = new Map<string, string>();
for (const [path, pointer] of Object.entries(pointers)) {
  const file = path.split("/").pop()?.replace(/\.asset\.json$/, "");
  if (file) urls.set(file, pointer.url);
}

export function asset(file: string): string {
  return urls.get(file) ?? "";
}

export function gallery(slug: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => asset(`${slug}-${i + 1}.webp`));
}
