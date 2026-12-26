import test from 'node:test';import assert from 'node:assert/strict';
const listeners={};globalThis.addEventListener=(type,fn)=>{listeners[type]=fn;};
const {rushed,GAP,tooFast}=await import('../src/tap-pace.js');
test('연타 무시: 앞 누름에서 1.2초 안에 이어 누른 것만 연타로 본다',()=>{
 assert.equal(GAP,1200);
 assert.equal(rushed(1000,1080),true);       // 빠른 연타
 assert.equal(rushed(1000,1700),true);       // 0.7초 간격으로 계속 누르기
 assert.equal(rushed(1000,2200),false);      // 한 박자 쉬고 누르면 받는다
 assert.equal(rushed(-Infinity,50),false);   // 화면에서 처음 누른 것
 assert.equal(rushed(-Infinity,-Infinity),false); // 키보드로 고를 때(누름 시각 없음)
});
test('막 올린 손바닥은 앞 누름으로 세지 않지만, 손바닥을 올린 채 이어 누르면 연타다',()=>{
 const down=(timeStamp,isPrimary)=>{listeners.pointerdown({isTrusted:true,timeStamp,isPrimary});return tooFast();};
 assert.equal(down(10000,true),false);           // 손바닥
 assert.equal(down(10100,false),false);          // 바로 누른 첫 손가락
 assert.equal(down(10700,false),true);           // 0.6초 뒤 또 누름
 assert.equal(down(12000,false),false);          // 한 박자 쉬고
 assert.equal(down(20000,true),false);assert.equal(down(20500,true),true); // 한 손가락 연타는 그대로
 down(20600,true);assert.equal(down(20700,false),true); // 방금 누르고 손바닥을 올려도 연타는 연타
});
