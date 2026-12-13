// Background music and UI sound effects. Everything stays silent until the visitor turns sound on:
// browsers refuse audio before a gesture, and nobody should be surprised by music.
import { asset } from "./portfolio-assets";

const MUSIC_VOLUME = 0.22;

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let music: HTMLAudioElement | null = null;
let fadeTimer: ReturnType<typeof setInterval> | undefined;
let enabled = false;
let lastHover = 0;

function fadeMusic(target: number, done?: () => void) {
  const el = music;
  if (!el) return;
  clearInterval(fadeTimer);
  fadeTimer = setInterval(() => {
    const next = el.volume + Math.sign(target - el.volume) * 0.02;
    if (Math.abs(target - el.volume) <= 0.02) {
      el.volume = target;
      clearInterval(fadeTimer);
      done?.();
    } else el.volume = Math.min(1, Math.max(0, next));
  }, 60);
}

function startMusic() {
  if (!music) {
    music = new Audio(asset("portfolio_ambient.mp3"));
    music.loop = true;
    music.preload = "auto";
    music.volume = 0;
    // No music from a tab nobody is looking at.
    document.addEventListener("visibilitychange", () => {
      if (!music || !enabled) return;
      if (document.hidden) music.pause();
      else void music.play().catch(() => undefined);
    });
  }
  void music.play().catch(() => undefined);
  fadeMusic(MUSIC_VOLUME);
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (typeof window === "undefined") return;
  if (!on) {
    fadeMusic(0, () => music?.pause());
    return;
  }
  if (!ctx) {
    try {
      ctx = new AudioContext();
    } catch {
      ctx = null;
    }
  }
  void ctx?.resume();
  startMusic();
}

function tone(
  freq: number,
  dur: number,
  vol: number,
  type: OscillatorType = "sine",
  endFreq?: number,
  delay = 0,
) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

/** Filtered noise swept between two frequencies: the "air" in whooshes. */
function sweep(from: number, to: number, dur: number, vol: number) {
  if (!ctx) return;
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  src.buffer = noise;
  filter.type = "bandpass";
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(from, now);
  filter.frequency.exponentialRampToValueAtTime(to, now + dur);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(vol, now + dur * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(now);
  src.stop(now + dur);
}

const effects = {
  hover: () => tone(1500, 0.035, 0.012),
  click: () => tone(340, 0.06, 0.05, "triangle", 170),
  tick: () => tone(880, 0.045, 0.035),
  pop: () => tone(420, 0.11, 0.07, "sine", 880),
  open: () => {
    tone(330, 0.16, 0.05, "sine", 660);
    sweep(400, 2400, 0.22, 0.03);
  },
  close: () => tone(660, 0.14, 0.045, "sine", 300),
  whoosh: () => sweep(300, 3600, 0.38, 0.09),
  success: () =>
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(f, 0.32, 0.06, "sine", undefined, i * 0.075),
    ),
  error: () => {
    tone(196, 0.16, 0.05, "square");
    tone(147, 0.22, 0.05, "square", undefined, 0.13);
  },
} as const;

export type SoundKind = keyof typeof effects;

export function play(kind: SoundKind) {
  if (!enabled || !ctx) return;
  if (kind === "hover") {
    const now = performance.now();
    if (now - lastHover < 70) return;
    lastHover = now;
  }
  effects[kind]();
}
