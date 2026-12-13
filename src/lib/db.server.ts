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

// content, images, videos and video_chunks already exist in the database; the app only adds the contact inbox.
const SCHEMA = `
create table if not exists contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  lang text not null default 'fr',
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
