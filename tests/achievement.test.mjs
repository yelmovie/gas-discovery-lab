import test from 'node:test';
import assert from 'node:assert/strict';
import {APP,STAGES} from '../src/data.js';
import {store,freshSave,loadSave,award} from '../src/state.js';
import {achievementRows,noteHint,recordRun,helpOf,normalizeAchievement} from '../src/achievement.js';
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
const level=(save,code)=>achievementRows(save).find(r=>r.code===code).level;
const weight=STAGES.find(s=>s.id==='weight'),climate=STAGES.find(s=>s.id==='climate'),flow=STAGES.find(s=>s.id==='flow');

test('level rule: unfinished → trying, all solo → solo, any help over 2 → helped',()=>{
 const save=freshSave();assert.equal(level(save,'4과15-01'),'trying');
 for(const t of weight.tasks){save.evidence.weight.push({taskId:t.id,summary:'',details:{}});recordRun(save,t.id,{});}
 assert.equal(level(save,'4과15-01'),'solo');
 noteHint(save,weight.tasks[0].id,3);recordRun(save,weight.tasks[0].id,{});
 assert.equal(level(save,'4과15-01'),'solo','a replay keeps the run that needed less help');
 const s2=freshSave();for(const t of climate.tasks){s2.evidence.climate.push({taskId:t.id,summary:'',details:{}});recordRun(s2,t.id,{attempts:t===climate.tasks[1]?4:1});}
 assert.equal(level(s2,'4과15-02'),'helped','three misses mean the half-solved step was shown');
 assert.equal(helpOf({tries:2,hints:0}),1);assert.equal(helpOf({tries:1,hints:2}),2);
});

test('old saves keep working: finished tasks without a record show done, never helped',()=>{
 const s=memory(),old=freshSave();delete old.achievement;
 for(const t of weight.tasks)old.evidence.weight.push({taskId:t.id,summary:'예전 기록',details:{},date:'2026-11-01T00:00:00.000Z'});
 s.setItem(APP.saveKey,JSON.stringify(old));const loaded=loadSave(s).save;
 assert.deepEqual(loaded.achievement,{});assert.equal(level(loaded,'4과15-01'),'done');
 assert.ok(achievementRows(loaded).every(r=>r.tasks.every(t=>t.known===false)));
});

// 12-25: 무게 연구소와 바람 동력소에서 틀린 횟수도 교사 요약에 남는다. 예전 저장의 기록은 다시 계산하지 않는다.
test('two misses in the weight lab and the wind station show in the record',()=>{
 const s=memory(),old=freshSave();old.achievement={[flow.tasks[1].id]:{live:0,runs:1,tries:1,hints:0}};s.setItem(APP.saveKey,JSON.stringify(old));
 globalThis.localStorage=s;for(const k of Object.keys(store))delete store[k];Object.assign(store,loadSave(s));
 for(const stage of [weight,flow])award(stage,stage.tasks[0],'두 번 틀린 뒤 해냄',{attempts:3,turns:9});
 const rows=achievementRows(loadSave(s).save).flatMap(r=>r.tasks),row=id=>rows.find(t=>t.id===id);
 for(const stage of [weight,flow]){assert.equal(row(stage.tasks[0].id).tries,3);assert.equal(row(stage.tasks[0].id).help,2);assert.equal(row(stage.tasks[0].id).star,false);}
 assert.equal(row(flow.tasks[1].id).tries,1);assert.equal(row(flow.tasks[1].id).star,true);
});

test('hint level and tries survive reload; junk is dropped',()=>{
 const s=memory();globalThis.localStorage=s;for(const k of Object.keys(store))delete store[k];Object.assign(store,loadSave(s));
 noteHint(store.save,climate.tasks[0].id,2);award(climate,climate.tasks[0],'관찰',{attempts:2});
 const again=loadSave(s).save.achievement[climate.tasks[0].id];
 assert.deepEqual(again,{live:0,runs:1,tries:2,hints:2});
 assert.deepEqual(normalizeAchievement({nope:{runs:1},[climate.tasks[1].id]:{runs:'x',live:9}}),{[climate.tasks[1].id]:{live:3}});
});
