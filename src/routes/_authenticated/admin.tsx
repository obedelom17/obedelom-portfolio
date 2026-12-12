import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, LogOut } from "lucide-react";
import { ENTITIES } from "@/components/admin/entities";
import { EntityManager } from "@/components/admin/entity-manager";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { listMessages } from "@/lib/portfolio.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Administration — Portfolio de AGBEBAVI Elom Obed" },
      { name: "description", content: "Gestion des projets, stages et certifications du portfolio." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Administration — Portfolio de AGBEBAVI Elom Obed" },
      { property: "og:description", content: "Gestion des projets, stages et certifications du portfolio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

function Messages() {
  const list = useServerFn(listMessages);
  const { data: messages = [], isPending, isError } = useQuery({ queryKey: ["admin", "messages"], queryFn: () => list() });
  if (isPending) return <p className="text-muted-foreground">Chargement…</p>;
  if (isError) return <p className="text-destructive">Les messages n'ont pas pu être chargés. Recharge la page.</p>;
  if (messages.length === 0) return <p className="text-muted-foreground">Aucun message reçu pour l'instant.</p>;
  return (
    <ul className="divide-y divide-border rounded-xl border border-border">
      {messages.map((m) => (
        <li key={m.id} className="p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="min-w-0 font-semibold [overflow-wrap:anywhere]">
              {m.name}{" "}
              <a href={`mailto:${m.email}`} className="font-normal text-primary underline-offset-4 hover:underline">
                {m.email}
              </a>
            </p>
            <time dateTime={m.created_at} className="label-mono text-muted-foreground">
              {new Date(m.created_at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}
            </time>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">{m.message}</p>
        </li>
      ))}
    </ul>
  );
}

function AdminPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const role = useQuery({
    queryKey: ["admin", "role", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (error) throw error;
      return data === true;
    },
  });

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-8 sm:px-8">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border pb-6">
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-black uppercase">Administration</h1>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button asChild variant="ghost">
            <Link to="/">
              Voir le site
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button type="button" variant="outline" onClick={signOut}>
            <LogOut className="h-4 w-4" />
            Déconnexion
          </Button>
        </div>
      </header>

      <main className="py-8">
        {role.isPending && <p className="text-muted-foreground">Vérification de l'accès…</p>}
        {role.isError && <p className="text-destructive">L'accès n'a pas pu être vérifié. Recharge la page.</p>}
        {role.data === false && (
          <div className="max-w-md">
            <h2 className="font-display text-xl font-black uppercase">Accès refusé</h2>
            <p className="mt-3 text-muted-foreground">Ce compte n'est pas autorisé à modifier le portfolio. Déconnecte-toi puis reconnecte-toi avec le compte du propriétaire.</p>
          </div>
        )}
        {role.data === true && (
          <Tabs defaultValue="projects">
            <TabsList className="mb-8 h-auto flex-wrap justify-start">
              {ENTITIES.map((entity) => (
                <TabsTrigger key={entity.table} value={entity.table}>
                  {entity.tab}
                </TabsTrigger>
              ))}
              <TabsTrigger value="messages">Messages</TabsTrigger>
            </TabsList>
            {ENTITIES.map((entity) => (
              <TabsContent key={entity.table} value={entity.table}>
                <EntityManager entity={entity} />
              </TabsContent>
            ))}
            <TabsContent value="messages">
              <Messages />
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}
