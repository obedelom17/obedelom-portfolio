"use client"

import { useEffect } from "react"
import { frame, onScroll } from "@/lib/frame"
import { perfLevel } from "@/lib/perf"

/**
 * Effet de vitesse : plus on défile vite, plus les titres se dédoublent en rouge/cyan (aberration chromatique).
 * `--vel` (de -1 à 1) est écrit directement sur les titres concernés (une dizaine de nœuds) et non sur <html> :
 * écrire une variable CSS à la racine invalide le style de TOUTE la page à chaque image.
 * La classe `vel-on` n'existe que pendant un défilement rapide. Coupé aux niveaux d'économie et avec « réduire les animations ».
 */
export function VelocityFx() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const root = document.documentElement
    let titles: HTMLElement[] = []
    let last = 0
    let on = false
    const set = (v: string) => {
      for (const h of titles) h.style.setProperty("--vel", v)
    }
    const clear = () => {
      for (const h of titles) h.style.removeProperty("--vel")
      titles = []
    }
    const off = onScroll({
      write: () => {
        const v = perfLevel() >= 1 ? 0 : Math.max(-1, Math.min(1, frame.velocity / 2600))
        const q = Math.round(v * 40) / 40
        if (q === last) return
        last = q
        const active = Math.abs(q) > 0.08
        if (active !== on) {
          on = active
          root.classList.toggle("vel-on", active)
          if (active) titles = Array.from(document.querySelectorAll<HTMLElement>("h2.font-serif"))
        }
        if (active) set(String(q))
        else if (titles.length) clear()
      },
    })
    return () => {
      off()
      root.classList.remove("vel-on")
      clear()
    }
  }, [])
  return null
}
