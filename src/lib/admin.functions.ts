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
    const { readCollection } = await import("./content-store.server");
    return (await readCollection(data.table)) as unknown as Record<
      string,
      string | number | string[] | null
    >[];
  });

/** Only the fields the admin form defines may be written. */
function columnsFor(table: (typeof TABLES)[number]): string[] {
  return ENTITIES.find((e) => e.table === table)?.fields.map((f) => f.key) ?? [];
}

export const adminSave = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator(
    z.object({
      table: tableSchema,
      id: z.string().min(1).max(100).nullable(),
      payload: z.record(z.string(), z.unknown()),
    }),
  )
  .handler(async ({ data }) => {
    const { ready } = await import("./db.server");
    const sql = await ready();
    const patch: Record<string, string | string[] | null> = {};
    for (const key of columnsFor(data.table)) {
      if (!(key in data.payload)) continue;
      const value = data.payload[key];
      if (Array.isArray(value))
        patch[key] = value.filter((v): v is string => typeof v === "string");
      else if (typeof value === "string" || value === null) patch[key] = value;
    }
    if (data.id === null) {
      const id = crypto.randomUUID();
      const [max] =
        await sql`select coalesce(max(sort_order) + 1, 1) as next from content where collection = ${data.table}`;
      const order = Number(max?.["next"] ?? 1);
      const doc = { ...patch, id, sort_order: order };
      await sql`insert into content (collection, id, sort_order, data) values (${data.table}, ${id}, ${order}, ${sql.json(doc as never)}::jsonb)`;
    } else {
      // Merge into the stored document so fields the form does not show (such as videos) are kept.
      await sql`update content set data = data || ${sql.json(patch as never)}::jsonb where collection = ${data.table} and id = ${data.id}`;
    }
    return { ok: true as const };
  });

export const adminDelete = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator(z.object({ table: tableSchema, id: z.string().min(1).max(100) }))
  .handler(async ({ data }) => {
    const { ready } = await import("./db.server");
    const sql = await ready();
    await sql`delete from content where collection = ${data.table} and id = ${data.id}`;
    return { ok: true as const };
  });

/** Saves the new order: the ids, first to last. */
export const adminReorder = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator(
    z.object({ table: tableSchema, ids: z.array(z.string().min(1).max(100)).max(500) }),
  )
  .handler(async ({ data }) => {
    const { ready } = await import("./db.server");
    const sql = await ready();
    await sql.begin(async (tx) => {
      for (const [position, id] of data.ids.entries()) {
        const order = position + 1;
        await tx`update content set sort_order = ${order}, data = data || ${tx.json({ sort_order: order })}::jsonb where collection = ${data.table} and id = ${id}`;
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
    const id = crypto.randomUUID();
    const bytes = Buffer.from(await data.file.arrayBuffer());
    await sql`insert into images (id, content_type, data) values (${id}, ${data.file.type}, ${bytes})`;
    return { url: mediaUrl(id) };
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
