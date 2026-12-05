// 이야기·엔딩 화면(2026-12-05 main.js에서 옮김, 동작은 그대로).
import {STORY} from './data.js';
import {voiceLines} from './voice-lines.js';
import {playStoryFilm} from './story-film.js';
import {store,persist} from './state.js';
import {button,portrait} from './ui.js';
import {icon} from './icons.js';

// 설정의 「이야기 다시 보기」로 들어왔으면 이야기가 끝난 뒤 그 화면으로 돌아간다.
let storyReturn=null;
export function rememberStoryReturn(route){storyReturn=route;}

// 인트로·파이널 장면 영상(2026-11-21): Google Flow(Veo)로 만든 8초 장면을 배경으로 틀고, 글(자막)과 목소리는 지금처럼 앱이 맡는다.
// 영상은 소리 없이 한 번 재생하고 마지막 장면에서 멈춘다. 움직임 줄이기면 마지막 장면 그림만, 영상을 못 열면 예전 그림으로 돌아간다.
function filmMarkup(name){return `<img class="scene-background scene-film" src="/assets/films-story/${name}-end.jpg" alt="">`;}
// 한 편 영상: 움직임 줄이기이거나 영상을 못 열었으면(filmFailed) 예전 카드 화면을 쓴다.
const filmFailed={};
const stillMode=()=>store.save.settings.reduceMotion===true||matchMedia('(prefers-reduced-motion: reduce)').matches;
function filmLines(ids){return ids.map(id=>voiceLines.find(l=>l.id===id)).filter(Boolean).map(l=>`${l.speaker}: ${l.text}`).join(' ');}
function startFilm(host,fallback){
 host.classList.add('has-film');
 const v=host.querySelector('video.scene-film');
 if(!v)return;
 v.muted=true;
 v.addEventListener('error',()=>{const img=document.createElement('img');img.className='scene-background';img.src=fallback;img.alt='';v.replaceWith(img);host.classList.remove('has-film');},{once:true});
 v.play().catch(()=>{});
}
const ENDING=[
 {title:'바람이 다시 흐르기 시작했어요',text:'직접 이은 관을 따라 공기가 흐르고, 멈췄던 시설이 다시 움직여요.'},
 {title:'내 증거가 마을을 바꾸었어요',text:'무게를 재고, 부피를 비교하고, 기체의 쓰임을 찾았어요. 다섯 연구시설이 모두 빛나요.'},
 {title:'이제 나는 공기 엔지니어!',text:'예측하고, 해 보고, 결과를 바꾸어 보았어요. 새로운 문제도 근거를 찾아 해결할 수 있어요.'}
];

// signal은 화면이 바뀔 때마다 새로 만들어지므로 부를 때마다 받아 온다.
export function storyScreens({navigate,signal,conversationPortrait,showCertificate}){
 function tryFilm(host,name,label,ids,route,onEnd){
  if(filmFailed[name]||stillMode())return false;
  playStoryFilm(host,{name,label,transcript:filmLines(ids),voiceOff:store.save.settings.voice===false,signal:signal(),onEnd,
   onFail:()=>{filmFailed[name]=true;navigate(route,{replace:true});}});
  return true;
 }
 function showStory(host,index){
  const finish=()=>{store.save.introSeen=true;persist();const target=storyReturn||{screen:'map'};storyReturn=null;navigate(target);};
  if(index===0&&tryFilm(host,'intro','이야기 영상: 기체 도시 대작전',['story-1','story-2','story-3','film-invite'],{screen:'story',index:0},finish))return;
  const shot=STORY[index];
  host.innerHTML=`${filmMarkup(`intro-${index+1}`)}<div class="scene-shade"></div><div class="story-layout">${conversationPortrait(shot.npc)}`
   +`<div class="story-card lab-panel"><h1 tabindex="-1">${shot.title}</h1><p>${shot.text}</p><div class="story-actions"></div></div></div>`;
  host.querySelector('.story-actions').append(button(index<2?`다음 이야기 ${icon('arrow')}`:`마을로 출발 ${icon('arrow')}`,
   ()=>{if(index<2)navigate({screen:'story',index:index+1});else finish();}));
  startFilm(host,`/assets/${shot.image}.webp`);
 }
 function showEnding(host,index){
  if(!store.save.finaleCompleted){navigate({screen:'map'},{replace:true});return;}
  if(index===0&&tryFilm(host,'final','마무리 영상: 우리가 해냈어요',['ending-1','ending-2','ending-3','film-cheer'],{screen:'ending',index:0},showCertificate))return;
  const shot=ENDING[index];
  host.innerHTML=`${filmMarkup(`final-${index+1}`)}<div class="ending-glow"></div>`
   +`<div class="ending-copy lab-panel"><h1 tabindex="-1">${shot.title}</h1><p>${shot.text}</p><div class="ending-actions"></div></div>`
   +`<div class="ending-friends">${portrait('air')}${portrait('lumi')}${portrait('popo')}</div>`;
  host.querySelector('.ending-actions').append(button(index<2?'다음 장면':'나의 인증서 만들기',
   ()=>index<2?navigate({screen:'ending',index:index+1}):showCertificate()));
  startFilm(host,'/assets/ending.webp');
 }
 return {showStory,showEnding};
}
