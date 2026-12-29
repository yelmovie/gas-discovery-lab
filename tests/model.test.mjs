import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {APP,STAGES,recordTitle,recordSummary} from '../src/data.js';
import {PIPE_PATTERNS,tracePipe,createPipePuzzle,massFor,compareMeasurements,volumeFor,validVolumePair,validateDelivery,isStageOpen,completeStage,teacherRoute} from '../src/model.js';
import {freshSave,validateSave,loadSave} from '../src/state.js';
import {validateMap,findPath,canStand,lineClear,movePoint,distance} from '../src/navigation.js';
const packageInfo=JSON.parse(await fs.readFile(new URL('../package.json',import.meta.url),'utf8'));
test('displayed and exported app version matches the delivery build',()=>{assert.equal(APP.version,packageInfo.version);});
// 무게 연구소는 넣기·빼기 한 번씩 두 의뢰(2026-12-18), 나머지는 네 의뢰.
test('18 substantive tasks have unique ids and standards',()=>{const tasks=STAGES.flatMap(s=>s.tasks);assert.equal(tasks.length,18);assert.equal(new Set(tasks.map(t=>t.id)).size,18);assert.ok(STAGES.every(s=>s.standard&&s.tasks.length===(s.id==='weight'?2:4)));assert.deepEqual(STAGES[1].tasks.map(t=>t.direction),[1,-1]);});
for(let index=0;index<4;index++)test(`pipe route ${index+1}: solved path reaches fan; initial route does not`,()=>{const p=PIPE_PATTERNS[index];assert.equal(tracePipe(p.types.map((type,i)=>({type,rotation:p.solved[i]}))).ok,true);assert.equal(tracePipe(createPipePuzzle(index)).ok,false);});
test('weight comparison needs valid same-container records, changed air and correct order',()=>{const task=STAGES[1].tasks[0];const a={jar:'same',tare:1,valid:true,air:3,mass:massFor(3)},b={...a,air:5,mass:massFor(5)};assert.equal(compareMeasurements(a,b,task).ok,true);assert.equal(compareMeasurements({...a,valid:false},b,task).ok,false);assert.equal(compareMeasurements(a,{...b,jar:'other'},task).ok,false);assert.equal(compareMeasurements(a,{...b,tare:2},task).ok,false);assert.equal(compareMeasurements(a,a,task).ok,false);assert.equal(compareMeasurements(b,a,task).ok,false);assert.equal(compareMeasurements(b,a,STAGES[1].tasks[1]).ok,true);});
test('volume models keep temperature and pressure directions distinct',()=>{assert.ok(volumeFor('temperature',0)<volumeFor('temperature',1));assert.ok(volumeFor('temperature',2)>volumeFor('temperature',1));assert.ok(volumeFor('pressure',0)>volumeFor('pressure',1));assert.ok(volumeFor('pressure',2)<volumeFor('pressure',1));for(const t of STAGES[2].tasks){assert.equal(validVolumePair([{condition:t.target}],t),false);assert.equal(validVolumePair([{condition:1},{condition:t.target}],t),true);}});
test('gas delivery requires a matching gas AND reason, including two CO2 uses',()=>{for(const t of STAGES[3].tasks){assert.equal(validateDelivery(t.gas,t.reason,t).ok,true);assert.equal(validateDelivery('wrong',t.reason,t).ok,false);assert.equal(validateDelivery(t.gas,'wrong',t).ok,false);}});
test('admin access does not create evidence or normal completion',()=>{const save=freshSave();assert.equal(isStageOpen(save,1),false);save.settings.adminUnlockAll=true;for(let i=0;i<5;i++)assert.equal(isStageOpen(save,i),true);assert.equal(completeStage(save,'engineering'),false);assert.ok(STAGES.every(s=>save.evidence[s.id].length===0));save.settings.adminUnlockAll=false;assert.equal(isStageOpen(save,4),false);});
test('save validation de-duplicates evidence and rejects forged final completion',()=>{const save=freshSave();save.evidence.flow=[{taskId:'flow-1',summary:'ok'},{taskId:'flow-1',summary:'duplicate'},{taskId:'nonsense',summary:'fake'}];save.finaleCompleted=true;const clean=validateSave(save);assert.equal(clean.evidence.flow.length,1);assert.equal(clean.finaleCompleted,false);assert.throws(()=>validateSave({version:3}));});
test('unreadable storage has a recovery message and does not overwrite the original',()=>{let writes=0;const result=loadSave({getItem:()=>'{broken',setItem:()=>writes++});assert.ok(result.problem);assert.equal(writes,0);});
const map=validateMap(JSON.parse(await fs.readFile(new URL('../public/assets/world-map.json',import.meta.url),'utf8')));
for(const b of map.buildings)test(`walkable route from spawn to ${b.id} and safe return position`,()=>{const [x,y]=map.nodes[b.entry];assert.ok(canStand(map,{x:b.return[0],y:b.return[1]}));const path=findPath(map,map.spawn,{x,y});assert.ok(path&&path.length);let previous=map.spawn;for(const step of path){assert.ok(lineClear(map,previous,step));previous=step;}assert.ok(distance(previous,{x,y})<1);});
test('river and roof are blocked, and long movement cannot cross a wall',()=>{assert.equal(canStand(map,{x:110,y:610}),false);assert.equal(canStand(map,{x:820,y:700}),false);const start=map.spawn;const moved=movePoint(map,start,-2000,0);assert.ok(canStand(map,moved));assert.ok(moved.x>150);});
test('all map geometry errors produce a load failure',()=>{assert.throws(()=>validateMap({...map,width:100}));assert.throws(()=>validateMap({...map,buildings:map.buildings.slice(1)}));});
test('teacher shortcuts walk every step and facility in order',()=>{const r=(stageId,index)=>index===undefined?{screen:'stage',stageId}:{screen:'activity',stageId,index};const first=STAGES[0].id,second=STAGES[1].id,last=STAGES.at(-1).id;
 assert.deepEqual(teacherRoute(r(first),'next'),r(first,0));assert.deepEqual(teacherRoute(r(first,2),'next'),r(first,3));assert.deepEqual(teacherRoute(r(first,3),'next'),r(second));
 assert.deepEqual(teacherRoute(r(second),'prev'),r(first,3));assert.deepEqual(teacherRoute(r(first),'prev'),{screen:'map'});
 assert.deepEqual(teacherRoute(r(first,2),'nextStage'),r(second));assert.deepEqual(teacherRoute(r(second,1),'prevStage'),r(first));assert.deepEqual(teacherRoute(r(first,1),'prevStage'),r(first));
 assert.deepEqual(teacherRoute(r(last,3),'next'),{screen:'finale'});assert.deepEqual(teacherRoute(r(last),'nextStage'),{screen:'finale'});assert.deepEqual(teacherRoute({screen:'finale'},'prev'),r(last,3));assert.deepEqual(teacherRoute({screen:'map'},'next'),r(first));
 let steps=0,route={screen:'map'};while(route.screen!=='finale'&&steps<40){route=teacherRoute(route,'next');steps++;}assert.equal(steps,STAGES.reduce((n,s)=>n+s.tasks.length+1,1));});
