import { createStore } from "./store";

/** The audio engine behind the Music app: a small synthesizer plus a player for audio files. */
export type GenStyle = "lofi" | "ambient" | "pulse";
export const GEN_TRACKS: { id: GenStyle; fr: string; en: string; color: [string, string] }[] = [
  { id: "lofi", fr: "Lo-fi de nuit", en: "Late night lo-fi", color: ["#f472b6", "#6366f1"] },
  { id: "ambient", fr: "Ambiance", en: "Ambient drift", color: ["#34d399", "#0ea5e9"] },
  { id: "pulse", fr: "Pulse", en: "Pulse", color: ["#fbbf24", "#ef4444"] },
];

export type NowPlaying = {
  kind: "gen" | "file" | null;
  id: string;
  title: string;
  playing: boolean;
};
export const nowPlaying = createStore<NowPlaying>(null, {
  kind: null,
  id: "",
  title: "",
  playing: false,
});

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let analyser: AnalyserNode | null = null;
let timer: number | undefined;
let step = 0;
let nextTime = 0;
let audioEl: HTMLAudioElement | null = null;
let fileUrl: string | null = null;
let volume = 0.7;

function ensure() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    master.connect(analyser);
    analyser.connect(ctx.destination);
  }
  void ctx.resume();
  if (master) master.gain.value = volume * 0.8;
  return { ctx, master: master!, analyser: analyser! };
}

export function setVolume(v: number) {
  volume = Math.min(1, Math.max(0, v));
  if (master) master.gain.value = volume * 0.8;
  if (audioEl) audioEl.volume = volume;
}

export const getAnalyser = () => analyser;
export const getAudio = () => audioEl;

const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function tone(
  type: OscillatorType,
  midi: number,
  at: number,
  dur: number,
  gain: number,
  opts: { attack?: number; cutoff?: number } = {},
) {
  const { ctx: c, master: m } = ensure();
  const osc = c.createOscillator();
  const g = c.createGain();
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = opts.cutoff ?? 2200;
  osc.type = type;
  osc.frequency.value = freq(midi);
  const attack = opts.attack ?? 0.02;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(filter).connect(g).connect(m);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

function noise(at: number, dur: number, gain: number, highpass: number) {
  const { ctx: c, master: m } = ensure();
  const buffer = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = highpass;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter).connect(g).connect(m);
  src.start(at);
}

function kick(at: number) {
  const { ctx: c, master: m } = ensure();
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.frequency.setValueAtTime(150, at);
  osc.frequency.exponentialRampToValueAtTime(40, at + 0.14);
  g.gain.setValueAtTime(0.7, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
  osc.connect(g).connect(m);
  osc.start(at);
  osc.stop(at + 0.25);
}

const LOFI = [
  { bass: 45, chord: [57, 60, 64, 67] },
  { bass: 50, chord: [62, 65, 69, 72] },
  { bass: 43, chord: [59, 62, 65, 67] },
  { bass: 48, chord: [60, 64, 67, 71] },
];
const PENTA = [57, 60, 62, 64, 67, 69, 72, 74];
const ROOTS = [48, 44, 51, 46];
const ARP = [0, 7, 12, 7, 15, 12, 7, 3];

function playStep(style: GenStyle, s: number, at: number) {
  if (style === "lofi") {
    const bar = LOFI[Math.floor(s / 8) % 4]!;
    if (s % 8 === 0)
      bar.chord.forEach((n, i) =>
        tone("triangle", n, at + i * 0.012, 3.2, 0.09, { attack: 0.06, cutoff: 1400 }),
      );
    if (s % 8 === 0 || s % 8 === 5) tone("sine", bar.bass, at, 0.9, 0.3);
    if (s % 4 === 0) kick(at);
    if (s % 8 === 4) noise(at, 0.16, 0.18, 1800);
    if (s % 2 === 1) noise(at, 0.04, 0.07, 7000);
    if (s % 8 === 2 || s % 8 === 6)
      tone("sine", bar.chord[((s / 2) % 4) | 0]! + 12, at, 0.5, 0.05, { cutoff: 3000 });
  } else if (style === "ambient") {
    if (s % 16 === 0) [48, 55, 60].forEach((n) => tone("sine", n, at, 9, 0.07, { attack: 2.5 }));
    if (Math.random() < 0.4)
      tone("sine", PENTA[Math.floor(Math.random() * PENTA.length)]!, at, 5, 0.08, { attack: 1.2 });
  } else {
    const root = ROOTS[Math.floor(s / 16) % 4]!;
    tone("sawtooth", root + ARP[s % 8]! + (s % 16 >= 8 ? 12 : 0), at, 0.22, 0.07, {
      cutoff: 900 + (s % 16) * 140,
    });
    if (s % 4 === 0) kick(at);
    if (s % 8 === 4) noise(at, 0.12, 0.14, 2500);
    if (s % 16 === 0) tone("sine", root - 12, at, 1.8, 0.25);
  }
}

const stepLength = (style: GenStyle) =>
  style === "lofi" ? 60 / 72 / 2 : style === "ambient" ? 1 : 60 / 126 / 2;

export function stopAll() {
  window.clearInterval(timer);
  timer = undefined;
  if (audioEl) {
    audioEl.pause();
    audioEl.src = "";
  }
  if (fileUrl) URL.revokeObjectURL(fileUrl);
  fileUrl = null;
  nowPlaying.patch({ playing: false, kind: null, id: "", title: "" });
}

export function playGen(style: GenStyle, title: string) {
  const { ctx: c } = ensure();
  stopAll();
  step = 0;
  nextTime = c.currentTime + 0.1;
  timer = window.setInterval(() => {
    while (nextTime < c.currentTime + 0.35) {
      playStep(style, step, nextTime);
      nextTime += stepLength(style);
      step++;
    }
  }, 90);
  nowPlaying.set({ kind: "gen", id: style, title, playing: true });
}

export async function playFile(id: string, title: string, blob: Blob, onEnd: () => void) {
  const { ctx: c, master: m } = ensure();
  stopAll();
  if (!audioEl) {
    audioEl = new Audio();
    c.createMediaElementSource(audioEl).connect(m);
  }
  fileUrl = URL.createObjectURL(blob);
  audioEl.src = fileUrl;
  audioEl.volume = 1;
  audioEl.onended = onEnd;
  await audioEl.play();
  nowPlaying.set({ kind: "file", id, title, playing: true });
}

export function togglePlay() {
  const np = nowPlaying.get();
  if (np.kind === "file" && audioEl) {
    if (audioEl.paused) void audioEl.play();
    else audioEl.pause();
    nowPlaying.patch({ playing: !audioEl.paused });
  } else if (np.kind === "gen" && ctx) {
    if (ctx.state === "running") void ctx.suspend();
    else void ctx.resume();
    nowPlaying.patch({ playing: ctx.state !== "running" });
  }
}
