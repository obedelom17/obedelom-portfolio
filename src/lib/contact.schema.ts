import { z } from "zod";

// One rule for what a contact message must contain; shared by the form and the server.
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(200),
  message: z.string().trim().min(10).max(4000),
  lang: z.enum(["fr", "en"]),
  // Honeypot: real visitors never fill this hidden field.
  website: z.string().max(0).optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;
