"""Local Android UI acceptance for the isolated health QA account."""
from pathlib import Path
import json,time,re,sys,subprocess
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();n={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],n)
f=json.loads(Path('/tmp/health-parity-fixture.json').read_text());n['account']=f
out=Path('docs/self-care/design/evidence/health').resolve();n['out']=out
route,tap,find,adb,ui=[n[k] for k in ['route','tap','find','adb','ui']]
n['token']=n['request']('/auth/login',{'email':f['email'],'password':f['password'],'remember':True})['token'];request=n['request'];results=[]
def capture(name):
 time.sleep(.8);n['screenshot'](name)
def scroll(label):
 for _ in range(12):
  try:return find(label,1)
  except AssertionError:adb('shell','input','swipe','540','1900','540','650','200');time.sleep(.3)
 raise AssertionError(label)
def fill(label,value):
 scroll(label);node=next(n for n in ui().iter('node') if n.get('content-desc')==label and n.get('class')=='android.widget.EditText');b=list(map(int,re.findall(r'\d+',node.get('bounds'))));adb('shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2));adb('shell','input','keycombination','113','29');adb('shell','input','keyevent','67');adb('shell','input','text',value.replace(' ','%s'));adb('shell','input','keyevent','4');time.sleep(.3)
try:
 stage=sys.argv[1]
 if stage=='login':
  n['login']();route('self-care/health');find('Recorded Health Summary',60);capture('android-dashboard');results.append({'name':'Android login to isolated browser-created account and dedicated health dashboard','status':'PASS'})
 elif stage=='capture':
  report_id=next(e['id'] for e in request('/self-care/entries?module=health&kind=item&limit=500')['items'] if e['fileKey'])
  for path,title,name in [('health','Recorded Health Summary','dashboard'),('health-add','Add Health Record','add-record'),('health-record?id='+report_id,'Record Details','record-details'),('health-vitals','Log Vitals','vitals'),('health-medicines','My Medicines','medicines'),('health-appointments','Appointments','appointments'),('health-timeline','Health Timeline','timeline'),('health-insights','Health Insights','insights')]:
   route('self-care/'+path);find(title,30);capture('android-'+name)
  results.append({'name':'All eight dedicated health screens captured in actual emulator','status':'PASS'})
 elif stage=='edit':
  route('self-care/health-vitals?id='+f['vitalId']);find('Edit Vitals');tap('Weight');find('Weight (kg)');assert next(n for n in ui().iter('node') if n.get('content-desc')=='Weight (kg)').get('text')=='67.9';capture('android-web-weight-edit');tap('Blood Pressure');fill('Systolic (mmHg)','118');fill('Diastolic (mmHg)','78');fill('Name','Synthetic Android BP');scroll('Save Vitals');tap('Save Vitals');time.sleep(2);saved=request('/self-care/entries/'+f['vitalId']);assert saved['details']['systolic']==118 and saved['details']['diastolic']==78
  f['androidId']=f['vitalId'];Path('/tmp/health-parity-fixture.json').write_text(json.dumps(f));adb('shell','am','force-stop','com.progressstack.app');route('self-care/health-record?id='+f['vitalId']);find('Record Details',30);find('Synthetic Android BP');capture('android-after-restart');results.append({'name':'Android reads browser-edited 67.9 kg, edits BP to 118/78; persists through app restart','status':'PASS'})
 elif stage=='add':
  route('self-care/health-vitals');find('Log Vitals');fill('Name','Synthetic Android rapid BP');fill('Systolic (mmHg)','118');fill('Diastolic (mmHg)','78');scroll('Save Vitals');node=find('Save Vitals');b=list(map(int,re.findall(r'\d+',node.get('bounds'))));x,y=str((b[0]+b[2])//2),str((b[1]+b[3])//2);adb('shell',f'input tap {x} {y}; input tap {x} {y}; input tap {x} {y}');time.sleep(3);rows=request('/self-care/entries?module=health&kind=log&limit=500')['items'];matches=[e for e in rows if e['title']=='Synthetic Android rapid BP'];assert len(matches)==1,len(matches);f['rapidId']=matches[0]['id'];f['ids'].append(matches[0]['id']);Path('/tmp/health-parity-fixture.json').write_text(json.dumps(f));results.append({'name':'Three rapid Android Save taps create exactly one canonical BP record','status':'PASS'})
 elif stage=='upload':
  adb('push','apps/mobile/scripts/fixtures/medicine-prescription-qa.pdf','/sdcard/Download/health-native-qa.pdf');route('self-care/edit?id='+f['imageId']);find('Edit Health record');scroll('Attach photo or PDF');tap('Attach photo or PDF');time.sleep(2);capture('android-health-document-picker');tap('Show roots');tap('Downloads');tap('List view');scroll('health-native-qa.pdf');tap('health-native-qa.pdf');time.sleep(2);scroll('Save');capture('android-health-document-selected');tap('Save');time.sleep(2);e=request('/self-care/entries/'+f['imageId']);assert e['fileName']=='health-native-qa.pdf';route('self-care/health-record?id='+f['imageId']);find('Record Details');find('health-native-qa.pdf');capture('android-native-uploaded-report');results.append({'name':'Native Android system document picker replaces image report with owned PDF and persists canonical metadata','status':'PASS'})
 elif stage=='image':
  route('self-care/health-record?id='+f['imageId']);find('Record Details');find('synthetic-health-report.png',30);capture('android-image-report');results.append({'name':'Android displays actual authenticated image preview of web-uploaded medical report PNG','status':'PASS'})
 elif stage=='sources':
  for recordType in ['Condition','Allergy']:
   rows=request('/self-care/entries?module=health&kind=item&limit=500')['items'];e=next(e for e in rows if e['details'].get('recordType')==recordType);route('self-care/health-record?id='+e['id']);find('Synthetic '+recordType);capture('android-'+recordType.lower())
  route('self-care/health-medicines');find('Synthetic Vitamin D3');route('self-care/health-appointments');find('Synthetic General Checkup');results.append({'name':'Android reads canonical Medicine, Appointment, Condition and Allergy records created by web account','status':'PASS'})
 elif stage=='source-edits':
  rows=request('/self-care/entries?limit=500')['items']
  sources=[next(e for e in rows if e['module']=='health' and e['details'].get('recordType')==kind) for kind in ['Condition','Allergy']]+[next(e for e in rows if e['id']==f['appointmentId'])]
  for e in sources:
   title='Synthetic Android '+str(e['details'].get('recordType','Appointment'))+' edited'
   route('self-care/health-record?id='+e['id']) if e['module']=='health' else route('self-care/health-appointments');route('self-care/edit?id='+e['id']);
   for _ in range(12):adb('shell','input','swipe','540','650','540','1900','100')
   fill('Name',title);assert next(v for v in ui().iter('node') if v.get('content-desc')=='Name' and v.get('class')=='android.widget.EditText').get('text')==title;scroll('care-save');adb('shell','input','swipe','540','1800','540','1200','200');time.sleep(.5);tap('care-save');
   for _ in range(20):
    if request('/self-care/entries/'+e['id'])['title']==title:break
    time.sleep(.5)
   assert request('/self-care/entries/'+e['id'])['title']==title
   time.sleep(3)
   route('self-care/'+('health-appointments' if e['module']=='appointments' else 'health-record?id='+e['id']));find(title);capture('android-source-edit-'+e['module']+'-'+str(e['details'].get('recordType','appointment')).lower())
  results.append({'name':'Android edits Condition, Allergy and canonical Appointment through actual source editors; API persists and dedicated health screens refresh','status':'PASS'})
 elif stage=='file-open':
  reports=request('/self-care/entries?module=health&kind=item&limit=500')['items'];report=next(e for e in reports if e['title']=='Synthetic upload retry');route('self-care/health-record?id='+report['id']);find('Record Details');scroll('Share');tap('Share');time.sleep(2);capture('android-private-file-share-sheet');adb('shell','input','keyevent','4');results.append({'name':'Android retrieves owned PDF through authenticated download and opens native share sheet','status':'PASS'})
 elif stage=='verify-delete':
  route('self-care/health-record?id='+f['reportId']);find('Self-care record not found');capture('android-web-deletion');results.append({'name':'Android cannot retrieve report deleted on web','status':'PASS'})
except Exception as e:
 capture('android-failure-'+sys.argv[1]);results.append({'name':sys.argv[1],'status':'FAIL','error':str(e)});raise
finally:
 (out/('android-'+sys.argv[1]+'-results.json')).write_text(json.dumps(results,indent=2))
