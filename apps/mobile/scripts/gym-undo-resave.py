"""Real native Undo -> re-complete regression against a local QA workout."""
from pathlib import Path
import json,time,sys
from urllib.parse import quote
p=Path('apps/mobile/scripts/gym-parity-flow.py');n={'__file__':str(p.resolve())};exec(p.read_text().split('try:\n if')[0],n)
request,route,tap,find,capture,fill=[n[k] for k in ['request','route','tap','find','capture','fill']];results=[]
try:
 rows=request('/self-care/entries?module=fitness&kind=log&limit=500')['items'];row=next(e for e in sorted(rows,key=lambda r:r['createdAt'],reverse=True) if e['title'].startswith('QA saved set countdown') and e['details'].get('workoutState')=='in_progress');key=quote(row['id'],safe='');route('self-care/fitness');time.sleep(2);route('self-care/gym-set?id='+key+'&index=0');find('Log Set');time.sleep(2)
 if not json.loads(row['details']['workoutSets'])[0]['completed']:
  tap('Complete Set');time.sleep(2);route('self-care/gym-set?id='+key+'&index=0');time.sleep(2)
 find('Undo set 1');capture('android-undo-resave-before');tap('Undo set 1');find('Complete Set');fill('Weight','62');fill('Repetitions','13');capture('android-undo-resave-edit');tap('Complete Set');time.sleep(2);saved=request('/self-care/entries/'+key);assert json.loads(saved['details']['workoutSets'])[0].items()>={'completed':True,'weight':62,'reps':13}.items();route('self-care/gym-workout?id='+key);find('Workout');capture('android-undo-resave-persisted');results.append({'name':'Undo then immediately edit/re-complete uses returned server version and persists values','status':'PASS'})
except Exception as error:
 results.append({'name':'Native Undo/re-save regression','status':'FAIL','error':str(error)});capture('android-undo-resave-failure');raise
finally:(n['out']/'android-undo-resave-results.json').write_text(json.dumps(results,indent=2))
