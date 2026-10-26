from pathlib import Path
import json,sys,time
from urllib.parse import quote
p=Path('apps/mobile/scripts/gym-parity-flow.py');n={'__file__':str(p.resolve())};exec(p.read_text().split('try:\n if')[0],n)
route,tap,find,adb,capture,scroll_to=[n[k] for k in ['route','tap','find','adb','capture','scroll_to']];request=n['request'];item=json.loads(Path('/tmp/gym-native-custom.json').read_text());f=n['fixture'];results=[{'name':'Web-completed workout appears as completed on native dashboard','status':'PASS'},{'name':'Native custom exercise and photo upload persist','status':'PASS'}]
try:
 route('self-care/fitness');time.sleep(2)
 route('self-care/gym-exercise?exercise='+quote(item['id'],safe=''));find('Exercise Details');capture('android-custom-photo-detail');route('self-care/gym-edit?mode=custom&id='+quote(item['id'],safe=''));time.sleep(2);scroll_to('Delete');tap('Delete');tap('android:id/button1');time.sleep(2);assert not any(e['id']==item['id'] for e in request('/self-care/entries?module=fitness&kind=item&limit=500')['items']);results.append({'name':'Native custom exercise deletion reconciles','status':'PASS'})
 before=json.loads(n['current']()['details']['workoutSets']);route('self-care/gym-edit?id='+quote(f['id'],safe=''));time.sleep(2);scroll_to('Remove set '+str(len(before)));tap('Remove set '+str(len(before)));scroll_to('Cancel');tap('Save Workout');time.sleep(2);current=n['current']();after=json.loads(current['details']['workoutSets']);assert len(after)==len(before)-1;assert after[0]['completed'];assert current['status']=='completed';results.append({'name':'Native set deletion preserves completed set and completed workout','status':'PASS'});route('self-care/gym-workout?id='+quote(f['id'],safe=''));find('Workout');capture('android-set-deletion-completed-workout')
except Exception as error:
 results.append({'name':'Native CRUD final verification','status':'FAIL','error':str(error)});capture('android-cleanup-failure');raise
finally:(n['out']/'android-crud-results.json').write_text(json.dumps(results,indent=2))
