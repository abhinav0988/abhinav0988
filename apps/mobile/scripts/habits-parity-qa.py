"""Local synthetic Habits UI and OS acceptance; never production."""
from pathlib import Path
import json,time,re,sys
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();n={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],n)
f=json.loads(Path('/tmp/habits-parity-fixture.json').read_text());n['account']=f
out=Path('docs/self-care/design/evidence/habits').resolve();n['out']=out
route,tap,find,adb,ui=[n[k] for k in ['route','tap','find','adb','ui']]
# Screenshot-only runs use the already signed-in emulator and need no new API session.
if sys.argv[1]!='capture':n['token']=n['request']('/auth/login',{'email':f['email'],'password':f['password'],'remember':True})['token']
request=n['request'];results=[]
def capture(name):
 if name in ['home','add','details','reminders','reminder-details','calendar','insights','settings']:
  for _ in range(7):adb('shell','input','swipe','540','650','540','1900','100')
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
  n['login']();route('self-care/habits');find("Today's Habits",60);scroll('Synthetic Reading Habit');capture('home');results.append({'name':'Android reads actual browser-created habit in isolated account','status':'PASS'})
 elif stage=='capture':
  # Deletion QA may have removed the standalone rule. Capture another canonical
  # habit-owned rule instead of presenting a deleted-record error as a layout.
  visual_id='habit:'+f['id']
  for path,title,name in [('habits',"Today's Habits",'home'),('habit-edit','Add Habit','add'),('habit-details?id='+f['id'],'Habit Details','details'),('habit-reminders','Reminders','reminders'),('habit-reminder?id='+visual_id,'Reminder Details','reminder-details'),('habit-calendar','Habit Calendar','calendar'),('habit-insights','Habit Insights','insights'),('habit-settings','Habits Settings','settings')]:
   route('self-care/'+path);find(title,40);capture(name)
  results.append({'name':'All eight dedicated native Habits layouts captured on actual emulator','status':'PASS'})
 elif stage=='edit':
  route('self-care/habit-edit?id='+f['id']);find('Edit Habit');fill('Habit name','Synthetic Android Habit');scroll('Save Habit');tap('Save Habit');find('Habit Details');find('Synthetic Android Habit');assert request('/self-care/entries/'+f['id'])['title']=='Synthetic Android Habit';route('self-care/habits');find("Today's Habits");scroll('Synthetic Android Habit');node=find('Synthetic Android Habit');tree=ui();parent=next(e for e in tree.iter('node') if any(x.get('text')=='Synthetic Android Habit' for x in e.iter('node')) and any(x.get('content-desc')=='Mark Done' for x in e.iter('node')))
  # Narrow to the checklist card containing the exact title and completion action.
  candidates=[e for e in tree.iter('node') if any(x.get('text')=='Synthetic Android Habit' for x in e.iter('node')) and any(x.get('content-desc')=='Mark Done' for x in e.iter('node'))];card=candidates[-1];button=next(x for x in card.iter('node') if x.get('content-desc')=='Mark Done');b=list(map(int,re.findall(r'\d+',button.get('bounds'))));adb('shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2));time.sleep(2);logs=request('/self-care/entries?module=habits&kind=log&limit=500')['items'];assert next(l for l in logs if l['parentId']==f['id'] and l['date']==f['date'])['status']=='completed';capture('edited-completed');adb('shell','am','force-stop','com.progressstack.app');route('self-care/habit-details?id='+f['id']);find('Synthetic Android Habit',40);capture('restart');results.append({'name':'Native habit edit/completion persists canonical source and survives restart','status':'PASS'})
 elif stage=='undo':
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/habit-details?id='+f['id']);find('Habit Details',40);scroll(f['date']+' · planned');capture('web-undo');results.append({'name':'Native restart reads web undo of the same canonical occurrence','status':'PASS'})
 elif stage=='activate':
  route('self-care/habit-reminders');find('Reminders');scroll('Enable Synthetic Standalone Reminder');tap('Enable Synthetic Standalone Reminder');
  for _ in range(20):
   if request('/self-care/reminders/'+f['reminderId'])['enabled']:break
   time.sleep(.5)
  assert request('/self-care/reminders/'+f['reminderId'])['enabled'];route('self-care/habit-reminders');find('Reminders');tap('Refresh Android Schedule');time.sleep(2);keys=[e.get('name','') for e in __import__('xml.etree.ElementTree',fromlist=['ElementTree']).fromstring(adb('shell','run-as','com.progressstack.app','cat','shared_prefs/expo.modules.notifications.SharedPreferencesNotificationsStore.xml'))];matching=[key for key in keys if f['reminderId']+':' in key];expected={'notification_request-'+e['id'] for e in request('/self-care/notification-plan')['items'] if e['reminderId']==f['reminderId'] and e['at']>int(time.time()*1000)};assert set(matching)==expected and len(matching)>0;capture('activated');results.append({'name':'Native activation persists enabled preference and schedules exactly the future canonical identities','status':'PASS'})
 elif stage=='snooze':
  route('self-care/habit-reminder?id='+f['reminderId']);find('Reminder Details');scroll('Snooze minutes');fill('Snooze minutes','5');scroll('Snooze Reminder');tap('Snooze Reminder');find('Snooze saved and Android schedule refreshed.');tap('Snooze Reminder');find('Snooze saved and Android schedule refreshed.');rows=request('/self-care/reminders?module=habits')['items'];matches=[r for r in rows if r['id']=='snooze:'+f['reminderId']];assert len(matches)==1;keys=[e.get('name','') for e in __import__('xml.etree.ElementTree',fromlist=['ElementTree']).fromstring(adb('shell','run-as','com.progressstack.app','cat','shared_prefs/expo.modules.notifications.SharedPreferencesNotificationsStore.xml'))];assert len([k for k in keys if matches[0]['id']+':' in k])==1;capture('snoozed');results.append({'name':'Repeated native snooze produces one persisted snooze and one native scheduled identifier','status':'PASS'})
 elif stage in ['off','on','edit-reminder']:
  route('self-care/habit-reminders');find('Reminders');tap('Refresh Android Schedule');time.sleep(2);r=request('/self-care/reminders/'+f['reminderId']);assert r['enabled']==(stage!='off');keys=[e.get('name','') for e in __import__('xml.etree.ElementTree',fromlist=['ElementTree']).fromstring(adb('shell','run-as','com.progressstack.app','cat','shared_prefs/expo.modules.notifications.SharedPreferencesNotificationsStore.xml'))];matching=[key for key in keys if f['reminderId']+':' in key];assert (not matching) if stage=='off' else bool(matching);expected={'notification_request-'+e['id'] for e in request('/self-care/notification-plan')['items'] if e['reminderId']==f['reminderId'] and e['at']>int(time.time()*1000)};assert set(matching)==expected;assert len(matching)==len(set(matching));(out/('android-'+stage+'-pending-identifiers.json')).write_text(json.dumps(matching,indent=2));capture('web-'+stage);results.append({'name':'Native refresh reads web '+stage+' and reconciles OS plan','status':'PASS'})
 elif stage=='settings':
  route('self-care/habit-settings');find('Habits Settings',40);
  for _ in range(7):adb('shell','input','swipe','540','650','540','1900','100')
  if not request('/self-care/habits/preferences')['dailySummary']:tap('Daily Summary')
  tap('Week');tap('Sunday');fill('Default Snooze Minutes','5');fill('Custom Category Names','Creative');scroll('Save Habit Settings');tap('Save Habit Settings');find('Habit settings saved.');prefs=request('/self-care/habits/preferences');assert prefs['dailySummary'] and prefs['defaultView']=='Week' and prefs['weekStart']=='Sunday' and prefs['snoozeMinutes']==5 and prefs['customCategories']=='Creative';rules=[r for r in request('/self-care/reminders?module=habits')['items'] if r['id'].startswith('habit-summary:')];assert len(rules)==1 and rules[0]['enabled'];
  for _ in range(7):adb('shell','input','swipe','540','650','540','1900','100')
  tap('Refresh Android Schedule');time.sleep(2);keys=[e.get('name','') for e in __import__('xml.etree.ElementTree',fromlist=['ElementTree']).fromstring(adb('shell','run-as','com.progressstack.app','cat','shared_prefs/expo.modules.notifications.SharedPreferencesNotificationsStore.xml'))];assert any(rules[0]['id']+':' in key for key in keys);capture('saved-settings');route('self-care/habits');find("Today's Habits",40);capture('default-week');results.append({'name':'Native settings save real daily-summary rule and default view/week start/snooze/category; summary has native scheduled identifiers','status':'PASS'})
 elif stage=='controls':
  route('self-care/habit-insights');find('Habit Insights',40)
  for period in ['Monthly','Yearly','Weekly']:
   tap(period);time.sleep(.5);node=find(period);assert node.get('selected')=='true',node.attrib
  capture('insight-periods');route('self-care/habit-calendar');find('Habit Calendar');tap('Next');tap('Previous');tap('Today');find('Habits on '+f['date']);capture('calendar-today');results.append({'name':'Native insights period tabs and calendar month/Today controls exercised','status':'PASS'})
 elif stage=='skip':
  rule=next(r for r in request('/self-care/reminders?module=habits')['items'] if r['id']=='habit:'+f['id']);before=[e for e in request('/self-care/notification-plan')['items'] if e['reminderId']==rule['id'] and e['at']>int(time.time()*1000)];completed=len(request('/self-care/entries?module=habits&kind=log&status=completed&limit=500')['items']);route('self-care/habit-reminder?id='+rule['id']);find('Reminder Details',40);scroll('Skip Next Occurrence');tap('Skip Next Occurrence');find('Next reminder occurrence skipped. Habit completion is unchanged.');after=[e for e in request('/self-care/notification-plan')['items'] if e['reminderId']==rule['id'] and e['at']>int(time.time()*1000)];assert len(after)==len(before)-1;assert len(request('/self-care/entries?module=habits&kind=log&status=completed&limit=500')['items'])==completed;capture('skipped');results.append({'name':'Actual native skip removes next reminder occurrence and leaves habit completion history unchanged','status':'PASS'})
 elif stage=='delete':
  route('self-care/habit-reminder?id='+f['reminderId']);find('Reminder Details',40);scroll('Delete Reminder');tap('Delete Reminder');tap('android:id/button1');find('Reminders',40);time.sleep(2)
  from urllib.error import HTTPError
  try:request('/self-care/reminders/'+f['reminderId']);raise AssertionError('Reminder still exists')
  except HTTPError as e:assert e.code==404
  keys=[e.get('name','') for e in __import__('xml.etree.ElementTree',fromlist=['ElementTree']).fromstring(adb('shell','run-as','com.progressstack.app','cat','shared_prefs/expo.modules.notifications.SharedPreferencesNotificationsStore.xml'))];assert not [key for key in keys if f['reminderId']+':' in key];capture('deleted');results.append({'name':'Actual native confirmed deletion removes backend rule and every matching source/snooze native identifier','status':'PASS'})
 elif stage=='permission-revoked':
  adb('shell','pm','revoke','com.progressstack.app','android.permission.POST_NOTIFICATIONS');route('self-care/habit-settings');find('Habits Settings',40);tap('Refresh Android Schedule');find('Saved reminder preferences are separate from Android delivery. Notification permission is blocked.');assert request('/self-care/reminders/'+f['reminderId'])['enabled'];capture('permission-revoked');tap('Enable Notifications')
  try:tap('Allow',5)
  except AssertionError:pass
  scroll('Permission allowed; Android schedule refreshed.');capture('permission-restored');results.append({'name':'Revoked OS permission shows blocked warning despite saved enabled preference; real permission action restores scheduling','status':'PASS'})
 elif stage=='notification-prepare':
  from datetime import datetime,timedelta,timezone
  due=(datetime.now(timezone.utc)+timedelta(minutes=2)).replace(second=0,microsecond=0);row=request('/self-care/habits/reminders',{'operationId':'habit-native-os-'+str(int(time.time())),'input':{'module':'habits','title':'Synthetic Habit OS Notification','date':due.strftime('%Y-%m-%d'),'time':due.strftime('%H:%M'),'timezone':'UTC','repeat':'once','enabled':True}});f['osId']=row['id'];request('/me/preferences',{'quietHoursEnabled':False},'PATCH');Path('/tmp/habits-parity-fixture.json').write_text(json.dumps(f));route('self-care/habit-settings');find('Habits Settings');tap('Enable Notifications')
  try:tap('Allow',3)
  except AssertionError:pass
  scroll('Permission allowed; Android schedule refreshed.');plan=[e for e in request('/self-care/notification-plan')['items'] if e['reminderId']==row['id']];assert len(plan)==1;f['osPlan']=plan[0];Path('/tmp/habits-parity-fixture.json').write_text(json.dumps(f));capture('os-permission');assert 'com.progressstack.app' in adb('shell','dumpsys','alarm');adb('shell','input','keyevent','KEYCODE_HOME');results.append({'name':'Actual Android permission and alarm registration before background delivery','status':'PASS'})
 elif stage=='notification-tap':
  adb('shell','cmd','statusbar','expand-notifications');find('Synthetic Habit OS Notification',20);tap('Synthetic Habit OS Notification');find('Reminder Details',40);scroll('Reminder title');node=next(e for e in ui().iter('node') if e.get('content-desc')=='Reminder title');assert node.get('text')=='Synthetic Habit OS Notification';capture('os-tap-details');results.append({'name':'Actual OS notification tap navigates to the matching native reminder details','status':'PASS'})
 elif stage=='restart-alarms':
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/habit-settings');find('Habits Settings',40);time.sleep(2);plan=[e for e in request('/self-care/notification-plan')['items'] if e['reminderId']==f['reminderId'] and e['at']>int(time.time()*1000)];assert plan;raw=adb('shell','dumpsys','alarm');lines=[line for line in raw.splitlines() if 'com.progressstack.app' in line and any('origWhen '+str(e['at'])+' ' in line for e in plan)];assert len(lines)==len(plan),(len(lines),len(plan));(out/'android-restart-alarm-records.txt').write_text('\n'.join(lines));capture('restart-alarms');results.append({'name':'App restart restores actual Android AlarmManager registrations, one per future source occurrence','status':'PASS'})
 elif stage=='notification-check':
  plan=f['osPlan'];deadline=plan['at']/1000+120
  while time.time()<deadline:
   raw=adb('shell','dumpsys','notification','--noredact');active=raw.split('Notification List:',1)[-1].split('Enqueued Notification List:',1)[0];lines=[line.strip() for line in active.splitlines() if 'NotificationRecord' in line and plan['id'] in line]
   if lines:break
   time.sleep(3)
  assert len(lines)==1,'Expected one real delivered habit notification';(out/'android-os-notification-record.txt').write_text('\n'.join(lines));adb('shell','cmd','statusbar','expand-notifications');capture('os-delivered');adb('shell','input','keyevent','111');results.append({'name':'Actual background habit notification delivered exactly once','status':'PASS'})
except Exception as e:
 results.append({'name':sys.argv[1],'status':'FAIL','error':str(e)});capture('failure-'+sys.argv[1]);raise
finally:(out/('android-'+sys.argv[1]+'-results.json')).write_text(json.dumps(results,indent=2))
