let audioCtx: AudioContext | null = null;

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

export function playHorn(): void {
  playTone(349.23, 0.12, 0, 'triangle', 0.16);
  playTone(466.16, 0.22, 0.13, 'triangle', 0.16);
}

export function playTurboBoost(): void {
  playTone(220, 0.35, 0, 'sawtooth', 0.1, 660);
  playTone(440, 0.35, 0.05, 'triangle', 0.12, 880);
}

export function playRocketLaunch(): void {
  playTone(280, 0.42, 0, 'triangle', 0.15, 920);
  playTone(523.25, 0.18, 0.12, 'sine', 0.14);
  playTone(783.99, 0.24, 0.24, 'sine', 0.15);
}

export function playLandBounce(): void {
  playTone(180, 0.16, 0, 'sine', 0.16, 95);
  playTone(260, 0.12, 0.09, 'sine', 0.12, 340);
}

export function playToyCrash(): void {
  playTone(240, 0.14, 0, 'triangle', 0.16, 480);
  playTone(160, 0.18, 0.05, 'square', 0.08, 90);
}

export function playWaterSplash(): void {
  playTone(520, 0.12, 0, 'sine', 0.12, 260);
  playTone(680, 0.14, 0.05, 'sine', 0.12, 340);
  playTone(840, 0.16, 0.1, 'sine', 0.1, 420);
}

export function playStarRing(ringId: number): void {
  const base = 440 + ringId * 75;
  playTone(base, 0.14, 0, 'sine', 0.15);
  playTone(base * 1.25, 0.16, 0.09, 'sine', 0.15);
  playTone(base * 1.5, 0.24, 0.18, 'sine', 0.16);
}

export function playResetPop(): void {
  playTone(392, 0.1, 0, 'sine', 0.14);
  playTone(523.25, 0.1, 0.07, 'sine', 0.14);
  playTone(659.25, 0.16, 0.14, 'sine', 0.15);
}

export function speakShortWord(zh: string, en: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  const uZh = new SpeechSynthesisUtterance(zh);
  uZh.lang = 'zh-CN';
  uZh.rate = 1.0;

  const uEn = new SpeechSynthesisUtterance(en);
  uEn.lang = 'en-US';
  uEn.rate = 0.95;

  window.speechSynthesis.speak(uZh);
  window.speechSynthesis.speak(uEn);
}
