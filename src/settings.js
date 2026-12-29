import {SETTINGS_CONTENT as C} from './settingsContent.js';
import {store,persist,resetProgress,setTeacherPreview} from './state.js';
import {APP} from './data.js';
import {html,button,openDialog,escapeHTML,announce} from './ui.js';
import {icon} from './icons.js';
import {syncAudio,sound} from './audio.js';
import {narration} from './game-voices.js';
import {prepareOffline,offlineReady} from './offline.js';
import {teacherSheetHTML} from './achievement.js';
import {playbackToolsVisible,setPlaybackToolsVisible} from './experiment-player.js';
const paragraphs=items=>items.map(s=>`<p>${escapeHTML(s)}</p>`).join('');
function download(content,name,type='application/json'){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function exportResearch(){download(JSON.stringify({app:APP.name,version:APP.version,exportedAt:new Date().toISOString(),record:store.save},null,2),'기체도시-나의연구기록.json');}
export function openSettings(actions){
 const body=html(`<div class="settings-content" data-science-settings><div class="science-settings-body"><section class="science-settings-audio" aria-label="소리와 화면 설정"><div class="sound-row"><label for="music-toggle">배경 음악</label><button id="music-toggle" type="button" role="switch" class="switch" aria-checked="${store.save.settings.music}"><span></span><b></b></button></div><label class="volume-row" for="music-volume">배경 음악 크기<input id="music-volume" type="range" min="0" max="100" step="5" value="${store.save.settings.musicVolume}" ${store.save.settings.music?'':'disabled'}><output for="music-volume">${store.save.settings.musicVolume}%</output></label><div class="sound-row"><label for="sfx-toggle">효과음</label><button id="sfx-toggle" type="button" role="switch" class="switch" aria-checked="${store.save.settings.sfx}"><span></span><b></b></button></div><label class="volume-row" for="sfx-volume">효과음 크기<input id="sfx-volume" type="range" min="0" max="100" step="5" value="${store.save.settings.sfxVolume??100}" ${store.save.settings.sfx?'':'disabled'}><output for="sfx-volume">${store.save.settings.sfxVolume??100}%</output></label><div class="sound-row"><label for="voice-toggle">목소리</label><button id="voice-toggle" type="button" role="switch" class="switch" aria-checked="${store.save.settings.voice!==false}"><span></span><b></b></button></div><div class="sound-row"><label for="motion-toggle">배경 움직임 줄이기</label><button id="motion-toggle" type="button" role="switch" class="switch" aria-checked="${store.save.settings.reduceMotion===true}"><span></span><b></b></button></div></section><section class="science-settings-actions" aria-label="바로 가기"><button class="button secondary replay-story">이 모험을 하는 이유 다시 보기</button><button class="button secondary research-bag">${icon('book')} 나의 연구 가방</button>${store.save.finaleCompleted?`<button class="button secondary replay-ending">엔딩 다시 보기</button><button class="button secondary get-certificate">인증서 받기</button>`:''}<button class="button secondary npc-talk">에어와 친구들 이야기</button><div class="welcome-voice-row"><button class="button secondary welcome-voice" aria-pressed="false">안내 목소리 듣기</button><small>AI 생성 음성</small></div><button class="button secondary settings-wide open-mission">공기 장치 미션</button></section><details><summary>앱 정보 · 배움과 보상</summary>${C.about.map(([a,b])=>`<p><strong>${a}</strong><br>${b}</p>`).join('')}<p class="signature">${C.signature}</p></details><details><summary>학생용 가이드</summary>${paragraphs(C.student)}</details><details><summary>교사용 가이드</summary>${paragraphs(C.teacher)}<details><summary>성취기준</summary><p>${C.standardIntro}</p>${C.standards.map(([code,text])=>`<p><strong>[${code}]</strong><br>${text}</p>`).join('')}</details><details><summary>교사용 도구</summary>
 <div class="sound-row">
  <label for="playback-tools-toggle">자동재생 버튼 표시</label>
  <button id="playback-tools-toggle" type="button" class="switch" role="switch" aria-checked="${playbackToolsVisible}" aria-describedby="playback-tools-help"><span></span><b>${playbackToolsVisible?'켜짐':'꺼짐'}</b></button>
 </div>
 <p id="playback-tools-help">모든 의뢰에서 자동재생 버튼과 배속을 볼 수 있어요. 새로고침하면 다시 숨겨져요.</p>
 <p>버튼 하나로 모든 미션의 모든 단계를 한꺼번에 열어요. 시연 중 실험·배지·초안은 별도 임시 기록에만 남으며 학생 저장을 바꾸지 않아요.</p><button class="button secondary admin-unlock" aria-pressed="${store.save.settings.adminUnlockAll}"></button><p>수업 시연용 편의 기능이며 보안 비밀번호가 아니에요. 다시 누르면 학생의 원래 진행으로 돌아가요.</p><button class="button secondary prepare-offline">교실 오프라인 준비</button><p class="offline-status microcopy">${offlineReady?'준비 완료 · 이 브라우저에서 연결 없이 진행할 수 있어요.':'인터넷이 연결되어 있을 때 그림과 활동을 이 브라우저에 준비해요.'}</p><button class="button secondary achievement-sheet-open">성취 기록 한 장 보기 · 인쇄</button><button class="button secondary export-record">${icon('download')} 연구 기록 내려받기</button>${store.problem?'<button class="button secondary recover-record">원래 저장 파일 내려받기</button>':''}</details></details><details><summary>이미지·소리·저작권 고지</summary>${paragraphs(C.credits)}<details><summary>자료 출처 모아 보기</summary>${paragraphs(C.sources)}</details>${paragraphs(C.copyright)}</details></div></div>`);
 const footer=html('<div class="settings-footer"></div>');const reset=button('탐구 기록 초기화',()=>{
  const confirmBody=html('<div><p>별명·진행·배지·탐구 기록이 이 브라우저에서 지워져요. 소리 설정은 남아요.</p></div>');const buttons=html('<div class="confirm-buttons"></div>');const confirm=openDialog('탐구 기록을 초기화할까요?',confirmBody,{footer:buttons});const cancel=button('취소',()=>confirm.close(),'button secondary');buttons.append(cancel,button('기록 지우기',()=>{if(!resetProgress()){announce(store.problem);openDialog('기록을 지우지 않았어요',`<p>${escapeHTML(store.problem)}</p>`);return;}confirm.close();dialog.close();actions.reset();},'button danger'));requestAnimationFrame(()=>cancel.focus());
 },'button subtle');footer.append(reset);/* 닫기는 아래 「닫기」와 Esc만(바깥 눌러 닫기·× 없음, 2026-11-22 16곳 통일) */const dialog=openDialog('설정',body,{footer,close:false});dialog.querySelector('.dialog-foot').classList.add('science-settings-footer');dialog.querySelector('.close-dialog')?.remove();footer.append(button('닫기',()=>dialog.close(),'button primary'));
 const sync=()=>{persist();syncAudio(store.save.settings);actions.updateControls();};
 function updateSwitches(){const motion=body.querySelector('#motion-toggle');motion.setAttribute('aria-checked',String(store.save.settings.reduceMotion===true));motion.setAttribute('aria-label','배경 움직임 줄이기');motion.querySelector('b').textContent=store.save.settings.reduceMotion?'켜짐':'꺼짐';for(const key of ['music','sfx','voice']){const b=body.querySelector(`#${key}-toggle`),value=store.save.settings[key]!==false;b.setAttribute('aria-checked',String(value));b.querySelector('b').textContent=value?'켜짐':'꺼짐';b.setAttribute('aria-label',{music:'배경 음악',sfx:'효과음',voice:'목소리'}[key]);}body.querySelector('#music-volume').disabled=!store.save.settings.music;body.querySelector('#sfx-volume').disabled=!store.save.settings.sfx;const admin=body.querySelector('.admin-unlock');admin.setAttribute('aria-pressed',String(store.save.settings.adminUnlockAll));admin.textContent=store.save.settings.adminUnlockAll?'모두 열림 · 다시 누르면 닫기':'관리자 전체 해금';}
 for(const key of ['music','sfx','voice'])body.querySelector(`#${key}-toggle`).onclick=()=>{store.save.settings[key]=store.save.settings[key]===false;if(key==='voice'&&!store.save.settings.voice)narration.stop();sync();updateSwitches();sound();};
 body.querySelector('#motion-toggle').onclick=()=>{store.save.settings.reduceMotion=!store.save.settings.reduceMotion;sync();updateSwitches();};
 body.querySelector('#music-volume').oninput=e=>{store.save.settings.musicVolume=Number(e.target.value);body.querySelector('output[for=music-volume]').textContent=e.target.value+'%';sync();};
 body.querySelector('#sfx-volume').oninput=e=>{store.save.settings.sfxVolume=Number(e.target.value);body.querySelector('output[for=sfx-volume]').textContent=e.target.value+'%';sync();};
 body.querySelector('#sfx-volume').onchange=()=>sound();
 const playbackTools=body.querySelector('#playback-tools-toggle');
 playbackTools.onclick=()=>{
  setPlaybackToolsVisible(!playbackToolsVisible);
  playbackTools.setAttribute('aria-checked',String(playbackToolsVisible));
  playbackTools.querySelector('b').textContent=playbackToolsVisible?'켜짐':'꺼짐';
 };
 body.querySelector('.admin-unlock').onclick=()=>{setTeacherPreview(!store.demo);sync();updateSwitches();dialog.close();actions.accessChanged();};
 body.querySelector('.replay-story').onclick=()=>{dialog.close();actions.story();};
 body.querySelector('.replay-ending')?.addEventListener('click',()=>{dialog.close();actions.ending();});
 body.querySelector('.get-certificate')?.addEventListener('click',()=>{dialog.close();actions.certificate();});
 // 첫 화면에서 옮긴 항목(2026-11-22): 친구들 이야기, 안내 목소리(첫 화면 환영 인사와 같은 음성), 공기 장치 미션.
 body.querySelector('.npc-talk').onclick=()=>{dialog.close();actions.friends();};
 body.querySelector('.open-mission').onclick=()=>{dialog.close();actions.mission();};
 const welcome=body.querySelector('.welcome-voice');
 welcome.onclick=()=>{if(narration.state.id==='welcome'&&narration.state.status==='playing')narration.stop();else narration.play('welcome');};
 const stopWatch=narration.subscribe(state=>{const on=state.id==='welcome'&&state.status==='playing';welcome.textContent=on?'음성 멈추기':'안내 목소리 듣기';welcome.setAttribute('aria-pressed',String(on));if(state.id==='welcome'&&state.status==='muted')announce('목소리를 켜면 들을 수 있어요.');else if(state.id==='welcome'&&state.status==='error')announce('음성을 재생하지 못했어요.');});
 dialog.addEventListener('close',()=>{stopWatch();if(narration.state.id==='welcome')narration.stop();},{once:true});
 body.querySelector('.research-bag').onclick=actions.research;
 body.querySelector('.export-record').onclick=exportResearch;
 body.querySelector('.achievement-sheet-open').onclick=()=>{dialog.close();openAchievementSheet();};
 body.querySelector('.recover-record')?.addEventListener('click',()=>download(store.recovery||localStorage.getItem(APP.saveKey)||'{}','기체도시-원래저장기록.json'));
 body.querySelector('.prepare-offline').onclick=async e=>{const target=e.currentTarget,status=body.querySelector('.offline-status');target.disabled=true;status.textContent='오프라인 그림과 활동을 준비하고 있어요…';try{await prepareOffline((done,total)=>{status.textContent=`그림과 활동을 준비해요 · ${done} / ${total}`;});status.textContent='준비 완료 · 인터넷 연결이 끊겨도 이 브라우저에서 모험할 수 있어요.';}catch(error){status.textContent=error.message+' 배포 폴더로 실행 중인지도 확인해 주세요.';}finally{target.disabled=false;}};
 updateSwitches();return dialog;
}
// 교사용 성취 기록 한 장(2026-12-01). 화면에서는 창으로 보고, 인쇄할 때는 이 표만 한 장에 찍는다. 기기 밖으로 보내지 않는다.
export function openAchievementSheet(){
 const sheet=teacherSheetHTML(store.save),footer=html('<div></div>');
 footer.append(button(`${icon('download')} 인쇄 / PDF 저장`,()=>{const page=html(`<div class="record-print">${sheet}</div>`);document.body.append(page);document.documentElement.classList.add('print-record');
  const done=()=>{page.remove();document.documentElement.classList.remove('print-record');removeEventListener('afterprint',done);};addEventListener('afterprint',done);window.print();setTimeout(()=>{if(!matchMedia('print').matches)done();},1000);},'button primary'));
 openDialog('성취 기록 요약',html(`<div class="achievement-sheet-view">${sheet}</div>`),{wide:true,footer});
}
