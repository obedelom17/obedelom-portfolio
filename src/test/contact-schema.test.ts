import { describe, expect, it } from "vitest";
import { contactSchema } from "@/lib/contact.schema";

const valid = {
  name: "Ama Koffi",
  email: "ama@example.com",
  message: "Bonjour, j'ai un projet web.",
  lang: "fr",
};

describe("contact message rule", () => {
  it("accepts a complete message", () => {
    expect(contactSchema.safeParse(valid).success).toBe(true);
  });
  it("rejects an invalid email", () => {
    expect(contactSchema.safeParse({ ...valid, email: "ama@" }).success).toBe(false);
  });
  it("rejects a message under 10 characters", () => {
    expect(contactSchema.safeParse({ ...valid, message: "Salut" }).success).toBe(false);
  });
  it("rejects a filled honeypot field", () => {
    expect(contactSchema.safeParse({ ...valid, website: "http://spam" }).success).toBe(false);
  });
});
