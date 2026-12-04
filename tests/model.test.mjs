import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {lowest,sameHour,asCSV} from '../web/model.mjs';
const c=JSON.parse(readFileSync('web/events.json')).cases;
test('Reported time maps to the hour including half-hours and gaps stay unavailable',()=>{
 const p=c.island.signals['ping-slash24'].points;assert.equal(sameHour(p,c.island.bulletins[1].time)[0],Date.parse('2024-11-20T14:00Z')/1000);assert.equal(sameHour(p,undefined),null);assert.equal(lowest([[1,null],[2,0]])[1],0)
});
test('Fiona case has complete provincial comparisons and independently dated reports',()=>{
 assert.equal(c.fiona.bulletins.length,4);assert.equal(c.island.bulletins.length,6);assert.ok(lowest(c.fiona.signals['ping-slash24'].points)[1]<60);assert.ok(lowest(c.fiona.signals.bgp.points)[1]>80);assert.match(asCSV([['a,b','say "ok"']]),/"say ""ok"""/)
});

import {coverage,gaps} from '../web/model.mjs';
test('the fixed November example distinguishes missing slots, low coverage and measured zero',()=>{
 const saved=JSON.parse(readFileSync('web/nov-2026.json'));
 const ping=saved.signals['ping-slash24'];
 assert.deepEqual(coverage(ping),{expected:6,required:3,usable:80});
 assert.deepEqual(gaps(ping.points),[{start:8,end:95,samples:0}]);
 assert.equal(lowest(ping.points)[3],1630);
 assert.deepEqual(gaps(saved.signals.bgp.points),[{start:8,end:110,samples:1}]);
 assert.deepEqual(gaps([[1,0,6,0],[2,null,6,25]]),[]);
});

import {plotValue} from '../web/model.mjs';
test('typical, missing, zero and above-typical readings stay distinct on all scales',()=>{
 for(const [percent,change] of [[97.7,-2.3],[100,0],[0,-100],[105.3,5.3],[null,null]]){
  const p=[0,percent,6,1630];
  assert.equal(plotValue(p,'change'),change);
  assert.equal(plotValue(p,'percent'),percent);
  assert.equal(plotValue(p,'blocks'),1630);
 }
 assert.equal(plotValue([0,null,0,null],'blocks'),null);
});
