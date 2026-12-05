import {test} from 'node:test';import assert from 'node:assert/strict';
import {makeSeed} from '../server/uvm-v3/seed.mjs';
import {evaluateFeasibility,checkReservations} from '../server/uvm-v3/resources.mjs';
const seed=makeSeed();
// Exhaustive finite grid (not all possible operating conditions): 6 delays × 4 recovery × 3 quality × 3 funding × 2 donor = 432.
for(const delay of [0,1,2,3,5,10])for(const recovery of [0,1,2,3])for(const qualified of [true,false,null])for(const cashAvailable of [true,false,null])for(const donor of [false,true]){
 const label=`GRID-FAT/${delay}/${recovery}/${qualified}/${cashAvailable}/${donor}`;
 test(label,()=>{const s=structuredClone(seed);s.issues[0].delayDays=delay;
 const o={...s.solutions[1],recoveryDays:recovery,qualified,cashAvailable,donorCommitmentId:donor?'C2-DEL':undefined,donorDelayDays:donor?1:0};
 const v=evaluateFeasibility(s,o,{caseId:'C-FAT-01'});
 const expected=qualified===false||cashAvailable===false||donor?'BLOCKED':qualified===null||cashAvailable===null?'WAIT_EVIDENCE':'FEASIBLE';
 assert.equal(v.status,expected);const n=v.comparison.withoutAction.commitments.find(c=>c.id==='C1-CASH');const a=v.comparison.withAction.commitments.find(c=>c.id==='C1-CASH');
 assert.equal(n.forecastFinish,32+delay);assert.equal(a.forecastFinish,32+Math.max(0,delay-recovery));
 });
}
for(const resource of seed.resources)for(const capacity of [0,1,2,5,null])for(const quantity of [1,2,5,null]){
 test(`GRID-RESOURCE/${resource.id}/${capacity}/${quantity}`,()=>{const s=structuredClone(seed);const r=s.resources.find(x=>x.id===resource.id);r.capacity=capacity;r.available=capacity;
 const v=checkReservations(s,[{resourceId:r.id,start:2,end:3,quantity,unit:r.unit}]);const expected=capacity===0?'BLOCKED':capacity===null||quantity===null?'WAIT_EVIDENCE':quantity>capacity?'BLOCKED':'FEASIBLE';
 assert.equal(v.status,expected);
 });
}
