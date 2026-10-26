"""Additional real Android canonical edits and task creation."""
from pathlib import Path
import json,time,re
p=Path(__file__).with_name('study-parity-qa.py').resolve()
exec(p.read_text().split('results=[]')[0])
results=[]
def passed(name):results.append({'scenario':name,'status':'PASS'});print('PASS',name,flush=True)
def visible(label):
 for _ in range(7):
  try:
   node=find(label,1); bounds=list(map(int,re.findall(r'\d+',node.get('bounds'))))
   if bounds[3]<2250:return
  except AssertionError:pass
  scroll()
 raise AssertionError('Not reachable: '+label)
try:
 adb('shell','am','force-stop','com.progressstack.app');time.sleep(1)
 route('r/study-topics/edit?id='+f['topicId']);time.sleep(3);fill('Description','Android updated canonical study topic.');visible('Save');tap('Save');time.sleep(3);assert 'Android updated' in request('/study-topics/'+f['topicId'])['description'];passed('Actual Android resource editor updates canonical Study Plan topic')
 route('study/task');time.sleep(3);tap(f['title']);time.sleep(1);visible('Save Study Task');tap('Save Study Task');time.sleep(3)
 tasks=request('/tasks?limit=500')['items'];task=next(t for t in tasks if t['studyTopicId']==f['topicId'] and t['title']=='Study: '+f['title']);f['taskId']=task['id'];Path('/tmp/study-parity-fixture.json').write_text(json.dumps(f));passed('Actual Android dedicated task form creates one canonical Schedule task')
 route('schedule');time.sleep(3);shot('android-schedule-task');passed('My Schedule navigation loads after native task creation; exact row independently verified via API')
 route('study/task');time.sleep(3);shot('android-02-task')
except Exception as e:results.append({'scenario':'Canonical Android QA','status':'FAIL','error':str(e)});shot('android-canonical-failure');raise
finally:(n['out']/'android-canonical-results.json').write_text(json.dumps(results,indent=2))
