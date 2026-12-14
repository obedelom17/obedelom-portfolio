let ctx: AudioContext | null = null;

/** A short synthesized tone: alarms, timers and game sounds. */
export function beep(freq = 880, duration = 0.18, volume = 0.2, type: OscillatorType = "sine") {
  if (typeof window === "undefined") return;
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    /* audio blocked until a user gesture */
  }
}

export const ringtone = () =>
  [0, 0.22, 0.44, 0.9, 1.12, 1.34].forEach((d, i) =>
    window.setTimeout(() => beep(i % 3 === 2 ? 1175 : 880, 0.18, 0.25, "triangle"), d * 1000),
  );
