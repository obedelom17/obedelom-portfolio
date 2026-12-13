// One-time migration: Lovable/Supabase -> files in public/ and rows in Neon.
//
//   DATABASE_URL="postgres://..." node scripts/import-from-lovable.mjs https://ton-site.lovable.app
//
// 1. Downloads every image, the CV and the soundtrack listed in src/assets/portfolio into public/assets/portfolio.
// 2. Copies projects, internships and certifications from the old database into Neon.
//    Uploaded images are copied into the Neon `media` table, so every picture is served by this site.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

const site = (process.argv[2] ?? "").replace(/\/$/, "");
if (!/^https?:\/\//.test(site)) {
  console.error("Usage: node scripts/import-from-lovable.mjs https://ton-site.lovable.app");
  process.exit(1);
}
const databaseUrl = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is missing (the Neon connection string).");
  process.exit(1);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = join(root, "src/assets/portfolio");
const target = join(root, "public/assets/portfolio");
const absolute = (url) =>
  /^https?:\/\//.test(url) ? url : `${site}${url.startsWith("/") ? "" : "/"}${url}`;

// 1. Static files
await mkdir(target, { recursive: true });
let fetched = 0;
let missing = 0;
for (const entry of (await readdir(manifest)).filter((f) => f.endsWith(".asset.json"))) {
  const pointer = JSON.parse(await readFile(join(manifest, entry), "utf8"));
  const res = await fetch(absolute(pointer.url));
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
console.log(`Files: ${fetched} downloaded, ${missing} missing.`);

// 2. Database rows
const env = Object.fromEntries(
  (await readFile(join(root, ".env"), "utf8").catch(() => ""))
    .split("\n")
    .map((line) => line.match(/^([A-Z_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);
const supabase = createClient(
  process.env.SUPABASE_URL ?? env.SUPABASE_URL,
  process.env.SUPABASE_PUBLISHABLE_KEY ?? env.SUPABASE_PUBLISHABLE_KEY,
);
const sql = postgres(databaseUrl, { ssl: "require", max: 1, prepare: false });

const types = {
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  avif: "image/avif",
  gif: "image/gif",
};
const copied = new Map();

/** Copies one image into Neon and returns the URL this site will serve it from. */
async function moveImage(url) {
  if (!url) return url;
  if (copied.has(url)) return copied.get(url);
  const res = await fetch(absolute(url));
  if (!res.ok) {
    console.warn(`  image not found: ${url} (${res.status})`);
    return url;
  }
  const type = (res.headers.get("content-type") ?? "").split(";")[0];
  const ext = Object.entries(types).find(([, t]) => t === type)?.[0] ?? "webp";
  const existing = url.match(/^\/api\/public\/media\/([\w-]+\.(?:webp|png|jpg|avif|gif))$/);
  const name = existing ? existing[1] : `${crypto.randomUUID()}.${ext}`;
  await sql`insert into media (name, content_type, data) values (${name}, ${types[ext]}, ${Buffer.from(await res.arrayBuffer())}) on conflict (name) do nothing`;
  const next = `/api/public/media/${name}`;
  copied.set(url, next);
  return next;
}

// Same schema as the app creates on first use.
const { ready } = await import("../src/lib/db.server.ts").catch(() => ({ ready: null }));
if (ready) await ready();
else console.warn("Run the site once first so the tables exist (or import it with tsx).");

const columns = {
  projects: ["images"],
  internships: ["logo_url", "image_url"],
  certifications: ["image_url"],
};
for (const table of ["projects", "internships", "certifications"]) {
  const { data, error } = await supabase.from(table).select("*").order("position");
  if (error) throw new Error(`${table}: ${error.message}`);
  let count = 0;
  for (const row of data) {
    const next = { ...row };
    for (const col of columns[table]) {
      next[col] = Array.isArray(row[col])
        ? await Promise.all(row[col].map(moveImage))
        : await moveImage(row[col]);
    }
    const keys = Object.keys(next);
    const values = Object.fromEntries(
      keys.map((k) => [k, Array.isArray(next[k]) ? sql.array(next[k], 1009) : next[k]]),
    );
    await sql`insert into ${sql(table)} ${sql(values, ...keys)} on conflict (id) do nothing`;
    count++;
  }
  console.log(`${table}: ${count} rows`);
}
await sql.end();
console.log("Done.");
