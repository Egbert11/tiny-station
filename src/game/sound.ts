let audioCtx: AudioContext | null = null;
let radioIntervalId: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  delay = 0,
  type: OscillatorType = 'sine',
  gainLevel = 0.14,
  slideToFreq?: number,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideToFreq) {
    osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
  }
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playBusHorn(): void {
  playTone(311.13, 0.14, 0, 'sawtooth', 0.09);
  playTone(392.0, 0.24, 0.14, 'sawtooth', 0.09);
}

export function playDoorChime(): void {
  playTone(659.25, 0.16, 0, 'sine', 0.14);
  playTone(523.25, 0.26, 0.15, 'sine', 0.14);
}

export function playBoardingHappy(): void {
  playTone(523.25, 0.1, 0, 'sine', 0.14);
  playTone(659.25, 0.1, 0.08, 'sine', 0.14);
  playTone(783.99, 0.18, 0.16, 'sine', 0.15);
}

export function playDropoffFanfare(): void {
  playTone(523.25, 0.12, 0, 'triangle', 0.14);
  playTone(659.25, 0.12, 0.09, 'triangle', 0.14);
  playTone(783.99, 0.12, 0.18, 'triangle', 0.14);
  playTone(1046.5, 0.28, 0.27, 'sine', 0.16);
}

export function playFuelGlug(): void {
  playTone(250 + Math.random() * 80, 0.11, 0, 'sine', 0.12, 430);
}

export function playBubbleScrub(): void {
  playTone(540 + Math.random() * 240, 0.08, 0, 'sine', 0.09, 860);
}

export function playMudSplat(): void {
  playTone(170, 0.18, 0, 'triangle', 0.16, 75);
}

export function playBridgeLower(): void {
  playTone(220, 0.35, 0, 'triangle', 0.12, 330);
}

export function playDuckQuack(): void {
  playTone(480, 0.1, 0, 'square', 0.07, 360);
  playTone(500, 0.1, 0.13, 'square', 0.07, 370);
}

export function playRocketFly(): void {
  playTone(300, 0.4, 0, 'triangle', 0.14, 880);
}

const MELODY_NOTES = [261.63, 261.63, 392.0, 392.0, 440.0, 440.0, 392.0, 0, 349.23, 349.23, 329.63, 329.63, 293.66, 293.66, 261.63, 0];

export function setBusRadioPlaying(playing: boolean): void {
  if (typeof window === 'undefined') return;
  if (radioIntervalId !== null) {
    window.clearInterval(radioIntervalId);
    radioIntervalId = null;
  }
  if (!playing) return;

  let step = 0;
  radioIntervalId = window.setInterval(() => {
    const note = MELODY_NOTES[step % MELODY_NOTES.length];
    step += 1;
    if (note > 0) {
      playTone(note, 0.22, 0, 'triangle', 0.06);
    }
  }, 320);
}

export function speakBilingual(zh: string, en: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  const uZh = new SpeechSynthesisUtterance(zh);
  uZh.lang = 'zh-CN';
  uZh.rate = 0.96;

  const uEn = new SpeechSynthesisUtterance(en);
  uEn.lang = 'en-US';
  uEn.rate = 0.92;

  window.speechSynthesis.speak(uZh);
  window.speechSynthesis.speak(uEn);
}
