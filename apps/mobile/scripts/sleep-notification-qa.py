"""Real Sleep OS notification evidence. Local synthetic account only; output excludes other notifications."""
from pathlib import Path
import json,sys,time,re
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
p=Path('apps/mobile/scripts/sleep-parity-qa.py');n={'__file__':str(p.resolve())};exec(p.read_text().split('try:\n stage')[0],n)
request,adb,route,tap,find,capture=[n[k] for k in ['request','adb','route','tap','find','capture']];out=n['out'];fixturePath=Path('/tmp/sleep-os-fixture.json');results=[]
def record(name,**data):results.append({'name':name,'status':'PASS',**data});print('PASS '+name,flush=True)
def restore(f):
 for type in ['bedtime','wake']:
  old=next((e for e in f['oldRules'] if e['id'].startswith('sleep:') and e['id'].endswith(':'+type)),None)
  if old:request('/self-care/sleep/reminders/'+type,{k:old[k] for k in ['date','time','timezone','enabled']},method='PUT')
  else:
   rule=next((e for e in request('/self-care/reminders?module=sleep')['items'] if e['id'].startswith('sleep:') and e['id'].endswith(':'+type)),None)
   if rule:request('/self-care/reminders/'+rule['id'],method='DELETE')
 request('/me/preferences',f['oldQuiet'],method='PATCH')
try:
 stage=sys.argv[1]
 if stage=='prepare':
  prefs=request('/auth/me')['preferences'];tz=prefs['timezone'];now=datetime.now(ZoneInfo(tz));due=(now+timedelta(minutes=1)).replace(second=0,microsecond=0);quietEnd=due+timedelta(minutes=1);f={'oldRules':request('/self-care/reminders?module=sleep')['items'],'oldQuiet':{k:prefs[k] for k in ['quietHoursEnabled','quietHoursStart','quietHoursEnd']},'timezone':tz,'expectedAt':int(quietEnd.timestamp()*1000),'dueTime':due.strftime('%H:%M'),'quietEnd':quietEnd.strftime('%H:%M')};fixturePath.write_text(json.dumps(f))
  request('/me/preferences',{'quietHoursEnabled':True,'quietHoursStart':now.strftime('%H:%M'),'quietHoursEnd':f['quietEnd']},method='PATCH');rules=[]
  for type in ['bedtime','wake']:rules.append(request('/self-care/sleep/reminders/'+type,{'date':now.strftime('%Y-%m-%d'),'time':f['dueTime'],'timezone':tz,'enabled':True},method='PUT'))
  plan=request('/self-care/notification-plan')['items'];items=[e for e in plan if e['reminderId'] in [r['id'] for r in rules] and e['at']==f['expectedAt']];assert len(items)==2,(len(items),f['expectedAt']);f['expected']=items;fixturePath.write_text(json.dumps(f));record('Bedtime and wake occurrences defer to actual quiet-hours end in the account timezone',expectedAt=f['expectedAt'],timezone=tz)
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/sleep-settings');time.sleep(4);find('Sleep Settings');tap('Enable Android notifications')
  try:tap('Allow',3)
  except AssertionError:pass
  find('Android reminders enabled');capture('android-sleep-os-permission');tap('Enable Android notifications');time.sleep(2)
  repeated=request('/self-care/notification-plan')['items'];assert len([e for e in repeated if e['id'] in [e['id'] for e in items]])==2;record('Actual Android permission granted; repeated sync keeps identical occurrence identifiers')
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/sleep-settings');time.sleep(4);find('Sleep Settings');assert 'com.progressstack.app' in adb('shell','dumpsys','alarm');adb('shell','input','keyevent','KEYCODE_HOME');record('App restart reloads reminder rules and registers alarms before background delivery')
 elif stage=='check':
  f=json.loads(fixturePath.read_text());deadline=f['expectedAt']/1000+120;observed=[];early=False
  while time.time()<deadline:
   raw=adb('shell','dumpsys','notification','--noredact');active=raw.split('Notification List:',1)[1].split('Enqueued Notification List:',1)[0] if 'Notification List:' in raw else raw
   observed=[e for e in f['expected'] if e['id'] in active]
   if observed and time.time()*1000<f['expectedAt']:early=True;break
   if len(observed)==2:break
   time.sleep(3)
  assert not early,'A notification appeared before quiet hours ended';assert len(observed)==2,'Both real OS notifications were not observed in the delivery window'
  lines=[line.strip() for line in active.splitlines() if 'NotificationRecord' in line and any(e['id'] in line for e in f['expected'])]
  assert len(lines)==2,lines;assert all(sum(e['id'] in line for line in lines)==1 for e in f['expected']);(out/'android-sleep-os-notification-records.txt').write_text('\n'.join(lines)+'\n')
  adb('shell','cmd','statusbar','expand-notifications');capture('android-sleep-os-delivered');adb('shell','input','keyevent','111');record('Both Sleep notifications actually delivered in background after quiet hours, one active record per occurrence',observedAt=int(time.time()*1000),configuredAt=f['expectedAt'],delayMs=int(time.time()*1000)-f['expectedAt'])
  for type in ['bedtime','wake']:request('/self-care/sleep/reminders/'+type,{'date':datetime.now(ZoneInfo(f['timezone'])).strftime('%Y-%m-%d'),'time':f['dueTime'],'timezone':f['timezone'],'enabled':False},method='PUT')
  assert not any(e['reminderId'] in [e['reminderId'] for e in f['expected']] for e in request('/self-care/notification-plan')['items']);route('self-care/sleep-settings');time.sleep(3);capture('android-sleep-os-cancelled');record('Disabling both Sleep reminders removes future occurrences from the resynchronized plan')
  restore(f);f['restored']=True;fixturePath.write_text(json.dumps(f));record('Original reminder times/states and account quiet hours restored')
except Exception as e:
 results.append({'name':'Sleep OS '+sys.argv[1],'status':'FAIL','error':str(e)});capture('android-sleep-os-'+sys.argv[1]+'-failure')
 if fixturePath.exists():restore(json.loads(fixturePath.read_text()))
 raise
finally:(out/('android-os-'+sys.argv[1]+'-results.json')).write_text(json.dumps(results,indent=2))
