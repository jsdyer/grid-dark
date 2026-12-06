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

test('paired storm charts refer to the same instants and keep distinct references',()=>{
 for(const [key,storm] of Object.entries(c)){
  if(!storm.peer)continue;
  const other=c[storm.peer];
  assert.equal(other.peer,key);
  for(const metric of ['ping-slash24','bgp']){
   assert.deepEqual(storm.signals[metric].points.map(p=>p[0]),other.signals[metric].points.map(p=>p[0]));
  }
 }
 assert.equal(sameHour(c['ice-qc'].signals['ping-slash24'].points,c['ice-qc'].bulletins[0].time),null);
 assert.equal(sameHour(c['ice-on'].signals['ping-slash24'].points,c['ice-on'].bulletins[2].time)[0],Date.parse('2023-04-07T20:00Z')/1000);
 assert.equal(sameHour([[1800],[5400]],'1970-01-01T01:29Z')[0],1800);
});

test('one recent view for each Canadian jurisdiction, including the two older bookmarks',()=>{
 const regions=JSON.parse(readFileSync('sources/regions.json'));
 assert.equal(new Set(Object.values(regions).map(r=>r.region)).size,13);
 assert.equal(regions.fiona.province,'Nova Scotia');
 assert.equal(regions.island.province,'British Columbia');
 for(const [key,r] of Object.entries(regions)){
  const view=c['recent-'+key];assert.equal(view.region,r.region);
  assert.equal(view.utilityUrl,r.utilityUrl);
  assert.deepEqual(view.bulletins,[]);
  for(const signal of Object.values(view.signals)){
   assert.match(signal.source,new RegExp('/region/'+r.region+'[?]'));
   assert.ok(coverage(signal).usable>0);
   const time=new Intl.DateTimeFormat('en-GB',{timeZone:view.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
   assert.equal(time.format(signal.points[0][0]*1000),'00:00');
  }
 }
 const status=JSON.parse(readFileSync('web/status.json'));
 assert.equal(status.regions,13);assert.equal(status.cases,5);
 assert.equal(status.bulletins,Object.values(c).flatMap(v=>v.bulletins).length);
});
