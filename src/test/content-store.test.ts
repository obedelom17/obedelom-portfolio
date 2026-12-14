import { describe, expect, it } from "vitest";
import { normalize } from "@/lib/content-store.server";

describe("content documents", () => {
  it("reads an older internship that has single period, duration and location strings", () => {
    const row = normalize("internships", "i1", 1, {
      company: "ATC",
      period: "Juin à Août 2026",
      duration: "2 mois",
      location: "Lomé, Togo",
      role_fr: "Stagiaire",
      logo_url: "/api/img/x",
      stack: ["Next.js"],
    });
    expect(row).toMatchObject({
      period_fr: "Juin à Août 2026",
      period_en: "Juin à Août 2026",
      duration_fr: "2 mois",
      location_en: "Lomé, Togo",
      website: null,
      logo_url: "/api/img/x",
    });
  });

  it("reads a project with videos and a missing link", () => {
    const row = normalize("projects", "p1", 9, {
      title: "DoktaNet",
      status: "production",
      videos: ["/api/video/v?poster=%2Fapi%2Fimg%2Fp"],
      demo_url: "https://x.dev",
      code_url: null,
    });
    expect(row).toMatchObject({
      title: "DoktaNet",
      position: 9,
      videos: ["/api/video/v?poster=%2Fapi%2Fimg%2Fp"],
      code_url: null,
      images: [],
    });
  });
});
