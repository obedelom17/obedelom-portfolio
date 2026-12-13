import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ENTITIES } from "@/components/admin/entities";
import { MAX_IMAGE_BYTES, MEDIA_TYPES, mediaUrl } from "./media";
import { checkPassword, endSession, isAdmin, startSession } from "./session.server";

const TABLES = ["projects", "internships", "certifications"] as const;
const tableSchema = z.enum(TABLES);

const requireAdmin = createMiddleware({ type: "function" }).server(async ({ next }) => {
  if (!isAdmin()) throw new Error("Forbidden");
  return next();
});

export const adminSession = createServerFn({ method: "GET" }).handler(async () => ({
  admin: isAdmin(),
}));

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().min(1).max(200) }))
  .handler(async ({ data }) => {
    if (!checkPassword(data.password)) {
      // A short delay slows down guessing.
      await new Promise((resolve) => setTimeout(resolve, 600));
      return { ok: false as const };
    }
    startSession();
    return { ok: true as const };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  endSession();
  return { ok: true as const };
});

export const adminList = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .inputValidator(z.object({ table: tableSchema }))
  .handler(async ({ data }) => {
    const { ready } = await import("./db.server");
    const sql = await ready();
    const rows = await sql`select * from ${sql(data.table)} order by position, created_at`;
    return rows.map((row) => ({
      ...row,
      created_at: new Date(String(row["created_at"])).toISOString(),
    })) as unknown as Record<string, string | number | string[] | null>[];
  });

/** Only the columns the admin form defines may be written. */
function columnsFor(table: (typeof TABLES)[number]): string[] {
  return ENTITIES.find((e) => e.table === table)?.fields.map((f) => f.key) ?? [];
}

export const adminSave = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator(
    z.object({
      table: tableSchema,
      id: z.string().uuid().nullable(),
      payload: z.record(z.string(), z.unknown()),
    }),
  )
  .handler(async ({ data }) => {
    const { ready } = await import("./db.server");
    const sql = await ready();
    const allowed = columnsFor(data.table);
    const row: Record<string, unknown> = {};
    for (const key of allowed) {
      if (!(key in data.payload)) continue;
      const value = data.payload[key];
      if (Array.isArray(value))
        row[key] = (sql as unknown as { array: (v: string[], oid: number) => unknown }).array(
          value.filter((v): v is string => typeof v === "string"),
          1009,
        );
      else if (typeof value === "string" || value === null) row[key] = value;
    }
    if (data.id === null) {
      const [max] =
        await sql`select coalesce(max(position) + 1, 0) as next from ${sql(data.table)}`;
      row["position"] = Number(max?.["next"] ?? 0);
      await sql`insert into ${sql(data.table)} ${sql(row as never, ...Object.keys(row))}`;
    } else if (Object.keys(row).length > 0) {
      await sql`update ${sql(data.table)} set ${sql(row as never, ...Object.keys(row))} where id = ${data.id}`;
    }
    return { ok: true as const };
  });

export const adminDelete = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator(z.object({ table: tableSchema, id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { ready } = await import("./db.server");
    const sql = await ready();
    await sql`delete from ${sql(data.table)} where id = ${data.id}`;
    return { ok: true as const };
  });

/** Saves the new order: the ids, first to last. */
export const adminReorder = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator(z.object({ table: tableSchema, ids: z.array(z.string().uuid()).max(500) }))
  .handler(async ({ data }) => {
    const { ready } = await import("./db.server");
    const sql = await ready();
    await sql.begin(async (tx) => {
      for (const [position, id] of data.ids.entries()) {
        await tx`update ${tx(data.table)} set position = ${position} where id = ${id}`;
      }
    });
    return { ok: true as const };
  });

/** Stores one image in the database and returns the URL the site serves it from. */
export const uploadImage = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d) => {
    if (!(d instanceof FormData)) throw new Error("Expected a file");
    const file = d.get("file");
    if (!(file instanceof File)) throw new Error("Expected a file");
    const ext = MEDIA_TYPES[file.type];
    if (!ext) throw new Error("Unsupported image type");
    if (file.size === 0 || file.size > MAX_IMAGE_BYTES) throw new Error("Image too large");
    return { file, ext };
  })
  .handler(async ({ data }) => {
    const { ready } = await import("./db.server");
    const sql = await ready();
    const name = `${crypto.randomUUID()}.${data.ext}`;
    const bytes = Buffer.from(await data.file.arrayBuffer());
    await sql`insert into media (name, content_type, data) values (${name}, ${data.file.type}, ${bytes})`;
    return { url: mediaUrl(name) };
  });

export const listMessages = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { ready } = await import("./db.server");
    const sql = await ready();
    const rows =
      await sql`select id, name, email, message, created_at from contact_submissions order by created_at desc limit 200`;
    return rows.map((r) => ({
      id: String(r["id"]),
      name: String(r["name"]),
      email: String(r["email"]),
      message: String(r["message"]),
      created_at: new Date(String(r["created_at"])).toISOString(),
    }));
  });
