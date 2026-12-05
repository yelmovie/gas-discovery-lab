import { voiceLines } from './voice-lines.js';

// One active dialogue at a time. Late play promises must never restart a disposed line.
// Before the first tap or key the browser refuses play(); a line asked for then waits for that input instead of failing.
// If the input changes the screen (stop() runs), the waiting line is dropped.
// waitBefore(): ms to hold a new line while a reward sound still rings (stop() cancels the wait).
export function createNarration({ isMuted, duck = () => {}, makeAudio = () => new Audio(), doc = document, page = window, activated = () => page.navigator?.userActivation?.hasBeenActive ?? true, waitBefore = () => 0 }) {
  let player = null, request = 0, disposed = false, state = { id: null, status: 'idle' }, pending = null;
  const listeners = new Set();
  const emit = () => listeners.forEach(listener => listener(state));
  function stop() {
    request++; pending = null;
    const previous = player; player = null;
    if (previous) { previous.pause(); previous.removeAttribute('src'); previous.load(); }
    duck(false); state = { id: null, status: 'idle' }; emit();
  }
  async function play(id) {
    const line = voiceLines.find(item => item.id === id);
    stop();
    if (!line || disposed) return false;
    if (doc.hidden || isMuted()) { state = { id, status: 'muted' }; emit(); return false; }
    if (!activated()) { pending = id; return false; }
    const wait = waitBefore();
    if (wait > 0) { const held = request; await new Promise(resolve => setTimeout(resolve, wait)); if (held !== request || disposed) return false; }
    const token = request, audio = makeAudio(); player = audio;
    audio.preload = 'none'; audio.src = line.src;
    const finish = () => { if (token === request) stop(); };
    const fail = () => { if (token !== request) return; stop(); state = { id, status: 'error' }; emit(); };
    audio.addEventListener('ended', finish, { once: true });
    audio.addEventListener('error', fail, { once: true });
    // The portrait speaks only while sound is audible; buffering and pauses rest it.
    const audible = value => { if (token === request && player === audio && state.id === id && state.status === 'playing') { state = { id, status: 'playing', audible: value }; emit(); } };
    audio.addEventListener('playing', () => audible(!doc.hidden && !isMuted()));
    audio.addEventListener('waiting', () => audible(false));
    audio.addEventListener('pause', () => audible(false));
    state = { id, status: 'playing' }; duck(true); emit();
    try {
      await audio.play();
      if (token !== request) return false;
      if (disposed || doc.hidden || isMuted()) { stop(); return false; }
      state = { id, status: 'playing', audible: true }; emit();
      return true;
    } catch { fail(); return false; }
  }
  const hidden = () => { if (doc.hidden) stop(); };
  const muted = () => { if (isMuted()) stop(); };
  const input = () => setTimeout(() => { if (pending && !disposed && activated()) play(pending); }, 0);
  doc.addEventListener('visibilitychange', hidden); doc.addEventListener('change', muted);
  page.addEventListener('pointerup', input); page.addEventListener('keydown', input);
  page.addEventListener('pagehide', stop); page.addEventListener('popstate', stop); page.addEventListener('hashchange', stop);
  return {
    play, stop, get state() { return state; },
    subscribe(listener) { listeners.add(listener); listener(state); return () => listeners.delete(listener); },
    dispose() { disposed = true; stop(); listeners.clear(); doc.removeEventListener('visibilitychange', hidden); doc.removeEventListener('change', muted); page.removeEventListener('pagehide', stop); page.removeEventListener('popstate', stop); page.removeEventListener('hashchange', stop); page.removeEventListener('pointerup', input); page.removeEventListener('keydown', input); }
  };
}

export function mountNarrationControl(host, id, narration, { autoplay = true } = {}) {
  const line = voiceLines.find(item => item.id === id);
  if (!host || !line) return () => {};
  const row = document.createElement('span'); row.className = 'npc-dialogue-voice'; row.dataset.voiceId = id;
  row.style.cssText = 'display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px;max-width:100%;';
  const button = document.createElement('button'); button.type = 'button'; button.className = 'button secondary';
  const status = document.createElement('span'); status.setAttribute('role', 'status'); status.style.cssText = 'line-height:1.4;';
  row.append(button, status); host.append(row);
  let requested = false;
  const unsubscribe = narration.subscribe(state => {
    const active = state.id === id && state.status === 'playing';
    row.dataset.state = state.id === id ? state.status : 'idle';
    row.dataset.speaking = String(active && state.audible === true);
    button.textContent = active ? '음성 멈추기' : '다시 듣기';
    button.setAttribute('aria-label', `${line.speaker} 대사 ${active ? '멈추기' : '다시 듣기'}`);
    button.setAttribute('aria-pressed', String(active));
    status.textContent = !requested || state.id !== id ? '' : state.status === 'muted' ? '소리를 켜면 들을 수 있어요.' : state.status === 'error' ? '음성을 재생하지 못했어요.' : '';
  });
  button.addEventListener('click', () => {
    requested = true;
    if (narration.state.id === id && narration.state.status === 'playing') narration.stop();
    else narration.play(id);
  });
  if (autoplay) narration.play(id);
  return () => { unsubscribe(); row.remove(); };
}
