import { createFileRoute } from "@tanstack/react-router";
import { MEDIA_ID } from "@/lib/media";

// Videos are stored in pieces (`video_chunks`); they are joined here and served with Range support so players can seek.
export const Route = createFileRoute("/api/video/$")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const id = params._splat ?? "";
        if (!MEDIA_ID.test(id)) return new Response("Not found", { status: 404 });
        const { ready } = await import("@/lib/db.server");
        const sql = await ready();
        const [video] = await sql`select content_type, complete from videos where id = ${id}`;
        if (!video || video["complete"] === false)
          return new Response("Not found", { status: 404 });
        const chunks = await sql`select data from video_chunks where video_id = ${id} order by idx`;
        const body = Buffer.concat(chunks.map((c) => c["data"] as Buffer));
        const type = String(video["content_type"]);
        const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
        const headers = {
          "content-type": type,
          "accept-ranges": "bytes",
          "cache-control": "public, max-age=86400",
        };
        if (!range)
          return new Response(new Uint8Array(body), {
            headers: { ...headers, "content-length": String(body.length) },
          });
        const start = range[1] ? Number(range[1]) : 0;
        const end = range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
        if (start > end || start >= body.length)
          return new Response(null, {
            status: 416,
            headers: { "content-range": `bytes */${body.length}` },
          });
        return new Response(new Uint8Array(body.subarray(start, end + 1)), {
          status: 206,
          headers: {
            ...headers,
            "content-range": `bytes ${start}-${end}/${body.length}`,
            "content-length": String(end - start + 1),
          },
        });
      },
    },
  },
});
