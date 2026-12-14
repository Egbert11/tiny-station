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
  playTone(freq, 0.2, 0, 'sine', 0.16);
}

export function speakBilingual(zh: string, en: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  const uZh = new SpeechSynthesisUtterance(zh);
  uZh.lang = 'zh-CN';
  uZh.rate = 0.95;

  const uEn = new SpeechSynthesisUtterance(en);
  uEn.lang = 'en-US';
  uEn.rate = 0.9;

  window.speechSynthesis.speak(uZh);
  window.speechSynthesis.speak(uEn);
}
