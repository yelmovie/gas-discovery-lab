import test from 'node:test';import assert from 'node:assert/strict';
import {STAGES,DELIVERY_BASIS} from '../src/data.js';
// 12-12 오후(막 눌러 통과 막기): 고르기마다 정답이 보기에 있고, 보기는 셋이며, 조작 화면 글은 80자 안이다.
test('본 것·결론·근거 고르기: 정답이 보기 셋 안에 있고 글이 짧다',()=>{
 const by=id=>STAGES.find(s=>s.id===id).tasks;
 for(const t of by('engineering').slice(0,2)){assert.ok(t.seen,t.id);assert.equal(t.seen.options.length,3);assert.ok(t.seen.options.includes(t.seen.answer),t.id);assert.ok(t.seen.question.length<=80&&t.seen.retry.length<=80,t.id);}
 assert.equal(DELIVERY_BASIS.options.length,3);assert.ok(DELIVERY_BASIS.options.includes(DELIVERY_BASIS.answer));assert.ok(!DELIVERY_BASIS.retry.includes(DELIVERY_BASIS.answer));
 for(const t of by('weight')){assert.equal(t.choices.length,3,t.id);assert.ok(t.choices.includes(t.answer),t.id);assert.ok(t.transfer.length<=80,t.id);for(const [k,v] of Object.entries(t.wrongHints||{})){assert.ok(t.choices.includes(k),k);assert.ok(!v.includes(t.answer),v);}}
});
