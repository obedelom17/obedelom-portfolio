import { Download, ExternalLink } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { CV_URL } from "@/lib/content";

export function CvApp() {
  const { t } = useApp();
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card/60 px-4 py-3">
        <a
          href={CV_URL}
          target="_blank"
          rel="noreferrer"
          className="label-mono flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 hover:border-primary hover:text-primary"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          {t.os.cv.open}
        </a>
        <a
          href={CV_URL}
          download
          className="label-mono flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-primary-foreground"
        >
          <Download className="h-3.5 w-3.5" />
          {t.os.cv.download}
        </a>
      </div>
      <object
        data={CV_URL}
        type="application/pdf"
        aria-label={t.nav.cv}
        className="min-h-0 w-full flex-1 bg-chip"
      >
        <p className="p-8 text-center text-muted-foreground">{t.os.cv.fallback}</p>
      </object>
    </div>
  );
}
