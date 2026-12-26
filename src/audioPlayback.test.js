import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { requestPlaybackSession } from './audioSession.ts';
import { recordedClips } from './recordedVoice.ts';
import { buildGuangzhouBusScript } from './announcer.ts';

describe('iPad audio session and packaged speech', () => {
  it('requests playback and can reset a stale Safari audio category', () => {
    const changes = [];
    const nav = { audioSession: { set type(value) { changes.push(value); } } };
    requestPlaybackSession(nav);
    requestPlaybackSession(nav, true);
    expect(changes).toEqual(['playback', 'ambient', 'playback']);
    expect(() => requestPlaybackSession({})).not.toThrow();
  });
  it('covers real route departure, next stop, arrival and terminal scripts with audio files', async () => {
    const { ROUTE_396 } = await import('./routes396.js');
    const { LOCAL_ROUTES } = await import('./localRoutes.js');
    const source = readFileSync(new URL('./bus327.js', import.meta.url), 'utf8');
    const route327 = Function('return (' + source.match(/const CONFIG = ([\s\S]*?);/)[1] + ')')();
    const verified = new Set();
    for (const route of [route327, ROUTE_396, ...LOCAL_ROUTES]) {
      for (const dir of Object.values(route.directions)) {
        dir.stations.forEach((stationName, stationIndex) => {
          for (const phase of ['departure', 'next_stop', 'arrival', 'terminal']) {
            const script = buildGuangzhouBusScript({ phase, routeNo: route.routeNo, stationName, stationIndex, terminusName: dir.stations.at(-1), nextStationName: dir.stations[Math.min(stationIndex + 1, dir.stations.length - 1)] });
            const clips = recordedClips(script.cn);
            expect(clips.length).toBeGreaterThan(0);
            clips.forEach(url => {
              if (verified.has(url)) return;
              verified.add(url);
              const bytes = readFileSync(new URL('../public' + url, import.meta.url));
              expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
              expect(bytes.length).toBeGreaterThan(1000);
            });
          }
        });
      }
    }
  });
});
