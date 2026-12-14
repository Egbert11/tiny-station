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

/** Metro/Bus pleasant arrival chime: Ding-Dong-Ding! */
export function playArrivalChime(): void {
  playTone(659.25, 0.22, 0, 'sine', 0.15);
  playTone(523.25, 0.24, 0.2, 'sine', 0.15);
  playTone(783.99, 0.34, 0.42, 'sine', 0.16);
}

/** Gentle door closing safety beeps (beep-beep-beep) */
export function playDoorSafetyBeep(): void {
  playTone(880, 0.09, 0, 'sine', 0.1);
  playTone(880, 0.09, 0.18, 'sine', 0.1);
  playTone(880, 0.09, 0.36, 'sine', 0.1);
}

/** Bus stop bell or horn */
export function playTransitBell(isBus: boolean): void {
  if (isBus) {
    playTone(349.23, 0.13, 0, 'triangle', 0.14);
    playTone(466.16, 0.22, 0.14, 'triangle', 0.14);
  } else {
    playTone(587.33, 0.18, 0, 'sine', 0.14);
    playTone(880.0, 0.3, 0.16, 'sine', 0.14);
  }
}

/** Happy celebration fanfare for delivering a passenger or winning word quiz */
export function playSuccessFanfare(): void {
  playTone(523.25, 0.11, 0, 'triangle', 0.14);
  playTone(659.25, 0.11, 0.09, 'triangle', 0.14);
  playTone(783.99, 0.11, 0.18, 'triangle', 0.14);
  playTone(1046.5, 0.28, 0.27, 'sine', 0.16);
}

export function speakStation(
  zh: string,
  en: string,
  options?: { cantonese?: boolean; zhOnly?: boolean },
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  const uZh = new SpeechSynthesisUtterance(zh);
  uZh.lang = 'zh-CN';
  uZh.rate = 0.94;
  window.speechSynthesis.speak(uZh);

  if (options?.cantonese) {
    const uHk = new SpeechSynthesisUtterance(zh);
    uHk.lang = 'zh-HK';
    uHk.rate = 0.92;
    window.speechSynthesis.speak(uHk);
  }

  if (!options?.zhOnly) {
    const uEn = new SpeechSynthesisUtterance(en);
    uEn.lang = 'en-US';
    uEn.rate = 0.92;
    window.speechSynthesis.speak(uEn);
  }
}
