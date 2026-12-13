import { describe, expect, it } from "vitest";
import { ENTITIES, toForm, toPayload } from "@/components/admin/entities";

const fields = ENTITIES.find((e) => e.table === "projects")!.fields;

describe("admin project form", () => {
  it("refuses a project without a title", () => {
    expect(toPayload(fields, toForm(fields, null))).toEqual({ missing: "Titre" });
  });

  it("turns lines and comma lists into arrays and empty links into null", () => {
    const values = {
      ...toForm(fields, null),
      title: " Demo ",
      features_fr: "Un\n\n Deux ",
      stack: "React, , Vite",
      demo_url: "  ",
    };
    const result = toPayload(fields, values);
    expect(result).toMatchObject({
      payload: {
        title: "Demo",
        features_fr: ["Un", "Deux"],
        stack: ["React", "Vite"],
        demo_url: null,
        images: [],
      },
    });
  });
});
