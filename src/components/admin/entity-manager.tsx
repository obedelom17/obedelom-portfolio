import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { MAX_IMAGE_BYTES, MEDIA_TYPES } from "@/lib/media";
import {
  adminDelete,
  adminList,
  adminReorder,
  adminSave,
  uploadImage,
} from "@/lib/admin.functions";
import { PROJECT_STATUSES } from "@/lib/portfolio.types";
import {
  STATUS_LABELS,
  toForm,
  toPayload,
  type Entity,
  type Field,
  type FormValues,
  type Row,
} from "./entities";

function useUpload() {
  const upload = useServerFn(uploadImage);
  return async (file: File): Promise<string | null> => {
    if (!MEDIA_TYPES[file.type]) {
      toast.error("Format non accepté. Utilise une image WebP, PNG, JPG, AVIF ou GIF.");
      return null;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image trop lourde (8 Mo maximum).");
      return null;
    }
    const body = new FormData();
    body.append("file", file);
    try {
      return (await upload({ data: body })).url;
    } catch {
      toast.error("L'image n'a pas pu être envoyée.");
      return null;
    }
  };
}

function ImagesField({
  value,
  multiple,
  label,
  onChange,
}: {
  value: string[];
  multiple: boolean;
  label: string;
  onChange: (next: string[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUpload();
  const [busy, setBusy] = useState(false);

  const add = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    const urls: string[] = [];
    for (const file of Array.from(files)) {
      const url = await upload(file);
      if (url) urls.push(url);
    }
    setBusy(false);
    if (urls.length > 0) onChange(multiple ? [...value, ...urls] : urls.slice(0, 1));
    if (input.current) input.current.value = "";
  };

  return (
    <div>
      <ul className="grid grid-cols-3 gap-3">
        {value.map((url, i) => (
          <li
            key={url}
            className="relative overflow-hidden rounded-lg border border-border bg-card"
          >
            <img src={url} alt={`${label} ${i + 1}`} className="aspect-video w-full object-cover" />
            <div className="flex items-center justify-between gap-1 p-1">
              {multiple && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={i === 0}
                  aria-label={`Avancer l'image ${i + 1}`}
                  onClick={() =>
                    onChange(
                      value.map((u, j) => (j === i - 1 ? url : j === i ? (value[i - 1] ?? u) : u)),
                    )
                  }
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="ml-auto"
                aria-label={`Retirer l'image ${i + 1}`}
                onClick={() => onChange(value.filter((_, j) => j !== i))}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <input
        ref={input}
        type="file"
        accept={Object.keys(MEDIA_TYPES).join(",")}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-label={label}
        onChange={(e) => add(e.target.files)}
      />
      <Button
        type="button"
        variant="outline"
        className="mt-3"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        {multiple
          ? "Ajouter des images"
          : value.length > 0
            ? "Remplacer l'image"
            : "Choisir une image"}
      </Button>
    </div>
  );
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: Field;
  value: string | string[];
  onChange: (next: string | string[]) => void;
}) {
  const id = useId();
  const textValue = typeof value === "string" ? value : "";
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        {field.label}
        {field.required && <span className="text-primary"> *</span>}
      </Label>
      {field.kind === "text" || field.kind === "tags" ? (
        <Input id={id} value={textValue} onChange={(e) => onChange(e.target.value)} />
      ) : field.kind === "textarea" || field.kind === "lines" ? (
        <Textarea
          id={id}
          rows={field.kind === "lines" ? 6 : 4}
          value={textValue}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : field.kind === "status" ? (
        <Select value={textValue} onValueChange={onChange}>
          <SelectTrigger id={id}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PROJECT_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {STATUS_LABELS[status] ?? status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : field.kind === "images" ? (
        <ImagesField
          label={field.label}
          multiple
          value={Array.isArray(value) ? value : []}
          onChange={onChange}
        />
      ) : (
        <ImagesField
          label={field.label}
          multiple={false}
          value={textValue ? [textValue] : []}
          onChange={(next) => onChange(next[0] ?? "")}
        />
      )}
      {field.hint && <p className="text-sm text-muted-foreground">{field.hint}</p>}
    </div>
  );
}

export function EntityManager({ entity }: { entity: Entity }) {
  const queryClient = useQueryClient();
  const key = ["admin", entity.table];
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [values, setValues] = useState<FormValues>({});
  const [removing, setRemoving] = useState<Row | null>(null);
  const list = useServerFn(adminList);
  const saveRow = useServerFn(adminSave);
  const deleteRow = useServerFn(adminDelete);
  const reorder = useServerFn(adminReorder);

  const {
    data: rows = [],
    isPending,
    isError,
  } = useQuery({
    queryKey: key,
    queryFn: async (): Promise<Row[]> => (await list({ data: { table: entity.table } })) as Row[],
  });

  // The public page reads the same tables through its own cached query.
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: key }),
      queryClient.invalidateQueries({ queryKey: ["portfolio"] }),
    ]);

  const save = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      await saveRow({
        data: {
          table: entity.table,
          id: editing === "new" || editing === null ? null : editing.id,
          payload,
        },
      });
    },
    onSuccess: async () => {
      await refresh();
      setEditing(null);
      toast.success("Enregistré. Le portfolio est à jour.");
    },
    onError: () => toast.error("L'enregistrement a échoué."),
  });

  const remove = useMutation({
    mutationFn: async (row: Row) => {
      await deleteRow({ data: { table: entity.table, id: row.id } });
    },
    onSuccess: async () => {
      await refresh();
      setRemoving(null);
      toast.success("Supprimé.");
    },
    onError: () => toast.error("La suppression a échoué."),
  });

  const move = useMutation({
    mutationFn: async ({ index, dir }: { index: number; dir: 1 | -1 }) => {
      const next = [...rows];
      const [row] = next.splice(index, 1);
      if (!row) return;
      next.splice(index + dir, 0, row);
      await reorder({ data: { table: entity.table, ids: next.map((item) => item.id) } });
    },
    onSuccess: refresh,
    onError: () => toast.error("Le déplacement a échoué."),
  });

  const open = (row: Row | "new") => {
    setValues(toForm(entity.fields, row === "new" ? null : row));
    setEditing(row);
  };

  const submit = () => {
    const result = toPayload(entity.fields, values);
    if ("missing" in result) {
      toast.error(`Champ obligatoire : ${result.missing}`);
      return;
    }
    save.mutate(result.payload);
  };

  return (
    <section>
      <div className="mb-6 flex items-center justify-between gap-4">
        <p className="label-mono text-muted-foreground">
          {rows.length} {entity.singular}
          {rows.length > 1 ? "s" : ""}
        </p>
        <Button type="button" onClick={() => open("new")}>
          <Plus className="h-4 w-4" />
          Ajouter
        </Button>
      </div>

      {isPending && <p className="text-muted-foreground">Chargement…</p>}
      {isError && (
        <p className="text-destructive">Le contenu n'a pas pu être chargé. Recharge la page.</p>
      )}
      {!isPending && !isError && rows.length === 0 && (
        <p className="text-muted-foreground">
          Rien pour l'instant. Ajoute ton premier {entity.singular}.
        </p>
      )}

      <ul className="divide-y divide-border rounded-xl border border-border">
        {rows.map((row, index) => {
          const title = String(row[entity.titleKey] ?? "");
          const subtitle = String(row[entity.subtitleKey] ?? "");
          const thumb = entity.thumb(row);
          return (
            <li
              key={row.id}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
            >
              <span className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-card">
                {thumb && (
                  <img src={thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{title}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {STATUS_LABELS[subtitle] ?? subtitle}
                </p>
              </div>
              <div className="col-span-2 flex items-center justify-end gap-1 sm:col-span-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={index === 0 || move.isPending}
                  aria-label={`Monter ${title}`}
                  onClick={() => move.mutate({ index, dir: -1 })}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={index === rows.length - 1 || move.isPending}
                  aria-label={`Descendre ${title}`}
                  onClick={() => move.mutate({ index, dir: 1 })}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Modifier ${title}`}
                  onClick={() => open(row)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Supprimer ${title}`}
                  onClick={() => setRemoving(row)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <Sheet open={editing !== null} onOpenChange={(isOpen) => !isOpen && setEditing(null)}>
        <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl">
          <SheetHeader className="border-b border-border p-6">
            <SheetTitle>
              {editing === "new" ? `Nouveau ${entity.singular}` : `Modifier le ${entity.singular}`}
            </SheetTitle>
            <SheetDescription>
              Les changements apparaissent sur le portfolio dès l'enregistrement.
            </SheetDescription>
          </SheetHeader>
          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="grid flex-1 gap-6 overflow-y-auto p-6" data-lenis-prevent>
              {entity.fields.map((field) => (
                <FieldInput
                  key={field.key}
                  field={field}
                  value={values[field.key] ?? ""}
                  onChange={(next) => setValues((v) => ({ ...v, [field.key]: next }))}
                />
              ))}
            </div>
            <SheetFooter className="border-t border-border p-6">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Enregistrer
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <AlertDialog open={removing !== null} onOpenChange={(isOpen) => !isOpen && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Supprimer « {String(removing?.[entity.titleKey] ?? "")} » ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Ce {entity.singular} disparaîtra du portfolio. Cette action est définitive.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (removing) remove.mutate(removing);
              }}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
