export type AnnouncementPhase = 'departure' | 'arrival' | 'terminal' | 'next_stop';

export interface AnnouncementScript {
  phase: AnnouncementPhase;
  stationIndex: number;
  stationName: string;
  yue: string;
  cn: string;
  en: string;
}

export interface BuildScriptParams {
  phase: AnnouncementPhase;
  routeNo?: string;
  stationIndex: number;
  stationName: string;
  stationEn?: string;
  nextStationName?: string;
  nextStationEn?: string;
  terminusName?: string;
  terminusEn?: string;
}

export interface SpeechVoiceLike {
  name?: string;
  lang?: string;
  default?: boolean;
  localService?: boolean;
}

export interface SpeechUtteranceLike {
  text: string;
  lang: string;
  rate: number;
  pitch: number;
  volume: number;
  voice: SpeechVoiceLike | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

export interface SpeechSynthesisLike {
  speaking?: boolean;
  pending?: boolean;
  paused?: boolean;
  getVoices: () => SpeechVoiceLike[];
  speak: (utterance: SpeechUtteranceLike) => void;
  cancel: () => void;
  resume?: () => void;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
  onvoiceschanged?: (() => void) | null;
}

export interface AudioParamLike {
  value: number;
  setValueAtTime: (value: number, time: number) => void;
  linearRampToValueAtTime: (value: number, time: number) => void;
  exponentialRampToValueAtTime: (value: number, time: number) => void;
}

export interface AudioNodeLike {
  connect: (destination: AudioNodeLike) => void;
}

export interface OscillatorNodeLike extends AudioNodeLike {
  type: OscillatorType;
  frequency: AudioParamLike;
  start: (when?: number) => void;
  stop: (when?: number) => void;
}

export interface GainNodeLike extends AudioNodeLike {
  gain: AudioParamLike;
}

export interface AudioBufferSourceNodeLike extends AudioNodeLike {
  buffer: unknown;
  start: (when?: number) => void;
}

export interface AudioContextLike {
  state?: string;
  currentTime: number;
  sampleRate?: number;
  destination: AudioNodeLike;
  resume?: () => Promise<void> | void;
  createOscillator: () => OscillatorNodeLike;
  createGain: () => GainNodeLike;
  createBuffer?: (channels: number, length: number, sampleRate: number) => unknown;
  createBufferSource?: () => AudioBufferSourceNodeLike;
}

export interface UtterancePlanItem {
  role: 'cantonese' | 'mandarin';
  lang: string;
  text: string;
  voice: SpeechVoiceLike | null;
}

export interface AnnouncementRecord {
  key: string;
  lap: number;
  phase: AnnouncementPhase;
  stationIndex: number;
  stationName: string;
  spokenRoles: Array<'cantonese' | 'mandarin'>;
  spokenLangs: string[];
  chimePlayed: boolean;
  muted: boolean;
}

export interface AnnounceRequest extends BuildScriptParams {
  lap?: number;
  force?: boolean;
}

export interface AnnounceResult {
  triggered: boolean;
  queued: boolean;
  key: string;
  reason?: 'duplicate';
  script: AnnouncementScript;
}

export interface BusAnnouncerOptions {
  routeNo?: string;
  playRecorded?: (script: AnnouncementScript, end: () => void, fail: () => void) => () => void;
  getAudioContext?: () => AudioContextLike | null;
  getAudioDestination?: (ctx: AudioContextLike) => AudioNodeLike | null;
  speech?: SpeechSynthesisLike | null;
  createUtterance?: (text: string) => SpeechUtteranceLike;
  onSubtitles?: (script: AnnouncementScript | null) => void;
  onMuteChange?: (muted: boolean) => void;
  chimeLeadMs?: number;
  interLangGapMs?: number;
  subtitleDurationMs?: number;
  utteranceTimeoutMs?: (text: string) => number;
}

export function formatStationStopName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '前方站';
  return trimmed.endsWith('站') ? trimmed : `${trimmed}站`;
}

