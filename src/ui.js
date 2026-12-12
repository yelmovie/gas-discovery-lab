import {emphasizeConcept} from './concept-focus.js';
import {icon} from './icons.js';
import {sound} from './audio.js';
import {tooFast} from './tap-pace.js';
export const SOLI_IMAGE='/assets/soli-character.webp';
export const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function html(markup){const t=document.createElement('template');t.innerHTML=markup.trim();return t.content.firstElementChild;}
export function button(text,fn,cls='button primary'){const b=html(`<button type="button" class="${cls}">${text}</button>`);b.addEventListener('click',fn);return b;}
export function announce(text){const live=document.querySelector('#live');if(live){live.textContent='';requestAnimationFrame(()=>live.textContent=text);}}
export function message(container,text,kind='hint'){container.innerHTML=`<div class="feedback ${kind}" role="status">${icon(kind==='success'?'check':'flask')}<span>${escapeHTML(text)}</span></div>`;announce(text);}
export function prop(name,cls='',alt=''){return `<img class="prop ${cls}" src="${name==='jar'?'/assets/visuals/air-jar-v2.webp':`/assets/prop-${name}.webp`}" alt="${alt}" draggable="false">`;}
export function portrait(npc,cls=''){return `<img class="npc-portrait ${cls}" src="/assets/${npc}-portrait.webp" alt="${{air:'여우 발명가 에어',lumi:'고양이 연구원 루미',popo:'다람쥐 관제원 포포'}[npc]}" draggable="false">`;}
export function openDialog(title,body,{wide=false,footer,close=true,onClose}={}){
 document.dispatchEvent(new Event('gas-dialog-open'));
 const focus=document.activeElement;
 const d=html(`<dialog class="dialog ${wide?'wide':''}" aria-label="${escapeHTML(title)}"><div class="dialog-head"><h2>${escapeHTML(title)}</h2>${close?`<button class="icon-button close-dialog" aria-label="닫기">${icon('close')}</button>`:''}</div><div class="dialog-body"></div><div class="dialog-foot"></div></dialog>`);
 d.querySelector('.dialog-body').append(typeof body==='string'?html(`<div>${body}</div>`):body);
 const end=()=>d.close();if(close)d.querySelector('.close-dialog').onclick=end;
 // 같은 일을 하는 닫기 버튼을 두 곳에 두지 않는다: 오른쪽 위 X가 있으면 아래 '닫기'는 만들지 않는다(2026-11-18).
 if(footer)d.querySelector('.dialog-foot').append(footer);else if(!close)d.querySelector('.dialog-foot').append(button('닫기',end,'button secondary'));
 // 브라우저 뒤로 가기로 화면이 바뀌면 열린 창도 닫는다(2026-11-21, 3-2a A).
 const pop=()=>{if(d.open)d.close();};addEventListener('popstate',pop);
 d.addEventListener('close',()=>{removeEventListener('popstate',pop);d.remove();focus?.isConnected&&focus.focus();onClose?.();},{once:true});
 d.addEventListener('click',e=>{if(e.target===d&&close){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
 document.body.append(d);d.showModal();return d;
}
export function buddy(npc,getText,voice=()=>{}){
 const box=html(`<aside class="buddy"><button class="buddy-button" aria-label="바람여우 솔이에게 힌트 받기" aria-expanded="false"><img src="${SOLI_IMAGE}" class="soli-portrait" alt=""><span class="buddy-label">솔이 힌트</span></button><div class="buddy-speech" hidden><div class="hint-heading"><strong>솔이와 생각해 봐요</strong><button class="hint-close icon-button" aria-label="힌트 닫기">${icon('close')}</button></div><p></p><div class="buddy-voice"></div><button class="button secondary hint-more">조금 더 알려줘</button></div></aside>`);
 const speech=box.querySelector('.buddy-speech'),trigger=box.querySelector('.buddy-button');let index=0,last='';
 function render(){const value=getText(),hints=Array.isArray(value)?value:[value];const key=hints.join('|');if(key!==last){index=0;last=key;}speech.querySelector('p').textContent=hints[Math.min(index,hints.length-1)];const more=speech.querySelector('.hint-more');more.hidden=hints.length<2;more.disabled=index>=hints.length-1;announce(speech.querySelector('p').textContent);voice(speech.querySelector('.buddy-voice'),speech.querySelector('p').textContent);}
 trigger.onclick=()=>{speech.hidden=!speech.hidden;trigger.setAttribute('aria-expanded',String(!speech.hidden));if(!speech.hidden){index=0;sound('hint');render();}else voice(speech.querySelector('.buddy-voice'),'');};
 speech.querySelector('.hint-more').onclick=()=>{const hints=getText();index=Array.isArray(hints)?Math.min(index+1,hints.length-1):0;render();};
 speech.querySelector('.hint-close').onclick=()=>{speech.hidden=true;voice(speech.querySelector('.buddy-voice'),'');trigger.setAttribute('aria-expanded','false');trigger.focus();};return box;
}
/** 고르기 선택지·카드 순서를 화면을 열 때마다 섞는다(정답이 늘 같은 자리에 오지 않게). */
export function shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function choices(options,onChoose,{selected=null,group='하나를 골라 눌러요',terms=[],pace=true}={}){const el=html(`<div class="choice-group" role="group" aria-label="${escapeHTML(group)}"></div>`);for(const option of options){const value=typeof option==='string'?option:option.value,label=typeof option==='string'?option:option.label;const b=button(`<span class="radio-dot"></span><span>${emphasizeConcept(label,terms)}</span>`,()=>{if(pace&&tooFast(el))return;el.querySelectorAll('button').forEach(x=>{x.classList.remove('selected');x.setAttribute('aria-pressed','false');});b.classList.add('selected');b.setAttribute('aria-pressed','true');onChoose(value);},'choice');b.setAttribute('aria-pressed',String(value===selected));if(value===selected)b.classList.add('selected');el.append(b);}return el;}
export function holdButton(el,onProgress,onComplete,signal){let start=0,frame=0,running=false,finished=false;const stop=()=>{running=false;cancelAnimationFrame(frame);if(!finished){onProgress(0);start=0;}};const tick=time=>{if(!running)return;if(el.disabled||signal?.aborted){stop();return;}const p=Math.min(1,(time-start)/1050);onProgress(p);if(p>=1){finished=true;running=false;onComplete();}else frame=requestAnimationFrame(tick);};const begin=e=>{if(finished||running||el.disabled||signal?.aborted)return;if(e.type==='keydown'&&!['Space','Enter'].includes(e.code))return;if(e.type==='keydown')e.preventDefault();start=performance.now();running=true;if(Number.isInteger(e.pointerId))el.setPointerCapture?.(e.pointerId);frame=requestAnimationFrame(tick);};el.addEventListener('pointerdown',begin,{signal});el.addEventListener('pointerup',stop,{signal});el.addEventListener('pointercancel',stop,{signal});el.addEventListener('lostpointercapture',stop,{signal});el.addEventListener('blur',stop,{signal});el.addEventListener('keydown',begin,{signal});el.addEventListener('keyup',stop,{signal});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();},{signal});window.addEventListener('blur',stop,{signal});signal?.addEventListener('abort',stop,{once:true});return stop;}
