"use client"

import { useEffect } from "react"
import { deviceTier, forcedFull, perfLevel, setPerfLevel, storedLevel, whenSettled, type Level } from "@/lib/perf"
import { frame } from "@/lib/frame"

/**
 * Filet de sécurité : n'allège le site que si le défilement est RÉELLEMENT saccadé, de façon durable.
 *
 * Correctif : l'ancienne version mesurait pendant le chargement (hydratation, intro, compilation WebGL),
 * concluait à tort que la machine était lente, et coupait fond, halos, traînée et particules après quelques
 * secondes — d'où les éléments qui « disparaissaient » avant que le site devienne fluide.
 *
 * Maintenant :
 *  - aucune mesure avant la fin du chargement et de l'intro ;
 *  - mesures uniquement pendant un vrai défilement de l'utilisateur (les 12 premières images de chaque geste sont ignorées) ;
 *  - seuils tolérants (un écran bridé à 30 images/s ne déclenche rien) et 3 fenêtres consécutives mauvaises requises ;
 *  - niveau mémorisé 12 h seulement ; `?fx=full` force tous les effets.
 */
export function PerfGovernor() {
  useEffect(() => {
    if (forcedFull()) {
      setPerfLevel(0, false)
      return
    }
    const tier = deviceTier()
    const saved = storedLevel()
    const start: Level = saved ?? (tier === "low" ? 1 : 0)
    setPerfLevel(start, false)
    if (perfLevel() >= 2) return

    const SAMPLES = 60
    const SKIP = 12
    const BUDGET_1 = 40 // ms : médiane sous ~25 images/s en plein défilement
    const BUDGET_2 = 60 // ms : médiane sous ~16 images/s
    const NEED_BAD = 3

    let raf = 0
    let last = 0
    let running = false
    let skipped = 0
    let bad = 0
    let armed = false
    let until = 0
    const frames: number[] = []

    const stop = () => {
      running = false
      last = 0
      skipped = 0
      frames.length = 0
    }

    const loop = (now: number) => {
      if (document.hidden || !armed) return stop()
      if (!(frame.scrolling || now < until)) return stop()
      if (last) {
        const d = now - last
        if (skipped < SKIP) skipped++
        else if (d < 250) frames.push(d)
      }
      last = now
      if (frames.length >= SAMPLES) {
        const sorted = [...frames].sort((a, b) => a - b)
        const median = sorted[Math.floor(sorted.length / 2)]
        frames.length = 0
        const level = perfLevel()
        const limit = level === 0 ? BUDGET_1 : BUDGET_2
        if (median > limit) {
          if (++bad >= NEED_BAD) {
            bad = 0
            setPerfLevel((level + 1) as Level)
            if (perfLevel() >= 2) return stop()
          }
        } else bad = 0
      }
      raf = requestAnimationFrame(loop)
    }

    const kick = () => {
      until = performance.now() + 300
      if (running || !armed) return
      running = true
      last = 0
      skipped = 0
      raf = requestAnimationFrame(loop)
    }

    const cancelSettled = whenSettled(() => {
      armed = true
    }, 2500)
    window.addEventListener("scroll", kick, { passive: true })
    return () => {
      cancelSettled()
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", kick)
    }
  }, [])
  return null
}
