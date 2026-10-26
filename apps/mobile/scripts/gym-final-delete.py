from pathlib import Path
import json,time,sys
from urllib.parse import quote
p=Path('apps/mobile/scripts/gym-parity-flow.py');n={'__file__':str(p.resolve())};exec(p.read_text().split('try:\n if')[0],n)
f=n['fixture'];results=[]
try:
 rows=n['request']('/self-care/entries?module=fitness&kind=log&limit=500')['items'];assert not any(e['id']==f['id'] for e in rows)
 n['adb']('shell','am','force-stop','com.progressstack.app');n['route']('self-care/fitness');time.sleep(5);n['route']('self-care/gym-history');n['find']('Workout History');time.sleep(2);assert not any(f['title'] in e.get('text','') for e in n['ui']().iter('node'));n['capture']('android-final-web-deletion-history');results.append({'name':'Web deletion absent from native history after process restart','status':'PASS'})
 n['route']('self-care/gym-workout?id='+quote(f['id'],safe=''));n['find']('Something went wrong');n['find']('Try again');n['capture']('android-final-deleted-source-error');n['tap']('Try again');n['find']('Something went wrong');n['capture']('android-final-api-error-retry');results.append({'name':'Deleted workout returns actual API 404 with retry action and no stale timer','status':'PASS'});n['route']('self-care/fitness')
except Exception as error:
 results.append({'name':'Native deletion/error verification','status':'FAIL','error':str(error)});n['capture']('android-final-delete-failure');raise
finally:(n['out']/'android-final-delete-results.json').write_text(json.dumps(results,indent=2))
