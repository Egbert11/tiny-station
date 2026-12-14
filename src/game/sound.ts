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

function playTone(freq: number, duration: number, delay = 0, type: OscillatorType = 'sine', gainLevel = 0.14): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playDingDong(): void {
  playTone(659.25, 0.22, 0, 'sine', 0.16);
  playTone(523.25, 0.35, 0.2, 'sine', 0.16);
}

export function playHorn(): void {
  playTone(349.23, 0.14, 0, 'triangle', 0.15);
  playTone(440, 0.22, 0.16, 'triangle', 0.15);
}

export function playBoardChime(count: number): void {
  const notes = [523.25, 587.33, 659.25, 783.99, 880];
  const freq = notes[(Math.max(1, count) - 1) % notes.length];
  playTone(freq, 0.22, 0, 'sine', 0.16);
}

export function playRocketLaunch(): void {
  playTone(330, 0.12, 0, 'triangle', 0.14);
  playTone(494, 0.14, 0.09, 'triangle', 0.15);
  playTone(659, 0.16, 0.18, 'triangle', 0.15);
  playTone(880, 0.28, 0.27, 'sine', 0.16);
}

export function playBoxCrash(): void {
  playTone(190, 0.12, 0, 'square', 0.1);
  playTone(130, 0.16, 0.06, 'triangle', 0.12);
}

export function playBubbleWash(): void {
  const freqs = [523, 659, 784, 1046];
  freqs.forEach((f, idx) => playTone(f, 0.12, idx * 0.07, 'sine', 0.12));
}

export function playWaterSpray(): void {
  playTone(420, 0.14, 0, 'sine', 0.12);
  playTone(560, 0.14, 0.08, 'sine', 0.12);
  playTone(720, 0.18, 0.16, 'sine', 0.14);
}

export function playFireAlarm(): void {
  playTone(620, 0.16, 0, 'triangle', 0.12);
  playTone(460, 0.18, 0.16, 'triangle', 0.12);
  playTone(620, 0.16, 0.34, 'triangle', 0.12);
}

export function playStarReward(): void {
  playTone(523.25, 0.12, 0, 'sine', 0.14);
  playTone(659.25, 0.12, 0.1, 'sine', 0.14);
  playTone(783.99, 0.14, 0.2, 'sine', 0.15);
  playTone(1046.5, 0.3, 0.3, 'sine', 0.16);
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
