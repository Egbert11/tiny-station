import { describe, expect, it, vi } from 'vitest';
import {
  buildGuangzhouBusScript,
  buildUtterancePlan,
  createBusAnnouncer,
  findCantoneseVoice,
  findMandarinVoice,
  formatStationStopName,
  type AnnouncementScript,
  type AudioContextLike,
  type GainNodeLike,
  type OscillatorNodeLike,
  type SpeechSynthesisLike,
  type SpeechUtteranceLike,
  type SpeechVoiceLike,
} from './announcer.ts';

function createMockAudioContext(initialState = 'suspended') {
  const oscillators: Array<{ freqCalls: Array<[number, number]>; started: number[]; stopped: number[] }> = [];
  const bufferSources: Array<{ started: number[] }> = [];
  let resumeCount = 0;

  const makeParam = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });

  const ctx: AudioContextLike & {
    oscillators: typeof oscillators;
    bufferSources: typeof bufferSources;
    getResumeCount: () => number;
  } = {
    state: initialState,
    currentTime: 1.0,
    sampleRate: 44100,
    destination: { connect: vi.fn() },
    oscillators,
    bufferSources,
    getResumeCount: () => resumeCount,
    resume() {
      resumeCount += 1;
      ctx.state = 'running';
      return Promise.resolve();
    },
    createOscillator(): OscillatorNodeLike {
      const freqCalls: Array<[number, number]> = [];
      const started: number[] = [];
      const stopped: number[] = [];
      oscillators.push({ freqCalls, started, stopped });
      return {
        type: 'sine',
        frequency: {
          ...makeParam(),
          setValueAtTime: (val: number, time: number) => {
            freqCalls.push([val, time]);
          },
        },
        connect: vi.fn(),
        start: (when = 0) => {
          started.push(when);
        },
        stop: (when = 0) => {
          stopped.push(when);
        },
      };
    },
    createGain(): GainNodeLike {
      return {
        gain: makeParam(),
        connect: vi.fn(),
      };
    },
    createBuffer: () => ({ length: 1 }),
    createBufferSource() {
      const started: number[] = [];
      bufferSources.push({ started });
      return {
        buffer: null,
        connect: vi.fn(),
        start: (when = 0) => {
          started.push(when);
        },
      };
    },
  };

  return ctx;
}

function createMockSpeech(initialVoices: SpeechVoiceLike[] = []) {
  let voices = initialVoices;
  const spoken: SpeechUtteranceLike[] = [];
  let cancelCount = 0;
  let resumeCount = 0;

  const speech: SpeechSynthesisLike & {
    spoken: SpeechUtteranceLike[];
    getCancelCount: () => number;
    getResumeCount: () => number;
    setVoices: (next: SpeechVoiceLike[]) => void;
    finishCurrent: () => void;
  } = {
    speaking: false,
    pending: false,
    paused: false,
    spoken,
    getCancelCount: () => cancelCount,
    getResumeCount: () => resumeCount,
    getVoices: () => voices,
    setVoices(next: SpeechVoiceLike[]) {
      voices = next;
      speech.onvoiceschanged?.();
    },
    speak(u: SpeechUtteranceLike) {
      speech.speaking = true;
      spoken.push(u);
    },
    cancel() {
      cancelCount += 1;
      speech.speaking = false;
    },
    resume() {
      resumeCount += 1;
      speech.paused = false;
    },
    onvoiceschanged: null,
    finishCurrent() {
      const last = spoken.at(-1);
      speech.speaking = false;
      last?.onend?.();
    },
  };

  const createUtterance = (text: string): SpeechUtteranceLike => ({
    text,
    lang: '',
    rate: 1,
    pitch: 1,
    volume: 1,
    voice: null,
    onend: null,
    onerror: null,
  });

  return { speech, createUtterance };
}

