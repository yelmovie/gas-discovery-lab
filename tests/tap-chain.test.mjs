import test from 'node:test';import assert from 'node:assert/strict';
import {STAGES,GASES,WEIGHT_BASIS,CLIMATE_BASIS} from '../src/data.js';
const tasks=STAGES.flatMap(s=>s.tasks);
// 12-12 오후(막 눌러 통과 막기): 고르기마다 정답이 보기에 있고, 보기는 셋이며, 조작 화면 글은 80자 안이다.
test('본 것·결론·근거 고르기: 정답이 보기 셋 안에 있고 글이 짧다',()=>{
 for(const t of tasks.filter(t=>t.seen)){assert.equal(t.seen.options.length,3);assert.ok(t.seen.options.includes(t.seen.answer),t.id);assert.ok(t.seen.question.length<=80&&t.seen.retry.length<=80,t.id);}
 for(const b of [WEIGHT_BASIS,CLIMATE_BASIS]){assert.equal(b.options.length,3);assert.ok(b.options.includes(b.answer));assert.ok(!b.retry.includes(b.answer));}
 for(const t of STAGES.find(s=>s.id==='weight').tasks){assert.equal(t.choices.length,3,t.id);assert.ok(t.choices.includes(t.answer),t.id);assert.ok(t.transfer.length<=80,t.id);for(const [k,v] of Object.entries(t.wrongHints||{})){assert.ok(t.choices.includes(k),k);assert.ok(!v.includes(t.answer),v);}}
});
// 12-22 2차(반복 질문 줄이기): 「어떻게 알았나요?」는 시설 첫 의뢰 두 곳에만, 「본 것 고르기」는 핵심 두 곳에만.
test('반복 질문은 핵심에만 남는다',()=>{
 assert.deepEqual(tasks.filter(t=>t.askBasis).map(t=>t.id),['weight-1','climate-1']);
 assert.deepEqual(tasks.filter(t=>t.seen).map(t=>t.id),['flow-1']);
});
test('배송소는 그림을 보고 기체와 이유를 고르는 네 의뢰로 구성된다',()=>{
 const deliveries=STAGES.find(s=>s.id==='delivery').tasks;
 assert.deepEqual(deliveries.map(t=>t.gas),['nitrogen','oxygen','carbon','carbon']);
 for(const task of deliveries){
  assert.equal(task.test,undefined);
  assert.equal(task.predict,undefined);
  assert.doesNotMatch(JSON.stringify(task),/시험|시험대|로봇|사과|촛불/);
  assert.ok(GASES.find(g=>g.id===task.gas).facts.includes(task.reason));
 }
});
