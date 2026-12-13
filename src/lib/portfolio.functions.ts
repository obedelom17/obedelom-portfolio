import { createServerFn } from "@tanstack/react-start";
import type { CertificationRow, InternshipRow, ProjectRow } from "./db.types";
import { toCertification, toInternship, toProject, type Portfolio } from "./portfolio.types";

export const getPortfolio = createServerFn({ method: "GET" }).handler(
  async (): Promise<Portfolio> => {
    const { readCollection } = await import("./content-store.server");
    const [projects, internships, certifications] = await Promise.all([
      readCollection("projects"),
      readCollection("internships"),
      readCollection("certifications"),
    ]);
    return {
      projects: (projects as ProjectRow[]).map(toProject),
      internships: (internships as InternshipRow[]).map(toInternship),
      certifications: (certifications as CertificationRow[]).map(toCertification),
    };
  },
);
