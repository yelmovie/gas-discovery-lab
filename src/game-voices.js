import { createNarration, mountNarrationControl } from './narration.js';
import { voiceLines } from './voice-lines.js';
import { store } from './state.js';
import { duckNarration, rewardWaitMs, VOICE_VOLUME } from './audio.js';
export const narration = createNarration({ isMuted: () => store.save.settings.voice === false, duck: duckNarration, waitBefore: rewardWaitMs,
  makeAudio: () => { const audio = new Audio(); audio.volume = VOICE_VOLUME; return audio; } });
const controls = new WeakMap();
export function attachVoice(host, id, signal, autoplay = true) {
  if (!host) return;
  controls.get(host)?.();
  const cleanup = mountNarrationControl(host, id, narration, { autoplay });
  controls.set(host, cleanup);
  signal?.addEventListener('abort', cleanup, { once: true });
  return cleanup;
}
export function voiceForText(host, text, signal) {
  controls.get(host)?.();
  controls.delete(host);
  narration.stop();
  const line = voiceLines.find(line => line.text === text);
  if (line) attachVoice(host, line.id, signal);
}
// 나오던 말이 끝난 뒤 run을 부른다(12-25). 적어도 ms는 기다리고, 소리를 받아 오다 멈춰도 5초만 더 기다린다. 돌려준 함수를 부르면 그만둔다.
export function afterVoice(ms, run) {
  let timer = 0;
  const check = left => { if (left && narration.state.status === 'playing') timer = setTimeout(check, 200, left - 1); else run(); };
  timer = setTimeout(check, ms, 25);
  return () => clearTimeout(timer);
}
// Modal video/settings interrupt the current dialogue without restarting it on close.
document.addEventListener('gas-dialog-open', () => narration.stop());
document.addEventListener('play', event => { if (event.target instanceof HTMLMediaElement) narration.stop(); }, true);
