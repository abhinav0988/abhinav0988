"""Additional native Notes format interoperability and existing Targets editing."""
from pathlib import Path
import json,time,re
p=Path(__file__).with_name('study-parity-qa.py').resolve()
exec(p.read_text().split('results=[]')[0])
results=[]
def passed(name):results.append({'scenario':name,'status':'PASS'});print('PASS',name,flush=True)
def visible(label):
 for _ in range(9):
  try:
   node=find(label,1);bounds=list(map(int,re.findall(r'\d+',node.get('bounds'))))
   if bounds[3]<2250:return
  except AssertionError:pass
  scroll()
 raise AssertionError('Not reachable: '+label)
try:
 note=request('/notes',{'title':'QA Structured Study Note','category':'study','topicId':f['topicId'],'content':json.dumps({'type':'doc','content':[{'type':'heading','attrs':{'level':1},'content':[{'type':'text','text':'Cache Notes'}]},{'type':'paragraph','content':[{'type':'text','text':'Keep formatting','marks':[{'type':'bold'}]}]}]})})
 route('study/notes?id='+note['id']);time.sleep(4)
 tree=n['ui']();field=next(x for x in tree.iter('node') if x.get('content-desc')=='Notes Content');assert '**Keep formatting**' in field.get('text','')
 fill('Notes Content','**Updated canonical note**');visible('Save Note');tap('Save Note');time.sleep(3)
 saved=request('/notes/'+note['id']);doc=json.loads(saved['content']);assert doc['type']=='doc';assert 'Updated canonical note' in saved['content']
 passed('Actual native Study editor reads structured web Notes as Markdown and saves canonical structured formatting')
 route('r/notes/'+note['id']);time.sleep(3);tap('detail-delete');time.sleep(1);tap('android:id/button1');time.sleep(3)
 assert not any(x['id']==note['id'] for x in request('/notes?limit=500')['items'])
 passed('Actual canonical Notes detail deletes the exact synthetic Study note')
 goal=request('/targets',{'title':'QA Native Study Goal Edit','category':'study','type':'hours','targetValue':12,'currentValue':2,'autoTrack':False,'startDate':'2026-10-01','targetDate':'2026-11-20'})
 route('r/targets/edit?id='+goal['id']);time.sleep(4);visible('Target value');fill('Target value','18');visible('Save');tap('Save');time.sleep(3)
 assert request('/targets/'+goal['id'])['targetValue']==18
 passed('Actual native Targets editor changes the canonical Study goal')
 route('study/progress');time.sleep(3);visible('Goals');tap('Goals');time.sleep(2);visible('QA Native Study Goal Edit');shot('android-goal-edit')
 route('r/targets/'+goal['id']);time.sleep(3);tap('detail-delete');time.sleep(1);tap('android:id/button1');time.sleep(3)
 assert not any(x['id']==goal['id'] for x in request('/targets?limit=500')['items'])
 passed('Actual native Targets deletion removes the exact synthetic Study goal')
except Exception as e:results.append({'scenario':'Native Notes/Targets edits','status':'FAIL','error':str(e)});shot('android-edit-failure');raise
finally:(n['out']/'android-edit-results.json').write_text(json.dumps(results,indent=2))
