import { useEffect } from "react";
import { play } from "@/lib/sound";

const INTERACTIVE = "a, button, [role='button'], [role='tab'], [role='option']";

/** Gives every link and button a hover and a press sound, once the visitor has turned sound on. */
export function SoundFx() {
  useEffect(() => {
    let last: Element | null = null;
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
      const el = e.target.closest(INTERACTIVE);
      if (el && el !== last) play("hover");
      last = el;
    };
    const down = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest(INTERACTIVE)) play("click");
    };
    document.addEventListener("pointerover", over, { passive: true });
    document.addEventListener("pointerdown", down, { passive: true });
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerdown", down);
    };
  }, []);
  return null;
}
