import { createFileRoute } from "@tanstack/react-router";
import { MEDIA_NAME } from "@/lib/media";

// Serves the images uploaded from /admin. They are public portfolio pictures stored in the `media` table.
export const Route = createFileRoute("/api/public/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const name = params._splat ?? "";
        if (!MEDIA_NAME.test(name)) return new Response("Not found", { status: 404 });
        const { ready } = await import("@/lib/db.server");
        const sql = await ready();
        const [row] = await sql`select content_type, data from media where name = ${name}`;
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
