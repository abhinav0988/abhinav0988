from pathlib import Path
import json,time,sys
from urllib.parse import quote
p=Path('apps/mobile/scripts/gym-parity-flow.py');n={'__file__':str(p.resolve())};exec(p.read_text().split('try:\n if')[0],n)
req,route,tap,find,adb,capture=[n[k] for k in ['request','route','tap','find','adb','capture']];rows=req('/self-care/entries?module=fitness&kind=log&limit=500')['items'];row=next(e for e in sorted(rows,key=lambda e:e['createdAt'],reverse=True) if e['details'].get('workoutSets') and e['details'].get('workoutState')=='in_progress');original=req('/auth/me')['preferences']['theme'];screens=[('fitness','Gym & Fitness'),('gym-workout?id='+quote(row['id'],safe=''),'Workout'),('gym-library','Exercise Library'),('gym-exercise?exercise=bench-press','Exercise Details'),('gym-set?id='+quote(row['id'],safe='')+'&index=0','Log Set'),('gym-history','Workout History'),('gym-progress','Progress'),('gym-goals','Gym Goals')];results=[]
try:
 for theme in ['Light','Dark']:
  route('settings/appearance');find('Appearance');tap(theme+' theme');time.sleep(1)
  for i,(screen,title) in enumerate(screens,1):
   route('self-care/'+screen);find(title);time.sleep(1)
   for _ in range(4):adb('shell','input','swipe','540','600','540','1950','150')
   if i==3:
    n['fill']('Search exercises','');tap('All')
   capture(f'android-{theme.lower()}-{i:02d}')
   if i in [1,3,4,5,7,8]:adb('shell','input','swipe','540','1950','540','650','250');capture(f'android-{theme.lower()}-{i:02d}-bottom')
  results.append({'name':theme+' final eight native layouts with real current QA data','status':'PASS'})
except Exception as error:
 results.append({'name':'Final native capture','status':'FAIL','error':str(error)});capture('android-final-capture-failure');raise
finally:
 route('settings/appearance');find('Appearance');tap({'light':'Light theme','dark':'Dark theme','system':'System theme'}[original]);(n['out']/'android-final-capture-results.json').write_text(json.dumps(results,indent=2))
