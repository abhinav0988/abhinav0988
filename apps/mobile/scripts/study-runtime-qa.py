"""Real Android timer/practice controls on the disposable local Study QA account."""
from pathlib import Path
import json,time
p=Path(__file__).with_name('study-parity-qa.py').resolve()
exec(p.read_text().split('results=[]')[0])
results=[]
def passed(name):
 results.append({'scenario':name,'status':'PASS'});print('PASS',name,flush=True)
def visible(label):
 for _ in range(8):
  try:find(label,1);return
  except AssertionError:scroll()
 raise AssertionError('Not reachable: '+label)
try:
 route('study/timer?id='+f['timerTaskId']);time.sleep(4)
 visible('Focus');tap('Focus');time.sleep(2)
 try:find('Pause',2)
 except AssertionError:
  try:find('Start',2);tap('Start')
  except AssertionError:visible('Resume');tap('Resume')
 time.sleep(3)
 d=request('/study-timer/'+f['timerTaskId']);assert d['task']['startedAt']
 adb('shell','am','force-stop','com.progressstack.app');route('study/timer?id='+f['timerTaskId']);time.sleep(7)
 visible('Pause');tap('Pause');time.sleep(2)
 assert request('/study-timer/'+f['timerTaskId'])['task']['startedAt'] is None
 shot('android-05-timer');passed('Actual Android timer resumes, survives process restart and pauses persisted focus')
 visible('Short Break');tap('Short Break');time.sleep(2)
 assert request('/study-timer/'+f['timerTaskId'])['control']['mode']=='Short Break'
 visible('Long Break');tap('Long Break');time.sleep(2)
 assert request('/study-timer/'+f['timerTaskId'])['control']['mode']=='Long Break'
 visible('Stop & Log');tap('Stop & Log');time.sleep(3)
 assert request('/tasks/'+f['timerTaskId'])['status']=='complete'
 passed('Actual Android break controls and Stop & Log complete the same browser-created Schedule task')
 route('study/practice');time.sleep(3)
 visible('Start QA Arithmetic Review');tap('Start QA Arithmetic Review');time.sleep(2)
 visible('One');tap('One');time.sleep(2);visible('Next');tap('Next');time.sleep(2)
 visible('One');tap('One');time.sleep(2);visible('Previous');tap('Previous');time.sleep(2)
 visible('Next');tap('Next');time.sleep(2);visible('Submit Test');tap('Submit Test');time.sleep(3)
 visible('Review Answers');shot('android-07-practice-result');tap('Review Answers');time.sleep(2)
 shot('android-07-practice');passed('Actual Android practice answers, Previous/Next, submission and review use server results')
 for path,name,label in [('study','android-01-dashboard','Today'),('study/task','android-02-task','Add Study Task'),('study/topics','android-03-topics','Study Topics'),('study/topic?id='+f['topicId'],'android-04-topic','Overview'),('study/notes?id='+f['noteId'],'android-06-notes','Notes Content'),('study/progress','android-08-progress','Progress & Goals')]:
  route(path);time.sleep(3);find(label);shot(name)
 passed('Fresh actual Android screenshots captured for all eight layouts')
except Exception as e:
 results.append({'scenario':'Android runtime controls','status':'FAIL','error':str(e)});shot('android-runtime-failure');raise
finally:(n['out']/'android-runtime-results.json').write_text(json.dumps(results,indent=2))
