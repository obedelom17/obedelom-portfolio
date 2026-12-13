import { createFileRoute } from "@tanstack/react-router";
import { MEDIA_ID } from "@/lib/media";

// Pictures stored in the `images` table: project screenshots, logos and uploads from /admin.
export const Route = createFileRoute("/api/img/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const id = params._splat ?? "";
        if (!MEDIA_ID.test(id)) return new Response("Not found", { status: 404 });
        const { ready } = await import("@/lib/db.server");
        const sql = await ready();
        const [row] = await sql`select content_type, data from images where id = ${id}`;
        if (!row) return new Response("Not found", { status: 404 });
        return new Response(new Uint8Array(row["data"] as Buffer), {
          headers: {
            "content-type": String(row["content_type"]),
            "cache-control": "public, max-age=31536000, immutable",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
