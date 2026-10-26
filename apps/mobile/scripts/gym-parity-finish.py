from pathlib import Path
import json,sys,time
from urllib.parse import quote
source=Path('apps/mobile/scripts/gym-parity-flow.py').read_text();ns2={'__file__':str(Path('apps/mobile/scripts/gym-parity-flow.py').resolve())};exec(source.split('try:\n if')[0],ns2)
route,tap,find,adb,capture,fill,scroll_to=[ns2[k] for k in ['route','tap','find','adb','capture','fill','scroll_to']];ns=ns2['ns'];request=ns['request'];account=ns['account'];ns['token']=request('/auth/login',{'email':account['email'],'password':account['password'],'remember':True})['token'];original=request('/auth/me')['preferences']['theme'];items=request('/self-care/entries?module=fitness&kind=item&limit=500')['items'];goal=next(e for e in items if e['details'].get('fitnessKind')=='Goal');measure=next(e for e in items if e['details'].get('fitnessKind')=='Measurement');f=ns2['fixture'];results=[]
try:
 route('self-care/gym-edit?mode=goal&id='+quote(goal['id'],safe=''));find('Gym Goal');time.sleep(2);[adb('shell','input','swipe','540','700','540','1900','250') for _ in range(4)];fill('Name','QA Gym weekly goal');scroll_to('Target');fill('Target','6');scroll_to('Save Goal');tap('Save Goal');time.sleep(2);assert request('/self-care/entries/'+quote(goal['id'],safe=''))['details']['goalTarget']==6;results.append({'name':'Native goal edit persists target 6','status':'PASS'})
 route('self-care/gym-edit?mode=measurement&id='+quote(measure['id'],safe=''));find('Body Measurements');time.sleep(2);[adb('shell','input','swipe','540','700','540','1900','250') for _ in range(4)];fill('Weight (kg)','69');scroll_to('Save Measurements');tap('Save Measurements');time.sleep(2);assert request('/self-care/entries/'+quote(measure['id'],safe=''))['details']['bodyWeight']==69;results.append({'name':'Native body measurement edit persists 69 kg without workout history','status':'PASS'})
 screens=[('fitness','Gym & Fitness'),('gym-workout?id='+quote(f['id'],safe=''),'Workout'),('gym-library','Exercise Library'),('gym-exercise?exercise=bench-press','Exercise Details'),('gym-set?id='+quote(f['id'],safe='')+'&index=0','Log Set'),('gym-history','Workout History'),('gym-progress','Progress'),('gym-goals','Gym Goals')]
 for theme in ['Light','Dark']:
  route('settings/appearance');find('Appearance');tap(theme+' theme');time.sleep(1)
  for i,(screen,title) in enumerate(screens,1):
   route('self-care/'+screen);find(title);capture(f'android-{theme.lower()}-{i:02d}');
   if i in [3,4,5,7,8]:adb('shell','input','swipe','540','1950','540','650','250');time.sleep(.5);capture(f'android-{theme.lower()}-{i:02d}-bottom')
  results.append({'name':theme+' actual renders of all eight Gym screens','status':'PASS'})
except Exception as error:
 results.append({'name':'Android goal/measurements/screens','status':'FAIL','error':str(error)});capture('android-finish-failure');raise
finally:
 route('settings/appearance');find('Appearance');tap({'light':'Light theme','dark':'Dark theme','system':'System theme'}[original]);(ns2['out']/'android-finish-results.json').write_text(json.dumps(results,indent=2))
