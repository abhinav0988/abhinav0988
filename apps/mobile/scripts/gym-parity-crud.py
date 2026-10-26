from pathlib import Path
import json,sys,time,re
from urllib.parse import quote
source=Path('apps/mobile/scripts/gym-parity-flow.py').read_text();ns2={'__file__':str(Path('apps/mobile/scripts/gym-parity-flow.py').resolve())};exec(source.split('try:\n if')[0],ns2)
route,tap,find,adb,capture,fill,scroll_to=[ns2[k] for k in ['route','tap','find','adb','capture','fill','scroll_to']];request=ns2['request'];f=ns2['fixture'];results=[]
try:
 assert ns2['current']()['status']=='completed';route('self-care/fitness');time.sleep(3);find('completed');capture('android-web-completion-dashboard');results.append({'name':'Web-completed workout appears as completed on native dashboard','status':'PASS'})
 route('self-care/gym-workout?id='+quote(f['id'],safe=''));find('completed');capture('android-web-completion-workout')
 route('self-care/gym-edit?mode=custom');time.sleep(2);fill('Name','QA Gym native custom');scroll_to('Equipment');fill('Equipment','Cable');scroll_to('Upload exercise photo');capture('android-custom-before-upload');adb('push','packages/shared/assets/gym/seated-row.webp','/sdcard/Download/gym-native-qa.webp');tap('Upload exercise photo');time.sleep(2)
 tap('Show roots',12);tap('sdk_gphone64_x86_64',12);tap('Download',12);time.sleep(2)
 nodes=[v for v in ns2['ui']().iter('node') if v.get('content-desc','').startswith('gym-native-qa.webp,')];assert nodes,'QA photo not visible in device storage';x1,y1,x2,y2=map(int,re.findall(r'\d+',nodes[0].get('bounds')));adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2));time.sleep(3);scroll_to('Cancel');tap('Save Exercise');time.sleep(2)
 items=request('/self-care/entries?module=fitness&kind=item&limit=500')['items'];custom=next(e for e in items if e['title']=='QA Gym native custom');assert custom['fileKey'];Path('/tmp/gym-native-custom.json').write_text(json.dumps(custom));results.append({'name':'Native custom exercise and photo upload persist','status':'PASS'})
 route('self-care/gym-exercise?exercise='+quote(custom['id'],safe=''));find('Exercise Details');find('QA Gym native custom');capture('android-custom-photo-detail')
 route('self-care/gym-edit?mode=custom&id='+quote(custom['id'],safe=''));time.sleep(2);scroll_to('Delete');tap('Delete');tap('android:id/button1');time.sleep(2);assert not any(e['id']==custom['id'] for e in request('/self-care/entries?module=fitness&kind=item&limit=500')['items']);results.append({'name':'Native custom exercise deletion reconciles','status':'PASS'})
 before=json.loads(ns2['current']()['details']['workoutSets']);route('self-care/gym-edit?id='+quote(f['id'],safe=''));time.sleep(2);scroll_to('Remove set '+str(len(before)));tap('Remove set '+str(len(before)));scroll_to('Cancel');tap('Save Workout');time.sleep(2);assert len(json.loads(ns2['current']()['details']['workoutSets']))==len(before)-1;assert json.loads(ns2['current']()['details']['workoutSets'])[0]['completed'];results.append({'name':'Native set deletion preserves completed set and completed workout','status':'PASS'})
except Exception as error:
 results.append({'name':'Native CRUD/reconciliation','status':'FAIL','error':str(error)});capture('android-crud-failure');raise
finally:(ns2['out']/'android-crud-results.json').write_text(json.dumps(results,indent=2))
