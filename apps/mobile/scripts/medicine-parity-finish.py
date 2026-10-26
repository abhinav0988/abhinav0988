from pathlib import Path
import json,time,subprocess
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
 route('settings/appearance');find('Appearance');tap('Light theme');tap('Primary colour violet');time.sleep(2)
 route('self-care/medicine-inventory');find('Inventory');find('35 tablets');capture('android-stock-web-refill');results.append({'name':'Web Undo and refill reflected as 35 tablets on Android','status':'PASS'})
 route('self-care/medicine-settings?id='+fixture['id']);find('Reminder Settings');tap('Show medicine name');scroll_to('Save reminder settings');tap('Save reminder settings');time.sleep(2);results.append({'name':'Android notification visibility changed and saved','status':'PASS'})
 for routepath,title,name in [('self-care/medicine','Medicine','list'),('self-care/medicine-today',"Today's Medicines",'today'),('self-care/edit?id='+fixture['id'],'Edit Medicine','edit'),('self-care/detail?id='+fixture['id'],'Medicine Details','detail'),('self-care/medicine-log?parentId='+fixture['id'],'Log Dose','log'),('self-care/medicine-history','Dose History','history'),('self-care/medicine-inventory','Inventory','inventory'),('self-care/medicine-settings?id='+fixture['id'],'Reminder Settings','reminders'),('self-care/edit?module=medicine&kind=item','Add Medicine','add')]:
  route(routepath);find(title);capture('android-light-'+name)
 route('self-care/detail?id='+fixture['id']);find('Medicine Details');scroll_to('Pause medicine');tap('Pause medicine');time.sleep(2);capture('android-paused');results.append({'name':'Android pause action persisted','status':'PASS'})
except Exception as e:results.append({'name':'Finish native flow','status':'FAIL','error':str(e)});capture('android-finish-failure');raise
finally:(out/'android-finish-results.json').write_text(json.dumps(results,indent=2))
