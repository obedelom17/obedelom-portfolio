import type { CertificationRow, InternshipRow, ProjectRow } from "./db.types";

/**
 * The portfolio content lives in the `content` table: one row per item, with the fields in a jsonb column.
 * These helpers turn those documents into flat rows. Older documents used single `period`, `duration` and
 * `location` strings, so the French and English columns fall back to them.
 */
export type Collection = "projects" | "internships" | "certifications";
type Data = Record<string, unknown>;

const text = (v: unknown) => (typeof v === "string" ? v : "");
const maybe = (v: unknown) => (typeof v === "string" && v !== "" ? v : null);
const list = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
const first = (...values: unknown[]) =>
  values.find((v) => typeof v === "string") as string | undefined;

export function normalize(
  collection: Collection,
  id: string,
  position: number,
  d: Data,
): (ProjectRow | InternshipRow | CertificationRow) & Record<string, unknown> {
  const base = { id, position, created_at: "" };
  if (collection === "projects") {
    return {
      ...base,
      title: text(d["title"]),
      description_fr: text(d["description_fr"]),
      description_en: text(d["description_en"]),
      features_fr: list(d["features_fr"]),
      features_en: list(d["features_en"]),
      stack: list(d["stack"]),
      status: text(d["status"]) || "completed",
      images: list(d["images"]),
      videos: list(d["videos"]),
      demo_url: maybe(d["demo_url"]),
      code_url: maybe(d["code_url"]),
    };
  }
  if (collection === "internships") {
    return {
      ...base,
      company: text(d["company"]),
      company_note_fr: first(d["company_note_fr"], d["company_note"]) ?? "",
      company_note_en: first(d["company_note_en"], d["company_note"]) ?? "",
      role_fr: text(d["role_fr"]),
      role_en: text(d["role_en"]),
      description_fr: first(d["description_fr"], d["description"]) ?? "",
      description_en: first(d["description_en"], d["description"]) ?? "",
      period_fr: first(d["period_fr"], d["period"]) ?? "",
      period_en: first(d["period_en"], d["period"]) ?? "",
      duration_fr: first(d["duration_fr"], d["duration"]) ?? "",
      duration_en: first(d["duration_en"], d["duration"]) ?? "",
      location_fr: first(d["location_fr"], d["location"]) ?? "",
      location_en: first(d["location_en"], d["location"]) ?? "",
      missions_fr: list(d["missions_fr"]),
      missions_en: list(d["missions_en"]),
      stack: list(d["stack"]),
      website: maybe(d["website"]),
      logo_url: maybe(d["logo_url"]),
      image_url: maybe(d["image_url"]),
    };
  }
  return {
    ...base,
    title_fr: text(d["title_fr"]),
    title_en: text(d["title_en"]),
    year: text(d["year"]),
    image_url: maybe(d["image_url"]),
  };
}

export async function readCollection(collection: Collection) {
  const { ready } = await import("./db.server");
  const sql = await ready();
  const rows =
    await sql`select id, sort_order, data from content where collection = ${collection} order by sort_order, id`;
  return rows.map((r) =>
    normalize(collection, String(r["id"]), Number(r["sort_order"] ?? 0), (r["data"] ?? {}) as Data),
  );
}