export function buildGuangzhouBusScript(params: BuildScriptParams): AnnouncementScript {
  const routeNo = params.routeNo ?? '327';
  const stationName = params.stationName.trim();
  const stationEn = params.stationEn ?? stationName;
  const stopLabel = formatStationStopName(stationName);

  if (params.phase === 'departure') {
    const terminus = (params.terminusName ?? stationName).trim();
    const nextStop = (params.nextStationName ?? stationName).trim();
    const terminusEn = params.terminusEn ?? terminus;
    const nextStopEn = params.nextStationEn ?? nextStop;
    return {
      phase: 'departure',
      stationIndex: params.stationIndex,
      stationName,
      yue: `欢迎乘坐广州公交 ${routeNo} 路，本车开往${terminus}。下一站，${nextStop}，请企稳扶好。`,
      cn: `欢迎乘坐广州公交 ${routeNo} 路，本车开往${terminus}。下一站，${nextStop}，请站稳扶好。`,
      en: `Welcome aboard Guangzhou Bus Route ${routeNo} to ${terminusEn}. Next stop, ${nextStopEn}.`,
    };
  }

  if (params.phase === 'terminal') {
    return {
      phase: 'terminal',
      stationIndex: params.stationIndex,
      stationName,
      yue: `终点站，${stopLabel}到喇，开门请当心，请带齐随身物品，落车请行好。`,
      cn: `终点站，${stopLabel}到了，开门请当心，请带好随身物品，下车请走好。`,
      en: `Terminal station, ${stationEn}. Mind the doors and please take all your belongings.`,
    };
  }

  if (params.phase === 'arrival') {
    return {
      phase: 'arrival',
      stationIndex: params.stationIndex,
      stationName,
      yue: `${stopLabel}到喇，开门请当心，落车请行好。`,
      cn: `${stopLabel}到了，开门请当心，下车请走好。`,
      en: `${stationEn}. Mind the doors and watch your step when exiting.`,
    };
  }

  const target = (params.nextStationName ?? stationName).trim();
  const targetEn = params.nextStationEn ?? stationEn;
  return {
    phase: 'next_stop',
    stationIndex: params.stationIndex,
    stationName: target,
    yue: `下一站，${target}，请准备落车。`,
    cn: `下一站，${target}，请准备下车。`,
    en: `Next stop, ${targetEn}. Please get ready to alight.`,
  };
}

function normalizeTag(tag: string | undefined): string {
  return (tag ?? '').trim().replace(/_/g, '-').toLowerCase();
}

function isCantoneseTagOrName(lang: string, name: string): boolean {
  if (
    lang === 'zh-hk' ||
    lang.startsWith('zh-hk-') ||
    lang === 'zh-mo' ||
    lang.startsWith('zh-mo-') ||
    lang === 'yue' ||
    lang.startsWith('yue-') ||
    lang === 'zh-yue' ||
    lang.startsWith('zh-yue-')
  ) {
    return true;
  }
  return /cantonese|粤语|粵語|粤|粵|hong\s*kong|sin-?ji|hiugaai|hiumaan|wanlung/i.test(name);
}

export function findCantoneseVoice(voices: readonly SpeechVoiceLike[]): SpeechVoiceLike | null {
  let best: SpeechVoiceLike | null = null;
  let bestScore = 0;

  for (const voice of voices) {
    const lang = normalizeTag(voice.lang);
    const name = (voice.name ?? '').toLowerCase();
    if (!isCantoneseTagOrName(lang, name)) continue;

    let score = 10;
    if (lang === 'yue' || lang.startsWith('yue-') || lang === 'zh-yue' || lang.startsWith('zh-yue-')) {
      score += 6;
    } else if (lang === 'zh-hk' || lang.startsWith('zh-hk-')) {
      score += 5;
    }
    if (/cantonese|粤|粵|sin-?ji|hiugaai|hiumaan/i.test(name)) {
      score += 3;
    }
    if (voice.localService) score += 1;

    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }

  return best;
}