describe('Guangzhou Bus 327 voice announcement scripts', () => {
  it('formats departure, arrival, next-stop, and terminal scripts in Guangzhou Bus style', () => {
    expect(formatStationStopName('香雪公园')).toBe('香雪公园站');
    expect(formatStationStopName('长岭路（贤江西）总站')).toBe('长岭路（贤江西）总站');

    const dep = buildGuangzhouBusScript({
      phase: 'departure',
      routeNo: '327',
      stationIndex: 0,
      stationName: '萝岗香雪（梅花世界）总站',
      nextStationName: '香雪公园',
      terminusName: '长岭路（贤江西）总站',
    });
    expect(dep.cn).toContain('欢迎乘坐广州公交 327 路');
    expect(dep.cn).toContain('下一站，香雪公园');
    expect(dep.yue).toContain('欢迎乘坐广州公交 327 路');
    expect(dep.yue).toContain('请企稳扶好');

    const arr = buildGuangzhouBusScript({
      phase: 'arrival',
      stationIndex: 1,
      stationName: '香雪公园',
    });
    expect(arr.cn).toBe('香雪公园站到了，开门请当心，下车请走好。');
    expect(arr.yue).toBe('香雪公园站到喇，开门请当心，落车请行好。');

    const next = buildGuangzhouBusScript({
      phase: 'next_stop',
      stationIndex: 2,
      stationName: '香雪大道东（坑围）',
    });
    expect(next.cn).toBe('下一站，香雪大道东（坑围），请准备下车。');
    expect(next.yue).toBe('下一站，香雪大道东（坑围），请准备落车。');

    const term = buildGuangzhouBusScript({
      phase: 'terminal',
      stationIndex: 22,
      stationName: '长岭路（贤江西）总站',
    });
    expect(term.cn).toContain('终点站，长岭路（贤江西）总站到了');
    expect(term.cn).toContain('开门请当心');
  });
});

describe('Cantonese + Mandarin bilingual voice selection & safe fallback', () => {
  it('prefers Cantonese followed by Mandarin when both voices exist (iPad Safari & Android tags)', () => {
    const ipadVoices: SpeechVoiceLike[] = [
      { name: 'Sinji', lang: 'zh-HK', localService: true },
      { name: 'Tingting', lang: 'zh-CN', localService: true },
      { name: 'Samantha', lang: 'en-US', localService: true },
    ];
    expect(findCantoneseVoice(ipadVoices)?.name).toBe('Sinji');
    expect(findMandarinVoice(ipadVoices)?.name).toBe('Tingting');

    const plan = buildUtterancePlan({ yue: '粤语播报', cn: '普通话播报' }, ipadVoices);
    expect(plan.map((p) => [p.role, p.lang, p.text])).toEqual([
      ['cantonese', 'zh-HK', '粤语播报'],
      ['mandarin', 'zh-CN', '普通话播报'],
    ]);

    // Android Google Speech Services BCP-47 tags (yue-Hant-HK & cmn-Hans-CN)
    const androidVoices: SpeechVoiceLike[] = [
      { name: 'Google 粤语（香港）', lang: 'yue-Hant-HK' },
      { name: 'Google 普通话（中国大陆）', lang: 'cmn-Hans-CN' },
    ];
    const androidPlan = buildUtterancePlan({ yue: '粤语', cn: '普通话' }, androidVoices);
    expect(androidPlan.map((p) => p.role)).toEqual(['cantonese', 'mandarin']);
    expect(androidPlan[0].voice?.name).toBe('Google 粤语（香港）');
    expect(androidPlan[1].voice?.name).toBe('Google 普通话（中国大陆）');
    expect(androidPlan[1].lang).toBe('zh-CN');
  });

  it('gracefully falls back to Mandarin when Cantonese TTS is unavailable or voice list is empty', () => {
    const mandarinOnly: SpeechVoiceLike[] = [{ name: 'Tingting', lang: 'zh-CN' }];
    const fallbackPlan = buildUtterancePlan({ yue: '粤语', cn: '普通话' }, mandarinOnly);
    expect(fallbackPlan).toHaveLength(1);
    expect(fallbackPlan[0].role).toBe('mandarin');
    expect(fallbackPlan[0].lang).toBe('zh-CN');
    expect(fallbackPlan[0].text).toBe('普通话');

    // Empty getVoices() on initial mobile load still emits a zh-CN utterance so OS default TTS speaks
    const emptyPlan = buildUtterancePlan({ yue: '粤语', cn: '普通话' }, []);
    expect(emptyPlan).toEqual([
      { role: 'mandarin', lang: 'zh-CN', text: '普通话', voice: null },
    ]);
  });
});

