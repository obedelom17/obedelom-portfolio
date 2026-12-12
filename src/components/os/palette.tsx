import { Copy, Download, Github, Languages, MessageCircle, Volume2 } from "lucide-react";
import { toast } from "sonner";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useApp } from "@/lib/app-context";
import { CV_URL, EMAIL, GITHUB_URL, WHATSAPP_URL } from "@/lib/content";
import { useOs } from "@/lib/os";
import { usePortfolio } from "@/hooks/use-portfolio";
import { APPS, APP_ORDER } from "./registry";

export function Palette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, toggleLang, toggleSound } = useApp();
  const os = useOs();
  const { projects } = usePortfolio();
  const run = (action: () => void) => {
    onOpenChange(false);
    window.setTimeout(action, 80);
  };
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <DialogTitle className="sr-only">{t.nav.search}</DialogTitle>
      <DialogDescription className="sr-only">{t.cmd.placeholder}</DialogDescription>
      <CommandInput placeholder={t.cmd.placeholder} />
      <CommandList>
        <CommandEmpty>{t.cmd.empty}</CommandEmpty>
        <CommandGroup heading={t.os.palette.apps}>
          {APP_ORDER.map((id) => {
            const Icon = APPS[id].icon;
            return (
              <CommandItem
                key={id}
                value={`app ${t.os.apps[id] ?? id}`}
                onSelect={() => run(() => os.open(id))}
              >
                <Icon />
                {t.os.apps[id] ?? id}
              </CommandItem>
            );
          })}
        </CommandGroup>
        <CommandGroup heading={t.os.palette.projects}>
          {projects.map((p) => (
            <CommandItem
              key={p.id}
              value={`projet ${p.title} ${p.stack.join(" ")}`}
              onSelect={() => run(() => os.open("project", { projectId: p.id }))}
            >
              {(() => {
                const Icon = APPS.project.icon;
                return <Icon />;
              })()}
              {p.title}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t.cmd.groupActions}>
          <CommandItem onSelect={() => run(toggleLang)}>
            <Languages />
            {t.cmd.language}
          </CommandItem>
          <CommandItem onSelect={() => run(toggleSound)}>
            <Volume2 />
            {t.cmd.sound}
          </CommandItem>
          <CommandItem
            onSelect={() =>
              run(
                () =>
                  void navigator.clipboard
                    .writeText(EMAIL)
                    .then(() => toast(t.contact.emailCopied)),
              )
            }
          >
            <Copy />
            {t.cmd.copyEmail}
          </CommandItem>
          <CommandItem onSelect={() => run(() => window.open(CV_URL, "_blank", "noopener"))}>
            <Download />
            {t.cmd.cv}
          </CommandItem>
          <CommandItem onSelect={() => run(() => window.open(GITHUB_URL, "_blank", "noopener"))}>
            <Github />
            {t.cmd.github}
          </CommandItem>
          <CommandItem onSelect={() => run(() => window.open(WHATSAPP_URL, "_blank", "noopener"))}>
            <MessageCircle />
            {t.cmd.whatsapp}
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
