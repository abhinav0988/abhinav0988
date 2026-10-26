from pathlib import Path
import json,time
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();ns={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],ns)
out=Path('docs/self-care/design/evidence/medicine').resolve();ns['out']=out
route,tap,find,adb,shot,ui=[ns[k] for k in ['route','tap','find','adb','screenshot','ui']]
f=json.loads(Path('/tmp/medicine-parity-fixture.json').read_text());results=[]
def capture(name):time.sleep(1);shot(name)
def scroll_to(label):
 for i in range(10):
  try:return find(label,2)
  except:adb('shell','input','swipe','540','1950','540','650','300')
 raise AssertionError(label)
try:
 route('self-care/medicine-history');find('Dose History');capture('android-preserved-history')
 route('self-care/medicine-log?id='+f['completedDoseId']);find('Log Dose');capture('android-correction-before');tap('Skipped');scroll_to('Save dose');tap('Save dose');time.sleep(2)
 route('self-care/medicine-inventory');find('35 tablets');capture('android-skipped-stock-restored');results.append({'name':'Native dose correction to Skipped restores inventory','status':'PASS'})
 route('self-care/medicine-log?id='+f['completedDoseId']);find('Log Dose');tap('Taken');scroll_to('Save dose');tap('Save dose');time.sleep(2);results.append({'name':'Native correction back to Taken saves','status':'PASS'})
 route('settings/appearance');find('Appearance');tap('Dark theme');time.sleep(2)
 for routepath,title,name in [('self-care/medicine','Medicine','list'),('self-care/medicine-today',"Today's Medicines",'today'),('self-care/edit?id='+f['id'],'Edit Medicine','edit'),('self-care/detail?id='+f['id'],'Medicine Details','detail'),('self-care/medicine-log?id='+f['completedDoseId'],'Log Dose','log'),('self-care/medicine-history','Dose History','history'),('self-care/medicine-inventory','Inventory','inventory'),('self-care/medicine-settings?id='+f['id'],'Reminder Settings','reminders')]:
  route(routepath);find(title);capture('android-dark-'+name)
except Exception as e:results.append({'name':'Native correction flow','status':'FAIL','error':str(e)});capture('android-correction-failure');raise
finally:(out/'android-correction-results.json').write_text(json.dumps(results,indent=2))
