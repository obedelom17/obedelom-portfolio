export type ProjectRow = {
  id: string;
  position: number;
  title: string;
  description_fr: string;
  description_en: string;
  features_fr: string[];
  features_en: string[];
  stack: string[];
  status: string;
  images: string[];
  videos: string[];
  demo_url: string | null;
  code_url: string | null;
  created_at: string;
};

export type InternshipRow = {
  id: string;
  position: number;
  company: string;
  company_note_fr: string;
  company_note_en: string;
  role_fr: string;
  role_en: string;
  description_fr: string;
  description_en: string;
  period_fr: string;
  period_en: string;
  duration_fr: string;
  duration_en: string;
  location_fr: string;
  location_en: string;
  missions_fr: string[];
  missions_en: string[];
  stack: string[];
  website: string | null;
  logo_url: string | null;
  image_url: string | null;
  created_at: string;
};

export type CertificationRow = {
  id: string;
  position: number;
  title_fr: string;
  title_en: string;
  year: string;
  image_url: string | null;
  created_at: string;
};
