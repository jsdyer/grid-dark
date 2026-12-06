import {gaps,coverage,sameHour,asCSV,plotValue} from './model.mjs?v=canada1';
const $=id=>document.getElementById(id);
const node=(t,s)=>{const n=document.createElement(t);n.textContent=s;return n};
let edition,archive,c,series,points,activeZone;
const fmt=ts=>new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short',timeZone:activeZone}).format(ts*1000);
const svg=(t,attrs,text)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',t);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text)n.textContent=text;return n};
const num=value=>value.toLocaleString('en-CA',{maximumFractionDigits:4});
const mode=()=>$('units').value;
const isPercent=()=>mode()!=='blocks';
const value=p=>plotValue(p,mode());
const signed=v=>(v>0?'+':'')+v.toFixed(1)+'%';
const label=p=>value(p)==null?'No reading':mode()==='change'?signed(value(p)):isPercent()?p[1].toFixed(1)+'%':num(p[3])+' blocks';
const routing=()=>$('metric').value==='bgp';
const measure=()=>routing()?'visible in routing data':'replying to tests';
// Each signal has its own denominator. Keep the tick aligned even above 100%.
function signalBars(p){
 const rows=[['ping-slash24','Blocks with replies'],['bgp','Addresses covered by routes']].map(([key,name])=>{
  const point=c.signals[key].points.find(q=>q[0]===p[0]);
  return {name,share:point?.[1],missing:point?.[3]==null};
 });
 const max=Math.max(100,...rows.map(r=>r.share??0));
 $('signals').replaceChildren(...rows.map(({name,share,missing})=>{
  const row=node('div',''),track=node('div','');
  row.append(node('span',name),node('strong',share==null?(missing?'No reading':'No reference'):share.toFixed(1)+'% of typical'));
  if(share!=null){
   const bar=node('span','');bar.style.width=100*share/max+'%';
   track.style.setProperty('--usual',10000/max+'%');track.append(bar);row.append(track);
  }
  return row;
 }));
}
function electricity(p){
 const jump=$('jump-report'),box=$('nearby');
 jump.hidden=true;
 const timed=c.bulletins.map(b=>({b,q:sameHour(points,b.time)})).filter(r=>r.q)
  .sort((a,b)=>Math.abs(a.q[0]-p[0])-Math.abs(b.q[0]-p[0]));
 const nearest=timed[0];
 if(!nearest){
  $('power-heading').textContent='No timed electricity reports in this view';
  if(c.bulletins.length){
   box.textContent=c.context+' See the dated report below. No hour was assigned.';
   return;
  }
  box.textContent='This view has internet measurements only. Choose a historical storm to compare electricity reports.';
  return;
 }
 const {b,q}=nearest,delta=(q[0]-p[0])/3600;
 $('power-heading').textContent=delta?'No timed electricity report matches this hour':c.utility+' count for this hour';
 const link=node('a',fmt(Date.parse(b.time)/1000));link.href=b.url;
 box.replaceChildren(delta?'Nearest timed count from '+c.utility+' ('+Math.abs(delta)+(Math.abs(delta)===1?' hour ':' hours ')+(delta>0?'later':'earlier')+'), ':'',link,' — '+b.qualifier+' '+num(b.value)+' '+b.metric.toLowerCase()+' ('+b.scope+').');
 if(delta){
  if(q[1]!=null)box.append(' At that update, '+(routing()?'published route coverage was ':'the number of blocks with replies was ')+q[1].toFixed(1)+'% of typical.');
  jump.hidden=false;jump.textContent='See the internet reading at that update';
  jump.onclick=()=>{choose(points.indexOf(q));$('title').focus()};
 }
}
function viewLink(key,stamp){
 const url=new URL(location.href);
 url.hash='title';
 for(const id of ['metric','units','zone'])url.searchParams.set(id,$(id).value);
 url.searchParams.set('event',key);url.searchParams.set('hour',stamp);
 return url;
}
function sameStorm(p){
 const peer=edition.cases[c.peer],box=$('peer');
 box.hidden=!peer;
 if(!peer)return;
 const q=peer.signals[$('metric').value].points.find(row=>row[0]===p[0]);
 const other=node('a','Inspect '+peer.province+' at this hour →');
 other.href=viewLink(c.peer,p[0]);
 box.replaceChildren(node('strong','Same storm, same hour · '+fmt(p[0])),node('p',c.province+' · '+label(p)+'   /   '+peer.province+' · '+label(q)+'. '+(isPercent()?'Each percentage uses the region’s own typical hour.':'The regions have different numbers of address blocks.')),other);
}
function national(){
 const metric=$('metric').value;
 const recent=Object.entries(edition.cases).filter(([key])=>key.startsWith('recent-'));
 if(!recent.length)return;
 const period=r=>r.start+' through '+new Date(Date.parse(r.end)-86400000).toISOString().slice(0,10);
 const common=recent.every(([,r])=>r.start===recent[0][1].start);
 $('week').textContent=(routing()?'Published routes':'Replies to internet tests')+' · '+(common?period(recent[0][1]):'Seven days')+' on each regional clock. Choose a place to inspect its lowest measured hour. Change the internet measurement above to compare the other signal.';
 const values=recent.flatMap(([,r])=>r.signals[metric].points.map(q=>q[1]).filter(v=>v!=null));
 const floor=Math.min(99,...values),ceil=Math.max(101,...values);
 const y=v=>4+40*(ceil-v)/(ceil-floor);
 $('regions').replaceChildren(...recent.map(([key,r])=>{
  const s=r.signals[metric],low=s.points.reduce((best,q)=>q[3]!=null&&(!best||q[3]<best[3])?q:best,null);
  const card=node('a','');card.href=viewLink(key,low[0]);
  const plot=svg('svg',{viewBox:'0 0 220 48','aria-hidden':true,preserveAspectRatio:'none'});
  plot.append(svg('line',{x1:0,x2:220,y1:y(100),y2:y(100),stroke:'#748579','stroke-dasharray':'4 3'}));
  let path='',line=false;
  s.points.forEach((q,i)=>{
   if(q[1]==null){line=false;return}
   const x=2+216*i/(s.points.length-1);
   path+=(line?'L':'M')+x+' '+y(q[1])+' ';
   if(!line && s.points[i+1]?.[1]==null)plot.append(svg('circle',{cx:x,cy:y(q[1]),r:1.5,fill:'#176e68'}));
   line=true;
  });
  plot.append(svg('path',{d:path,stroke:'#176e68','stroke-width':1.7,fill:'none'}));
  const change=low[1]==null?'No reference':signed(Math.round(low[1]*10-1000)/10);
  const when=new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:r.zone,timeZoneName:'short'}).format(low[0]*1000);
  card.append(node('strong',r.province),node('b',change),plot,node('small','Low on '+when),node('small',num(low[3])+' blocks · typical '+(s.baseline==null?'unavailable':num(s.baseline))),node('small',coverage(s).usable+' of '+s.points.length+' hours measured →'));
  if(!common)card.append(node('small',period(r)));
  return card;
 }));
}
function compare(p){
 const typical=series.baseline,now=p[3];
 $('selected-time').textContent=fmt(p[0])+' · '+c.province;
 signalBars(p);electricity(p);sameStorm(p);
 $('later').disabled=!points.some(q=>q[0]===p[0]+86400);
 const pair=$('pair');pair.replaceChildren();
 for(const [name,count] of [['Typical hour the week before',typical],['Selected hour',now]]){
  const row=node('div',''),track=node('div','');
  row.append(node('span',name),node('strong',count==null?'Unavailable':num(count)+' blocks'));
  if(count!=null){
   const bar=node('span','');bar.style.width=(100*count/Math.max(1,typical||0,now||0))+'%';
   track.append(bar);row.append(track);
  }
  pair.append(row);
 }
 let answer,meaning;
 if(now==null){
  answer='No usable reading for this hour';
  meaning='The source supplied '+p[2]+' of '+coverage(series).expected+' expected readings. The gap leaves internet conditions unknown. A measured zero would appear on the chart.';
 }else if(!typical){
  answer=num(now)+' address blocks '+measure();
  meaning='Too few usable hours or a zero count in the previous week prevents a percentage comparison.';
 }else{
  const diff=now-typical,change=Math.abs(p[1]-100);
  const rounded=n=>n>0&&n<1?num(n):num(Math.round(n));
  const direction=diff<0?'fewer':'more';
  const subject=routing()?'Published routes covered':'Tests got replies from';
  answer=subject+' about '+rounded(now)+' blocks, compared with '+rounded(typical)+' in a typical hour';
  const comparison=change===0?'That rounds to 100% of the usual count.':
   'That is '+num(+change.toFixed(1))+'% '+direction+' blocks than usual.';
  meaning=comparison+' “Typical” comes from the seven days before the chart starts. These counts are rounded. '+
   (now===points[lowIndex()][3]?'This is the lowest measured count on the chart.':'');
 }
 const routes=c.signals.bgp.points.find(q=>q[0]===p[0])?.[1];
 const replies=c.signals['ping-slash24'].points.find(q=>q[0]===p[0])?.[1];
 const takeaway=$('takeaway');
 takeaway.textContent='';
 if(replies!=null&&routes!=null){
  const gap=100-replies;
  takeaway.textContent='For every 100 blocks that typically answered, the tests heard back from about '+num(replies)+' this hour. '+
   (gap>50?'Less than half the usual number answered, a possible sign of a widespread disruption. ':'')+
   'Networks published directions covering '+num(routes)+'% of the usual amount of address space.';
 }
 takeaway.hidden=!takeaway.textContent;
 if(typical&&typical<100)meaning+=' This is a small count. One block alone changes this comparison by about '+(100/typical).toFixed(1)+' percentage points.';
 $('difference').textContent=now==null||!typical?'':now===typical?'The counts matched.':num(Math.abs(now-typical))+' '+(now<typical?'fewer':'more')+' address '+(Math.abs(now-typical)===1?'block':'blocks')+' '+measure()+' than usual, comparing medians.';
 $('cursor').textContent=fmt(p[0])+' · '+label(p)+' · '+answer+'. '+$('power-heading').textContent+'.';
 $('answer').textContent=answer;$('meaning').textContent=meaning;
}
const lowIndex=()=>points.reduce((best,p,i)=>p[3]!=null&&(best<0||p[3]<points[best][3])?i:best,-1);
function choose(i){$('hour').value=String(i);detail();}
function chart(selected){
 const width=Math.max(240,$('graph').clientWidth),height=235,left=65,right=width-10,top=15,bottom=194;
 const reference=mode()==='change'?0:isPercent()?100:series.baseline;
 const values=points.map(value).filter(v=>v!=null);
 if(reference!=null)values.push(reference);
 const low=Math.min(...values),high=Math.max(...values);
 const padding=Math.max((high-low)*.13,1);
 const floor=Math.max(mode()==='change'?-100:0,Math.floor(low-padding)),ceil=Math.ceil(high+padding);
 const step=(right-left)/points.length,x=i=>left+(i+.5)*step;
 const y=v=>bottom-(v-floor)/(ceil-floor)*(bottom-top);
 const graph=svg('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':$('axis').textContent+'. Grey bands show unavailable hours. Use Inspect an hour for exact values.'});
 for(const gap of gaps(points)){
  const start=x(gap.start)-step/2,span=(gap.end-gap.start+1)*step;
  graph.append(svg('rect',{x:start,y:top,width:Math.max(1,span),height:bottom-top,fill:'#d6d9d9'}));
  if(span>74)graph.append(svg('text',{x:start+span/2,y:top+22,'text-anchor':'middle',fill:'#283d3c','font-size':12},'No reading'));
 }
 for(const v of [floor,...(reference==null?[(floor+ceil)/2]:[reference]),ceil]){
  graph.append(svg('line',{x1:left,x2:right,y1:y(v),y2:y(v),stroke:v===reference?'#376553':'#ced6ca','stroke-dasharray':v===reference?'5 4':'none'}),svg('text',{x:left-6,y:y(v)+4,'text-anchor':'end',fill:'#405958','font-size':12},(mode()==='change'&&v>0?'+':'')+num(v)+(isPercent()?'%':'')));
 }
 for(const b of c.bulletins){
  const found=sameHour(points,b.time);
  if(found){const i=points.indexOf(found);graph.append(svg('line',{x1:x(i),x2:x(i),y1:top,y2:bottom,stroke:'#b58646','stroke-width':1.4}))}
 }
 let path='',continuous=false;
 points.forEach((p,i)=>{
  if(value(p)==null){continuous=false;return}
  if(!continuous && (!points[i+1]||value(points[i+1])==null))graph.append(svg('circle',{cx:x(i),cy:y(value(p)),r:2.5,fill:'#176e68'}));
  path+=(continuous?'L':'M')+x(i)+' '+y(value(p))+' ';continuous=true;
 });
 graph.append(svg('path',{d:path,stroke:'#176e68','stroke-width':2.5,fill:'none'}));
 graph.append(svg('line',{x1:x(selected),x2:x(selected),y1:top,y2:bottom,stroke:'#182c2a','stroke-width':1.3}));
 if(value(points[selected])!=null)graph.append(svg('circle',{cx:x(selected),cy:y(value(points[selected])),r:5,stroke:'white',fill:'#173937'}));
 const day=t=>new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',timeZone:activeZone}).format(t*1000);
 const ticks=width>600?6:3;
 for(let j=0;j<ticks;j++){
  const i=Math.round(j*(points.length-1)/(ticks-1));
  graph.append(svg('text',{x:x(i),y:218,'text-anchor':j===0?'start':j===ticks-1?'end':'middle','font-size':12,fill:'#405958'},day(points[i][0])));
 }
 graph.onclick=e=>choose(Math.max(0,Math.min(points.length-1,Math.round((e.clientX-graph.getBoundingClientRect().left-left)/step-.5))));
 $('graph').replaceChildren(graph);
}
function detail(){
 const i=+$('hour').value,p=points[i],{expected,required}=coverage(series);
 compare(p);
 const sampleText=p[2]+' of '+expected+' expected readings present.';
 let note;
 if(p[3]==null)note=sampleText+' At least '+required+' are needed. We cannot tell how many blocks were reachable or visible during this hour.';
 else {
  note='Hourly median of '+num(p[3])+' address blocks '+measure()+'. '+sampleText;
  if(series.baseline){
   const change=p[1]-100;
   note+=' '+num(p[3])+' ÷ '+num(series.baseline)+' × 100 = '+p[1].toFixed(1)+'% (rounded). ';
   note+=change===0?'At the reference level to one decimal place.':Math.abs(change).toFixed(1)+'% '+(change<0?'below':'above')+' the reference.';
  }else note+=' No percentage because the reference week is insufficient.';
 }
 if($('event').value==='nov-2026' && $('metric').value==='ping-slash24' && p[0]===1795676400)note+=' The six ten-minute readings were 1,557, 1,604, 1,625, 1,635, 1,664 and 1,660. The two middle values average to 1,630.';
 $('reading').textContent=fmt(p[0])+' · '+note;
 $('slider').value=i;$('slider').setAttribute('aria-valuetext',fmt(p[0])+' · '+label(p));
 const url=new URL(location.href);
 for(const id of ['event','metric','zone','units'])url.searchParams.set(id,$(id).value);
 url.searchParams.set('hour',String(p[0]));history.replaceState(null,'',url);
 chart(i);
}
function coveragePanel(){
 const {expected,required,usable}=coverage(series);
 $('coverage').textContent=usable+' / '+points.length;
 $('coverage-note').textContent='Usable hours. '+(points.length-usable)+' unavailable. Each hour needs at least '+required+' of '+expected+' readings.';
 $('gaps').replaceChildren();
 for(const gap of gaps(points)){
  const b=node('button','Inspect gap · '+(gap.end-gap.start+1)+' hours · '+fmt(points[gap.start][0])+' to '+fmt(points[gap.end][0]+3600)+' (end excluded)');
  b.onclick=()=>{choose(gap.start);$('answer').scrollIntoView({block:'center'});};
  $('gaps').append(b,node('p',gap.samples===0?'IODA supplied no numeric readings in this span.':gap.samples+' readings in this span. No hour met the minimum.'));
 }
 if(c.comparisonSources){
  const a=node('a','Check the same signal in the BC source data');a.href=c.comparisonSources[$('metric').value];$('gaps').append(a);
 }
}
function render(reset=false){
 const previous=reset?null:Number(new URL(location.href).searchParams.get('hour'));
 c=edition.cases[$('event').value];series=c.signals[$('metric').value];points=series.points;activeZone=$('zone').value==='utc'?'UTC':c.zone;
 for(const option of $('units').options)option.disabled=option.value!=='blocks'&&!series.baseline;
 if(!series.baseline)$('units').value='blocks';
 const low=points[lowIndex()];
 $('low').textContent=label(low);
 $('lowtime').textContent=fmt(low[0])+' · '+num(low[3])+' blocks '+measure()+'. Only measured hours are included.';
 $('ref').textContent=series.baseline?num(series.baseline):'Unavailable';
 $('base').textContent=(series.baseline?'Median number of address blocks '+measure()+'. ':'A reference needs 84 usable hours and a positive median. ')+series.baselineHours+' of 168 hours usable in the preceding week, starting '+fmt(points[0][0]-604800)+'.';
 $('title').textContent=c.name+' · '+c.province;
 const dates=new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
 $('period').textContent=dates.formatRange(new Date(c.start),new Date(Date.parse(c.end)-86400000))+' · Dates follow '+(c.clock||c.zone.split('/').at(-1).replaceAll('_',' '))+' time. Some regions span multiple time zones.';
 $('context').textContent=c.context;
 $('trend').textContent=routing()?'How did published routes change?':'When did replies drop or recover?';
 $('report-label').textContent=routing()?'Published routes':'Blocks with replies';
 $('rows').closest('table').hidden=!c.bulletins.length;
 $('measure').textContent=routing()?'Routing monitors watch which blocks of internet addresses have a published path to them. This is called BGP visibility. A path can still be advertised when devices cannot connect.':'Georgia Tech’s IODA sends small test messages (pings) to internet addresses across the region. This is called active probing. It counts address blocks where tests detect replies. Some networks ignore pings.';
 $('scale').textContent='Both bars start at zero. A block covers 256 possible addresses. Counts can have decimals because the middle two readings are averaged when there is an even number. “Typical” means the middle value (median) across usable hours in the seven days before this chart begins.';
 const base=series.baseline?num(series.baseline)+' blocks':'no usable comparison';
 $('axis').textContent=mode()==='change'?'Above or below a typical hour. The dashed zero line means '+base+'.':mode()==='percent'?'Share of the typical count. The dashed 100% line means '+base+'. Values can exceed 100%.':'Number of address blocks '+measure()+'.'+(series.baseline?' The dashed line marks '+base+'.':'');
 $('hour').replaceChildren(...points.map((p,i)=>new Option(fmt(p[0])+' · '+label(p),i)));
 const index=points.findIndex(p=>p[0]===previous);
 $('hour').value=String(index<0?lowIndex():index);
 $('slider').max=points.length-1;
 coveragePanel();
 $('ioda').href='https://ioda.inetintel.cc.gatech.edu/region/'+c.region+'?from='+points[0][0]+'&until='+(points.at(-1)[0]+3600);
 $('api').href=series.source;$('utility').textContent=c.utility+' electricity information ↗';$('utility').href=c.utilityUrl;
 $('power').textContent=c.bulletins.length?c.powerScope+'. Select an internet reading to inspect the corresponding hour.':'This internet window has no matched utility bulletins. The link below covers one electricity organization in the region.';
 $('rows').replaceChildren(...c.bulletins.map(b=>{
  const tr=node('tr',''),time=node('td',''),a=node('a',b.time?fmt(Date.parse(b.time)/1000):b.date+' · '+(b.period||'time unspecified')+' (local)');a.href=b.url;time.append(a);
  const overlap=sameHour(points,b.time),measure=node('td','');
  if(overlap&&overlap[1]!==null){const btn=node('button',overlap[1].toFixed(1)+'%');btn.setAttribute('aria-label',btn.textContent+' of the usual count. Inspect this hour');btn.onclick=()=>{$('hour').value=points.indexOf(overlap);detail();$('answer').scrollIntoView({block:'center'})};measure.append(btn)}
  else measure.textContent=b.time?'Unavailable':'Exact time unavailable';
  tr.append(time,node('td',b.qualifier+' '+b.value.toLocaleString('en-CA')+' · '+b.metric.toLowerCase()),node('td',b.scope),measure);return tr
 }));
 $('method').textContent='Each plotted hour is the median of the available '+series.nativeMinutes+'-minute observations from Georgia Tech IODA. At least half must be present. The percentage divides that hour by the median of the usable hours in the preceding 168 hours and multiplies by 100. Hours with too few readings are excluded from both calculations. The reference stays fixed for this chart.';
 $('sources').textContent='Internet measurements retrieved '+(c.retrieved||edition.retrieved)+'. '+(c.bulletins.length?'Electricity sources reviewed '+c.powerReviewed+'. ':'')+'Hourly index and comparisons calculated by CoolCode.';
 const days=Object.entries(archive[c.region]??{}).sort((a,b)=>b[0].localeCompare(a[0]));
 $('dailySummary').textContent=days.length+' complete dates in '+c.province;
 $('archiveRows').replaceChildren(...days.map(([day,entry])=>{const s=entry.signals[$('metric').value],tr=node('tr','');tr.append(...[day,s.minimum+'%',s.median+'%',s.hours,entry.baselineStart].map(v=>node('td',v)));return tr}));
 national();
 $('results').hidden=false;$('status').hidden=true;
 detail();
}
$('later').onclick=()=>choose(points.findIndex(q=>q[0]===points[+$('hour').value][0]+86400));
$('last').onclick=()=>choose(points.findLastIndex(p=>p[3]!=null));
$('jump-low').onclick=()=>choose(lowIndex());
$('slider').oninput=()=>choose(+$('slider').value);
window.addEventListener('resize',()=>{if(points)chart(+$('hour').value);});
$('hour').addEventListener('change',detail);
$('download').addEventListener('click',()=>{
 const rows=[['hour_utc','province','signal','percent_of_previous_week','valid_readings','reference_median_blocks','same_hour_utility_update','hourly_median_blocks','expected_readings','reference_usable_hours','source_url'],...points.map(p=>[new Date(p[0]*1000).toISOString(),c.province,$('metric').value,p[1],p[2],series.baseline,c.bulletins.filter(b=>sameHour(points,b.time)===p).map(b=>b.qualifier+' '+b.value+' '+b.metric+' · '+b.scope).join(' | '),p[3],coverage(series).expected,series.baselineHours,series.source])];
 const url=URL.createObjectURL(new Blob([asCSV(rows)],{type:'text/csv'})),a=node('a','');a.href=url;a.download='grid-dark-'+$('event').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
async function start(){const res=await fetch('./events.json?v=canada1');if(!res.ok)throw Error('Data unavailable');edition=await res.json();const daily=await fetch('./daily.json');if(!daily.ok)throw Error('Daily archive unavailable');archive=await daily.json();
 try {
  const saved=await fetch('./nov-2026.json');
  if(saved.ok)edition.cases['nov-2026']=await saved.json();
 }catch{/* The rolling and storm records still work without the saved example. */}
 for(const [name,include] of [['Historical storms',(k,v)=>v.bulletins.length],['Recent week by region',k=>k.startsWith('recent-')],['Saved example',k=>k==='nov-2026']]){
  const group=node('optgroup','');group.label=name;
  for(const [k,v] of Object.entries(edition.cases))if(include(k,v))group.append(new Option(k.startsWith('recent-')?v.province+' · recent week':v.name+' · '+v.province+(v.bulletins.length?' · '+v.start.slice(0,4):''),k));
  if(group.children.length)$('event').append(group);
 }
 const query=new URLSearchParams(location.search);
 if(query.get('event')==='nov-2026'&&!edition.cases['nov-2026'])throw Error('Saved example unavailable');
 for(const id of ['event','metric','zone','units']){const input=$(id),v=query.get(id);if([...input.options].some(o=>o.value===v))input.value=v;input.addEventListener('change',()=>render(id==='event'))}
 render();
 const showAnchor=()=>{
  if(location.hash==='#canada')$('canada').open=true;
  if(['#canada','#title'].includes(location.hash))$(location.hash.slice(1)).scrollIntoView();
 };
 window.addEventListener('hashchange',showAnchor);
 document.querySelector('.starts a').addEventListener('click',()=>$('canada').open=true);
 showAnchor();
}
start().catch(()=>{$('status').hidden=false;$('status').textContent='This edition could not be read. Reload the page to try again.'});
