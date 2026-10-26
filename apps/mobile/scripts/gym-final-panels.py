"""Additional real native states: anatomical categories, empty search and a live session."""
from pathlib import Path
import json,time,re,sys
from urllib.parse import quote
p=Path('apps/mobile/scripts/gym-parity-flow.py');n={'__file__':str(p.resolve())};exec(p.read_text().split('try:\n if')[0],n)
route,tap,find,adb,capture,fill,ui=[n[k] for k in ['route','tap','find','adb','capture','fill','ui']];results=[]
try:
 route('self-care/gym-library');time.sleep(2)
 for _ in range(6):adb('shell','input','swipe','540','600','540','1950','180')
 fill('Search exercises','');tap('All')
 node=find('All muscles');bb=list(map(int,re.findall(r'\d+',node.get('bounds'))));filter_y=str((bb[1]+bb[3])//2)
 for muscle,expected in [('Chest','Bench Press'),('Back','Lat Pulldown'),('Shoulders','Shoulder Press'),('Arms','Bicep Curl'),('Legs','Squat'),('Core','Plank')]:
  selected=None
  for _ in range(6):
   for node in ui().iter('node'):
    if node.get('content-desc')!=muscle:continue
    bounds=list(map(int,re.findall(r'\d+',node.get('bounds'))))
    if abs((bounds[1]+bounds[3])//2-int(filter_y))<120 and bounds[2]-bounds[0]>100 and bounds[0]>=10 and bounds[2]<=1060:selected=bounds;break
   if selected:break
   adb('shell','input','swipe','920',filter_y,'250',filter_y,'250');time.sleep(.3)
  assert selected,muscle+' illustration button missing';x1,y1,x2,y2=selected;adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2));find(expected);capture('android-final-muscle-'+muscle.lower());results.append({'name':muscle+' filter and photo','status':'PASS'})
 fill('Search exercises','zz-no-exercise-qa');find('No matching exercises');capture('android-final-library-empty');results.append({'name':'Native empty library search state','status':'PASS'})
 route('self-care/gym-progress');find('Progress');tap('Progress metric: Weight');tap('Recorded calories');capture('android-final-progress-calories');tap('Year');capture('android-final-progress-year');results.append({'name':'Native calorie metric and year range navigation','status':'PASS'})
 route('self-care/gym-goals');find('Gym Goals');tap('Completed');find('No completed goals');capture('android-final-goals-empty');tap('Active');capture('android-final-goals-active');results.append({'name':'Native completed-goal empty state and active goals','status':'PASS'})
 rows=n['request']('/self-care/entries?module=fitness&kind=log&limit=500')['items'];row=next(e for e in sorted(rows,key=lambda e:e['createdAt'],reverse=True) if e['details'].get('workoutState')=='in_progress');key=quote(row['id'],safe='');route('self-care/gym-workout?id='+key);find('Pause');capture('android-final-active-workout');tap('Pause');time.sleep(1);paused=n['request']('/self-care/entries/'+key);time.sleep(2);same=n['request']('/self-care/entries/'+key);assert paused['details']['elapsedMs']==same['details']['elapsedMs'];tap('Resume');find('Pause');capture('android-final-resumed-workout');results.append({'name':'Actual running workout pause and resume preserve server elapsed time','status':'PASS'})
except Exception as error:
 results.append({'name':'Native final panels','status':'FAIL','error':str(error)});capture('android-final-panels-failure');raise
finally:(n['out']/'android-final-panels-results.json').write_text(json.dumps(results,indent=2))
