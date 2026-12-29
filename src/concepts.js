import {bindConceptFocus,emphasizeConcept} from './concept-focus.js';
import {html,button,openDialog,escapeHTML} from './ui.js';
import {quietAudio,sound} from './audio.js';
import {icon} from './icons.js';
import {narration} from './game-voices.js';
import {CONCEPT_CLIPS,CONCEPT_WORDS,CONCEPT_LABELS,CONCEPT_SECONDS,CUE_SECONDS,cueAt,conceptVoice} from './concept-clips.js';

export function conceptFor(stage,task){
 const id=stage.id==='climate'?task.mode:stage.id==='delivery'?({nitrogen:'nitrogen',oxygen:'oxygen',carbon:task.id.endsWith('4')?'extinguisher':'carbon'})[task.gas]:task.concept||stage.id;
 const clips=CONCEPT_CLIPS;
 return {id,title:clips[id][0],cues:clips[id][1]};
}

// Discovery is saved before opening. A broken/blocked video can never trap a learner.
export function openConcept(stage,task,{nextLabel='활동으로 돌아가기',onNext=()=>{},signal,reward='',fromMission=false}={}){
 const clip=conceptFor(stage,task),asset=ext=>`/assets/concepts-v2/${clip.id}.${ext}`;
 const body=html(`<section class="concept-player"><div class="concept-frame"><video playsinline muted preload="metadata" poster="${asset('webp')}" aria-label="${escapeHTML(clip.title)}"></video><img class="concept-end" src="${asset('webp')}" alt="${escapeHTML(clip.title)}의 마지막 장면" hidden><button class="button primary concept-play">${icon('arrow')} 영상 재생</button></div><div class="concept-caption" role="status" aria-live="polite"></div><div class="concept-meta"><span>${escapeHTML(reward||`직접 발견한 과학 · ${CONCEPT_SECONDS}초`)}</span><span class="concept-dots" aria-hidden="true"><i></i><i></i><i></i></span></div><div class="concept-fallback" hidden></div></section>`);
 const footer=html('<div class="concept-actions"></div>');let closed=false,failed=false,bufferTimer=0,last=-1,visiblePlaying=false;
 let releaseFocus=()=>{},mediaRequest=null,mediaUrl=null;
 // Each caption cue is read once by the stage character; the muted clip waits while a line is still speaking.
 const voiced=new Set(),lineId=i=>conceptVoice(clip.id,i);let release=()=>{},held=false;
 // The clip pauses a little before its next scene while a line is still speaking, so the paused frame keeps the burned-in caption of that line.
 const HOLD_LEAD=.6;
 function speak(i){if(closed||failed||i<0||voiced.has(i))return;voiced.add(i);narration.play(lineId(i));}
 function unhold(){release();release=()=>{};held=false;chrome();}
 function hold(){if(closed)return;unhold();held=true;video.pause();chrome();let off=()=>{};off=narration.subscribe(s=>{if(s.id===lineId(last)&&s.status==='playing')return;queueMicrotask(()=>{off();release=()=>{};held=false;if(!closed&&!failed)start();});});release=()=>off();}
 function userPause(){unhold();narration.stop();voiced.delete(last);}
 function releaseMedia(){
  mediaRequest?.abort();mediaRequest=null;
  if(mediaUrl){URL.revokeObjectURL(mediaUrl);mediaUrl=null;}
 }
 const video=body.querySelector('video'),play=body.querySelector('.concept-play'),end=body.querySelector('.concept-end'),caption=body.querySelector('.concept-caption'),fallback=body.querySelector('.concept-fallback');
 const dialog=openDialog(clip.title,body,{wide:true,footer,onClose:cleanup});dialog.classList.add('concept-dialog');
 if(fromMission){
  // 닫기와 건너뛰기를 한 버튼으로 유지한다. 재생·일시 정지·로딩 실패 중에도 보인다.
  dialog.classList.add('mission-film');
  const skip=dialog.querySelector('.close-dialog');
  skip.className='button secondary concept-skip';
  skip.setAttribute('aria-label','건너뛰기');
  skip.innerHTML=`건너뛰기 ${icon('skip')}`;
  video.preload='auto';
 }
 const replay=button('다시 보기',()=>{unhold();narration.stop();voiced.clear();if(failed){failed=false;fallback.hidden=true;load();}else{video.currentTime=0;cue(0);start();}},'button secondary');
 const next=button(`${nextLabel} ${icon('arrow')}`,()=>{dialog.close();onNext();});footer.append(replay,next);
 function cue(index){if(index===last)return;last=index;caption.textContent=clip.cues[index];body.querySelectorAll('.concept-dots i').forEach((d,i)=>d.classList.toggle('on',i===index));}
 function update(){const target=Math.min(2,Math.floor(video.currentTime/CUE_SECONDS)),ahead=Math.min(2,Math.floor((video.currentTime+HOLD_LEAD)/CUE_SECONDS));if(ahead>last&&!video.paused&&narration.state.id===lineId(last)&&narration.state.status==='playing'){hold();return;}cue(target);if(!video.paused)speak(target);}
 function fail(){if(closed||failed)return;failed=true;dialog.classList.remove('film-captions');held=false;mediaRequest?.abort();releaseFocus();clearTimeout(bufferTimer);video.pause();end.hidden=false;play.hidden=true;fallback.hidden=false;fallback.innerHTML=`<p>영상 대신 핵심 장면을 살펴봐요.</p><ol>${clip.cues.map(c=>`<li>${emphasizeConcept(c,words)}</li>`).join('')}</ol>`;cue(2);quietAudio(false);chrome();}
 // 재생 중에는 상단의 닫기 또는 건너뛰기만 남긴다.
 function chrome(){dialog.classList.toggle('is-playing',!failed&&(held||!video.paused));}
 function arm(){if(closed||failed)return;clearTimeout(bufferTimer);bufferTimer=setTimeout(fail,6000);}
 async function start(){if(closed||failed)return;end.hidden=true;try{await video.play();if(closed){video.pause();return;}play.hidden=true;play.textContent='잠깐 멈추기';quietAudio(true);}catch{if(!closed){play.hidden=false;play.textContent='영상 재생';quietAudio(false);chrome();}}}
 play.onclick=()=>video.paused?start():(userPause(),video.pause(),play.textContent='이어서 보기',quietAudio(false));
 video.addEventListener('click',()=>{if(!video.paused||held){userPause();video.pause();play.hidden=false;play.textContent='이어서 보기';quietAudio(false);}});
 let autoStarted=false;video.addEventListener('loadeddata',()=>{clearTimeout(bufferTimer);if(!autoStarted){autoStarted=true;if(fromMission||!matchMedia('(prefers-reduced-motion: reduce)').matches){if(document.hidden)visiblePlaying=true;else start();}}});
 video.addEventListener('playing',()=>{clearTimeout(bufferTimer);quietAudio(true);if(!failed)dialog.classList.add('film-captions');chrome();speak(last);});video.addEventListener('waiting',arm);video.addEventListener('error',fail);
 video.addEventListener('timeupdate',update);video.addEventListener('seeked',update);video.addEventListener('ended',()=>{
  if(closed||!dialog.open)return;
  clearTimeout(bufferTimer);play.hidden=true;chrome();cue(2);quietAudio(false);
  if(fromMission)dialog.close();else next.focus({preventScroll:true});
  sound('success');
 });
 function visibility(){if(document.hidden){visiblePlaying=!video.paused;video.pause();clearTimeout(bufferTimer);}else if(visiblePlaying){visiblePlaying=false;start();}}
 document.addEventListener('visibilitychange',visibility);
 function cleanup(){closed=true;releaseFocus();unhold();if(clip.cues.some((_,i)=>narration.state.id===lineId(i)))narration.stop();clearTimeout(bufferTimer);video.pause();video.removeAttribute('src');video.load();releaseMedia();document.removeEventListener('visibilitychange',visibility);signal?.removeEventListener('abort',dismiss);quietAudio(false);}
 function dismiss(){dialog.close();}signal?.addEventListener('abort',dismiss,{once:true});
 async function load(){
  releaseMedia();
  const request=new AbortController();mediaRequest=request;
  autoStarted=false;last=-1;cue(0);play.hidden=fromMission;arm();releaseFocus();
  releaseFocus=bindConceptFocus(body,video,{steps:labels.map((term,i)=>({at:cueAt(i),term})),terms:words,caption,anchor:body.querySelector('.concept-frame')});
  try{
   // These short local clips must also seek on static hosts without HTTP Range support.
   const response=await fetch(asset(video.canPlayType('video/webm; codecs="vp9"')?'webm':'mp4'),{signal:request.signal});
   if(!response.ok)throw new Error('Concept clip unavailable');
   const blob=await response.blob();
   if(closed||failed||request.signal.aborted)return;
   mediaUrl=URL.createObjectURL(blob);video.src=mediaUrl;
  }catch(error){if(error.name!=='AbortError')fail();}
 }
 const words=CONCEPT_WORDS[clip.id];
 const labels=CONCEPT_LABELS[clip.id];
 load();
 video.addEventListener('pause',()=>{quietAudio(false);chrome();});
 return dialog;
}
