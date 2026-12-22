import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const root=new URL('../',import.meta.url);

test('footstep, stage-open and pickup files ship and are credited', async () => {
 for(const credits of [await fs.readFile(new URL('assets/CREDITS.md',root),'utf8'),await fs.readFile(new URL('public/assets/CREDITS.md',root),'utf8')]){
  for(const name of ['step-1','step-2','stage-open','stage-twinkle','pickup']){
   assert.ok((await fs.stat(new URL(`public/assets/audio/sfx/${name}.mp3`,root))).size>1000,name);
   assert.match(credits,new RegExp(`audio/sfx/${name}\\.mp3.*CC0`),name);
  }
 }
});

test('footsteps keep their own lane, the stage opening layers a sparkle, and the main theme follows a finished finale', async () => {
 const doc=new EventTarget();doc.hidden=false;globalThis.document=doc;
 const started=[],stopped=[];
 const param=v=>({value:v,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
 globalThis.AudioContext=class{constructor(){this.state='running';this.currentTime=10;this.destination={};}
  createGain(){const g={gain:param(1),connect(){},disconnect(){}};return g;}
  createOscillator(){return {frequency:param(1),connect(){},disconnect(){},start(){},stop(){}};}
  createBufferSource(){const s={playbackRate:param(1),connect(target){s.gain=target.gain;},disconnect(){},start:when=>started.push({file:s.buffer.file,when,rate:s.playbackRate.value,gain:s.gain.value}),stop(){stopped.push(s.buffer.file);}};return s;}
  decodeAudioData(b){return Promise.resolve({file:b.file,duration:.4});}resume(){return Promise.resolve();}suspend(){return Promise.resolve();}};
 globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>({file:String(url).split('/').pop()})});
 const players=[];
 globalThis.Audio=class{constructor(src){this.src=src;this.dataset={};this.paused=true;this.currentTime=0;this.volume=1;players.push(this);}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}};
 const audio=await import(`../src/audio.js?lanes-test`);
 const settings={music:true,sfx:true,musicVolume:35};
 audio.unlockAudio(settings);
 await audio.footstep();await audio.footstep();
 assert.deepEqual(started.map(s=>s.file),['step-1.mp3','step-2.mp3'],'the two steps alternate');
 for(const s of started){assert.ok(s.rate>=.95&&s.rate<=1.05,'rate within 5%');assert.equal(s.gain,audio.STEP_LEVEL);}
 audio.duckNarration(true);started.length=0;await audio.footstep();assert.equal(started[0].gain,audio.STEP_LEVEL/2,'half under a voice');audio.duckNarration(false);
 // The full-set jingle is the all-villains fanfare: footsteps and the finale overlay leave it ringing,
 // and the finale theme rises from silence underneath it.
 started.length=0;await audio.cue('card-complete');await audio.footstep();audio.sound('tap');await new Promise(r=>setTimeout(r,0));assert.equal(started.at(-1).file,'act-tap.mp3','a tap plays its own sample');audio.setFinaleOverlay(true);
 assert.deepEqual(stopped,[],'nothing stops the jingle');
 const rising=players.find(p=>p.dataset.track==='finale');
 assert.equal(rising.paused,false);assert.ok(rising.volume<.05,`finale starts near silence (${rising.volume})`);
 audio.setFinaleOverlay(false);
 started.length=0;audio.stageOpened();await new Promise(r=>setTimeout(r,0));
 assert.deepEqual(started.map(s=>[s.file,s.when]),[['stage-open.mp3',10],['stage-twinkle.mp3',10.12]]);
 audio.syncAudio({...settings,sfx:false});started.length=0;await audio.footstep();assert.equal(started.length,0,'SFX off');
 // SFX level: 100 % is the old level; 50 % halves cues and footsteps.
 audio.syncAudio({...settings,sfxVolume:50});started.length=0;await audio.footstep();await audio.cue('hit');assert.deepEqual(started.map(s=>+s.gain.toFixed(4)),[+(audio.STEP_LEVEL/2).toFixed(4),.305]);audio.syncAudio({...settings,sfxVolume:100});started.length=0;await audio.cue('hit');assert.equal(started[0].gain,.61);started.length=0;
 audio.syncAudio(settings);doc.hidden=true;await audio.footstep();assert.equal(started.length,0,'hidden tab');doc.hidden=false;
 // Finale screen: the finale theme plays once, then the main theme carries on at the same level (12-05 mix standard); changes glide over 0.25 s.
 const settle=()=>new Promise(r=>setTimeout(r,320)),BASE=.35*1.53;
 audio.setScreenMusic('finale');await settle();
 const finale=players.find(p=>p.dataset.track==='finale'),main=players.find(p=>p.dataset.track==='main');
 assert.equal(finale.paused,false);assert.equal(main.paused,true,'the main theme glides out, then pauses');
 finale.paused=true;finale.onended();
 assert.equal(main.paused,false,'main theme follows the finished finale');assert.ok(main.volume<.05,'and rises from silence');
 await settle();assert.ok(Math.abs(main.volume-BASE)<1e-9,`same level (${main.volume})`);
 audio.setScreenMusic('main');await settle();assert.ok(Math.abs(main.volume-BASE)<1e-9,'normal level after leaving');
 audio.setScreenMusic('finale');assert.equal(finale.paused,false,'a new visit starts the finale again');assert.equal(finale.currentTime,0);
 for(const key of ['AudioContext','fetch','Audio','document'])delete globalThis[key];
});

