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
// 12-25: 배송소는 네 의뢰 모두 먼저 시험하고 고른다. 손짓은 서로 다르고, 맞지 않는 기체를 넣어도 본 것이 나온다.
test('배송소: 의뢰마다 다른 손짓으로 시험하고, 알맞은 기체의 결과만 부탁과 맞는다',()=>{
 const deliveries=STAGES.find(s=>s.id==='delivery').tasks,gases=GASES.map(g=>g.id);
 assert.deepEqual(deliveries.map(t=>t.test.gesture),['turn','press','shake','pour']);
 for(const t of deliveries){
  const {name,watch,act,seen}=t.test;assert.deepEqual(Object.keys(seen).sort(),[...gases].sort(),t.id);
  for(const other of gases.filter(g=>g!==t.gas))assert.notEqual(seen[other],seen[t.gas],`${t.id}: ${other}도 같은 결과면 고를 근거가 없다`);
  for(const line of [name,watch,act,...Object.values(seen)])assert.ok(line&&line.length<=80,line);
  for(const g of GASES)assert.ok(!Object.values(seen).some(line=>line.includes(g.name)),'본 것은 어느 기체가 맞는지 말하지 않는다');
 }
});
