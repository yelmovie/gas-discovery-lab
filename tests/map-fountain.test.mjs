import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {validateMap,findPath,canStand,lineClear,movePoint} from '../src/navigation.js';
import {onFountain} from '../src/map-airship.js';
const map=validateMap(JSON.parse(await fs.readFile(new URL('../public/assets/world-map.json',import.meta.url),'utf8')));
const f=map.fountain;
test('the plaza fountain is closed ground, and the walker starts beside it',()=>{
 assert.equal(canStand(map,{x:f.x,y:f.y}),false);
 assert.equal(canStand(map,{x:f.x+f.rx-2,y:f.y}),false);
 assert.equal(canStand(map,{x:f.x,y:f.y+f.ry+2}),true);
 assert.equal(canStand(map,{x:f.x,y:f.y-f.ry-2}),true);
 assert.ok(canStand(map,map.spawn));
 // Returning from the core, the walker stands clear above the pinwheel (art top is about 94 above the ground centre).
 const [cx,cy]=map.buildings.find(b=>b.id==='core').return;
 assert.ok(cy<=f.y-98);assert.equal(onFountain(f,{x:cx,y:cy}),false);assert.equal(onFountain(f,{x:f.x,y:cy+5}),false);
});
test('a route across the plaza goes around the fountain, and walking into it stops at its edge',()=>{
 const north={x:f.x,y:f.y-f.ry-12},south={x:f.x,y:f.y+f.ry+12};
 assert.equal(lineClear(map,north,south),false);
 const path=findPath(map,north,south);assert.ok(path&&path.length>1);
 let previous=north;for(const step of path){assert.ok(lineClear(map,previous,step));previous=step;}
 assert.deepEqual(previous,south);
 const pushed=movePoint(map,south,0,-200);assert.ok(canStand(map,pushed));assert.ok(pushed.y>f.y);
 // A tap on the fountain picture (basin, globe, pinwheel) is told apart from the ground around it, and its front edge is free to stand on.
 for(const p of [{x:f.x,y:f.y},{x:f.x-40,y:f.y-30},{x:f.x,y:f.y-60},{x:f.x+10,y:f.y-90}])assert.equal(onFountain(f,p),true);
 for(const p of [{x:f.x+50,y:f.y-60},{x:f.x,y:f.y-110},{x:f.x,y:f.y+f.ry+4},{x:f.x-70,y:f.y}])assert.equal(onFountain(f,p),false);
 for(const dx of [-57,0,57])assert.ok(canStand(map,{x:f.x+dx,y:f.y+f.ry+2}));
 assert.ok(findPath(map,map.spawn,{x:f.x,y:f.y+f.ry+2}));
});
