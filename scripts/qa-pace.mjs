// QA 공통(2026-12-12). 고르기·밸브 열기는 앞 누름에서 1.2초가 지나야 받는다(src/tap-pace.js). QA도 학생처럼 한 박자 쉬고 누른다.
import {GAP} from '../src/tap-pace.js';
export const calm=page=>page.waitForTimeout(GAP+150);
/** 보일 때까지 기다리고, 한 박자 쉰 뒤 누른다. how: 'click'(마우스) 또는 'tap'(터치). */
export async function paced(page,locator,how='click'){await locator.waitFor();await calm(page);await locator[how]();}
export const pick=(page,name,how)=>paced(page,page.getByRole('button',{name,exact:true}),how);
/** 실험 뒤 먼저 묻는 「본 것」의 정답 글. 없는 의뢰는 null. */
export function seenAnswer(stageId,task){
 if(stageId==='flow')return task.seen?.answer??null;
 if(stageId==='weight')return task.direction>0?'늘었어요':'줄었어요';
 if(stageId!=='climate')return null;
 if(task.runStage)return '더 부풀었어요';
 const more=task.target>(task.baseline??1);
 return task.mode==='temperature'?(more?'커졌어요':'작아졌어요'):(more?'좁아졌어요':'넓어졌어요');
}
/** 무게·관측의 「본 것」에서 늘 틀린 보기. */
export const SEEN_SAME='그대로였어요';
/** 예상이 있는 의뢰인지는 자료에서 읽는다. 있으면 예상 칸이 뜰 때까지 기다렸다가 첫 보기를 고른다(시간 어림으로 건너뛰지 않는다). */
export const hasPrediction=(stageId,task)=>(stageId==='weight'&&task.predict===true)||(stageId==='climate'&&!task.runStage)||(stageId==='delivery'&&task.predict===true);
export async function predictFirst(page,stageId,task,how='click'){if(hasPrediction(stageId,task))await paced(page,page.locator('.weight-predict .choice, .climate-predict .choice, .delivery-predict .choice').first(),how);}
/** 12-22 2차: 공기 대시(생활 속 예를 달려서 확인)는 qa-student-review가 직접 달린다. 다른 점검은 「보기로 답하기」로 예전 보기를 연다. */
export const classicDash=context=>context.addInitScript(()=>{new MutationObserver(()=>document.querySelector('.air-dash .run-classic')?.click()).observe(document,{childList:true,subtree:true});});
