import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGES} from '../src/data.js';
import {completeStage,stageOutcome} from '../src/model.js';
import {freshSave,validateSave} from '../src/state.js';
import {conceptFor,stageConcepts} from '../src/concept-clips.js';

const endings={flow:'flow',weight:'weight',climate:'pressure',delivery:'extinguisher',engineering:'engineering'};
const menus={flow:['flow'],weight:['weight'],climate:['temperature','pressure'],
 delivery:['nitrogen','oxygen','carbon','extinguisher'],engineering:['pressure','temperature','car','engineering']};

function finish(save,stage,index){
 const wasComplete=completeStage(save,stage.id);
 const list=save.evidence[stage.id],taskId=stage.tasks[index].id;
 if(!list.some(e=>e.taskId===taskId))list.push({taskId,summary:'관찰 기록'});
 return stageOutcome(save,stage,index,wasComplete);
}

for(const stage of STAGES){
 test(stage.name+' · 중간 의뢰, 이어 하기, 첫 완료와 재도전',()=>{
  let save=freshSave();
  const last=stage.tasks.length-1,films=[];
  for(let i=0;i<=last;i++){
   save=validateSave(JSON.parse(JSON.stringify(save)));
   const result=finish(save,stage,i);
   assert.equal(result.nextIndex,i===last?-1:i+1);
   assert.equal(result.finished,i===last);
   assert.equal(result.justFinished,i===last);
   if(result.justFinished)films.push(conceptFor(stage,result.reviewTask).id);
   if(i<last){
    assert.equal(result.reviewTask,null);
    assert.equal(finish(save,stage,i).justFinished,false);
   }
  }
  assert.deepEqual(films,[endings[stage.id]]);
  const restored=validateSave(JSON.parse(JSON.stringify(save)));
  for(let i=0;i<=last;i++){
   const retry=finish(restored,stage,i);
   assert.equal(retry.justFinished,false);
   assert.equal(retry.nextIndex,i===last?-1:i+1);
   assert.equal(retry.reviewTask,i===last?stage.tasks[last]:null);
  }
  assert.deepEqual(stageConcepts(stage).map(c=>c.id),menus[stage.id]);
 });
 test(stage.name+' · 마지막 번호를 먼저 풀어도 모든 의뢰를 마쳐야 대표 영상이 열린다',()=>{
  const save=freshSave(),last=stage.tasks.length-1;
  save.settings.adminUnlockAll=true;
  const early=finish(save,stage,last);
  assert.equal(early.justFinished,false);
  assert.equal(early.reviewTask,null);
  assert.equal(early.nextIndex,0);
  let result;
  for(let i=0;i<last;i++)result=finish(save,stage,i);
  assert.equal(result.justFinished,true);
  assert.equal(result.nextIndex,-1);
  assert.equal(conceptFor(stage,result.reviewTask).id,endings[stage.id]);
 });
}
