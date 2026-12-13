import type { CertificationRow, InternshipRow, ProjectRow } from "./db.types";
import type { L, LL, ProjectStatus } from "./content";

export const PROJECT_STATUSES: ProjectStatus[] = [
  "production",
  "in_progress",
  "completed",
  "academic",
  "security",
];

export type Project = {
  id: string;
  title: string;
  description: L;
  features: LL;
  stack: string[];
  status: ProjectStatus;
  images: string[];
  videos: string[];
  demo: string | null;
  code: string | null;
};

export type Internship = {
  id: string;
  company: string;
  companyNote: L;
  role: L;
  description: L;
  period: L;
  duration: L;
  location: L;
  missions: LL;
  stack: string[];
  website: string | null;
  logo: string | null;
  image: string | null;
};

export type Certification = { id: string; title: L; year: string; image: string };

export type Portfolio = {
  projects: Project[];
  internships: Internship[];
  certifications: Certification[];
};

const isStatus = (value: string): value is ProjectStatus =>
  (PROJECT_STATUSES as string[]).includes(value);

/** English falls back to French so a half-translated record never shows a blank. */
const pair = (fr: string, en: string): L => ({ fr, en: en || fr });
const lists = (fr: string[], en: string[]): LL => ({ fr, en: en.length > 0 ? en : fr });

export function toProject(row: ProjectRow): Project {
  return {
    id: row.id,
    title: row.title,
    description: pair(row.description_fr, row.description_en),
    features: lists(row.features_fr, row.features_en),
    stack: row.stack,
    status: isStatus(row.status) ? row.status : "completed",
    images: row.images,
    videos: row.videos,
    demo: row.demo_url,
    code: row.code_url,
  };
}

export function toInternship(row: InternshipRow): Internship {
  return {
    id: row.id,
    company: row.company,
    companyNote: pair(row.company_note_fr, row.company_note_en),
    role: pair(row.role_fr, row.role_en),
    description: pair(row.description_fr, row.description_en),
    period: pair(row.period_fr, row.period_en),
    duration: pair(row.duration_fr, row.duration_en),
    location: pair(row.location_fr, row.location_en),
    missions: lists(row.missions_fr, row.missions_en),
    stack: row.stack,
    website: row.website,
    logo: row.logo_url,
    image: row.image_url,
  };
}

export function toCertification(row: CertificationRow): Certification {
  return {
    id: row.id,
    title: pair(row.title_fr, row.title_en),
    year: row.year,
    image: row.image_url ?? "",
  };
}
