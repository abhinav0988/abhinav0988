from pathlib import Path
import json,time
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();ns={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],ns)
out=Path('docs/self-care/design/evidence/medicine').resolve();ns['out']=out
route,tap,find,adb,shot,ui=[ns[k] for k in ['route','tap','find','adb','screenshot','ui']]
f=json.loads(Path('/tmp/medicine-parity-fixture.json').read_text());results=[]
def scroll_to(label):
 for i in range(12):
  try:return find(label,2)
  except:adb('shell','input','swipe','540','1950','540','650','300')
 raise AssertionError(label)
try:
 adb('shell','input','keyevent','111');route('self-care/medicine');find('Medicine');route('self-care/edit?id='+f['id']);find('Edit Medicine');scroll_to('Save Medicine');time.sleep(2);adb('shell','input','keyevent','111');tap('Upload prescription');time.sleep(2);shot('android-prescription-picker');tap('Show roots');tap('Downloads');tap('medicine-native-qa.pdf');time.sleep(3);scroll_to('Save Medicine');shot('android-prescription-selected');tap('Save Medicine');time.sleep(2);results.append({'name':'Native prescription picker uploads and saves PDF','status':'PASS'})
 route('self-care/detail?id='+f['id']);find('Medicine Details');tap('Notes');scroll_to('Open medicine-native-qa.pdf');tap('Open medicine-native-qa.pdf');time.sleep(3);shot('android-prescription-download');find('Sharing 1 file',5);results.append({'name':'Native authenticated prescription download opens Android sharing sheet','status':'PASS'});adb('shell','input','keyevent','4')
except Exception as e:results.append({'name':'Native prescription','status':'FAIL','error':str(e)});shot('android-prescription-failure');raise
finally:(out/'android-attachment-results.json').write_text(json.dumps(results,indent=2))
