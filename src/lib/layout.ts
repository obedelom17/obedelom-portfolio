import type { Settings } from "./settings";

export const MENUBAR_H = 36;

/** Space kept free around the windows for the menu bar and the dock. */
export function insets(s: Pick<Settings, "dockPosition" | "dockSize" | "dockAutohide">) {
  const dock = s.dockAutohide ? 8 : s.dockSize + 30;
  return {
    top: MENUBAR_H,
    bottom: s.dockPosition === "bottom" ? dock : 8,
    left: s.dockPosition === "left" ? dock : 0,
    right: s.dockPosition === "right" ? dock : 0,
  };
}
