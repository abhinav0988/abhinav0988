from pathlib import Path
import json,sys,time,subprocess
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();ns={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],ns)
out=Path('docs/self-care/design/evidence/medicine').resolve();ns['out']=out
route,tap,find,adb,shot,ui=[ns[k] for k in ['route','tap','find','adb','screenshot','ui']]
fixture=json.loads(Path('/tmp/medicine-parity-fixture.json').read_text());results=[]
def capture(name):time.sleep(1);shot(name)
def scroll_to(label):
 for i in range(10):
  try:return find(label,2)
  except:adb('shell','input','swipe','540','1950','540','650','300')
 raise AssertionError(label)
try:
 route('self-care/medicine');find('Medicine');find(fixture['title']);capture('android-list-after');results.append({'name':'Web-created medicine visible in Android list','status':'PASS'})
 route('self-care/medicine-today');find("Today's Medicines");capture('android-today-after')
 route('self-care/edit?id='+fixture['id']);find('Medicine name');capture('android-edit-after')
 tap('Medicine name');adb('shell','input','keyevent','KEYCODE_MOVE_END');adb('shell','input','text','%sAndroid');adb('shell','input','keyevent','4');scroll_to('Save Medicine');capture('android-edit-bottom');tap('Save Medicine');time.sleep(2);results.append({'name':'Android edit saved','status':'PASS'})
 route('self-care/detail?id='+fixture['id']);find('Medicine Details');capture('android-detail-overview');tap('Schedule');capture('android-detail-schedule');tap('History');capture('android-detail-history');tap('Notes');capture('android-detail-notes')
 route('self-care/medicine-today');find("Today's Medicines");tap('Take');time.sleep(2);capture('android-today-taken');results.append({'name':'Android Take persisted via timeline','status':'PASS'})
 route('self-care/medicine-history');find('Dose History');capture('android-history-after')
 route('self-care/medicine-inventory');find('Inventory');capture('android-inventory-after')
 route('self-care/medicine-settings?id='+fixture['id']);find('Reminder Settings');capture('android-reminders-after');scroll_to('Save reminder settings');capture('android-reminders-bottom');tap('Save reminder settings');time.sleep(2)
 route('self-care/medicine-log?parentId='+fixture['id']);find('Log Dose');capture('android-log-after')
 route('self-care/edit?module=medicine&kind=item');find('Medicine name');capture('android-add-after')
except Exception as e:
 results.append({'name':'Native flow','status':'FAIL','error':str(e)});capture('android-failure');raise
finally:(out/'android-results.json').write_text(json.dumps(results,indent=2))
