import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MEDIA_TYPES, MAX_IMAGE_BYTES, mediaUrl } from "./media";
import { toCertification, toInternship, toProject, type Portfolio } from "./portfolio.types";
import { assertAdmin } from "./admin.server";
import { createPublicClient } from "./supabase-public.server";

export const getPortfolio = createServerFn({ method: "GET" }).handler(async (): Promise<Portfolio> => {
  const db = createPublicClient();
  const [projects, internships, certifications] = await Promise.all([
    db.from("projects").select("*").order("position").order("created_at"),
    db.from("internships").select("*").order("position").order("created_at"),
    db.from("certifications").select("*").order("position").order("created_at"),
  ]);
  const error = projects.error ?? internships.error ?? certifications.error;
  if (error) {
    console.error("portfolio read failed", error.message);
    throw new Error("Portfolio content is unavailable");
  }
  return {
    projects: (projects.data ?? []).map(toProject),
    internships: (internships.data ?? []).map(toInternship),
    certifications: (certifications.data ?? []).map(toCertification),
  };
});

/** Admin only: stores one image and returns the URL the site serves it from. */
export const uploadImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => {
    if (!(d instanceof FormData)) throw new Error("Expected a file");
    const file = d.get("file");
    if (!(file instanceof File)) throw new Error("Expected a file");
    const ext = MEDIA_TYPES[file.type];
    if (!ext) throw new Error("Unsupported image type");
    if (file.size === 0 || file.size > MAX_IMAGE_BYTES) throw new Error("Image too large");
    return { file, ext };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const name = `${crypto.randomUUID()}.${data.ext}`;
    const { error } = await supabaseAdmin.storage
      .from("portfolio")
      .upload(name, await data.file.arrayBuffer(), { contentType: data.file.type });
    if (error) {
      console.error("image upload failed", error.message);
      throw new Error("Upload failed");
    }
    return { url: mediaUrl(name) };
  });

/** Admin only: the messages visitors sent through the contact form, newest first. */
export const listMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("contact_submissions")
      .select("id, name, email, message, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) {
      console.error("messages read failed", error.message);
      throw new Error("Messages are unavailable");
    }
    return data;
  });