describe('createBusAnnouncer triggers, chime, deduplication, unlock, and mute', () => {
  it('plays Web Audio chime and chains Cantonese -> Mandarin sequentially across departure, arrival, and next-stop', () => {
    const ctx = createMockAudioContext('running');
    const { speech, createUtterance } = createMockSpeech([
      { name: 'Sinji', lang: 'zh-HK' },
      { name: 'Tingting', lang: 'zh-CN' },
    ]);
    const subtitles: Array<AnnouncementScript | null> = [];

    const announcer = createBusAnnouncer({
      getAudioContext: () => ctx,
      speech,
      createUtterance,
      onSubtitles: (s) => subtitles.push(s),
      chimeLeadMs: 0,
      interLangGapMs: 0,
    });

    // 1. Departure
    const dep = announcer.announce({
      phase: 'departure',
      stationIndex: 0,
      stationName: '萝岗香雪（梅花世界）总站',
      nextStationName: '香雪公园',
      terminusName: '长岭路（贤江西）总站',
    });
    expect(dep.triggered).toBe(true);
    // 2 bell notes x (fundamental + harmonic overtone) = 4 sine oscillators (783.99 Hz -> 659.25 Hz)
    expect(ctx.oscillators.length).toBe(4);
    expect(ctx.oscillators[0].freqCalls[0][0]).toBeCloseTo(783.99, 2);
    expect(ctx.oscillators[2].freqCalls[0][0]).toBeCloseTo(659.25, 2);

    // Speaks Cantonese first
    expect(speech.spoken).toHaveLength(1);
    expect(speech.spoken[0].lang).toBe('zh-HK');
    expect(speech.spoken[0].text).toContain('请企稳扶好');

    // Finishing Cantonese chains Mandarin automatically
    speech.finishCurrent();
    expect(speech.spoken).toHaveLength(2);
    expect(speech.spoken[1].lang).toBe('zh-CN');
    expect(speech.spoken[1].text).toContain('请站稳扶好');
    speech.finishCurrent();

    // 2. Arrival at Stop 1
    const arr = announcer.announce({
      phase: 'arrival',
      stationIndex: 1,
      stationName: '香雪公园',
    });
    expect(arr.triggered).toBe(true);
    expect(speech.spoken).toHaveLength(3);
    expect(speech.spoken[2].text).toBe('香雪公园站到喇，开门请当心，落车请行好。');

    // 3. Next-stop triggered while arrival is still speaking -> queued into 1-slot queue, no cut-off!
    const next1 = announcer.announce({
      phase: 'next_stop',
      stationIndex: 2,
      stationName: '香雪大道东（坑围）',
    });
    expect(next1.triggered).toBe(true);
    expect(next1.queued).toBe(true);
    expect(speech.spoken).toHaveLength(3); // Arrival Cantonese still speaking uninterrupted

    // Finish arrival Cantonese -> arrival Mandarin -> queued next_stop starts automatically!
    speech.finishCurrent(); // finishes arrival Cantonese -> speaks arrival Mandarin
    expect(speech.spoken).toHaveLength(4);
    expect(speech.spoken[3].text).toBe('香雪公园站到了，开门请当心，下车请走好。');

    speech.finishCurrent(); // finishes arrival Mandarin -> drains queued next_stop Cantonese!
    expect(speech.spoken).toHaveLength(5);
    expect(speech.spoken[4].text).toBe('下一站，香雪大道东（坑围），请准备落车。');
    speech.finishCurrent(); // next_stop Mandarin
    expect(speech.spoken).toHaveLength(6);
    expect(speech.spoken[5].text).toBe('下一站，香雪大道东（坑围），请准备下车。');
    speech.finishCurrent();

    expect(subtitles.filter(Boolean)).toHaveLength(3);
    announcer.dispose();
  });

  it('deduplicates repeated per-frame triggers per stop/phase and resets cleanly on nextLap()', () => {
    const ctx = createMockAudioContext('running');
    const { speech, createUtterance } = createMockSpeech([{ name: 'Tingting', lang: 'zh-CN' }]);

    const announcer = createBusAnnouncer({
      getAudioContext: () => ctx,
      speech,
      createUtterance,
      chimeLeadMs: 0,
      interLangGapMs: 0,
    });

    const first = announcer.announce({
      phase: 'arrival',
      stationIndex: 3,
      stationName: '萝峰',
    });
    expect(first.triggered).toBe(true);
    expect(speech.spoken).toHaveLength(1);

    // Simulating 60fps loop calling arrival for the same stop
    for (let frame = 0; frame < 10; frame++) {
      const dup = announcer.announce({
        phase: 'arrival',
        stationIndex: 3,
        stationName: '萝峰',
      });
      expect(dup.triggered).toBe(false);
      expect(dup.reason).toBe('duplicate');
    }
    expect(speech.spoken).toHaveLength(1);
    speech.finishCurrent();

    // New lap allows stop 3 to announce again
    expect(announcer.nextLap()).toBe(1);
    const nextLapCall = announcer.announce({
      phase: 'arrival',
      stationIndex: 3,
      stationName: '萝峰',
    });
    expect(nextLapCall.triggered).toBe(true);
    expect(speech.spoken).toHaveLength(2);

    announcer.dispose();
  });

  it('unlocks suspended AudioContext + primes speechSynthesis on user gesture, respects mute/unmute, and never throws without speechSynthesis', () => {
    const ctx = createMockAudioContext('suspended');
    const { speech, createUtterance } = createMockSpeech([{ name: 'Tingting', lang: 'zh-CN' }]);
    speech.paused = true;
    const muteStates: boolean[] = [];
    const subtitles: Array<AnnouncementScript | null> = [];

    const announcer = createBusAnnouncer({
      getAudioContext: () => ctx,
      speech,
      createUtterance,
      onSubtitles: (s) => subtitles.push(s),
      onMuteChange: (m) => muteStates.push(m),
      chimeLeadMs: 0,
      interLangGapMs: 0,
    });

    // Gesture unlock resumes AudioContext, warms up silent buffer, resumes paused speech, and speaks 0-volume prime once
    expect(announcer.unlock()).toBe(true);
    expect(ctx.state).toBe('running');
    expect(ctx.getResumeCount()).toBe(1);
    expect(ctx.bufferSources).toHaveLength(1);
    expect(speech.getResumeCount()).toBe(1);
    expect(speech.spoken).toHaveLength(1);
    expect(speech.spoken[0].volume).toBe(0);

    // Repeated gesture calls do not re-prime speech unnecessarily
    announcer.unlock();
    expect(speech.spoken).toHaveLength(1);
    speech.finishCurrent();

    // Mute suppresses chime & TTS while keeping subtitles working
    expect(announcer.toggleMute()).toBe(true);
    expect(announcer.isMuted()).toBe(true);
    expect(muteStates).toEqual([true]);

    const oscBeforeMuteAnnounce = ctx.oscillators.length;
    const mutedRes = announcer.announce({
      phase: 'arrival',
      stationIndex: 5,
      stationName: '香雪大道（下中路口）',
    });
    expect(mutedRes.triggered).toBe(true);
    expect(ctx.oscillators.length).toBe(oscBeforeMuteAnnounce);
    expect(speech.spoken).toHaveLength(1); // zero new spoken utterances while muted
    expect(subtitles.at(-1)?.cn).toContain('香雪大道（下中路口）站到了');

    // Unmute restores chime & speech
    expect(announcer.toggleMute()).toBe(false);
    expect(muteStates).toEqual([true, false]);
    const unmutedRes = announcer.announce({
      phase: 'next_stop',
      stationIndex: 6,
      stationName: '黄埔区图书馆北门',
    });
    expect(unmutedRes.triggered).toBe(true);
    expect(ctx.oscillators.length).toBeGreaterThan(oscBeforeMuteAnnounce);
    expect(speech.spoken).toHaveLength(2);

    // Missing speechSynthesis never throws
    const headlessNoTts = createBusAnnouncer({
      getAudioContext: () => null,
      speech: null,
      chimeLeadMs: 0,
    });
    expect(() => headlessNoTts.unlock()).not.toThrow();
    expect(() =>
      headlessNoTts.announce({
        phase: 'departure',
        stationIndex: 0,
        stationName: '萝岗香雪（梅花世界）总站',
        nextStationName: '香雪公园',
      }),
    ).not.toThrow();

    announcer.dispose();
    headlessNoTts.dispose();
  });
});

describe('recorded announcements without device TTS', () => {
  it('plays spoken audio when speechSynthesis is unavailable', () => {
    const playRecorded = vi.fn(() => () => {});
    const announcer = createBusAnnouncer({
      speech: null, getAudioContext: () => null, chimeLeadMs: 0,
      playRecorded,
    } as Parameters<typeof createBusAnnouncer>[0] & { playRecorded: typeof playRecorded });
    announcer.announce({ phase: 'arrival', routeNo: '333', stationIndex: 1, stationName: '岭头' });
    expect(playRecorded).toHaveBeenCalledOnce();
    expect(playRecorded.mock.calls[0]).toBeDefined();
    announcer.dispose();
  });
});
