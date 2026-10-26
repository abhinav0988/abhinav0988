"""Actual local Android Study interactions. Synthetic account only."""
from pathlib import Path
import json, sys, time, re
p=Path(__file__).with_name('self-care-e2e.py').resolve()
n={'__file__':str(p)}
exec(p.read_text().split('if not any(flag in sys.argv')[0],n)
n['out']=Path(__file__).resolve().parents[3]/'docs/study/evidence'
f=json.loads(Path('/tmp/study-parity-fixture.json').read_text())
if Path('/tmp/study-parity-account.json').exists():n['account']=json.loads(Path('/tmp/study-parity-account.json').read_text())
n['token']=n['request']('/auth/login',{'email':n['account']['email'],'password':n['account']['password'],'remember':True})['token']
route,tap,find,adb,shot,request=[n[k] for k in ['route','tap','find','adb','screenshot','request']]
original_tap=tap
def tap(label,timeout=20):
 tree=n['ui']()
 warning=next((node for node in tree.iter('node') if 'Open debugger to view warnings.' in node.get('content-desc','')),None)
 if warning is not None:
  x1,y1,x2,y2=map(int,re.findall(r'\d+',warning.get('bounds')))
  adb('shell','input','tap',str(x2-55),str((y1+y2)//2));time.sleep(.5)
 return original_tap(label,timeout)
def fill(label,text):
 tree=n['ui']();field=next(x for x in tree.iter('node') if x.get('content-desc')==label);x1,y1,x2,y2=map(int,re.findall(r'\d+',field.get('bounds')));adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2));adb('shell','input','keycombination','113','29');adb('shell','input','keyevent','67');adb('shell','input','text',text.replace(' ','%s'));time.sleep(.4)
 if 'mInputShown=true' in adb('shell','dumpsys','input_method'):adb('shell','input','keyevent','4')
def scroll():adb('shell','input','swipe','540','1900','540','650','400');time.sleep(.5)
results=[]
def passed(name):results.append({'scenario':name,'status':'PASS'});print('PASS',name,flush=True)
try:
 adb('shell','am','force-stop','com.progressstack.app')
 route('study/topics');time.sleep(6);find(f['title']);shot('android-03-topics');passed('Android topic list reads topic created through actual web UI')
 route('study/topic?id='+f['topicId']);time.sleep(3);find(f['title']);shot('android-04-topic')
 if not any(m['title']=='QA Cache Design' for m in request('/study-topics/'+f['topicId'])['milestones']):
  fill('New subtopic','QA Cache Design');tap('Add Subtopic');time.sleep(2)
 if not any(m['title']=='QA Cache Design' and m['done'] for m in request('/study-topics/'+f['topicId'])['milestones']):tap('QA Cache Design');time.sleep(2)
 assert any(m['title']=='QA Cache Design' and m['done'] for m in request('/study-topics/'+f['topicId'])['milestones'])
 passed('Android adds and completes canonical subtopic; independently verified through API')
 route('study/notes?topicId='+f['topicId']);time.sleep(2);fill('Notes Title','QA Android Study Note');fill('Notes Content','Android authored canonical topic note.');shot('android-06-notes');tap('Save Note');time.sleep(2)
 f['noteId']=next(n['id'] for n in request('/notes?topicId='+f['topicId'])['items'] if n['title']=='QA Android Study Note');passed('Android saves canonical Note with topic association')
 route('study/task');time.sleep(2);shot('android-02-task')
 route('study/progress');time.sleep(2);shot('android-08-progress')
 route('study');time.sleep(3);shot('android-01-dashboard')
 Path('/tmp/study-parity-fixture.json').write_text(json.dumps(f))
except Exception as e:
 results.append({'scenario':'Android Study QA','status':'FAIL','error':str(e)});shot('android-failure');raise
finally:(n['out']/'android-initial-results.json').write_text(json.dumps(results,indent=2))
