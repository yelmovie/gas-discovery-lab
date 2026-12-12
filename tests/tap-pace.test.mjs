import test from 'node:test';import assert from 'node:assert/strict';
import {rushed,GAP} from '../src/tap-pace.js';
test('연타 무시: 앞 누름에서 1.2초 안에 이어 누른 것만 연타로 본다',()=>{
 assert.equal(GAP,1200);
 assert.equal(rushed(1000,1080),true);       // 빠른 연타
 assert.equal(rushed(1000,1700),true);       // 0.7초 간격으로 계속 누르기
 assert.equal(rushed(1000,2200),false);      // 한 박자 쉬고 누르면 받는다
 assert.equal(rushed(-Infinity,50),false);   // 화면에서 처음 누른 것
 assert.equal(rushed(-Infinity,-Infinity),false); // 키보드로 고를 때(누름 시각 없음)
});
