import { createServerFn } from "@tanstack/react-start";
import { contactSchema } from "./contact.schema";

export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((d) => contactSchema.parse(d))
  .handler(async ({ data }) => {
    try {
      const { ready } = await import("./db.server");
      const sql = await ready();
      await sql`insert into contact_submissions (name, email, message, lang) values (${data.name}, ${data.email}, ${data.message}, ${data.lang})`;
      return { ok: true as const };
    } catch (error) {
      console.error(
        "contact_submissions insert failed",
        error instanceof Error ? error.message : error,
      );
      return { ok: false as const };
    }
  });
