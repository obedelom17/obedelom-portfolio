import { createServerFn } from "@tanstack/react-start";
import { contactSchema } from "./contact.schema";

export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((d) => contactSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("contact_submissions")
      .insert({ name: data.name, email: data.email, message: data.message, lang: data.lang });
    if (error) {
      console.error("contact_submissions insert failed", error.message);
      return { ok: false as const };
    }
    return { ok: true as const };
  });