test('sound check 12-05: a repeated cue cuts the previous one, rewards hold a new voice line, music follows the unified mix standard', async () => {
 const doc=new EventTarget();doc.hidden=false;globalThis.document=doc;
 const started=[],stopped=[];let now=10;
 const param=v=>({value:v,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(t){this.value=t;}});
 globalThis.AudioContext=class{constructor(){this.state='running';this.destination={};}get currentTime(){return now;}
  createGain(){return {gain:param(1),connect(){},disconnect(){}};}
  createOscillator(){return {frequency:param(1),connect(){},disconnect(){},start(){},stop(){}};}
  createBufferSource(){const s={playbackRate:param(1),connect(t){s.gain=t.gain;},disconnect(){},start:when=>started.push({file:s.buffer.file,when}),stop(){stopped.push(s.buffer.file);}};return s;}
  decodeAudioData(b){return Promise.resolve({file:b.file,duration:1.4});}resume(){return Promise.resolve();}suspend(){return Promise.resolve();}};
 globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>({file:String(url).split('/').pop()})});
 const players=[];
 globalThis.Audio=class{constructor(src){this.src=src;this.dataset={};this.paused=true;this.currentTime=0;this.volume=1;players.push(this);}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}};
 const audio=await import(`../src/audio.js?sound-check`);
 audio.unlockAudio({music:true,sfx:true,musicVolume:35});
 await audio.cue('rotate');await audio.cue('rotate');
 assert.deepEqual(stopped,['act-rotate.mp3'],'the second rotate cuts the first instead of stacking');
 await audio.cue('tap');assert.equal(stopped.length,1,'other kinds keep ringing');
 assert.equal(audio.rewardWaitMs(),0);
 const ringing=audio.cue('award',{delay:.95});
 assert.ok(audio.rewardWaitMs()>900,'a reward reserves its time at once, before its file is ready');
 await ringing;assert.ok(audio.rewardWaitMs()>900);now+=3;assert.equal(audio.rewardWaitMs(),0,'and releases it when it ends');
 const main=players.find(p=>p.dataset.track==='main');
 const db=v=>20*Math.log10(v);
 const settle=()=>new Promise(r=>setTimeout(r,320));await settle();
 const plain=main.volume;audio.duckNarration(true);const mid=main.volume;await settle();const under=main.volume;audio.duckNarration(false);await settle();
 assert.ok(mid>under+.01,'the duck glides instead of dropping at once');
 // Voice files -13.45 LUFS at volume 1; music file -15.6 LUFS: 35 % x1.53 → -21.0 (7.5 LU under), x0.79 under a voice → -23.1 (9.6 LU under).
 assert.ok(Math.abs(-15.6+db(plain)-(-21.0))<.1,`music alone ${(-15.6+db(plain)).toFixed(1)} LUFS`);
 assert.ok(Math.abs(-15.6+db(under)-(-23.1))<.1,`music under a voice ${(-15.6+db(under)).toFixed(1)} LUFS`);
 audio.quietAudio(true);await settle();assert.equal(main.paused,true,'a concept clip stops the music');audio.quietAudio(false);assert.equal(main.paused,false,'and it comes back');assert.ok(main.volume<.1,'rising from silence');await settle();
 assert.equal(audio.VOICE_VOLUME,1);
 for(const key of ['AudioContext','fetch','Audio','document'])delete globalThis[key];
});

