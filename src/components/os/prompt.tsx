import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useT } from "@/lib/i18n-os";

type Ask = (title: string, initial?: string) => Promise<string | null>;
type Confirm = (title: string, description?: string) => Promise<boolean>;
const PromptContext = createContext<{ ask: Ask; confirm: Confirm } | null>(null);

type State = { mode: "ask" | "confirm"; title: string; description: string; value: string } | null;

/** Small in-OS replacements for window.prompt and window.confirm. */
export function PromptProvider({ children }: { children: ReactNode }) {
  const t = useT();
  const [state, setState] = useState<State>(null);
  const resolver = useRef<((v: string | boolean | null) => void) | null>(null);

  const settle = (value: string | boolean | null) => {
    resolver.current?.(value);
    resolver.current = null;
    setState(null);
  };
  const ask = useCallback<Ask>(
    (title, initial = "") =>
      new Promise((resolve) => {
        resolver.current = resolve as (v: string | boolean | null) => void;
        setState({ mode: "ask", title, description: "", value: initial });
      }),
    [],
  );
  const confirm = useCallback<Confirm>(
    (title, description = "") =>
      new Promise((resolve) => {
        resolver.current = resolve as (v: string | boolean | null) => void;
        setState({ mode: "confirm", title, description, value: "" });
      }),
    [],
  );

  return (
    <PromptContext.Provider value={{ ask, confirm }}>
      {children}
      <Dialog
        open={state !== null}
        onOpenChange={(open) => !open && settle(state?.mode === "confirm" ? false : null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{state?.title}</DialogTitle>
            <DialogDescription className={state?.description ? "" : "sr-only"}>
              {state?.description || state?.title}
            </DialogDescription>
          </DialogHeader>
          {state?.mode === "ask" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                settle(state.value.trim() || null);
              }}
            >
              <input
                autoFocus
                value={state.value}
                onChange={(e) => setState({ ...state, value: e.target.value })}
                onFocus={(e) => e.currentTarget.select()}
                aria-label={state.title}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 outline-hidden focus:border-primary"
              />
            </form>
          )}
          <DialogFooter className="gap-2">
            <button
              type="button"
              onClick={() => settle(state?.mode === "confirm" ? false : null)}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
            >
              {t("Annuler", "Cancel")}
            </button>
            <button
              type="button"
              onClick={() =>
                settle(state?.mode === "confirm" ? true : (state?.value.trim() ?? null) || null)
              }
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              OK
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PromptContext.Provider>
  );
}

export function usePrompt() {
  const ctx = useContext(PromptContext);
  if (!ctx) throw new Error("usePrompt must be used inside PromptProvider");
  return ctx;
}
