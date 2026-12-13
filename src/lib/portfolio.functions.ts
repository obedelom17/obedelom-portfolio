import { createServerFn } from "@tanstack/react-start";
import type { CertificationRow, InternshipRow, ProjectRow } from "./db.types";
import { toCertification, toInternship, toProject, type Portfolio } from "./portfolio.types";

const iso = (value: unknown) => new Date(String(value)).toISOString();

export const getPortfolio = createServerFn({ method: "GET" }).handler(
  async (): Promise<Portfolio> => {
    const { ready } = await import("./db.server");
    const sql = await ready();
    const [projects, internships, certifications] = await Promise.all([
      sql`select * from projects order by position, created_at`,
      sql`select * from internships order by position, created_at`,
      sql`select * from certifications order by position, created_at`,
    ]);
    const withDate = <T extends { created_at: unknown }>(rows: readonly unknown[]) =>
      rows.map((r) => ({ ...(r as T), created_at: iso((r as T).created_at) }));
    return {
      projects: withDate<ProjectRow>(projects).map((r) => toProject(r as ProjectRow)),
      internships: withDate<InternshipRow>(internships).map((r) =>
        toInternship(r as InternshipRow),
      ),
      certifications: withDate<CertificationRow>(certifications).map((r) =>
        toCertification(r as CertificationRow),
      ),
    };
  },
);
