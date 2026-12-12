import {
  Award,
  Briefcase,
  FileText,
  FolderOpen,
  GraduationCap,
  Layers,
  Mail,
  Settings,
  Terminal,
  User,
  type LucideIcon,
} from "lucide-react";
import type { AppId, Win } from "@/lib/os";
import { AboutApp } from "./apps/about-app";
import { CertificationsApp } from "./apps/certifications-app";
import { ContactApp } from "./apps/contact-app";
import { CvApp } from "./apps/cv-app";
import { EducationApp } from "./apps/education-app";
import { InternshipsApp } from "./apps/internships-app";
import { ProjectApp } from "./apps/project-app";
import { ProjectsApp } from "./apps/projects-app";
import { SettingsApp } from "./apps/settings-app";
import { SkillsApp } from "./apps/skills-app";
import { TerminalApp } from "./apps/terminal-app";

export type AppMeta = { icon: LucideIcon; tone: string; desktop: boolean; dock: boolean };

/** Icon tile colours use theme tokens only. */
export const APPS: Record<AppId, AppMeta> = {
  about: { icon: User, tone: "bg-primary text-primary-foreground", desktop: true, dock: true },
  projects: {
    icon: FolderOpen,
    tone: "bg-ember text-primary-foreground",
    desktop: true,
    dock: true,
  },
  project: {
    icon: FolderOpen,
    tone: "bg-ember text-primary-foreground",
    desktop: false,
    dock: false,
  },
  education: {
    icon: GraduationCap,
    tone: "bg-violet text-primary-foreground",
    desktop: true,
    dock: true,
  },
  internships: { icon: Briefcase, tone: "bg-chart-4 text-foreground", desktop: true, dock: true },
  skills: { icon: Layers, tone: "bg-foreground text-background", desktop: true, dock: true },
  certifications: { icon: Award, tone: "bg-chart-5 text-foreground", desktop: true, dock: true },
  terminal: { icon: Terminal, tone: "bg-foreground text-primary", desktop: true, dock: true },
  contact: { icon: Mail, tone: "bg-primary text-primary-foreground", desktop: true, dock: true },
  cv: { icon: FileText, tone: "bg-card text-foreground", desktop: true, dock: false },
  settings: { icon: Settings, tone: "bg-secondary text-foreground", desktop: true, dock: true },
};

export const APP_ORDER: AppId[] = [
  "about",
  "projects",
  "education",
  "internships",
  "skills",
  "certifications",
  "terminal",
  "contact",
  "cv",
  "settings",
];

export function renderApp(win: Win) {
  switch (win.app) {
    case "about":
      return <AboutApp />;
    case "projects":
      return <ProjectsApp />;
    case "project":
      return <ProjectApp windowId={win.id} projectId={win.props.projectId ?? ""} />;
    case "education":
      return <EducationApp />;
    case "internships":
      return <InternshipsApp />;
    case "skills":
      return <SkillsApp />;
    case "certifications":
      return <CertificationsApp />;
    case "terminal":
      return <TerminalApp />;
    case "contact":
      return <ContactApp />;
    case "cv":
      return <CvApp />;
    case "settings":
      return <SettingsApp />;
  }
}
