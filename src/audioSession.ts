export function requestPlaybackSession(nav: { audioSession?: { type: string } }, reset = false) {
  try {
    if (nav.audioSession) {
      if (reset) nav.audioSession.type = 'ambient';
      nav.audioSession.type = 'playback';
    }
  } catch { /* Older Safari may not expose a writable audio session. */ }
}
