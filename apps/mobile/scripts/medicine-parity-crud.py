from pathlib import Path
import json,time,re
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();ns={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],ns)
out=Path('docs/self-care/design/evidence/medicine').resolve();ns['out']=out
route,tap,find,adb,shot,ui=[ns[k] for k in ['route','tap','find','adb','screenshot','ui']];request=ns['request'];ns['token']=request('/auth/login',{'email':ns['account']['email'],'password':ns['account']['password'],'remember':True})['token'];results=[]
title='QA Native medicine '+str(int(time.time()))
def scroll_to(label):
 for i in range(12):
  try:return find(label,2)
  except:adb('shell','input','swipe','540','1950','540','650','300');time.sleep(.3)
 raise AssertionError(label)
def fill_input(label,value):
 node=next(n for n in ui().iter('node') if n.get('class')=='android.widget.EditText' and n.get('content-desc')==label)
 x1,y1,x2,y2=map(int,re.findall(r'\d+',node.get('bounds')));adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2));adb('shell','input','text',value.replace(' ','%s'));adb('shell','input','keyevent','111')
try:
 route('self-care/medicine');find('Medicine');route('self-care/edit?module=medicine&kind=item');find('Add Medicine');fill_input('Medicine name',title);fill_input('Dosage','1 recorded tablet');scroll_to('Save Medicine');tap('Save Medicine');time.sleep(2)
 item=next(r for r in request('/self-care/entries?module=medicine&kind=item&limit=500')['items'] if r['title']==title);results.append({'name':'Native Add Medicine saves a new persisted item','status':'PASS'})
 route('self-care/edit?id='+item['id']);find('Edit Medicine');tap('Medicine status: active');tap('completed');scroll_to('Save Medicine');tap('Save Medicine');time.sleep(2);route('self-care/medicine');find('Medicine');tap('Completed');find(title);shot('android-completed-filter');results.append({'name':'Native completed status and list filter work','status':'PASS'})
 route('self-care/detail?id='+item['id']);find('Medicine Details');scroll_to('Resume medicine');tap('Resume medicine');time.sleep(1);scroll_to('Pause medicine');tap('Pause medicine');time.sleep(1);route('self-care/medicine');find('Medicine');tap('Paused');find(title);shot('android-paused-filter');results.append({'name':'Native resume, pause and paused filter work','status':'PASS'})
 route('self-care/detail?id='+item['id']);find('Medicine Details');scroll_to('Delete medicine');tap('Delete medicine');tap('android:id/button1');time.sleep(2);assert not any(r['id']==item['id'] for r in request('/self-care/entries?module=medicine&kind=item&limit=500')['items']);shot('android-native-deleted');results.append({'name':'Native Delete Medicine removes the new record','status':'PASS'})
except Exception as e:results.append({'name':'Native CRUD flow','status':'FAIL','error':str(e)});shot('android-crud-failure');raise
finally:(out/'android-crud-results.json').write_text(json.dumps(results,indent=2))
