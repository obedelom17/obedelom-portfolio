import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { portfolioQueryOptions } from "@/lib/portfolio.queries";
import { AppProvider } from "@/lib/app-context";
import { OsProvider } from "@/lib/os";
import { Desktop } from "@/components/os/desktop";

const TITLE = "AGBEBAVI Elom Obed — Ingénieur en informatique à Lomé, Togo";
const DESCRIPTION =
  "Portfolio interactif de AGBEBAVI Elom Obed, ingénieur en informatique formé en Génie Logiciel à l'IAI-Togo : applications web et mobiles, bases de données, réseaux et sécurité.";

// The home route ships no og:image, so hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => {
    return context.queryClient.ensureQueryData(portfolioQueryOptions()).then(() => undefined);
  },
  component: Index,
  errorComponent: LoadError,
  notFoundComponent: () => null,
});

function LoadError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <p className="font-display text-2xl font-black uppercase">Le portfolio ne s'est pas chargé</p>
      <button
        type="button"
        onClick={() => {
          router.invalidate();
          reset();
        }}
        className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground"
      >
        Réessayer
      </button>
    </div>
  );
}

function Index() {
  return (
    <AppProvider>
      <OsProvider>
        <Desktop />
      </OsProvider>
    </AppProvider>
  );
}