export function findMandarinVoice(voices: readonly SpeechVoiceLike[]): SpeechVoiceLike | null {
  let best: SpeechVoiceLike | null = null;
  let bestScore = 0;

  for (const voice of voices) {
    const lang = normalizeTag(voice.lang);
    const name = (voice.name ?? '').toLowerCase();
    if (isCantoneseTagOrName(lang, name)) continue;

    let score = 0;
    if (
      lang === 'zh-cn' ||
      lang.startsWith('zh-cn-') ||
      lang === 'zh-hans' ||
      lang.startsWith('zh-hans-') ||
      lang === 'cmn-hans-cn' ||
      lang.startsWith('cmn-hans') ||
      lang === 'cmn-cn' ||
      lang === 'cmn'
    ) {
      score = 20;
    } else if (lang === 'zh-sg' || lang.startsWith('zh-sg-') || lang === 'zh') {
      score = 15;
    } else if (lang.startsWith('zh-') || lang.startsWith('cmn-')) {
      score = 10;
    } else if (/mandarin|普通话|国语|ting-?ting|huihui|yaoyao|xiaoxiao|kangkang|chinese/i.test(name)) {
      score = 8;
    }

    if (score <= 0) continue;
    if (voice.localService) score += 1;
    if (voice.default) score += 1;

    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }

  return best;
}

/**
 * Prefers bilingual Cantonese -> Mandarin when a Cantonese TTS voice exists on the device;
 * gracefully falls back to Mandarin (`zh-CN`) when Cantonese voice is unavailable or voice list is empty.
 */
export function buildUtterancePlan(
  script: Pick<AnnouncementScript, 'yue' | 'cn'>,
  voices: readonly SpeechVoiceLike[],
): UtterancePlanItem[] {
  const cantoneseVoice = findCantoneseVoice(voices);
  const mandarinVoice = findMandarinVoice(voices);

  const mandarinLang =
    mandarinVoice?.lang && normalizeTag(mandarinVoice.lang).startsWith('zh')
      ? mandarinVoice.lang
      : 'zh-CN';

  if (cantoneseVoice) {
    return [
      {
        role: 'cantonese',
        lang: cantoneseVoice.lang || 'zh-HK',
        text: script.yue,
        voice: cantoneseVoice,
      },
      {
        role: 'mandarin',
        lang: mandarinLang,
        text: script.cn,
        voice: mandarinVoice,
      },
    ];
  }

  return [
    {
      role: 'mandarin',
      lang: mandarinLang,
      text: script.cn,
      voice: mandarinVoice,
    },
  ];
}

function safeResumeAudioContext(ctx: AudioContextLike): void {
  try {
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      const res = ctx.resume?.();
      if (res && typeof (res as Promise<void>).catch === 'function') {
        (res as Promise<void>).catch(() => {});
      }
    }
  } catch {
    // Ignore autoplay/security restrictions; will retry on next gesture.
  }
}

/**
 * Gentle two-tone Web Audio API "ding-dong" station chime (G5 -> E5 with soft bell overtone).
 * Uses zero external audio files so it never fails offline or under ICP/network constraints.
 */
export function playStationChime(
  ctx: AudioContextLike | null,
  destination?: AudioNodeLike | null,
  volume = 0.16,
): boolean {
  if (!ctx) return false;
  safeResumeAudioContext(ctx);

  try {
    const out = destination ?? ctx.destination;
    const t0 = ctx.currentTime;

    const scheduleBellNote = (freq: number, offsetSec: number, durationSec: number, peakGain: number) => {
      const start = t0 + offsetSec;
      const fund = ctx.createOscillator();
      const fundGain = ctx.createGain();
      fund.type = 'sine';
      fund.frequency.setValueAtTime(freq, start);
      fundGain.gain.setValueAtTime(0.0001, start);
      fundGain.gain.linearRampToValueAtTime(peakGain, start + 0.014);
      fundGain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
      fund.connect(fundGain);
      fundGain.connect(out);
      fund.start(start);
      fund.stop(start + durationSec + 0.03);

      // Subtle 2nd-harmonic bell shimmer
      const overtone = ctx.createOscillator();
      const overGain = ctx.createGain();
      const overDur = Math.min(0.26, durationSec * 0.45);
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, start);
      overGain.gain.setValueAtTime(0.0001, start);
      overGain.gain.linearRampToValueAtTime(peakGain * 0.2, start + 0.01);
      overGain.gain.exponentialRampToValueAtTime(0.0001, start + overDur);
      overtone.connect(overGain);
      overGain.connect(out);
      overtone.start(start);
      overtone.stop(start + overDur + 0.02);
    };

    // Ding (G5 = 783.99 Hz) -> Dong (E5 = 659.25 Hz)
    scheduleBellNote(783.99, 0, 0.56, volume);
    scheduleBellNote(659.25, 0.28, 0.78, volume * 0.95);
    return true;
  } catch {
    return false;
  }
}

