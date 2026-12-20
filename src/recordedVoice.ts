import manifest from '../public/voice/manifest.json';
import type { AnnouncementScript } from './announcer.ts';
const files: Record<string, string> = manifest;
const normalize = (s: string) => s.replace(/[，。\s]/g, '');
const tokens = Object.keys(files).sort((a, b) => normalize(b).length - normalize(a).length);
export function recordedClips(text: string): string[] {
  let rest = normalize(text);
  const clips: string[] = [];
  while (rest) {
    const token = tokens.find(t => rest.startsWith(normalize(t)));
    if (!token) throw new Error('Missing voice clip: ' + rest);
    clips.push(files[token]);
    rest = rest.slice(normalize(token).length);
  }
  return clips;
}
export function createRecordedVoice(getContext: () => AudioContext | null, getOutput: () => AudioNode | null, onError?: () => void) {
  const buffers = new Map<string, Promise<AudioBuffer>>();
  const load = (url: string, ctx: AudioContext) => {
    if (!buffers.has(url)) buffers.set(url, fetch(url).then(r => {
      if (!r.ok) throw new Error('Voice download failed');
      return r.arrayBuffer();
    }).then(b => ctx.decodeAudioData(b)).catch(e => { buffers.delete(url); throw e; }));
    return buffers.get(url)!;
  };
  return (script: AnnouncementScript, end: () => void, fail: () => void) => {
    let stopped = false;
    const sources: AudioBufferSourceNode[] = [];
    const ctx = getContext();
    if (!ctx) { queueMicrotask(fail); return () => { stopped = true; }; }
    Promise.resolve().then(() => Promise.all(recordedClips(script.cn).map(url => load(url, ctx)))).then(list => {
      if (stopped) return;
      if (ctx.state !== 'running') throw new Error('Audio needs a user gesture');
      let time = ctx.currentTime + .05;
      list.forEach((buffer, i) => {
        const source = ctx.createBufferSource(); source.buffer = buffer;
        source.connect(getOutput() || ctx.destination);
        if (i === list.length - 1) source.onended = () => { if (!stopped) end(); };
        sources.push(source); source.start(time); time += buffer.duration;
      });
    }).catch(() => { if (!stopped) { onError?.(); fail(); } });
    return () => { stopped = true; sources.forEach(s => { s.onended = null; try { s.stop(); } catch { /* Already ended. */ } }); };
  };
}
