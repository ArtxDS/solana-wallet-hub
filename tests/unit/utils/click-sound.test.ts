import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function createFakeAudio(state: AudioContextState = "running") {
  const node = () => {
    const param = {
      value: 0,
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    };
    const self = {
      frequency: param,
      gain: param,
      start: vi.fn(),
      stop: vi.fn(),
      connect: vi.fn((next: unknown) => next),
    };
    return self;
  };
  const oscillator = node();
  return {
    state,
    currentTime: 0,
    destination: {},
    oscillator,
    resume: vi.fn().mockResolvedValue(undefined),
    suspend: vi.fn().mockResolvedValue(undefined),
    // Each sound is made of two tones, so two starts are one "tum".
    createOscillator: () => oscillator,
    createGain: node,
  };
}

async function load(audio?: ReturnType<typeof createFakeAudio>) {
  vi.resetModules();
  const AudioContextStub = vi.fn(function () {
    return audio;
  });
  if (audio) vi.stubGlobal("AudioContext", AudioContextStub);
  const { playClick } = await import("@/utils/click-sound");
  return { playClick, AudioContextStub };
}

describe("playClick", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reuses one audio context and lets it sleep when idle", async () => {
    const audio = createFakeAudio();
    const { playClick, AudioContextStub } = await load(audio);

    playClick();
    audio.currentTime = 0.2;
    playClick();

    expect(AudioContextStub).toHaveBeenCalledTimes(1);
    expect(audio.oscillator.start).toHaveBeenCalledTimes(4);
    expect(audio.suspend).not.toHaveBeenCalled();

    vi.advanceTimersByTime(5000);
    expect(audio.suspend).toHaveBeenCalledTimes(1);
  });

  it("does not pile up clicks while the audio device wakes up", async () => {
    const audio = createFakeAudio("suspended");
    const { playClick } = await load(audio);

    playClick();
    playClick();
    playClick();

    expect(audio.oscillator.start).toHaveBeenCalledTimes(2);
  });

  it("wakes a suspended context", async () => {
    const audio = createFakeAudio("suspended");
    const { playClick } = await load(audio);

    playClick();

    expect(audio.resume).toHaveBeenCalledTimes(1);
  });

  it("stays silent, without failing, when the browser has no audio support", async () => {
    const { playClick } = await load();

    expect(playClick).not.toThrow();
  });
});
