import { PROJECT_STATUSES } from "@/lib/portfolio.types";

export type FieldKind = "text" | "textarea" | "lines" | "tags" | "status" | "image" | "images";
export type Field = {
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  nullable?: boolean;
  hint?: string;
};
export type TableName = "projects" | "internships" | "certifications";
export type Row = Record<string, unknown> & { id: string; position: number };
export type FormValues = Record<string, string | string[]>;

export type Entity = {
  table: TableName;
  tab: string;
  singular: string;
  titleKey: string;
  subtitleKey: string;
  thumb: (row: Row) => string | null;
  fields: Field[];
};

export const STATUS_LABELS: Record<string, string> = {
  production: "En production",
  in_progress: "En cours",
  completed: "Terminé",
  academic: "Projet académique",
  security: "Cybersécurité",
};

const first = (value: unknown) =>
  Array.isArray(value) && typeof value[0] === "string" ? value[0] : null;
const text = (value: unknown) => (typeof value === "string" && value ? value : null);
const fr = (key: string, label: string, kind: FieldKind = "text", required = false): Field[] => [
  { key: `${key}_fr`, label: `${label} (français)`, kind, required },
  {
    key: `${key}_en`,
    label: `${label} (anglais)`,
    kind,
    hint: "Laissé vide, le français s'affiche aussi en anglais.",
  },
];

export const ENTITIES: Entity[] = [
  {
    table: "projects",
    tab: "Projets",
    singular: "projet",
    titleKey: "title",
    subtitleKey: "status",
    thumb: (row) => first(row["images"]),
    fields: [
      { key: "title", label: "Titre", kind: "text", required: true },
      { key: "status", label: "Statut", kind: "status" },
      ...fr("description", "Description", "textarea"),
      ...fr("features", "Fonctionnalités, une par ligne", "lines"),
      { key: "stack", label: "Technologies", kind: "tags", hint: "Séparées par des virgules." },
      { key: "demo_url", label: "Lien du site", kind: "text", nullable: true },
      { key: "code_url", label: "Lien du code source", kind: "text", nullable: true },
      {
        key: "images",
        label: "Captures d'écran",
        kind: "images",
        hint: "La première sert de couverture.",
      },
    ],
  },
  {
    table: "internships",
    tab: "Stages",
    singular: "stage",
    titleKey: "company",
    subtitleKey: "period_fr",
    thumb: (row) => text(row["logo_url"]) ?? text(row["image_url"]),
    fields: [
      { key: "company", label: "Entreprise", kind: "text", required: true },
      ...fr("company_note", "Précision sur l'entreprise"),
      ...fr("role", "Poste"),
      ...fr("description", "Présentation de l'entreprise", "textarea"),
      ...fr("period", "Période"),
      ...fr("duration", "Durée"),
      ...fr("location", "Lieu"),
      ...fr("missions", "Missions, une par ligne", "lines"),
      { key: "stack", label: "Technologies", kind: "tags", hint: "Séparées par des virgules." },
      { key: "website", label: "Site de l'entreprise", kind: "text", nullable: true },
      { key: "logo_url", label: "Logo", kind: "image", nullable: true },
      { key: "image_url", label: "Photo", kind: "image", nullable: true },
    ],
  },
  {
    table: "certifications",
    tab: "Certifications",
    singular: "certification",
    titleKey: "title_fr",
    subtitleKey: "year",
    thumb: (row) => text(row["image_url"]),
    fields: [
      ...fr("title", "Intitulé", "text", true),
      { key: "year", label: "Année", kind: "text" },
      { key: "image_url", label: "Image du certificat", kind: "image", nullable: true },
    ],
  },
];

const splitOn = (value: string, separator: string | RegExp) =>
  value
    .split(separator)
    .map((part) => part.trim())
    .filter(Boolean);

/** Database row -> what the form inputs hold. */
export function toForm(fields: Field[], row: Row | null): FormValues {
  const values: FormValues = {};
  for (const field of fields) {
    const raw = row?.[field.key];
    const list = Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : [];
    if (field.kind === "images") values[field.key] = list;
    else if (field.kind === "lines") values[field.key] = list.join("\n");
    else if (field.kind === "tags") values[field.key] = list.join(", ");
    else if (field.kind === "status")
      values[field.key] = typeof raw === "string" ? raw : (PROJECT_STATUSES[2] ?? "completed");
    else values[field.key] = typeof raw === "string" ? raw : "";
  }
  return values;
}

/** Form inputs -> the columns to save. Returns the label of the first missing required field instead, if any. */
export function toPayload(
  fields: Field[],
  values: FormValues,
): { payload: Record<string, unknown> } | { missing: string } {
  const payload: Record<string, unknown> = {};
  for (const field of fields) {
    const value = values[field.key] ?? "";
    if (Array.isArray(value)) payload[field.key] = value;
    else if (field.kind === "lines") payload[field.key] = splitOn(value, "\n");
    else if (field.kind === "tags") payload[field.key] = splitOn(value, ",");
    else {
      const trimmed = value.trim();
      if (field.required && !trimmed) return { missing: field.label };
      payload[field.key] = field.nullable && !trimmed ? null : trimmed;
    }
  }
  return { payload };
}
