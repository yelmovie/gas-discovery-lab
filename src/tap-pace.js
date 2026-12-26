// 연타 무시(2026-12-12, 막 눌러 통과 막기): 앞 누름에서 1.2초가 지나기 전에 이어 누른 고르기·밸브 시험은 받지 않는다.
// 벌점·기록·기다리라는 표시는 없고, 한 박자 쉬고 누르면 그대로 받는다. 관 돌리기·펌프·끌기처럼 빨리 눌러도 되는 조작은 막지 않는다.
export const GAP=1200;
let previous=-Infinity,latest=-Infinity,first=false;
/** 앞 누름(previousTap)과 이번 누름(thisTap) 사이가 GAP보다 짧으면 연타. 시각은 ms. */
export function rushed(previousTap,thisTap){return thisTap-previousTap<GAP;}
if(typeof addEventListener==='function'){
 // 첫 손가락이 닿은 채 다른 손가락이 누르면 첫 손가락은 쉬는 손바닥이다. 앞 누름으로 세지 않는다(12-27).
 addEventListener('pointerdown',e=>{if(!e.isTrusted)return;if(e.isPrimary||!first)previous=latest;latest=e.timeStamp;first=e.isPrimary;},{capture:true,passive:true});
 // 키보드로 고르면 누름 시각이 없다. 예전 누름 간격으로 막지 않게 비운다.
 addEventListener('keydown',()=>{previous=latest=-Infinity;},{capture:true,passive:true});
}
/** 지금 누름이 연타면 true를 돌려주고, 활동 화면이 「천천히」 한 줄을 보이게 알린다. */
export function tooFast(el){if(!rushed(previous,latest))return false;el?.dispatchEvent(new CustomEvent('gas-rushed',{bubbles:true}));return true;}
