"""Appointments QA: real emulator controls against an isolated local account."""
from pathlib import Path
import json,time,re,sys
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();n={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],n)
f=json.loads(Path('/tmp/appointments-parity-fixture.json').read_text());n['account']=f
out=Path('docs/self-care/design/evidence/appointments').resolve();n['out']=out
route,tap,find,adb,ui=[n[k] for k in ['route','tap','find','adb','ui']]
n['token']=n['request']('/auth/login',{'email':f['email'],'password':f['password'],'remember':True})['token'];request=n['request'];results=[]
def capture(name):
 time.sleep(.8);n['screenshot']('android-'+name)
def scroll(label):
 for _ in range(12):
  try:return find(label,1)
  except AssertionError:adb('shell','input','swipe','540','1900','540','650','200');time.sleep(.3)
 raise AssertionError(label)
def fill(label,value):
 scroll(label);node=next(e for e in ui().iter('node') if e.get('content-desc')==label and e.get('class')=='android.widget.EditText');b=list(map(int,re.findall(r'\d+',node.get('bounds'))));adb('shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2));adb('shell','input','keycombination','113','29');adb('shell','input','keyevent','67');adb('shell','input','text',value.replace(' ','%s'));adb('shell','input','keyevent','4');time.sleep(.3)
try:
 stage=sys.argv[1]
 if stage=='login':
  n['login']();route('self-care/appointments');find('Your next appointment',60);find('Synthetic General Consultation');capture('home');results.append({'name':'Android reads browser-created appointment in isolated account','status':'PASS'})
 elif stage=='capture':
  for path,title,name in [('appointments','Your next appointment','home'),('appointment-calendar','Appointment Calendar','calendar'),('appointment-add','Add Appointment','add'),('appointment-provider','Manual provider details','provider'),('appointment-details?id='+f['id'],'Appointment Details','details'),('appointment-history','My Appointments','history'),('appointment-reminders?id='+f['id'],'Appointment Reminders','reminders')]:
   route('self-care/'+path);find(title,30);capture(name)
  route('self-care/appointment-add');tap('Doctor Consultation');find('Manual provider details');scroll('Continue to Date & Time');tap('Continue to Date & Time');find('Select Date & Time');capture('time');results.append({'name':'Eight dedicated layouts captured on actual Android emulator','status':'PASS'})
 elif stage=='edit':
  route('self-care/appointment-details?id='+f['id']);find('Appointment Details');scroll('Edit Provider / Details');tap('Edit Provider / Details');scroll('Manual provider details');fill('Appointment title','Synthetic Android Consultation');scroll('Continue to Date & Time');tap('Continue to Date & Time');find('Select Date & Time');scroll('Save Appointment');tap('Save Appointment');find('Appointment Details');find('Synthetic Android Consultation');assert request('/self-care/entries/'+f['id'])['title']=='Synthetic Android Consultation';capture('edited');adb('shell','am','force-stop','com.progressstack.app');route('self-care/appointment-details?id='+f['id']);find('Synthetic Android Consultation',40);capture('restart');results.append({'name':'Android edits browser-created visit; original ID and title persist after restart','status':'PASS'})
 elif stage=='rapid-save':
  route('self-care/appointment-add');find('Add Appointment');tap('Other');scroll('Appointment title');fill('Appointment title','Synthetic Android Rapid Save');scroll('Custom appointment type');fill('Custom appointment type','Personal QA');scroll('Continue to Date & Time');tap('Continue to Date & Time');find('Select Date & Time');scroll('Save Appointment');node=find('Save Appointment');b=list(map(int,re.findall(r'\d+',node.get('bounds'))));x,y=str((b[0]+b[2])//2),str((b[1]+b[3])//2);adb('shell',f'input tap {x} {y}; input tap {x} {y}; input tap {x} {y}');time.sleep(3);rows=request('/self-care/entries?module=appointments&kind=log&limit=500')['items'];matches=[e for e in rows if e['title']=='Synthetic Android Rapid Save'];assert len(matches)==1,len(matches);f['ids'].append(matches[0]['id']);Path('/tmp/appointments-parity-fixture.json').write_text(json.dumps(f));capture('rapid-save');results.append({'name':'Three real native Save taps create one canonical custom visit','status':'PASS'})
 elif stage=='reminder-edit':
  route('self-care/appointment-reminders?id='+f['id']);find('Appointment Reminders');tap('2 hours before');time.sleep(2);row=request('/self-care/entries/'+f['id']);assert row['details']['reminderOffsets']=='1440,10';capture('reminder-edit');results.append({'name':'Native reminder offset toggle persists canonical versioned metadata','status':'PASS'})
 elif stage=='notification-prepare':
  from datetime import datetime,timedelta,timezone
  due=(datetime.now(timezone.utc)+timedelta(minutes=12)).replace(second=0,microsecond=0)
  row=request('/self-care/entries',{'module':'appointments','kind':'log','title':'Synthetic Appointment OS Reminder','date':due.strftime('%Y-%m-%d'),'time':due.strftime('%H:%M'),'amount':1,'status':'planned','details':{'type':'Other','timezone':'UTC','duration':30,'reminderEnabled':'Yes','reminderOffsets':'10'}})
  f['notificationId']=row['id'];f['ids'].append(row['id']);Path('/tmp/appointments-parity-fixture.json').write_text(json.dumps(f));request('/me/preferences',{'quietHoursEnabled':False},'PATCH')
  route('self-care/appointment-reminders?id='+row['id']);find('Appointment Reminders');scroll('Allow Android Notifications');tap('Allow Android Notifications')
  try:tap('Allow',3)
  except AssertionError:pass
  find('Android notifications allowed.');capture('notification-permission');plan=[e for e in request('/self-care/notification-plan')['items'] if row['id'] in e['reminderId']];assert len(plan)==1;f['notificationPlan']=plan[0];Path('/tmp/appointments-parity-fixture.json').write_text(json.dumps(f));adb('shell','input','keyevent','KEYCODE_HOME');results.append({'name':'Real Android permission granted and appointment alarm scheduled before backgrounding','status':'PASS','at':plan[0]['at']})
 elif stage=='notification-check':
  plan=f['notificationPlan'];deadline=plan['at']/1000+90
  while time.time()<deadline:
   raw=adb('shell','dumpsys','notification','--noredact');active=raw.split('Notification List:',1)[-1].split('Enqueued Notification List:',1)[0]
   lines=[line.strip() for line in active.splitlines() if 'NotificationRecord' in line and plan['id'] in line]
   if lines:break
   time.sleep(3)
  assert len(lines)==1,'Expected exactly one delivered appointment notification';(out/'android-os-notification-record.txt').write_text('\n'.join(lines));adb('shell','cmd','statusbar','expand-notifications');capture('notification-delivered');adb('shell','input','keyevent','111');results.append({'name':'Actual Android background appointment notification delivered exactly once','status':'PASS'})
 elif stage=='cancel':
  route('self-care/appointment-details?id='+f['id']);find('Appointment Details');scroll('Cancel Appointment');tap('Cancel Appointment');tap('android:id/button1');time.sleep(2);assert request('/self-care/entries/'+f['id'])['status']=='cancelled';assert not [r for r in request('/self-care/reminders?module=appointments')['items'] if f['id'] in r['id']];capture('cancelled');results.append({'name':'Android cancellation confirms, persists and removes source reminders','status':'PASS'})
except Exception as e:
 results.append({'name':sys.argv[1],'status':'FAIL','error':str(e)});capture('failure-'+sys.argv[1]);raise
finally:
 (out/('android-'+sys.argv[1]+'-results.json')).write_text(json.dumps(results,indent=2))
