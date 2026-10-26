from pathlib import Path
import json,time
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();ns={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],ns)
out=Path('docs/self-care/design/evidence/medicine').resolve();ns['out']=out
route,tap,find,adb,shot,ui=[ns[k] for k in ['route','tap','find','adb','screenshot','ui']]
request=ns['request'];ns['token']=request('/auth/login',{'email':ns['account']['email'],'password':ns['account']['password'],'remember':True})['token']
f=json.loads(Path('/tmp/medicine-parity-fixture.json').read_text());results=[]
def scroll_to(label):
 for i in range(12):
  try:return find(label,2)
  except:adb('shell','input','swipe','540','1950','540','650','300')
 raise AssertionError(label)
try:
 doses=request('/self-care/entries?module=medicine&kind=log&from='+f['date']+'&to='+f['date']+'&limit=500')['items'];dose=next(r for r in doses if r.get('parentId')==f['id'] and r['time']=='09:00')
 route('self-care/medicine-log?id='+dose['id']);find('Log Dose');tap('Snoozed');scroll_to('Save dose');tap('Save dose');time.sleep(2)
 saved=request('/self-care/entries/'+dose['id']);assert saved['status']=='planned' and saved['details']['snoozedUntil'];assert request('/self-care/entries/'+f['id'])['usage']['remaining']==34;results.append({'name':'Native Snoozed action retains pending dose and unchanged stock','status':'PASS'})
 route('self-care/medicine-settings?id='+f['id']);find('Reminder Settings');scroll_to('Snooze 09:00');tap('Snooze 09:00');tap('Snooze 09:00');time.sleep(2);rules=request('/self-care/reminders?module=medicine&limit=500')['items'];assert len([r for r in rules if r['id']=='snooze:medicine:'+f['id']+':09:00'])==1;shot('android-snooze-settings');results.append({'name':'Repeated native Snooze taps retain one rule','status':'PASS'})
 scroll_to('Cancel reminder 09:00');tap('Cancel reminder 09:00');time.sleep(2);rules=request('/self-care/reminders?module=medicine&limit=500')['items'];assert not any(r['enabled'] for r in rules if r['id'] in ['medicine:'+f['id']+':09:00','snooze:medicine:'+f['id']+':09:00']);shot('android-cancelled-reminder');results.append({'name':'Native cancel disables source and snoozed notification','status':'PASS'})
except Exception as e:results.append({'name':'Native reminder flow','status':'FAIL','error':str(e)});shot('android-reminder-failure');raise
finally:(out/'android-reminder-results.json').write_text(json.dumps(results,indent=2))
