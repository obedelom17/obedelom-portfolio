import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

let client: Sql | undefined;
let schema: Promise<void> | undefined;

/** Neon (Postgres) client. The pooled URL does not support prepared statements, hence `prepare: false`. */
export function db(): Sql {
  if (!client) {
    const url = process.env["DATABASE_URL"] ?? process.env["POSTGRES_URL"];
    if (!url) throw new Error("DATABASE_URL is not set");
    client = postgres(url, {
      ssl: "require",
      max: 1,
      idle_timeout: 20,
      connect_timeout: 15,
      prepare: false,
    });
  }
  return client;
}

const SCHEMA = `
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  position integer not null default 0,
  title text not null,
  description_fr text not null default '',
  description_en text not null default '',
  features_fr text[] not null default '{}',
  features_en text[] not null default '{}',
  stack text[] not null default '{}',
  status text not null default 'completed',
  images text[] not null default '{}',
  demo_url text,
  code_url text,
  created_at timestamptz not null default now()
);
create table if not exists internships (
  id uuid primary key default gen_random_uuid(),
  position integer not null default 0,
  company text not null,
  company_note_fr text not null default '',
  company_note_en text not null default '',
  role_fr text not null default '',
  role_en text not null default '',
  description_fr text not null default '',
  description_en text not null default '',
  period_fr text not null default '',
  period_en text not null default '',
  duration_fr text not null default '',
  duration_en text not null default '',
  location_fr text not null default '',
  location_en text not null default '',
  missions_fr text[] not null default '{}',
  missions_en text[] not null default '{}',
  stack text[] not null default '{}',
  website text,
  logo_url text,
  image_url text,
  created_at timestamptz not null default now()
);
create table if not exists certifications (
  id uuid primary key default gen_random_uuid(),
  position integer not null default 0,
  title_fr text not null,
  title_en text not null default '',
  year text not null default '',
  image_url text,
  created_at timestamptz not null default now()
);
create table if not exists contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  lang text not null default 'fr',
  created_at timestamptz not null default now()
);
create table if not exists media (
  name text primary key,
  content_type text not null,
  data bytea not null,
  created_at timestamptz not null default now()
);
`;

/** Creates the tables on first use, once per server instance. Safe to run again. */
export function ready(): Promise<Sql> {
  schema ??= db()
    .unsafe(SCHEMA)
    .then(() => undefined)
    .catch((error: unknown) => {
      schema = undefined;
      throw error;
    });
  return schema.then(() => db());
}
