// 마무리 대결(2026-12-05, F4): 코어를 움직이기 전, 풍선 악당의 틀린 주장 셋을 다섯 시설의 증거 기록 중 하나로 반박한다.
// 틀려도 진행은 된다(다시 볼 곳 → 비교 단서 → 절반 풀이). 처음 고른 증거가 맞은 주장마다 별 하나:
// 다섯 기록 중 무작위로 골라 별 셋을 받을 확률은 1/125이다.
export const DUEL_CLAIMS=[
 {stage:'weight',say:'공기는 아무것도 없는 거야. 그러니 무게도 없지!',clue:'공기를 넣기 전과 넣은 뒤를 저울로 잰 기록은 어느 것일까요?',why:'공기를 더 넣으니 저울이 더 무거워졌어요. 공기에도 무게가 있어요.'},
 {stage:'climate',say:'공기는 데워도, 식혀도, 눌러도 부피가 그대로야!',clue:'온도와 누르는 힘을 바꾸며 부피를 비교한 기록은 어느 것일까요?',near:{engineering:'그 장치들도 공기의 부피를 이용했어요. 온도와 힘을 바꾸며 부피를 비교한 기록은 따로 있어요.'},why:'따뜻하게 하면 부피가 커지고, 누르면 부피가 작아졌어요.'},
 {stage:'delivery',say:'기체는 다 똑같아. 아무 기체나 넣어도 돼!',clue:'기체마다 다른 성질을 읽고 맞는 곳에 보낸 기록은 어느 것일까요?',why:'질소, 산소, 이산화 탄소는 성질이 달라서 쓰이는 곳도 달랐어요.'}
];
export const DUEL_RETRY='그 기록은 다른 것을 보여 줘요. 악당의 말과 같은 것을 잰 기록을 찾아봐요.';
// 틀린 횟수(이 주장에서)에 맞는 안내. 세 번째부터는 보기를 둘로 줄인다(halve). near: 아주 틀리지는 않은 기록(12-24 공작소 장치도 부피를 이용한다).
export function duelHint(claim,wrong,picked){
 if(wrong<=1)return {text:claim.near?.[picked]||DUEL_RETRY,halve:false};
 if(wrong===2)return {text:claim.clue,halve:false};
 return {text:'남은 두 기록 중에서 골라요. 악당의 말에 나오는 것을 직접 잰 기록이 답이에요.',halve:true};
}
const int=(v,max)=>Number.isInteger(v)&&v>=0?Math.min(v,max):null;
export function normalizeDuel(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const stars=int(value.stars,DUEL_CLAIMS.length),misses=int(value.misses,99);
 return stars===null||misses===null?null:{stars,misses};
}
// 다시 하면 별이 더 많은(같으면 덜 틀린) 판을 남긴다.
export function betterDuel(old,next){
 const a=normalizeDuel(old),b=normalizeDuel(next);
 if(!b)return a;if(!a)return b;
 return b.stars>a.stars||(b.stars===a.stars&&b.misses<a.misses)?b:a;
}
