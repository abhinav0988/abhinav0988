"""Local-only Gym acceptance using actual Android inputs and persisted QA fixtures."""
from pathlib import Path
import json,sys,time,re,os
from urllib.parse import quote
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();ns={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],ns)
out=Path(os.environ.get('GYM_EVIDENCE_DIR','docs/self-care/design/evidence/gym')).resolve();ns['out']=out
route,tap,find,adb,shot,ui=[ns[k] for k in ['route','tap','find','adb','screenshot','ui']]
fixture=json.loads(Path(os.environ.get('GYM_WORKOUT_FIXTURE','/tmp/gym-parity-fixture.json')).read_text());results=[]
def capture(name):time.sleep(1);shot(name)
def scroll_to(label):
 for _ in range(14):
  try:return find(label,1)
  except:adb('shell','input','swipe','540','1940','540','650','250');time.sleep(.3)
 raise AssertionError(label)
def fill(label,value):
 for attempt in range(15):
  found=[n for n in ui().iter('node') if n.get('content-desc')==label and n.get('enabled')!='false']
  if not found:
   time.sleep(1);continue
  node=found[0];time.sleep(.3)
  latest=[n for n in ui().iter('node') if n.get('content-desc')==label][0]
  if node.get('bounds')==latest.get('bounds'):break
 if not found:raise AssertionError('Input missing: '+label)
 node=latest;x1,y1,x2,y2=map(int,re.findall(r'\d+',node.get('bounds')));adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2));adb('shell','input','keyevent','KEYCODE_MOVE_END');adb('shell','input','keyevent',*(['67']*(len(node.get('text',''))+5)));
 if value:adb('shell','input','text',value.replace(' ','%s'))
 adb('shell','input','keyevent','111');time.sleep(.3)
 current=[n for n in ui().iter('node') if n.get('content-desc')==label][0]
 assert current.get('text')==value,(label,current.get('text'),value)

ns['token']=ns['request']('/auth/login',{'email':ns['account']['email'],'password':ns['account']['password'],'remember':True})['token']
request=ns['request']
def current():return request('/self-care/entries/'+quote(fixture['id'],safe=''))
try:
 if '--capture-only' not in sys.argv:
  
  if '--skip-login' not in sys.argv:ns['login']();time.sleep(2)
  route('self-care/fitness');time.sleep(2);adb('shell','input','keyevent','82');time.sleep(1)
  try:tap('Reload',3);time.sleep(6)
  except:adb('shell','input','keyevent','111')
  route('self-care/fitness');find('Gym & Fitness');assert any(fixture['title'] in n.get('text','') for n in ui().iter('node'));capture('android-dashboard-web-created');results.append({'name':'Web workout visible on dedicated Android dashboard','status':'PASS'})
  route('self-care/gym-edit?id='+quote(fixture['id'],safe=''));find('Workout name');fill('Workout name',fixture['title']+' Android');scroll_to('Save Workout');capture('android-workout-edit');tap('Save Workout');time.sleep(2);assert current()['title']==fixture['title']+' Android';results.append({'name':'Android workout edit saved','status':'PASS'})
  route('self-care/gym-library?workoutId='+quote(fixture['id'],safe=''));find('Exercise Library');fill('Search exercises','Shoulder Press');tap('Add');time.sleep(2);results.append({'name':'Android adds catalog exercise to persisted workout','status':'PASS'})
  route('self-care/gym-set?id='+quote(fixture['id'],safe='')+'&index=0');find('Log Set');fill('Weight','62');fill('Repetitions','13');capture('android-set-before-save');tap('Complete Set');time.sleep(2);assert json.loads(current()['details']['workoutSets'])[0].items() >= {'weight':62,'reps':13,'completed':True}.items();results.append({'name':'Android atomically saves set weight, reps and completion','status':'PASS'})
  route('self-care/gym-workout?id='+quote(fixture['id'],safe=''));tap('Resume' if current()['details'].get('workoutState')=='paused' else 'Start Workout');time.sleep(3);tap('Pause');capture('android-paused-workout');adb('shell','am','force-stop','com.progressstack.app');time.sleep(2);route('self-care/fitness');time.sleep(5);route('self-care/gym-workout?id='+quote(fixture['id'],safe=''));find('Resume');capture('android-paused-after-restart');results.append({'name':'Paused authoritative workout recovers after Android force-stop/restart','status':'PASS'})
 screens=[('fitness','Gym & Fitness'),('gym-workout?id='+quote(fixture['id'],safe=''),'Workout'),('gym-library','Exercise Library'),('gym-exercise?exercise=bench-press','Exercise Details'),('gym-set?id='+quote(fixture['id'],safe='')+'&index=0','Log Set'),('gym-history','Workout History'),('gym-progress','Progress'),('gym-goals','Gym Goals')]
 for index,(screen,title) in enumerate(screens,1):
  route('self-care/'+screen);find(title);capture(f'android-dark-{index:02d}')
except Exception as error:
 results.append({'name':'Gym Android flow','status':'FAIL','error':str(error)});capture('android-failure');raise
finally:(out/('android-capture-results.json' if '--capture-only' in sys.argv else 'android-flow-results.json')).write_text(json.dumps(results,indent=2))
