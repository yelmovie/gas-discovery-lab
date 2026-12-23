// 공기 공작소(2026-12-24 다시 만듦): 의뢰마다 다른 공기의 성질로 움직이는 장치를 만들고, 시험하고, 고친다. 장면은 src/workshop에 있다.
import { mountRocket } from '../workshop/rocket.js';
import { mountVent } from '../workshop/vent.js';
import { mountCar } from '../workshop/car.js';
import { mountChain } from '../workshop/chain.js';

const devices = { rocket: mountRocket, vent: mountVent, car: mountCar, core: mountChain };
export function mountEngineering(host, task, ctx) { devices[task.target](host, task, ctx); }
