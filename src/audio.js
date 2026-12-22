import { createThemeEffects } from './theme-effects.js';
let filmOn=false,ctx,active=[],config={music:true,sfx:true,musicVolume:35,sfxVolume:100},quiet=false,narrating=false,started=false;
// SFX level (settings, 0-100 %, default 100 = the level before the slider existed) multiplies every effect lane: UI tones, cues, card sounds, footsteps.
const sfxLevel=()=>{const v=Number(config.sfxVolume);return Number.isFinite(v)?Math.min(100,Math.max(0,v))/100:1;};
const effects = createThemeEffects('gas', () => ({ enabled: config.sfx, muted: quiet, volume: .75*sfxLevel() }));
// Suno tracks (originals in references/suno). The main theme loops; the finale plays once and then rests.
const musicFiles={main:'/assets/audio/bgm/main-theme.mp3',finale:'/assets/audio/bgm/final-theme.mp3'};
// BGM·대사 크기: 9~16번 통일 기준(_shared/AUDIO-MIX-STANDARD-20261205.md, 사용자 결정). 대사 -13.5 LUFS, BGM은 기본 35 %에서 -21.0(대사보다 7.5 LU 아래),
// 대사 중 -23.1(9.6 LU 아래). 크기 변화는 0.25초에 걸쳐, 영상(이야기·개념)이 도는 동안 BGM은 멈춘다.
// 효과음은 -21(조작)·-19(성공·보상)·-20(악당전) LUFS 근처, 피크는 -1 dBTP 아래(docs/reviews/SCORE-20261205.md 소리 검사).
export const VOICE_VOLUME=1;
const MUSIC={base:1.53,voice:.79},GLIDE=250,glides=new Map();
// BGM 크기를 GLIDE ms에 걸쳐 바꾼다. 멈출 때도 내려간 뒤 멈추고, 다시 날 때는 0에서 올라온다.
// iPad 사파리는 el.volume을 무시한다: 같은 출처 BGM은 공용 AudioContext의 GainNode로 크기를 바꾸고(요소당 한 번 연결),
// AudioContext가 없거나 연결이 안 되면(다른 출처·오류) 예전처럼 el.volume을 쓴다(_shared/AUDIO-REMAINING-FIX-20261206.md B).
const routes=new WeakMap();
function route(a){if(routes.has(a))return routes.get(a);let g=null;try{if(ctx?.createMediaElementSource&&new URL(a.src,location.href).origin===location.origin){const src=ctx.createMediaElementSource(a);g=ctx.createGain();src.connect(g);g.connect(ctx.destination);a.volume=1;}}catch{g=null;}routes.set(a,g);return g;}
const level=a=>{const g=route(a);return g?g.gain.value:a.volume;};
function setLevel(a,v){const g=route(a);if(g)g.gain.value=v;else a.volume=v;}
function glide(a,to,done){clearInterval(glides.get(a));glides.delete(a);const from=level(a),t0=performance.now();if(Math.abs(to-from)<.003){setLevel(a,to);done?.();return;}glides.set(a,setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/GLIDE);setLevel(a,from+(to-from)*k);if(k>=1){clearInterval(glides.get(a));glides.delete(a);done?.();}},25));}
function stopTrack(a,now){if(a.paused)return;a.dataset.stopping='1';if(now){clearInterval(glides.get(a));glides.delete(a);a.pause();return;}glide(a,0,()=>{if(a.dataset.stopping)a.pause();});}
function startTrack(a,to){delete a.dataset.stopping;if(a.paused){clearInterval(glides.get(a));glides.delete(a);setLevel(a,0);if(routes.get(a)&&ctx.state!=='running')ctx.resume().catch(()=>{});a.play().catch(()=>{});}glide(a,to);}
const players={};let screenTrack='main',overlay=false,finaleDone=false,jingleEnd=0,fadeFrom=0,fadeTimer=0;
function init(){if(ctx)return;try{ctx=new AudioContext();}catch{/* Audio is optional; interactions remain available. */}}
function stopNotes(list){for(const n of list){try{n.stop();n.disconnect();}catch{}}list.length=0;}
function player(track){let a=players[track];if(!a){a=players[track]=new Audio(musicFiles[track]);a.dataset.track=track;a.loop=track==='main';a.preload='auto';a.onended=()=>{if(track==='finale'){finaleDone=true;syncMusic();}};}return a;}
function syncMusic(){
 let track=overlay?'finale':screenTrack,level=1;
 // Once the finale theme has played through, the main theme carries on under the finale window, ending or certificate (same level: 12-05 mix standard).
 if(track==='finale'&&finaleDone)track='main';
 for(const [name,a] of Object.entries(players))if(name!==track)stopTrack(a,document.hidden);
 if(!started||filmOn||quiet||!config.music||config.musicVolume<=0||document.hidden){if(players[track])stopTrack(players[track],document.hidden||!started);return;}
 const a=player(track);
 // Ducked under character voices; concept clips (quiet) and story films stop it.
 // While the full-set card jingle still rings, the finale theme rises from 0 over 1.2 s instead of cutting it.
 const fade=fadeFrom?Math.min(1,(performance.now()-fadeFrom)/1200):1;
 startTrack(a,Math.min(1,config.musicVolume/100*MUSIC.base)*level*fade*(narrating?MUSIC.voice:1));
}
function setTrack(nextScreen,nextOverlay){const before=overlay?'finale':screenTrack,after=nextOverlay?'finale':nextScreen;screenTrack=nextScreen;overlay=nextOverlay;if(after!==before&&after==='finale'){finaleDone=false;if(players.finale)players.finale.currentTime=0;}syncMusic();}
// 소리 있는 이야기 영상이 도는 동안(영상 속 배경음이 대신한다) 앱 배경음을 멈춘다.
export function filmAudio(value){filmOn=value;syncMusic();}
export function setScreenMusic(track){setTrack(track==='finale'?'finale':'main',overlay);}
export function setFinaleOverlay(value){
 clearInterval(fadeTimer);fadeFrom=0;
 if(value&&ctx&&ctx.currentTime<jingleEnd){fadeFrom=performance.now();fadeTimer=setInterval(()=>{if(performance.now()-fadeFrom>=1200){clearInterval(fadeTimer);fadeFrom=0;}syncMusic();},60);}
 setTrack(screenTrack,Boolean(value));
}
export function syncAudio(settings){config={...settings};effects.sync();syncMusic();if(ctx&&(!config.sfx||quiet))stopNotes(active);}
export function unlockAudio(settings){started=true;init();effects.unlock();ctx?.resume().catch(()=>{});syncAudio(settings);preloadFootsteps();if(ctx)for(const kind of ['tap','rotate','connect','pump','success','retry','award','hint'])cueBuffer(kind);}
// Activity sounds (2026-12-01): each kind of handling has its own CC0 sample or ElevenLabs effect (assets/CREDITS.md).
// A kind without a file, or a file that fails to load, keeps the themed tone.
export function sound(kind='tap'){ if(!ctx)return; if(cueFiles[kind])cue(kind); else effects.play(kind); }
// Map encounter cues: CC0 samples (assets/CREDITS.md) on the same SFX switch, mute and hidden-tab rules.
// They may layer (swing, then hit); a file that fails falls back to the themed tone.
// No victory jingle: the finale theme starts 2.9 s after the last hit and every library jingle is longer than the gap.
const cueFiles={attack:'attack-swing.mp3',hit:'hit-light.mp3',finish:'hit-heavy.mp3',exit:'villain-exit.mp3',appear:'villain-appear.mp3',contact:'hurt-bump.mp3'};
// Levels from each file's measured loudness (earshot, 2026-12-05) so every kind lands near its target above.
const cueLevel={attack:1.01,hit:0.61,finish:1.26,exit:0.77,appear:0.99,contact:1.06};
const cueFallback={attack:'tap',hit:'tap',finish:'success',contact:'retry'};
// Achievement card cues (map-reward-cards.js, same CC0 library): fly in and out, reveal (the two rarest cards use the longer jingle),
// land in the slot, full set. The full-set jingle is the all-villains fanfare: the finale theme fades in under it (setFinaleOverlay).
Object.assign(cueFiles,{'card-whoosh':'card-whoosh.mp3','card-reveal':'card-reveal.mp3','card-epic':'card-epic.mp3','card-slot':'card-slot.mp3','card-complete':'card-complete.mp3'});
Object.assign(cueLevel,{'card-whoosh':0.99,'card-reveal':1.0,'card-epic':0.88,'card-slot':0.55,'card-complete':0.98});
// Stage opening (soft open, then a sparkle 0.12 s later) and the mountain-trail record pickup, same library.
Object.assign(cueFiles,{'stage-open':'stage-open.mp3','stage-twinkle':'stage-twinkle.mp3',pickup:'pickup.mp3'});
Object.assign(cueLevel,{'stage-open':0.68,'stage-twinkle':0.62,pickup:0.71});
// 오답(retry): 12-06 코드 합성 「부-붐」 내려가는 두 음(act-wrong.mp3). 예전 act-retry(Kenney question_002)는 성공 차임처럼 들렸다(earshot).
Object.assign(cueFiles,{tap:'act-tap.mp3',rotate:'act-rotate.mp3',connect:'act-connect.mp3',pump:'act-pump.mp3',success:'act-success.mp3',retry:'act-wrong.mp3',award:'act-award.mp3',hint:'act-hint.mp3',air:'act-air.mp3',fizz:'act-fizz.mp3',measure:'act-measure.mp3',fan:'act-fan.mp3',balloon:'act-balloon.mp3'});
Object.assign(cueLevel,{tap:0.62,rotate:1.02,connect:0.53,pump:0.72,success:0.84,retry:1.0,award:0.89,hint:1.27,air:0.73,fizz:0.67,measure:0.49,fan:1.02,balloon:1.2});
Object.assign(cueFallback,{tap:'tap',rotate:'rotate',connect:'connect',pump:'pump',success:'success',retry:'retry',award:'award',hint:'hint',air:'pump',fizz:'success',measure:'tap',fan:'success',balloon:'pump'});
const buffers=new Map(),lastOf={},lengths={};
// 성공·보상·카드 소리: 대사 중이면 절반으로, 울리는 동안 새로 시작할 대사는 끝난 뒤로 미룬다(rewardWaitMs).
// 12-22: 오답음·힌트음도 같은 규칙. 오답 대사 첫 0.5초가 오답음(대사보다 3~6 dB 아래)에 묻히고 합친 피크가 0 dBFS를 넘었다.
const REWARD=new Set(['success','award','card-reveal','card-epic','card-complete','stage-open','stage-twinkle','retry','hint']);let rewardEnd=0;
export function rewardWaitMs(){return ctx?Math.max(0,(rewardEnd-ctx.currentTime)*1000):0;}
const cueAllowed=()=>Boolean(ctx)&&config.sfx!==false&&!quiet&&!document.hidden;
function cueBuffer(kind){if(!buffers.has(kind))buffers.set(kind,fetch(`/assets/audio/sfx/${cueFiles[kind]}`).then(r=>{if(!r.ok)throw Error(kind);return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b)).then(b=>{lengths[kind]=b.duration;return b;}).catch(()=>{buffers.delete(kind);return null;}));return buffers.get(kind);}
export function preloadCues(){if(ctx)for(const kind of Object.keys(cueFiles))cueBuffer(kind);}
export async function cue(kind,{delay=0,rate=1}={}){
 if(!cueFiles[kind]){sound(kind);return;}
 if(!cueAllowed())return;
 const at=ctx.currentTime+delay;if(REWARD.has(kind))rewardEnd=Math.max(rewardEnd,at+(lengths[kind]||1.5)/rate);
 const buffer=await cueBuffer(kind);
 if(!cueAllowed()||ctx.state!=='running')return;
 if(!buffer){if(cueFallback[kind])effects.play(cueFallback[kind]);return;}
 const source=ctx.createBufferSource(),gain=ctx.createGain();
 source.buffer=buffer;source.playbackRate.value=rate;gain.gain.value=cueLevel[kind]*sfxLevel()*(narrating&&REWARD.has(kind)?.5:1);
 lengths[kind]=buffer.duration;if(REWARD.has(kind))rewardEnd=Math.max(rewardEnd,Math.max(ctx.currentTime,at)+buffer.duration/rate);
 // 같은 소리를 빠르게 다시 내면 앞 소리를 짧게 줄여 끊는다(연타로 겹겹이 쌓여 커지지 않게).
 const prev=lastOf[kind];if(prev){try{prev.gain.gain.setTargetAtTime(0,Math.max(ctx.currentTime,at),.015);prev.source.stop(Math.max(ctx.currentTime,at)+.05);}catch{}}lastOf[kind]={source,gain};
 source.connect(gain);gain.connect(ctx.destination);
 source.onended=()=>{source.disconnect();gain.disconnect();active=active.filter(x=>x!==source);if(lastOf[kind]?.source===source)delete lastOf[kind];};
 active.push(source);source.start(Math.max(ctx.currentTime,at));
 if(kind==='card-complete')jingleEnd=Math.max(ctx.currentTime,at)+buffer.duration/rate;
}
export function stageOpened(){cue('stage-open');cue('stage-twinkle',{delay:.12});}
// Footsteps (map walk, mountain trail): their own lane. They stop nothing and nothing stops them; the two steps
// alternate with a slight rate change, and drop to half under a character voice.
const stepFiles=['step-1.mp3','step-2.mp3'],steps=new Map();
// Footsteps sit at about -30 LUFS (files -25), well under the music.
export const STEP_LEVEL=.57;let stepTurn=0;
function stepBuffer(file){if(!steps.has(file))steps.set(file,fetch(`/assets/audio/sfx/${file}`).then(r=>{if(!r.ok)throw Error(file);return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b)).catch(()=>{steps.delete(file);return null;}));return steps.get(file);}
// Warm both steps where walking starts, so the first step lands on time.
export function preloadFootsteps(){if(ctx)for(const file of stepFiles)stepBuffer(file);}
export async function footstep({rate=1}={}){
 if(!cueAllowed()||ctx.state!=='running')return;
 const buffer=await stepBuffer(stepFiles[stepTurn++%2]);
 if(!buffer||!cueAllowed()||ctx.state!=='running')return;
 const source=ctx.createBufferSource(),gain=ctx.createGain();
 source.buffer=buffer;source.playbackRate.value=rate*(.95+Math.random()*.1);gain.gain.value=STEP_LEVEL*(narrating?.5:1)*sfxLevel();
 source.connect(gain);gain.connect(ctx.destination);
 source.onended=()=>{source.disconnect();gain.disconnect();};
 source.start();
}
export function quietAudio(value){quiet=value;syncAudio(config);}
// iPad: 전화·잠금 뒤 'interrupted'로 멈춘 AudioContext를 다음 터치에 다시 깨운다(GainNode로 가는 BGM이 그 위에서 난다).
document.addEventListener('pointerdown',()=>{if(ctx&&ctx.state!=='running'&&!document.hidden)ctx.resume().catch(()=>{});});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopNotes(active);ctx?.suspend().catch(()=>{});syncMusic();}else{ctx?.resume().catch(()=>{});syncAudio(config);}});

export function duckNarration(value){narrating=value;syncAudio(config);}
