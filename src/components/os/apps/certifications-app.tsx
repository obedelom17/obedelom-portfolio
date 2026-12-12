import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/lib/app-context";
import { usePortfolio } from "@/hooks/use-portfolio";
import { play } from "@/lib/sound";

/** A photo-viewer: thumbnails on the side, the selected certificate large. */
export function CertificationsApp() {
  const { t, tr } = useApp();
  const { certifications } = usePortfolio();
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const cert = certifications[index];
  if (!cert) return null;
  const step = (dir: 1 | -1) => {
    play("whoosh");
    setIndex((i) => (i + dir + certifications.length) % certifications.length);
  };
  return (
    <div className="flex h-full flex-col @2xl:flex-row">
      <ul className="flex shrink-0 gap-2 overflow-auto border-b border-border bg-card/60 p-3 @2xl:w-44 @2xl:flex-col @2xl:border-b-0 @2xl:border-r">
        {certifications.map((c, i) => (
          <li key={c.id} className="shrink-0">
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-label={tr(c.title)}
              aria-pressed={i === index}
              className={`block w-28 overflow-hidden rounded-lg border-2 bg-chip transition-all @2xl:w-full ${i === index ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}
            >
              <img
                src={c.image || undefined}
                alt=""
                loading="lazy"
                className="aspect-[10/7] w-full object-contain"
              />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col p-5">
        <motion.div
          key={cert.id}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="flex min-h-0 flex-1 items-center justify-center rounded-2xl border border-border bg-chip p-2"
        >
          <img
            src={cert.image || undefined}
            alt={tr(cert.title)}
            className="max-h-full max-w-full object-contain"
          />
        </motion.div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4" aria-live="polite">
          <div className="min-w-0">
            <p className="label-mono text-muted-foreground">{cert.year}</p>
            <h2 className="font-accent text-xl font-medium leading-tight tracking-tight">
              {tr(cert.title)}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="label-mono mr-2 text-muted-foreground">
              {String(index + 1).padStart(2, "0")} /{" "}
              {String(certifications.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={t.certifications.prev}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card hover:border-primary hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label={t.certifications.next}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(true)}
              aria-label={t.certifications.zoom}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card hover:border-primary hover:text-primary"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      <Dialog.Root open={zoom} onOpenChange={setZoom}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[70] bg-background/90 backdrop-blur-md data-[state=open]:animate-in data-[state=open]:fade-in" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-[71] flex flex-col items-center justify-center gap-4 p-4 data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          >
            <img
              src={cert.image}
              alt={tr(cert.title)}
              className="max-h-[80vh] w-auto max-w-full rounded-xl bg-chip"
            />
            <Dialog.Title className="font-accent text-xl font-medium tracking-tight">
              {tr(cert.title)}
            </Dialog.Title>
            <Dialog.Close
              aria-label={t.projects.close}
              className="absolute right-5 top-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground"
            >
              <X className="h-5 w-5" />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
