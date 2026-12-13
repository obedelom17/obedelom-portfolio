import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminLogin, adminSession } from "@/lib/admin.functions";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Connexion — Administration du portfolio" },
      {
        name: "description",
        content: "Connexion à l'espace d'administration du portfolio de AGBEBAVI Elom Obed.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Connexion — Administration du portfolio" },
      {
        property: "og:description",
        content: "Connexion à l'espace d'administration du portfolio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const login = useServerFn(adminLogin);
  const session = useServerFn(adminSession);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in: go straight to the admin.
  useEffect(() => {
    session().then(({ admin }) => {
      if (admin) navigate({ to: "/admin", replace: true });
    });
  }, [session, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await login({ data: { password } });
      if (result.ok) {
        navigate({ to: "/admin", replace: true });
        return;
      }
      toast.error("Mot de passe incorrect.");
    } catch {
      toast.error("La connexion n'a pas abouti. Réessaie.");
    }
    setBusy(false);
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link
          to="/"
          className="label-mono inline-flex items-center gap-2 text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour au portfolio
        </Link>
        <h1 className="mt-8 font-display text-3xl font-black uppercase leading-none">
          Administration
        </h1>
        <p className="mt-3 text-muted-foreground">
          Entre le mot de passe pour modifier tes projets, stages et certifications.
        </p>
        <form onSubmit={submit} className="mt-8 flex flex-col gap-3">
          <Input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mot de passe"
            aria-label="Mot de passe"
            className="h-11 rounded-full px-5"
          />
          <Button type="submit" disabled={busy} className="h-11 w-full rounded-full">
            {busy ? "Connexion…" : "Se connecter"}
          </Button>
        </form>
      </div>
    </main>
  );
}
