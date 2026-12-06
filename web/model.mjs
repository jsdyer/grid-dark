export function lowest(points) {
  return points.reduce((best,p)=> p[1]!==null && (best===null||p[1]<best[1]) ? p : best,null);
}
export function sameHour(points,iso) {
  if(!iso)return null;
  const stamp=Date.parse(iso);
  if(!Number.isFinite(stamp))return null;
  return points.find(p=>p[0]<=stamp/1000 && stamp/1000<p[0]+3600)??null;
}
export function asCSV(rows) {
  return rows.map(r=>r.map(s=>'"'+String(s??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}

export function gaps(points) {
  const spans=[];
  points.forEach((p,i)=>{
    if(p[3]!=null)return;
    const last=spans.at(-1);
    if(last && last.end===i-1){last.end=i;last.samples+=p[2];}
    else spans.push({start:i,end:i,samples:p[2]});
  });
  return spans;
}

export function coverage(series){
  const expected=60/series.nativeMinutes;
  return {expected,required:Math.ceil(expected/2),usable:series.points.filter(p=>p[3]!=null).length};
}

// Preserve a missing hour even on a scale where zero means a typical reading.
export function plotValue(point, mode) {
  if(mode==='blocks') return point[3];
  if(point[1]==null) return null;
  return mode==='change' ? Math.round(point[1]*10-1000)/10 : point[1];
}
