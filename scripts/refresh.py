"""Calculate regional hourly IODA medians for storm comparisons and the recent week."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date,datetime,timedelta,timezone
import json, math
from pathlib import Path
from statistics import median
from time import sleep
from urllib.parse import urlencode
from urllib.request import Request,urlopen
from zoneinfo import ZoneInfo
ROOT=Path(__file__).resolve().parents[1]
BASE='https://api.ioda.inetintel.cc.gatech.edu/v2/signals/raw/region/'
def midnight(day,zone):
    return int(datetime.combine(date.fromisoformat(day),datetime.min.time(),ZoneInfo(zone)).timestamp())
def retrieve(url):
    for attempt in range(4):
        try:
            with urlopen(Request(url,headers={'User-Agent':'CoolCode Grid Dark public research'}),timeout=35) as r:return json.load(r)
        except OSError:
            if attempt==3:raise
            sleep(2**attempt)
def summarize(series,start,end,baseline_start,allow_sparse_reference=False):
    step=series['step']
    if step!=series['nativeStep'] or not 60<=step<=3600:raise ValueError('Unsupported or downsampled IODA signal')
    hourly={}
    for index,value in enumerate(series['values']):
        ts=series['from']+step*index
        if isinstance(value,(int,float)) and not isinstance(value,bool) and math.isfinite(value):
            # Align to local midnight, including Newfoundland’s half-hour offset.
            hourly.setdefault(ts-(ts-start)%3600,[]).append(value)
    # A partial hour requires at least half its expected samples.
    required=math.ceil(1800/step)
    valid={t:median(v) for t,v in hourly.items() if len(v)>=required}
    baseline=[v for t,v in valid.items() if baseline_start<=t<start]
    ref=median(baseline) if len(baseline)>=84 and median(baseline)>0 else None
    if ref is None and not allow_sparse_reference:
        raise ValueError('Reference needs 84 usable hours and a positive median')
    # Retain exact hourly medians. Never reconstruct these from rounded percentages.
    points=[[t,round(valid[t]/ref*100,1) if t in valid and ref else None,
             len(hourly.get(t,[])),valid.get(t)] for t in range(start,end,3600)]
    if not any(p[3] is not None for p in points):raise ValueError('No usable hours in the requested interval')
    return {'baseline':ref,'baselineHours':len(baseline),'nativeMinutes':step/60,'points':points}
def calculate(case,metric,rolling=False):
    start=midnight(case['start'],case['zone'])
    end=midnight(case['end'],case['zone'])
    before=start-7*86400
    url=BASE+case['region']+'?'+urlencode(dict(datasource=metric,**{'from':before,'until':end,'maxPoints':20000}))
    response=retrieve(url)
    series=[s for group in response['data'] for s in group if s['entityCode']==case['region'] and s['datasource']==metric]
    if len(series)!=1:raise ValueError('Unexpected IODA series count '+str(len(series)))
    if series[0].get('entityFqid')!='geo.provider.NA.CA.'+case['region']:
        raise ValueError('Unexpected geography for '+case['province'])
    return {**summarize(series[0],start,end,before,allow_sparse_reference=rolling),'source':url}
def archive_days(cases,captured,target):
    """Keep each complete local day's first validated summary for later comparison."""
    saved=json.loads(target.read_text()) if target.exists() else {}
    for case_id,case in cases.items():
        if not case_id.startswith('recent-'):continue
        station=saved.setdefault(case['region'],{})
        zone=ZoneInfo(case['zone'])
        merged={}
        for metric,series in case['signals'].items():
            hourly={}
            for t,v,n,*_ in series['points']:
                if v is not None:
                    day=datetime.fromtimestamp(t,zone).date().isoformat()
                    hourly.setdefault(day,[]).append(v)
            for day,values in hourly.items():
                merged.setdefault(day,{})[metric]={'minimum':min(values),'median':round(median(values),1),'hours':len(values),'baseline':series['baseline']}
        for day,metrics in merged.items():
            following=(date.fromisoformat(day)+timedelta(days=1)).isoformat()
            expected=(midnight(following,case['zone'])-midnight(day,case['zone']))//3600
            if len(metrics)==2 and all(m['hours']==expected for m in metrics.values()):
                station.setdefault(day,{'captured':captured,'baselineStart':case['start'],'signals':metrics})
    return saved
def main():
    all_cases=json.loads((ROOT/'sources/bulletins.json').read_text())
    now=datetime.now(timezone.utc)
    regions=json.loads((ROOT/'sources/regions.json').read_text())
    storms=len(all_cases)
    for key,base in regions.items():
        today=now.astimezone(ZoneInfo(base['zone'])).date()
        all_cases['recent-'+key]={**base,'name':'Recent week','start':(today-timedelta(days=8)).isoformat(),
            'end':(today-timedelta(days=1)).isoformat(),'bulletins':[],
            'context':'This rolling view shows the most recent seven complete local dates with a one-day reporting allowance. Check the linked electricity provider or system operator for its own coverage. More than one utility may serve the region.'}
    jobs=[(k,m) for k in all_cases for m in ['ping-slash24','bgp']]
    def task(pair):
        key,metric=pair
        return key,metric,calculate(all_cases[key],metric,rolling=key.startswith("recent-"))
    with ThreadPoolExecutor(4) as pool:
        for k,m,series in pool.map(task,jobs):all_cases[k].setdefault('signals',{})[m]=series
    payload={'retrieved':now.date().isoformat(),'bulletins':sum(len(v['bulletins']) for v in all_cases.values()),'cases':all_cases}
    days_file=ROOT/'web'/'daily.json'
    days=archive_days(all_cases,payload['retrieved'],days_file)
    days_file.with_suffix('.tmp').write_text(json.dumps(days,separators=(',',':'))+'\n')
    days_file.with_suffix('.tmp').replace(days_file)
    target=ROOT/'web'/'events.json'
    target.with_suffix('.tmp').write_text(json.dumps(payload,separators=(',',':'))+'\n')
    target.with_suffix('.tmp').replace(target)
    (ROOT/'web'/'status.json').write_text(json.dumps({'retrieved':payload['retrieved'],'bulletins':payload['bulletins'],'cases':storms,'regions':len(regions)})+'\n')
    for k,c in all_cases.items():print(k,{m:min((p[1] for p in s['points'] if p[1] is not None),default='counts only') for m,s in c['signals'].items()})
if __name__=='__main__':main()