import {voiceLines} from '../src/voice-lines.js';
// 2026-11-30 아침 점검
test('flow: the conclusion is stated after the last fan result, not at the entrance',()=>{const flow=STAGES[0],conclusion='공기는 이동하며 물체를 밀 수 있어요.';assert.ok(!flow.description.includes('밀 수 있'));assert.ok(flow.tasks.at(-1).why.startsWith(conclusion));assert.ok(flow.tasks.slice(0,-1).every(t=>!t.why.includes(conclusion)));});
test('every facility intro has a recording with exactly the words on screen',()=>{for(const stage of STAGES)assert.ok(voiceLines.some(line=>line.text===stage.description),stage.id);});
test('flow-2 asks for one prediction and its first layout has a single stopping cell to compare with',()=>{const task=STAGES[0].tasks[1];assert.equal(task.predict,true);assert.equal(STAGES[0].tasks.filter(t=>t.predict).length,1);const result=tracePipe(createPipePuzzle(task.pattern));assert.equal(result.ok,false);assert.ok(Number.isInteger(result.stop)&&result.stop>=0&&result.stop<9);});
test('wrong answers point back to an observation that has a recording',()=>{for(const task of STAGES[2].tasks.filter(t=>!t.runStage)){assert.ok(task.retry);assert.ok(voiceLines.some(line=>line.text===task.retry),task.id);}});
import {CONTENT_REVIEW,STANDARDS as REVIEW_STANDARDS} from '../src/data.js';
test('content carries review metadata and every stage standard is a listed code',()=>{assert.equal(typeof CONTENT_REVIEW.needsReview,'boolean');assert.ok(CONTENT_REVIEW.sources.length>0);const codes=new Set(REVIEW_STANDARDS.map(s=>s[0]));for(const stage of STAGES)assert.ok(codes.has(stage.standard),stage.id);});
// 2026-12-01 세부 활동 고도화
import {GASES as POLISH_GASES} from '../src/data.js';
test('delivery: the reason is one of the two properties on the chosen gas card, and cards state properties, not uses',()=>{
 for(const t of STAGES[3].tasks){const gas=POLISH_GASES.find(g=>g.id===t.gas);assert.ok(gas.facts.includes(t.reason),t.id);assert.ok(t.clue&&!t.clue.includes(gas.name),t.id);assert.ok(t.clue.includes('그림')&&!t.clue.includes('성질'),t.id+' 귀띔은 그림에 보이는 것을 짚는다');}
 for(const gas of POLISH_GASES){assert.equal(gas.facts.length,2);for(const fact of gas.facts)assert.ok(!/포장|탄산음료|소화기|과자/.test(fact),fact);}
 const carbon=STAGES[3].tasks.filter(t=>t.gas==='carbon');assert.equal(new Set(carbon.map(t=>t.reason)).size,2,'the two CO2 requests need different properties');
});
test('climate: each task ends with an everyday example (picture) and hints in three steps that never state the choice',()=>{
 for(const t of STAGES[2].tasks){assert.ok(t.example&&t.exampleAlt,t.id);assert.ok(t.choices.includes(t.answer),t.id);for(const hint of [t.retry,t.clue,t.half].filter(Boolean))assert.ok(!hint.includes(t.answer),t.id);assert.ok(t.half,t.id);assert.ok(t.half.endsWith('?'),t.id+' 마지막 힌트는 답을 잇지 않고 묻는다');if(!t.runStage)assert.ok(t.clue,t.id);}
});
test('weight 1·2 predict first',()=>{
 assert.deepEqual(STAGES[1].tasks.filter(t=>t.predict).map(t=>t.id),['weight-1','weight-2']);
});
// 2026-12-02 마무리: 첫 오답은 고른 보기마다 다른 안내(정답을 말하지 않음)
test('every wrong option of a 3-option question has its own first hint that never states the answer',()=>{
 const asks=[];for(const t of STAGES.flatMap(s=>s.tasks)){if(t.choices?.length>2)asks.push([t.id,t.choices,t.answer,t.wrongHints]);}
 assert.ok(asks.length>=3);
 for(const [id,options,answer,hints] of asks){const wrong=options.filter(o=>o!==answer);assert.deepEqual(Object.keys(hints||{}).sort(),wrong.sort(),id);assert.equal(new Set(Object.values(hints)).size,wrong.length,id);for(const h of Object.values(hints))assert.ok(!h.includes(answer),id);}
});
// 2026-12-22: 이어진 칸의 바람 방향 화살표, 끊긴 첫 칸, 회차별 증거
import {flowExits,evidenceRounds} from '../src/model.js';
test('flowExits gives each connected cell the side the air leaves from; the stop cell is the first broken cell',()=>{
 const solved=PIPE_PATTERNS[0].types.map((type,i)=>({type,rotation:PIPE_PATTERNS[0].solved[i]})),done=tracePipe(solved);
 assert.equal(done.ok,true);const exits=flowExits(solved,done.path);
 assert.deepEqual([...exits.keys()],done.path);assert.equal(exits.get(8),1); // 마지막 칸은 오른쪽(팬)으로 나간다
 for(const [n,cell] of done.path.entries()){if(n===done.path.length-1)break;const [dr,dc]=[[-1,0],[0,1],[1,0],[0,-1]][exits.get(cell)];assert.equal(done.path[n+1],cell+dr*3+dc);}
 const broken=createPipePuzzle(0),result=tracePipe(broken);assert.equal(result.ok,false);
 assert.ok(Number.isInteger(result.stop)&&result.stop>=0&&result.stop<9);assert.equal(flowExits(broken,result.path).size,result.path.length);
});
test('evidenceRounds reads weight and volume evidence as separate numbered rounds, old saves included',()=>{
 const [w1,w2]=STAGES[1].tasks,[c1,,c3,c4]=STAGES[2].tasks;
 // 옛 저장: before/after만 있다 → 1·2회차
 assert.deepEqual(evidenceRounds(w1,{before:{mass:150.24,air:3},after:{mass:150.32,air:4},delta:.08}),[{round:1,label:'공기 넣기 전',value:'150.24 g · 공기 3칸'},{round:2,label:'공기 넣은 뒤',value:'150.32 g · 공기 4칸'}]);
 // 새 저장: 실제로 잰 순서(중간에 한 번 더 쟀으면 3회차)
 assert.deepEqual(evidenceRounds(w2,{before:{mass:150.48,air:6,round:1},after:{mass:150.4,air:5,round:3}}).map(r=>[r.round,r.label]),[[1,'공기 빼기 전'],[3,'공기 뺀 뒤']]);
 assert.deepEqual(evidenceRounds(c1,{mode:'temperature',records:[{condition:1,ratio:1},{condition:2,ratio:1.3}]}),[{round:1,label:'보통 온도',value:'처음 부피'},{round:2,label:'따뜻한 곳',value:'처음의 1.3배로 커졌어요'}]);
 assert.deepEqual(evidenceRounds(c3,{mode:'pressure',records:[{condition:1},{condition:0},{condition:2}]}).map(r=>[r.round,r.label,r.value]),[[1,'보통 압력','처음 부피'],[3,'높은 압력','처음의 0.66배로 작아졌어요']]);
 assert.deepEqual(evidenceRounds(c4,{mode:'pressure',records:[{condition:1},{condition:0}]}).map(r=>r.label),['산 아래 · 보통 압력','산꼭대기 · 낮은 압력']);
 for(const bad of [null,{},{records:[{condition:1}]},{before:{mass:'x'},after:{}}])assert.deepEqual(evidenceRounds(c1,bad),[]);
 assert.deepEqual(evidenceRounds(STAGES[0].tasks[0],{path:[0,1],records:[]}),[]);
});
// 2026-12-24 공기 공작소: 장치를 시험한 차례마다 무엇을 바꾸었고 어떻게 되었는지 남긴다.
test('evidenceRounds reads what each air device did, numbered by the trial it happened in',()=>{
 const [rocket,vent,car,core]=STAGES[4].tasks,read=(task,details)=>evidenceRounds(task,details).map(r=>[r.round,r.label,r.value]);
 assert.deepEqual(read(rocket,{device:'rocket',trials:5,shots:[{island:'near',cells:5,angle:60,trial:5},{island:'far',cells:4,angle:58,trial:3}]}),[[3,'포포의 섬','공기를 4칸까지 누르고 58도로 쏘았어요'],[5,'루미의 섬','공기를 5칸까지 누르고 60도로 쏘았어요']]);
 const legacy={summary:'이전 설명',details:{device:'vent'}};
 assert.equal(recordTitle(vent,legacy),'이전 활동 · 온실 창문 모형');assert.match(recordSummary(legacy),/모형만으로/);assert.equal(legacy.summary,'이전 설명');
 assert.deepEqual(read(core,{device:'core',trials:2,design:{sensor:true,sites:['lift','cart','cannon']}}),[[2,'구슬이 코어에 닿은 차례','센서 승강기 → 바람 수레 → 공기 대포']]);
 assert.deepEqual(read(vent,{device:'film',observations:[{bath:'cold'},{bath:'warm'}]}),[[1,'찬물 10℃','비눗막이 안으로 들어갔어요'],[2,'따뜻한 물 35℃','비눗막이 바깥으로 부풀었어요']]);
 assert.deepEqual(read(vent,{device:'vent',tries:[{n:1,bottle:'S',rod:17,noon:false},{n:2,bottle:'L',rod:12,noon:true,night:true}]}),[[1,'작은 병 · 밀대 17cm','한낮에 덜 열렸어요'],[2,'큰 병 · 밀대 12cm','한낮에 열리고 밤에 닫혔어요']]);
 assert.deepEqual(read(vent,{device:'vent',tries:[{n:1,bottle:'M',rod:15,noon:true,night:false}]}),[[1,'중간 병 · 밀대 15cm','한낮에 열리고 밤에도 열려 있었어요']]);
 assert.deepEqual(read(car,{device:'car',runs:[{n:2,air:3,out:'front',moved:0},{n:3,air:3,out:'left',moved:7}]}),[[2,'공기 3칸 · 우리 쪽','자동차가 움직이지 않았어요'],[3,'공기 3칸 · 왼쪽','자동차가 오른쪽으로 7칸 갔어요']]);
 assert.deepEqual(read(core,{device:'core',trials:4,design:{sites:['lift','cart','cannon']}}),[[4,'구슬이 코어에 닿은 차례','풍선 승강기 → 바람 수레 → 공기 대포']]);
 // 망가진 기록은 빈 목록이다(연구 가방이 멈추지 않는다)
 for(const [task,device] of [[rocket,'rocket'],[vent,'vent'],[vent,'film'],[car,'car'],[core,'core'],[core,'없는 장치']])for(const rest of [{},{shots:7,tries:'x',runs:null,design:{sites:3}},{shots:[null],tries:[null],runs:[null],design:null}])assert.deepEqual(evidenceRounds(task,{device,...rest}),[],device);
});
test('a record made before the workshop was rebuilt keeps the name of the task that was really done',()=>{
 const [first,,,core]=STAGES[4].tasks;
 assert.equal(recordTitle(first,{taskId:first.id,details:{design:{source:'pump'}}}),'공기로 작은 팬을 돌려요');
 assert.equal(recordTitle(first,{taskId:first.id,details:{device:'rocket'}}),first.title);
 assert.equal(recordTitle(first,null),first.title);assert.equal(recordTitle(core,{details:{design:{}}}),core.title);
 assert.equal(recordTitle(STAGES[0].tasks[0],{details:{}}),STAGES[0].tasks[0].title);
 // 12-25: 바람 동력소 3번도 관 잇기에서 새는 틈 찾기로 바뀌었다. 첫 이음매(0)를 막은 기록도 새 기록이다.
 const leak=STAGES[0].tasks[2];assert.equal(recordTitle(leak,{details:{path:[3,4,5],attempts:1}}),'바람이 새는 곳을 찾아 이어요');assert.equal(recordTitle(leak,{details:{path:[3,4,5],leak:0,plug:0}}),leak.title);
});
test('delivery: old drafts only restore a valid gas, never a reason or award',()=>{
 for(const task of STAGES[3].tasks){
  assert.deepEqual(resumeDelivery(task),{selected:null,misses:0});
  assert.deepEqual(resumeDelivery(task,{selected:'wrong',tested:['carbon','oxygen'],misses:-1}),{selected:null,misses:0});
  assert.deepEqual(resumeDelivery(task,{selected:task.gas,reason:task.reason,misses:2}),{selected:task.gas,misses:2});
 }
});
test('an old save without rounds loads unchanged, and evidence that carries rounds survives validation',()=>{
 const save=freshSave(),details={before:{mass:150.24,air:3},after:{mass:150.32,air:4},delta:.08};
 save.evidence.weight=[{taskId:'weight-1',summary:'공기를 1칸 넣은 뒤 무게가 0.08 g 늘었어요.',details,date:'2026-12-01T00:00:00.000Z'}];
 assert.deepEqual(validateSave(JSON.parse(JSON.stringify(save))).evidence.weight[0].details,details);
 save.evidence.weight[0].details={...details,rounds:evidenceRounds(STAGES[1].tasks[0],details)};
 assert.deepEqual(validateSave(JSON.parse(JSON.stringify(save))).evidence.weight[0].details.rounds.map(r=>[r.round,r.label]),[[1,'공기 넣기 전'],[2,'공기 넣은 뒤']]);
 assert.equal(APP.saveKey,'gas-city-adventure-v1');assert.equal(freshSave().version,1);
});
import {resumeDelivery,pipeJoints,leakPull} from '../src/model.js';
test('flow-3: the pipe is already joined and the feather moves at the leaking joint only',()=>{
 const task=STAGES[0].tasks[2],{types,solved}=PIPE_PATTERNS[task.pattern],cells=types.map((type,i)=>({type,rotation:solved[i]})),{ok,path}=tracePipe(cells),joints=pipeJoints(cells,path);
 assert.equal(task.id,'flow-3');assert.equal(task.leak,true);assert.equal(ok,true);assert.equal(joints.length,path.length+1);
 assert.deepEqual([joints[0],joints.at(-1)],[{x:0,y:.5},{x:3,y:2.5}]);
 for(const leak of joints)assert.deepEqual(joints.filter(j=>leakPull(j,leak)>0),[leak]);
 assert.deepEqual(STAGES[0].tasks.filter(t=>!t.leak).map(t=>t.id),['flow-1','flow-2','flow-4'],'관 돌리기는 세 번');
});
// 12-26: 이음매 여덟 곳이 다 벌어져 보이고 점선도 다 떠서, 새는 곳이 많은 것처럼 보였다.
test('flow-3: every joint is closed by a ring and only the joint the feather found is marked',async()=>{
 const read=file=>fs.readFile(new URL(`../src/${file}`,import.meta.url),'utf8'),js=await read('activities/leak.js'),css=await read('flow-weight-visuals.css');
 assert.match(js,/joints=rings\.slice\(1,-1\)/,'펌프와 팬에 붙은 양 끝은 새지 않는다');
 assert.match(js,/rings\.map\(ring=>`<i class="leak-ring"/,'양 끝까지 고리로 이어 보인다');
 assert.match(css,/\.leak-ring \{[^}]*width: [1-9][^}]*pipe-straight/);
 const marks=css.split('}').map(rule=>rule.split('{')).filter(([where,look=''])=>/\.leak-joint/.test(where)&&/dashed|air-gust/.test(look)).map(([where])=>where);
 assert.equal(marks.length,2);for(const where of marks)assert.match(where,/\.leak-joint\.is-found(?:::after)? $/,'찾지 않은 이음매에는 점선도 바람도 없다');
 assert.deepEqual(js.match(/[\w.]+(?=\.classList\.\w+\('is-found')/g),['gap'],'표시는 새는 이음매 하나에만 붙는다');
});
