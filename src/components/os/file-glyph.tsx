import {
  File,
  FileAudio,
  FileCode,
  FileImage,
  FileText,
  FileVideo,
  Folder,
  FolderKanban,
} from "lucide-react";
import { useBlobUrl, kindOf, type VNode } from "@/lib/vfs";
import { AppIcon } from "./app-icon";

/** An icon (or a thumbnail, for pictures) that matches the type of a file. */
export function FileGlyph({ node, size = 56 }: { node: VNode; size?: number }) {
  const kind = kindOf(node);
  const thumb = useBlobUrl(kind === "image" ? node : undefined);
  if (kind === "app")
    return <AppIcon id={String(node.meta?.["app"] ?? "about")} size={size * 0.9} />;
  if (kind === "project") return <AppIcon id="projects" size={size * 0.9} />;
  if (kind === "image" && thumb)
    return (
      <img
        src={thumb}
        alt=""
        draggable={false}
        style={{ width: size, height: size * 0.78 }}
        className="rounded-md bg-checker object-cover shadow-md"
      />
    );
  const map = {
    folder: Folder,
    text: FileText,
    markdown: FileText,
    code: FileCode,
    image: FileImage,
    audio: FileAudio,
    video: FileVideo,
    pdf: FileText,
    other: File,
    app: File,
    project: FolderKanban,
  } as const;
  const Icon = map[kind];
  const colors: Record<string, string> = {
    folder: "from-sky-300 to-sky-500 text-white",
    code: "from-teal-300 to-teal-600 text-white",
    image: "from-amber-300 to-pink-500 text-white",
    audio: "from-pink-300 to-rose-600 text-white",
    video: "from-violet-300 to-violet-600 text-white",
    pdf: "from-red-300 to-red-600 text-white",
  };
  return (
    <span
      style={{ width: size * 0.86, height: size * 0.86 }}
      className={`flex items-center justify-center rounded-[22%] bg-gradient-to-b shadow-md ${colors[kind] ?? "from-slate-100 to-slate-300 text-slate-700"}`}
    >
      <Icon style={{ width: size * 0.48, height: size * 0.48 }} strokeWidth={1.6} />
    </span>
  );
}