test('12-06: music volume goes through a GainNode (iPad ignores el.volume), and the wrong-answer cue is the new falling two-note file', async () => {
 const doc=new EventTarget();doc.hidden=false;globalThis.document=doc;
 globalThis.location={href:'https://gas.test/',origin:'https://gas.test'};
 const started=[],sources=[];
 const param=v=>({value:v,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(t){this.value=t;}});
 globalThis.AudioContext=class{constructor(){this.state='running';this.currentTime=10;this.destination={};}
  createGain(){return {gain:param(1),connect(){},disconnect(){}};}
  createMediaElementSource(el){const s={el,to:null,connect(g){s.to=g;return g;}};sources.push(s);return s;}
  createOscillator(){return {frequency:param(1),connect(){},disconnect(){},start(){},stop(){}};}
  createBufferSource(){const s={playbackRate:param(1),connect(t){s.gain=t.gain;},disconnect(){},start:when=>started.push({file:s.buffer.file,gain:s.gain.value}),stop(){}};return s;}
  decodeAudioData(b){return Promise.resolve({file:b.file,duration:.5});}resume(){return Promise.resolve();}suspend(){return Promise.resolve();}};
 globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>({file:String(url).split('/').pop()})});
 const players=[];
 globalThis.Audio=class{constructor(src){this.src=src;this.dataset={};this.paused=true;this.currentTime=0;this.volume=1;players.push(this);}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}};
 const audio=await import(`../src/audio.js?gain-route`);
 const settle=()=>new Promise(r=>setTimeout(r,320)),BASE=.35*1.53;
 audio.unlockAudio({music:true,sfx:true,musicVolume:35});await settle();
 const main=players.find(p=>p.dataset.track==='main'),gain=sources.find(s=>s.el===main)?.to.gain;
 assert.ok(gain,'the main theme is routed through a GainNode');
 assert.equal(main.volume,1,'el.volume stays at 1');
 assert.ok(Math.abs(gain.value-BASE)<1e-9,`gain ${gain.value}`);
 audio.duckNarration(true);await settle();assert.ok(Math.abs(gain.value-BASE*.79)<1e-9,'ducks on the gain');audio.duckNarration(false);await settle();
 audio.syncAudio({music:true,sfx:true,musicVolume:70});await settle();assert.ok(Math.abs(gain.value-1)<1e-9,'slider 70 % reaches 1');
 assert.equal(sources.filter(s=>s.el===main).length,1,'connected once per element');
 await audio.cue('retry');assert.deepEqual(started.at(-1),{file:'act-wrong.mp3',gain:1},'wrong answer plays the falling two-note file');
 // 12-22: 오답 대사와 같은 순간에 나는 오답음은 절반으로 줄고, 새 대사는 그 소리(0.5초)가 끝난 뒤에 시작한다.
 assert.ok(audio.rewardWaitMs()>0&&audio.rewardWaitMs()<=500,`a new line waits only as long as the cue (${audio.rewardWaitMs()} ms)`);
 audio.duckNarration(true);await audio.cue('retry');assert.equal(started.at(-1).gain,.5,'under a voice the wrong-answer cue drops to half');audio.duckNarration(false);
 assert.match(await fs.readFile(new URL('public/assets/CREDITS.md',root),'utf8'),/audio\/sfx\/act-wrong\.mp3/);
 for(const key of ['AudioContext','fetch','Audio','document','location'])delete globalThis[key];
});
