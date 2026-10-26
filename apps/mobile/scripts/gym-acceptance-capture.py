from pathlib import Path
import json,time,re,sys
from urllib.parse import quote
p=Path('apps/mobile/scripts/gym-parity-flow.py');n={'__file__':str(p.resolve())};exec(p.read_text().split('try:\n if')[0],n)
route,tap,find,adb,capture,fill,ui=[n[k] for k in ['route','tap','find','adb','capture','fill','ui']];f=n['fixture'];original=n['request']('/auth/me')['preferences']['theme'];results=[]
def top():
 for _ in range(5):adb('shell','input','swipe','540','600','540','1950','150')
 time.sleep(.5)
try:
 rows=n['request']('/self-care/entries?module=fitness&kind=log&limit=500')['items'];active=next(e for e in sorted(rows,key=lambda e:e['createdAt'],reverse=True) if e['details'].get('workoutState')=='in_progress' and e['title'].startswith('QA saved set countdown'));(n['out']/'capture-workouts.json').write_text(json.dumps({'completedAcceptanceWorkoutId':f['id'],'activeRegressionWorkoutId':active['id'],'note':'Separate exercised QA records supply completed-history and actively-running layout states; no history is fabricated for screenshots.'},indent=2))
 screens=[('fitness','Gym & Fitness'),('gym-workout?id='+quote(active['id'],safe=''),'Workout'),('gym-library','Exercise Library'),('gym-exercise?exercise=bench-press','Exercise Details'),('gym-set?id='+quote(f['id'],safe='')+'&index=0','Log Set'),('gym-history','Workout History'),('gym-progress','Progress'),('gym-goals','Gym Goals')]
 for theme in ['Light','Dark']:
  route('settings/appearance');find('Appearance');tap(theme+' theme')
  for i,(screen,title) in enumerate(screens,1):
   route('self-care/'+screen);find(title);time.sleep(1);top()
   if i==3:fill('Search exercises','');tap('All')
   capture(f'android-{theme.lower()}-{i:02d}')
   if i in [1,3,4,5,7,8]:adb('shell','input','swipe','540','1950','540','650','250');capture(f'android-{theme.lower()}-{i:02d}-bottom')
  results.append({'name':theme+' current-source renders of all eight layouts','status':'PASS'})
 route('self-care/gym-library');find('Exercise Library');top();fill('Search exercises','');tap('All');box=list(map(int,re.findall(r'\d+',find('All muscles').get('bounds'))));filter_y=str((box[1]+box[3])//2)
 for muscle,expected in [('Chest','Bench Press'),('Back','Lat Pulldown'),('Shoulders','Shoulder Press'),('Arms','Bicep Curl'),('Legs','Squat'),('Core','Plank')]:
  selected=None
  for _ in range(6):
   for node in ui().iter('node'):
    if node.get('content-desc')!=muscle:continue
    bounds=list(map(int,re.findall(r'\d+',node.get('bounds'))))
    if abs((bounds[1]+bounds[3])//2-int(filter_y))<120 and bounds[2]-bounds[0]>100 and bounds[0]>=10 and bounds[2]<=1060:selected=bounds;break
   if selected:break
   adb('shell','input','swipe','920',filter_y,'250',filter_y,'250');time.sleep(.3)
  assert selected,muscle;adb('shell','input','tap',str((selected[0]+selected[2])//2),str((selected[1]+selected[3])//2));find(expected);capture('android-anatomy-'+muscle.lower());results.append({'name':muscle+' anatomy, filter and matching exercise photograph','status':'PASS'})
except Exception as error:
 results.append({'name':'Acceptance captures','status':'FAIL','error':str(error)});capture('android-acceptance-capture-failure');raise
finally:
 route('settings/appearance');find('Appearance');tap({'light':'Light theme','dark':'Dark theme','system':'System theme'}[original]);(n['out']/'android-acceptance-layouts.json').write_text(json.dumps(results,indent=2))
