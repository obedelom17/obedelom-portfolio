import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Connexion — Administration du portfolio" },
      { name: "description", content: "Connexion à l'espace d'administration du portfolio de AGBEBAVI Elom Obed." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Connexion — Administration du portfolio" },
      { property: "og:description", content: "Connexion à l'espace d'administration du portfolio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const providerButton = "h-11 w-full justify-center gap-2.5 rounded-full px-3 text-sm font-medium";

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  // Already signed in, or just back from the provider: go straight to the admin.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/admin", replace: true });
    });
  }, [navigate]);

  const signIn = async (provider: "google" | "lovable") => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) {
      setBusy(false);
      toast.error("La connexion n'a pas abouti. Réessaie.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/admin", replace: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link to="/" className="label-mono inline-flex items-center gap-2 text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" />
          Retour au portfolio
        </Link>
        <h1 className="mt-8 font-display text-3xl font-black uppercase leading-none">Administration</h1>
        <p className="mt-3 text-muted-foreground">Connecte-toi pour modifier tes projets, stages et certifications.</p>
        <div className="mt-8 flex flex-col gap-3">
          <Button
            type="button"
            disabled={busy}
            onClick={() => signIn("google")}
            className={providerButton}
            // Google's dark theme, as its branding guidelines require.
            style={{ backgroundColor: "#131314", border: "1px solid #8E918F", color: "#E3E3E3" }}
          >
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
            </svg>
            Continuer avec Google
          </Button>
          <Button type="button" variant="outline" disabled={busy} onClick={() => signIn("lovable")} className={providerButton}>
            <LovableMark className="h-[18px] w-[18px]" />
            Continuer avec Lovable
          </Button>
        </div>
        <p className="label-mono mt-8 text-muted-foreground">Accès réservé au propriétaire du site.</p>
      </div>
    </main>
  );
}
