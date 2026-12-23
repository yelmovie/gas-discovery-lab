import test from 'node:test';
import assert from 'node:assert/strict';
import {APP,STAGES} from '../src/data.js';
import {freshSave,loadSave} from '../src/state.js';
import {DUEL_CLAIMS,duelHint,normalizeDuel,betterDuel} from '../src/finale-duel-rules.js';
import {studentRecordHTML,teacherSheetHTML} from '../src/achievement.js';
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};

test('each villain claim is answered by one facility record, and random first picks rarely win all stars',()=>{
 const ids=new Set(STAGES.map(s=>s.id));
 for(const c of DUEL_CLAIMS){assert.ok(ids.has(c.stage));assert.ok(c.say&&c.clue&&c.why);}
 assert.equal(new Set(DUEL_CLAIMS.map(c=>c.stage)).size,DUEL_CLAIMS.length,'claims point at different records');
 // 무작위로 다섯 기록 중 하나씩 고르는 시험(F4): 별 셋은 1/125.
 let all=0;const runs=20000;
 for(let r=0;r<runs;r++)if(DUEL_CLAIMS.every(c=>STAGES[Math.floor(Math.random()*STAGES.length)].id===c.stage))all++;
 assert.ok(all/runs<0.02,`random all-star rate ${all/runs}`);
});

test('hints go retry → clue → halve and never name the answer',()=>{
 const c=DUEL_CLAIMS[0],name=STAGES.find(s=>s.id===c.stage).evidence;
 assert.equal(duelHint(c,1).halve,false);assert.equal(duelHint(c,2).text,c.clue);assert.equal(duelHint(c,3).halve,true);
 for(const n of [1,2,3])assert.ok(!duelHint(c,n).text.includes(name));
 // 공작소 장치도 부피를 이용하므로 「다른 것을 보여 줘요」라고 하지 않는다. 정답 이름은 여전히 말하지 않는다.
 const near=DUEL_CLAIMS.find(x=>x.near),said=duelHint(near,1,'engineering').text;
 assert.match(said,/부피를 이용했어요/);assert.ok(!said.includes(STAGES.find(s=>s.id===near.stage).evidence));assert.notEqual(duelHint(near,1,'flow').text,said);
});

test('duel result is a new save key: old saves open with none, junk is dropped, replays keep the better run',()=>{
 const s=memory(),old=freshSave();delete old.finaleDuel;s.setItem(APP.saveKey,JSON.stringify(old));
 assert.equal(loadSave(s).save.finaleDuel,null);
 s.setItem(APP.saveKey,JSON.stringify({...freshSave(),finaleDuel:{stars:9,misses:-1}}));
 assert.equal(loadSave(s).save.finaleDuel,null);
 s.setItem(APP.saveKey,JSON.stringify({...freshSave(),finaleDuel:{stars:2,misses:1}}));
 assert.deepEqual(loadSave(s).save.finaleDuel,{stars:2,misses:1});
 assert.deepEqual(normalizeDuel({stars:5,misses:200}),{stars:3,misses:99});
 assert.deepEqual(betterDuel({stars:2,misses:1},{stars:1,misses:0}),{stars:2,misses:1});
 assert.deepEqual(betterDuel({stars:2,misses:3},{stars:2,misses:1}),{stars:2,misses:1});
 const save=freshSave();assert.ok(!studentRecordHTML(save).includes('마무리 대결'));assert.ok(teacherSheetHTML(save).includes('아직 하지 않았어요'));
 save.finaleDuel={stars:3,misses:0};assert.ok(studentRecordHTML(save).includes('3개 중 3개'));
});
