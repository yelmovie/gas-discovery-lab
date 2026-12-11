import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createNarration } from '../src/narration.js';
import { voiceLines } from '../src/voice-lines.js';
function fixture(firstPlay) {
 const doc=new EventTarget(),page=new EventTarget();doc.hidden=false;
 let muted=false;const audios=[],duck=[];
 class FakeAudio extends EventTarget { play(){this.playing=true;return this.pending||Promise.resolve();} pause(){this.playing=false;} removeAttribute(){this.src='';} load(){} }
 const player=createNarration({doc,page,isMuted:()=>muted,duck:value=>duck.push(value),makeAudio:()=>{const a=new FakeAudio();if(!audios.length&&firstPlay)a.pending=firstPlay;audios.push(a);return a;}});
 return {player,doc,page,audios,duck,setMuted:value=>muted=value};
}
test('새 대사는 이전 음성을 멈추고 끝나면 배경음 억제를 해제한다', async()=>{
 const f=fixture();await f.player.play('welcome');assert.equal(f.audios[0].playing,true);assert.equal(f.duck.at(-1),true);
 await f.player.play('story-2');assert.equal(f.audios[0].playing,false);assert.equal(f.audios[1].playing,true);
 f.audios[1].dispatchEvent(new Event('ended'));assert.equal(f.player.state.status,'idle');assert.equal(f.duck.at(-1),false);f.player.dispose();
});
test('음소거·숨긴 탭·화면 이동은 재생을 중단하고 새 재생도 막는다',async()=>{
 const f=fixture();f.setMuted(true);assert.equal(await f.player.play('map-next-flow'),false);assert.equal(f.audios.length,0);
 f.setMuted(false);await f.player.play('map-next-flow');f.doc.hidden=true;f.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(f.audios[0].playing,false);assert.equal(await f.player.play('map-next-weight'),false);
 f.doc.hidden=false;await f.player.play('map-next-weight');f.setMuted(true);f.doc.dispatchEvent(new Event('change'));assert.equal(f.audios.at(-1).playing,false);
 f.setMuted(false);await f.player.play('map-next-climate');f.page.dispatchEvent(new Event('pagehide'));assert.equal(f.audios.at(-1).playing,false);f.player.dispose();
});
test('늦은 play 완료와 실패는 새 대사의 상태를 덮어쓰지 않는다',async()=>{
 let resolve;const f=fixture(new Promise(r=>resolve=r));const first=f.player.play('welcome');
 const old=f.audios[0];await f.player.play('story-2');resolve();assert.equal(await first,false);
 old.dispatchEvent(new Event('error'));assert.equal(f.player.state.id,'story-2');assert.equal(f.player.state.status,'playing');f.player.dispose();
});
test('말하기 표시는 소리가 실제로 날 때만 켜지고 버퍼링·일시정지에서는 쉰다',async()=>{
 const f=fixture();await f.player.play('welcome');const first=f.audios[0];assert.equal(f.player.state.audible,true);
 first.dispatchEvent(new Event('waiting'));assert.equal(f.player.state.status,'playing');assert.equal(f.player.state.audible,false);
 first.dispatchEvent(new Event('playing'));assert.equal(f.player.state.audible,true);
 first.dispatchEvent(new Event('pause'));assert.equal(f.player.state.audible,false);
 await f.player.play('story-2');first.dispatchEvent(new Event('waiting'));assert.equal(f.player.state.id,'story-2');assert.equal(f.player.state.audible,true);f.player.dispose();
});
test('자동재생 차단은 오류 상태로 돌아오고 글의 진행을 막지 않는다',async()=>{
 const f=fixture(Promise.reject(new Error('NotAllowedError')));assert.equal(await f.player.play('welcome'),false);assert.equal(f.player.state.status,'error');assert.equal(f.duck.at(-1),false);f.player.dispose();
});
test('33개 파일의 출처·SHA와 화면 대사 카탈로그가 일치한다',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../docs/VOICE-PROVENANCE-20261110.json',import.meta.url),'utf8'));assert.equal(manifest.lines.length,33);
 for(const line of manifest.lines){const data=readFileSync(new URL('../'+line.target,import.meta.url));assert.equal(createHash('sha256').update(data).digest('hex'),line.sha256,line.id);if(!line.supersededBy)assert.equal(voiceLines.find(x=>x.id===line.id).text,line.text);}
});
test('2026-11-18 ElevenLabs 채움 음원은 출처·SHA·화면 글자가 일치하고 모든 대사 파일이 있다',()=>{
 const fill=JSON.parse(readFileSync(new URL('../docs/VOICE-FILL-20261118.json',import.meta.url),'utf8'));
 for(const line of fill.lines){const v=voiceLines.find(x=>x.id===line.key);assert.ok(v,line.key);assert.equal(v.text,line.text,line.key);assert.equal(v.src,'/'+line.file.replace(/^public\//,''),line.key);const data=readFileSync(new URL('../'+line.file,import.meta.url));assert.equal(createHash('sha256').update(data).digest('hex'),line.sha256,line.key);}
 for(const v of voiceLines)readFileSync(new URL('../public'+v.src,import.meta.url));
 assert.equal(new Set(voiceLines.map(v=>v.text)).size,voiceLines.length);
});
test('첫 입력 전 대사는 거부되지 않고 기다렸다가 입력 뒤 한 번 나오며, 그 입력이 화면을 바꾸면 버린다',async()=>{
 const doc=new EventTarget(),page=new EventTarget();doc.hidden=false;let active=false;const audios=[];
 class FakeAudio extends EventTarget { play(){this.playing=true;return Promise.resolve();} pause(){this.playing=false;} removeAttribute(){} load(){} }
 const player=createNarration({doc,page,isMuted:()=>false,activated:()=>active,makeAudio:()=>{const a=new FakeAudio();audios.push(a);return a;}});
 assert.equal(await player.play('welcome'),false);assert.equal(audios.length,0);assert.equal(player.state.status,'idle');
 active=true;page.dispatchEvent(new Event('pointerup'));await new Promise(r=>setTimeout(r,5));
 assert.equal(audios.length,1);assert.equal(player.state.id,'welcome');
 active=false;await player.play('story-2');player.stop();active=true;page.dispatchEvent(new Event('keydown'));await new Promise(r=>setTimeout(r,5));
 assert.equal(audios.length,1,'screen change drops the waiting line');player.dispose();
});

test('a line held behind a reward sound starts after it, and stop() during the wait drops it', async () => {
 const doc=new EventTarget();doc.hidden=false;const page=new EventTarget();const audios=[];
 class A extends EventTarget{play(){this.playing=true;return Promise.resolve();}pause(){}removeAttribute(){}load(){}}
 let wait=40;const player=createNarration({doc,page,isMuted:()=>false,waitBefore:()=>wait,makeAudio:()=>{const a=new A();audios.push(a);return a;}});
 const first=player.play(voiceLines[0].id);assert.equal(audios.length,0,'nothing starts while the reward rings');
 assert.equal(await first,true);assert.equal(audios.length,1);
 const second=player.play(voiceLines[1].id);player.stop();assert.equal(await second,false);assert.equal(audios.length,1,'a stopped wait never plays');
 wait=0;assert.equal(await player.play(voiceLines[1].id),true);assert.equal(audios.length,2);
 player.dispose();
});
