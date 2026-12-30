// 개념영상 한 편의 자막·장면 이름표·강조어. 앱(src/concepts.js)과 영상 제작(films/)이 같이 읽는다.
// 영상 길이와 자막 장면 경계는 여기 한 곳에서 정하고, films/ 렌더와 tests/concept-clips.test.mjs가 맞는지 검사한다.
export const CONCEPT_SECONDS=12;
export const CUE_SECONDS=4;
export const cueAt=index=>index*CUE_SECONDS;
export const CONCEPT_CLIPS={
 flow:['공기가 길을 따라 움직여요',['펌프에서 공기를 보내요.','관이 이어져 있으면 공기가 팬까지 이동해요.','이동하는 공기가 팬을 밀어 돌려요.']],
 weight:['기체에도 무게가 있어요',['같은 단단한 용기를 빈 저울의 0점에 맞추어 재요.','용기는 그대로 두고 공기만 더 넣으면 무게가 늘어요.','공기를 빼면 무게가 줄어요. 기체에도 무게가 있어요.']],
 temperature:['온도에 따라 부피가 달라져요',['입구를 막아 기체의 양은 같게 유지해요.','따뜻하게 하면 기체가 차지하는 공간이 커져요.','다시 차갑게 하면 부피가 작아져요. 기체가 생기거나 사라진 건 아니에요.']],
 pressure:['압력과 기체의 부피',['공기가 새지 않는 피스톤이에요. 기체의 양은 같아요.','온도를 유지하고 더 세게 누르면 공기가 차지하는 공간이 줄어요.','산꼭대기처럼 압력이 낮으면 봉지가 부풀어요.']],
 nitrogen:['질소와 식품 포장',['과자 포장에 질소를 넣어요.','질소는 다른 물질과 쉽게 반응하지 않아요.','이 성질을 이용해 과자가 쉽게 변하지 않도록 도와요.']],
 oxygen:['호흡에 필요한 산소',['호흡 지원실은 숨 쉬기를 돕는 곳이에요.','산소는 사람의 호흡에 필요한 기체예요.','그래서 호흡 지원실에 산소를 보내요.']],
 carbon:['탄산음료 속 이산화 탄소',['이산화 탄소를 물에 녹여 탄산음료를 만들어요.','뚜껑을 열면 녹아 있던 이산화 탄소가 빠져나와요.','눈에 보이는 작은 기포가 되어 위로 올라와요.']],
 extinguisher:['불이 타는 것을 돕지 않아요',['이산화 탄소는 불이 타는 것을 돕지 않아요.','이 성질을 이용하는 소화기가 있어요.','성질을 보고 알맞은 기체를 골라요.']],
 engineering:['공기의 성질로 움직이는 장치',['눌린 공기는 다시 커지면서 구슬을 밀어내요.','공기가 나가면 수레는 반대쪽으로 움직여요.','따뜻하게 하면 기체가 차지하는 공간이 커져요.']],
 car:['공기는 뒤로, 자동차는 앞으로',['풍선에 공기를 모으고 출구를 뒤로 향하게 해요.','공기가 뒤로 빠져나가요.','공기가 뒤로 나가면서 자동차는 앞으로 움직여요.']]
};
export function conceptFor(stage,task){
 const id=stage.id==='climate'?task.mode:stage.id==='delivery'?({nitrogen:'nitrogen',oxygen:'oxygen',carbon:task.id.endsWith('4')?'extinguisher':'carbon'})[task.gas]:task.concept||stage.id;
 const clips=CONCEPT_CLIPS;
 return {id,title:clips[id][0],cues:clips[id][1]};
}

// 같은 영상을 쓰는 의뢰가 여럿이어도 모아 보기에서는 한 번만 보인다.
export function stageConcepts(stage){
 const clips=new Map();
 for(const task of stage.tasks){
  const clip=conceptFor(stage,task);
  if(!clips.has(clip.id))clips.set(clip.id,{...clip,task});
 }
 return [...clips.values()];
}

// 마지막 장면은 온도 실험의 녹음을 다시 쓴다. 예전 풍선 승강기 녹음은 재생하지 않는다.
export const conceptVoice=(id,i)=>id==='engineering'&&i===2?'concept-temperature-2':'concept-'+id+'-'+(i+1);
export const CONCEPT_WORDS={flow:['공기','관','이동'],weight:['0점','공기','무게'],temperature:['기체의 양','따뜻','부피','차갑'],pressure:['기체의 양','온도','힘','압력','부풀'],nitrogen:['질소','반응'],oxygen:['산소','호흡'],carbon:['이산화 탄소','녹아','기포'],extinguisher:['이산화 탄소','불이 타는 것을 돕지','성질'],engineering:['눌린 공기','반대쪽','따뜻','공간'],car:['공기','뒤로','자동차','앞으로']};
export const CONCEPT_LABELS={flow:['공기 보내기','관을 따라 이동','팬 돌리기'],weight:['0점 맞추기','공기 넣기','기체의 무게'],temperature:['같은 양','따뜻할 때','차가울 때'],pressure:['같은 양','누르는 힘','낮은 압력'],nitrogen:['질소 넣기','쉽게 반응하지 않음','식품 포장'],oxygen:['호흡 지원실','산소와 호흡','산소 보내기'],carbon:['물에 녹은 기체','빠져나오는 기체','기포 관찰'],extinguisher:['기체의 성질','소화기에 이용','기체 골라 쓰기'],engineering:['눌린 공기','나가는 공기','따뜻한 공기'],car:['출구를 뒤로','공기는 뒤로','자동차는 앞으로']};
