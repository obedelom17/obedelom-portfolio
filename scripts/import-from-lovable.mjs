// Downloads the images, the CV and the soundtrack that were hosted by Lovable into public/assets/portfolio.
// Only needed if the Lovable site is still online:
//
//   node scripts/import-from-lovable.mjs https://ton-site.lovable.app
//
// The portfolio content itself (projects, internships, certifications, pictures) is read from Neon.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = (process.argv[2] ?? "").replace(/\/$/, "");
if (!/^https?:\/\//.test(site)) {
  console.error("Usage: node scripts/import-from-lovable.mjs https://ton-site.lovable.app");
  process.exit(1);
}
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = join(root, "src/assets/portfolio");
const target = join(root, "public/assets/portfolio");
await mkdir(target, { recursive: true });

let fetched = 0;
let missing = 0;
for (const entry of (await readdir(manifest)).filter((f) => f.endsWith(".asset.json"))) {
  const pointer = JSON.parse(await readFile(join(manifest, entry), "utf8"));
  const res = await fetch(/^https?:\/\//.test(pointer.url) ? pointer.url : `${site}${pointer.url}`);
  if (!res.ok) {
    console.warn(`  missing  ${entry} (${res.status})`);
    missing++;
    continue;
  }
  await writeFile(
    join(target, entry.replace(/\.asset\.json$/, "")),
    Buffer.from(await res.arrayBuffer()),
  );
  fetched++;
}
console.log(`${fetched} downloaded, ${missing} missing.`);
