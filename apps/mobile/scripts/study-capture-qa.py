"""Capture actual final Study layouts; blocked states are labelled explicitly."""
from pathlib import Path
import time,json
p=Path(__file__).with_name('study-parity-qa.py').resolve()
exec(p.read_text().split('results=[]')[0])
results=[]
try:
 adb('shell','am','force-stop','com.progressstack.app');route('study');time.sleep(6)
 assert request('/tasks/'+f['taskId'])['status']=='complete'
 tree=n['ui']();assert any('Completed' in x.get('text','') or 'Completed' in x.get('content-desc','') for x in tree.iter('node'))
 shot('android-01-dashboard');results.append({'scenario':'Actual Android dashboard reads web-completed task','status':'PASS'})
 for path,name,label in [('study/task','android-02-task','Add Study Task'),('study/topics','android-03-topics','Study Topics'),('study/topic?id='+f['topicId'],'android-04-topic','Overview'),('study/notes?id='+f['noteId'],'android-06-notes','Notes Content'),('study/progress','android-08-progress','Progress & Goals')]:
  route(path);time.sleep(3);find(label);shot(name);results.append({'scenario':name,'status':'PASS','scope':'Actual route screenshot; operation evidence tracked separately'})
 route('study/timer?id='+f['taskId']);time.sleep(7);shot('android-05-timer-blocked');results.append({'scenario':'Focus/break timer runtime','status':'BLOCKED','reason':'Persistent migration not approved/applied'})
 route('study/practice');time.sleep(7);shot('android-07-practice-blocked');results.append({'scenario':'Practice test runtime','status':'BLOCKED','reason':'Persistent migration not approved/applied'})
except Exception as e:results.append({'scenario':'Final capture','status':'FAIL','error':str(e)});shot('android-capture-failure');raise
finally:(n['out']/'android-capture-results.json').write_text(json.dumps(results,indent=2))
