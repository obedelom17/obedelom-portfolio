import type { Win } from "@/lib/os";
import { AboutApp } from "./apps/about-app";
import { AppStoreApp } from "./apps/appstore-app";
import { BrowserApp } from "./apps/browser-app";
import { CalculatorApp } from "./apps/calculator-app";
import { CalendarApp } from "./apps/calendar-app";
import { CameraApp } from "./apps/camera-app";
import { CertificationsApp } from "./apps/certifications-app";
import { ClockApp } from "./apps/clock-app";
import { CodeApp } from "./apps/code-app";
import { ContactApp } from "./apps/contact-app";
import { CvApp } from "./apps/cv-app";
import { EducationApp } from "./apps/education-app";
import { FilesApp } from "./apps/files-app";
import { G2048App } from "./apps/g2048-app";
import { InternshipsApp } from "./apps/internships-app";
import { MapsApp } from "./apps/maps-app";
import { MediaApp } from "./apps/media-app";
import { MinesweeperApp } from "./apps/minesweeper-app";
import { MusicApp } from "./apps/music-app";
import { NotesApp } from "./apps/notes-app";
import { PaintApp } from "./apps/paint-app";
import { PhotosApp } from "./apps/photos-app";
import { ProjectApp } from "./apps/project-app";
import { ProjectsApp } from "./apps/projects-app";
import { RecorderApp } from "./apps/recorder-app";
import { SettingsApp } from "./apps/settings-app";
import { SkillsApp } from "./apps/skills-app";
import { SnakeApp } from "./apps/snake-app";
import { TaskManagerApp } from "./apps/taskmanager-app";
import { TerminalApp } from "./apps/terminal-app";
import { TetrisApp } from "./apps/tetris-app";
import { TextEditApp } from "./apps/textedit-app";
import { TodoApp } from "./apps/todo-app";
import { WeatherApp } from "./apps/weather-app";

export function renderApp(win: Win) {
  const p = win.props;
  switch (win.app) {
    case "about":
      return <AboutApp />;
    case "projects":
      return <ProjectsApp />;
    case "project":
      return <ProjectApp windowId={win.id} projectId={p.projectId ?? ""} />;
    case "education":
      return <EducationApp />;
    case "internships":
      return <InternshipsApp />;
    case "skills":
      return <SkillsApp />;
    case "certifications":
      return <CertificationsApp />;
    case "contact":
      return <ContactApp />;
    case "cv":
      return <CvApp />;
    case "files":
      return <FilesApp />;
    case "settings":
      return <SettingsApp />;
    case "terminal":
      return <TerminalApp />;
    case "taskmanager":
      return <TaskManagerApp />;
    case "appstore":
      return <AppStoreApp />;
    case "textedit":
      return <TextEditApp />;
    case "code":
      return <CodeApp />;
    case "notes":
      return <NotesApp />;
    case "todo":
      return <TodoApp />;
    case "calendar":
      return <CalendarApp />;
    case "calculator":
      return <CalculatorApp />;
    case "clock":
      return <ClockApp />;
    case "browser":
      return <BrowserApp />;
    case "maps":
      return <MapsApp />;
    case "weather":
      return <WeatherApp />;
    case "music":
      return <MusicApp />;
    case "media":
      return <MediaApp />;
    case "photos":
      return <PhotosApp />;
    case "paint":
      return <PaintApp />;
    case "camera":
      return <CameraApp />;
    case "recorder":
      return <RecorderApp />;
    case "snake":
      return <SnakeApp />;
    case "g2048":
      return <G2048App />;
    case "minesweeper":
      return <MinesweeperApp />;
    case "tetris":
      return <TetrisApp />;
    default:
      return null;
  }
}