function defaultSpeechSynthesis(): SpeechSynthesisLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return (window.speechSynthesis as unknown as SpeechSynthesisLike) ?? null;
  } catch {
    return null;
  }
}

function defaultCreateUtterance(text: string): SpeechUtteranceLike | null {
  if (typeof SpeechSynthesisUtterance === 'undefined') return null;
  try {
    return new SpeechSynthesisUtterance(text) as unknown as SpeechUtteranceLike;
  } catch {
    return null;
  }
}

function createBrowserAudioContext(): AudioContextLike | null {
  if (typeof window === 'undefined') return null;
  const W = window as unknown as {
    AudioContext?: new () => AudioContextLike;
    webkitAudioContext?: new () => AudioContextLike;
  };
  const Ctor = W.AudioContext ?? W.webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function createBusAnnouncer(options: BusAnnouncerOptions = {}) {
  const routeNo = options.routeNo ?? '327';
  const speech = options.speech === undefined ? defaultSpeechSynthesis() : options.speech;
  const makeUtterance = (text: string): SpeechUtteranceLike | null => {
    if (options.createUtterance) {
      try {
        return options.createUtterance(text);
      } catch {
        return null;
      }
    }
    return defaultCreateUtterance(text);
  };

  const chimeLeadMs = options.chimeLeadMs ?? 380;
  const interLangGapMs = options.interLangGapMs ?? 160;
  const subtitleDurationMs = options.subtitleDurationMs ?? 10000;
  const getUtteranceTimeoutMs =
    options.utteranceTimeoutMs ?? ((text: string) => Math.max(4200, text.length * 420));

  let internalCtx: AudioContextLike | null = null;
  let cachedVoices: SpeechVoiceLike[] = [];
  let audioUnlocked = false;
  let speechPrimed = false;
  let muted = false;
  let currentLap = 0;

  let playbackSeq = 0;
  let isSpeaking = false;
  let stopRecorded: (() => void) | null = null;
  let activeUtterance: SpeechUtteranceLike | null = null;
  let leadTimer: ReturnType<typeof setTimeout> | null = null;
  let gapTimer: ReturnType<typeof setTimeout> | null = null;
  let watchdogTimer: ReturnType<typeof setTimeout> | null = null;
  let subtitleTimer: ReturnType<typeof setTimeout> | null = null;

  let queuedNext: { key: string; lap: number; script: AnnouncementScript } | null = null;
  let lastAnnouncement: AnnouncementScript | null = null;
  const announcedKeys = new Set<string>();
  const history: AnnouncementRecord[] = [];

  const resolveAudioContext = (): AudioContextLike | null => {
    if (options.getAudioContext) {
      try {
        return options.getAudioContext();
      } catch {
        return null;
      }
    }
    if (!internalCtx) {
      internalCtx = createBrowserAudioContext();
    }
    return internalCtx;
  };

  const refreshVoices = (): SpeechVoiceLike[] => {
    if (!speech) return cachedVoices;
    try {
      const list = speech.getVoices();
      if (Array.isArray(list) && list.length > 0) {
        cachedVoices = list;
      }
    } catch {
      // Ignore browser TTS enumeration failures.
    }
    return cachedVoices;
  };

  if (speech) {
    refreshVoices();
    const onVoicesChanged = () => {
      refreshVoices();
    };
    try {
      if (typeof speech.addEventListener === 'function') {
        speech.addEventListener('voiceschanged', onVoicesChanged);
      } else {
        speech.onvoiceschanged = onVoicesChanged;
      }
    } catch {
      // Ignore if addEventListener is restricted on host object.
    }
  }

  const clearTimers = () => {
    if (leadTimer !== null) {
      clearTimeout(leadTimer);
      leadTimer = null;
    }
    if (gapTimer !== null) {
      clearTimeout(gapTimer);
      gapTimer = null;
    }
    if (watchdogTimer !== null) {
      clearTimeout(watchdogTimer);
      watchdogTimer = null;
    }
  };

  const cancelActiveSpeech = (cancelBrowserQueue: boolean) => {
    playbackSeq++;
    stopRecorded?.(); stopRecorded = null;
    clearTimers();
    if (activeUtterance) {
      activeUtterance.onend = null;
      activeUtterance.onerror = null;
      activeUtterance = null;
    }
    isSpeaking = false;
    if (cancelBrowserQueue && speech) {
      try {
        speech.cancel();
      } catch {
        // Ignore browser cancel errors.
      }
    }
  };

  const showSubtitles = (script: AnnouncementScript) => {
    if (!options.onSubtitles) return;
    options.onSubtitles(script);
    if (subtitleTimer !== null) {
      clearTimeout(subtitleTimer);
    }
    subtitleTimer = setTimeout(() => {
      subtitleTimer = null;
      options.onSubtitles?.(null);
    }, subtitleDurationMs);
  };

  const drainQueuedNext = () => {
    if (!queuedNext) return;
    const nextItem = queuedNext;
    queuedNext = null;
    startPlayback(nextItem.key, nextItem.lap, nextItem.script);
  };

  const startPlayback = (key: string, lap: number, script: AnnouncementScript, recorded = true) => {
    const wasSpeaking = isSpeaking;
    cancelActiveSpeech(wasSpeaking);
    const seq = ++playbackSeq;
    lastAnnouncement = script;
    showSubtitles(script);

    if (muted) {
      history.push({
        key,
        lap,
        phase: script.phase,
        stationIndex: script.stationIndex,
        stationName: script.stationName,
        spokenRoles: [],
        spokenLangs: [],
        chimePlayed: false,
        muted: true,
      });
      return;
    }

    const ctx = resolveAudioContext();
    const dest = ctx && options.getAudioDestination ? options.getAudioDestination(ctx) : ctx?.destination;
    const chimePlayed = playStationChime(ctx, dest);

    const voices = refreshVoices();
    const plan = buildUtterancePlan(script, voices);

    const record: AnnouncementRecord = {
      key,
      lap,
      phase: script.phase,
      stationIndex: script.stationIndex,
      stationName: script.stationName,
      spokenRoles: [],
      spokenLangs: [],
      chimePlayed,
      muted: false,
    };
    history.push(record);

    if (recorded && options.playRecorded) {
      isSpeaking = true;
      stopRecorded = options.playRecorded(script, () => {
        if (seq !== playbackSeq) return;
        isSpeaking = false;
        stopRecorded = null;
        drainQueuedNext();
      }, () => {
        if (seq === playbackSeq) startPlayback(key, lap, script, false);
      });
      return;
    }

    if (!speech || plan.length === 0) {
      return;
    }

    isSpeaking = true;

    const speakStep = (stepIndex: number) => {
      if (seq !== playbackSeq || muted) {
        isSpeaking = false;
        return;
      }
      if (stepIndex >= plan.length) {
        activeUtterance = null;
        isSpeaking = false;
        drainQueuedNext();
        return;
      }

      const item = plan[stepIndex];
      const utterance = makeUtterance(item.text);
      if (!utterance) {
        activeUtterance = null;
        isSpeaking = false;
        return;
      }

      utterance.lang = item.lang;
      utterance.rate = item.role === 'cantonese' ? 0.96 : 0.98;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      if (item.voice) {
        try {
          utterance.voice = item.voice;
        } catch {
          // Some WebView implementations reject synthetic or cross-realm voice assignment; lang fallback still works.
        }
      }

      let settled = false;
      const advance = () => {
        if (settled || seq !== playbackSeq) return;
        settled = true;
        if (watchdogTimer !== null) {
          clearTimeout(watchdogTimer);
          watchdogTimer = null;
        }
        utterance.onend = null;
        utterance.onerror = null;
        if (activeUtterance === utterance) {
          activeUtterance = null;
        }
        if (stepIndex + 1 < plan.length) {
          if (interLangGapMs <= 0) {
            speakStep(stepIndex + 1);
          } else {
            gapTimer = setTimeout(() => {
              gapTimer = null;
              speakStep(stepIndex + 1);
            }, interLangGapMs);
          }
        } else {
          isSpeaking = false;
          drainQueuedNext();
        }
      };

      utterance.onend = advance;
      utterance.onerror = advance;
      activeUtterance = utterance;

      watchdogTimer = setTimeout(advance, getUtteranceTimeoutMs(item.text));

      try {
        if (speech.paused && typeof speech.resume === 'function') {
          speech.resume();
        }
        if (stepIndex === 0 && speech.speaking) {
          speech.cancel();
        }
        record.spokenRoles.push(item.role);
        record.spokenLangs.push(utterance.lang);
        speech.speak(utterance);
      } catch {
        advance();
      }
    };

    if (chimeLeadMs <= 0) {
      speakStep(0);
    } else {
      leadTimer = setTimeout(() => {
        leadTimer = null;
        speakStep(0);
      }, chimeLeadMs);
    }
  };

  /**
   * Unlocks AudioContext and primes speechSynthesis synchronously within a tablet/mobile user gesture
   * (e.g. pointerdown/click on #startBtn or any of the 4 driving buttons).
   */
  const unlock = (): boolean => {
    const ctx = resolveAudioContext();
    if (ctx) {
      safeResumeAudioContext(ctx);
      if (!audioUnlocked) {
        audioUnlocked = true;
        try {
          if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
            const silentBuf = ctx.createBuffer(1, 1, ctx.sampleRate ?? 22050);
            const src = ctx.createBufferSource();
            const silentGain = ctx.createGain();
            silentGain.gain.setValueAtTime(0, ctx.currentTime);
            src.buffer = silentBuf;
            src.connect(silentGain);
            silentGain.connect(ctx.destination);
            src.start(0);
          }
        } catch {
          // Ignore if silent buffer warm-up is unsupported in mock context.
        }
      }
    }

    if (speech) {
      refreshVoices();
      try {
        if (speech.paused && typeof speech.resume === 'function') {
          speech.resume();
        }
      } catch {
        // Ignore resume errors.
      }
      if (!speechPrimed && !isSpeaking && !muted) {
        speechPrimed = true;
        const prime = makeUtterance(' ');
        if (prime) {
          prime.lang = 'zh-CN';
          prime.volume = 0;
          prime.rate = 2;
          try {
            speech.speak(prime);
          } catch {
            // Never throw if speechSynthesis is blocked.
          }
        }
      } else {
        speechPrimed = true;
      }
    }

    return audioUnlocked || speechPrimed;
  };

  const announce = (req: AnnounceRequest): AnnounceResult => {
    const lap = req.lap ?? currentLap;
    const targetIndex = req.stationIndex;
    const key = `${lap}:${req.phase}:${targetIndex}`;
    const script = buildGuangzhouBusScript({
      ...req,
      routeNo: req.routeNo ?? routeNo,
    });

    if (!req.force && announcedKeys.has(key)) {
      return {
        triggered: false,
        queued: false,
        reason: 'duplicate',
        key,
        script,
      };
    }

    announcedKeys.add(key);

    // If an arrival/departure announcement is currently playing, hold at most ONE next-stop announcement
    // so it plays smoothly right after arrival finishes without cutting it off or piling up a backlog.
    if (isSpeaking && req.phase === 'next_stop') {
      queuedNext = { key, lap, script };
      return {
        triggered: true,
        queued: true,
        key,
        script,
      };
    }

    queuedNext = null;
    startPlayback(key, lap, script);
    return {
      triggered: true,
      queued: false,
      key,
      script,
    };
  };

  const setMuted = (nextMuted: boolean) => {
    if (muted === nextMuted) return;
    muted = nextMuted;
    if (muted) {
      queuedNext = null;
      cancelActiveSpeech(true);
    } else {
      unlock();
    }
    options.onMuteChange?.(muted);
  };

  const toggleMute = (): boolean => {
    setMuted(!muted);
    return muted;
  };

  const nextLap = (): number => {
    currentLap += 1;
    announcedKeys.clear();
    queuedNext = null;
    return currentLap;
  };

  const dispose = () => {
    queuedNext = null;
    cancelActiveSpeech(true);
    if (subtitleTimer !== null) {
      clearTimeout(subtitleTimer);
      subtitleTimer = null;
    }
  };

  return {
    unlock,
    announce,
    setMuted,
    toggleMute,
    isMuted: () => muted,
    isBusy: () => isSpeaking || queuedNext !== null,
    isUnlocked: () => audioUnlocked || speechPrimed,
    getLap: () => currentLap,
    nextLap,
    getLastAnnouncement: () => lastAnnouncement,
    getHistory: () => history.slice(),
    dispose,
  };
}
