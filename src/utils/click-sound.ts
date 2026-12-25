// A low, muffled "tum" made by the browser itself: there is no file to download,
// so it plays together with the click.
const LAYERS = [
  // The thump: a deep tone that falls in pitch, like a soft drum.
  { from: 170, to: 58, volume: 0.18, seconds: 0.26 },
  // The same fall one octave up. Phone and laptop speakers barely play the first.
  { from: 340, to: 116, volume: 0.06, seconds: 0.12 },
];
const ATTACK_S = 0.005;
const FALL_S = 0.07;
const SILENCE = 0.0001;
const IDLE_MS = 5000;

let context: AudioContext | null = null;
let lastPlayedAt = -1;
let idleTimer: ReturnType<typeof setTimeout> | undefined;

export function scheduleClick(audio: BaseAudioContext, at: number): void {
  for (const { from, to, volume, seconds } of LAYERS) {
    const tone = audio.createOscillator();
    tone.frequency.setValueAtTime(from, at);
    tone.frequency.exponentialRampToValueAtTime(to, at + FALL_S);

    const gain = audio.createGain();
    gain.gain.setValueAtTime(SILENCE, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + ATTACK_S);
    gain.gain.exponentialRampToValueAtTime(SILENCE, at + seconds);

    tone.connect(gain).connect(audio.destination);
    tone.start(at);
    tone.stop(at + seconds);
  }
}

// Starting the audio blocks the page for about 100 ms. Call this at a quiet
// moment, so the first click does not pay for it.
export function prepareClick(): void {
  try {
    context ??= new AudioContext();
  } catch {
    // Sound is a bonus: without support for it the click still works.
  }
}

// Must be called from a click or key press: browsers block sound before one.
export function playClick(): void {
  prepareClick();
  const audio = context;
  if (!audio) return;

  try {
    if (audio.state !== "running") audio.resume().catch(() => {});

    // The clock stands still while the audio device wakes up. Clicks made then
    // would pile up and all sound together, late.
    if (audio.currentTime !== lastPlayedAt) {
      lastPlayedAt = audio.currentTime;
      scheduleClick(audio, lastPlayedAt);
    }

    // An idle context keeps the sound card awake and spends battery.
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      audio.suspend().catch(() => {});
    }, IDLE_MS);
  } catch {
    // Same as above.
  }
}
