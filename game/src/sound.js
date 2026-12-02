// Tiny WebAudio bleeps, synthesised on the spot — no sound files, no network.
// The game starts muted until the first user gesture, as browsers require.
let context = null;
let muted = false;

function ensure() {
  if (context === null) {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

function blip(freq, seconds, type, gainValue) {
  if (muted) return;
  const ctx = ensure();
  if (ctx === null) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export const sound = {
  /** Call once from the first gesture so later sounds are allowed. */
  unlock() {
    ensure();
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted() {
    return muted;
  },
  select() {
    blip(660, 0.06, 'sine', 0.08);
  },
  good() {
    blip(523, 0.09, 'triangle', 0.12);
    setTimeout(() => blip(784, 0.12, 'triangle', 0.12), 70);
  },
  bad() {
    blip(160, 0.18, 'sawtooth', 0.06);
  },
  over() {
    [392, 330, 262].forEach((f, i) => setTimeout(() => blip(f, 0.16, 'triangle', 0.1), i * 120));
  },
};
