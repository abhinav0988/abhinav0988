"""Local synthetic Reports verification; API cookie belongs only to the QA account."""
from pathlib import Path
import json,sys,re,time,urllib.request,subprocess,xml.etree.ElementTree as ET
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();n={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],n)
f=json.loads(Path('/tmp/reports-parity-fixture.json').read_text());assert f['email'].endswith('@example.test')
out=Path('docs/self-care/design/evidence/reports').resolve();out.mkdir(parents=True,exist_ok=True);n['out']=out
route,tap,find,adb,ui=[n[k] for k in ['route','tap','find','adb','ui']]
cookies=json.loads(Path('/tmp/reports-browser-session.json').read_text())['cookies'];cookie='; '.join(c['name']+'='+c['value'] for c in cookies if c['name']=='ps_session')
def request(path,data=None,method=None):
 b=None if data is None else json.dumps(data).encode();r=urllib.request.Request('http://127.0.0.1:8787/api'+path,b,method=method,headers={'Content-Type':'application/json','Cookie':cookie});return json.load(urllib.request.urlopen(r))
def scroll(label):
 for _ in range(14):
  try:return find(label,1)
  except AssertionError:adb('shell','input','swipe','540','1800','540','1300','400');time.sleep(.3)
 raise AssertionError(label)
def fill(label,value):
 scroll(label);node=next(e for e in ui().iter('node') if e.get('class')=='android.widget.EditText' and e.get('content-desc')==label);b=list(map(int,re.findall(r'\d+',node.get('bounds'))));adb('shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2));adb('shell','input','keycombination','113','29');adb('shell','input','keyevent','67');adb('shell','input','text',value.replace(' ','%s'));adb('shell','input','keyevent','4')
def shot(name):
 try:
  if any('Open debugger to view warnings.' in e.get('content-desc','') for e in ui().iter('node')):adb('shell','input','tap','997','2205');time.sleep(.3)
 except Exception:pass
 n['screenshot'](name)
def top():
 for _ in range(7):adb('shell','input','swipe','540','650','540','1900','100')
def report():return request('/self-care/reports?from='+f['from']+'&to='+f['to'])
def metric(key,field):return next(m['value'] for s in report()['sections'] if s['key']==key for m in s['metrics'] if m['key']==field)
results=[];stage=sys.argv[1]
try:
 if stage=='capture':
  for path,title,name in [('reports','Reports Home','home'),('report-health','Health Report','health'),('report-fitness','Fitness Report','fitness'),('report-sleep','Sleep Report','sleep'),('report-habits','Habits Report','habits'),('report-appointments','Appointments Report','appointments'),('report-study','Study & Reading Report','study'),('report-nutrition','Nutrition & Water Report','nutrition')]:
   route('self-care/'+path);find(title,40);scroll('Export CSV');
   initial={'health':'Vitals','fitness':'Workouts','habits':'Overview','study':'Study','nutrition':'Water'}.get(name)
   if initial:scroll(initial);tap(initial)
   top();time.sleep(2);find('Export CSV',20);shot('android-'+name)
  results.append({'name':'Eight dedicated Reports screens captured from actual Android UI','status':'PASS'})
 elif stage=='filters':
  # The installed Android picker is the platform calendar, not Material's text-input variant.
  try:tap('CANCEL',1)
  except AssertionError:pass
  route('self-care/report-study');find('Study & Reading Report');top()
  current=next(e.get('content-desc') for e in ui().iter('node') if e.get('content-desc','').startswith('Report period:'))
  tap(current);tap('Custom');scroll('Report start date');tap(next(e.get('content-desc') for e in ui().iter('node') if e.get('content-desc','').startswith('Report start date:')))
  tree=ui()
  if any(e.get('content-desc','').endswith('September 2026') for e in tree.iter('node')):tap('Next month')
  tap('16 October 2026');tap('OK')
  tap(next(e.get('content-desc') for e in ui().iter('node') if e.get('content-desc','').startswith('Report end date:')));tap('22 October 2026');tap('OK')
  scroll('1h 30m');shot('android-custom-study');adb('shell','am','force-stop','com.progressstack.app');route('self-care/report-study');find('2026-10-16 — 2026-10-22 · Asia/Riyadh',40);scroll('1h 30m');results.append({'name':'Native custom range and canonical study value survive app restart','status':'PASS'})
 elif stage=='values':
  for path,title,expected in [('report-health','Health Report','120 mmHg'),('report-fitness','Fitness Report','0h 45m'),('report-sleep','Sleep Report','7.5 h'),('report-appointments','Appointments Report','1 visits'),('report-study','Study & Reading Report','1h 30m'),('report-nutrition','Nutrition & Water Report','0.25 L')]:
   route('self-care/'+path);find(title,40);scroll(expected);shot('android-verified-'+path)
  route('self-care/report-health');find('Health Report');scroll('Weight');tap('Weight');scroll('68.5 kg');shot('android-health-weight');top();tap('Body Composition');scroll('18 %');shot('android-health-composition');
  route('self-care/report-study');find('Study & Reading Report');scroll('Reading');tap('Reading');scroll('0h 30m');shot('android-reading');
  route('self-care/report-nutrition');find('Nutrition & Water Report');scroll('Calories');tap('Calories');scroll('650 kcal');shot('android-nutrition-calories');
  results.append({'name':'Actual native selected-range values and Health/Study/Reading/Nutrition tabs match canonical backend records','status':'PASS'})
 elif stage=='export':
  route('self-care/report-study');find('Study & Reading Report');tap('Export CSV');time.sleep(2);shot('android-share-sheet');raw=adb('shell','run-as','com.progressstack.app','cat','cache/exports/progressstack-study-2026-10-16-2026-10-22.csv');assert 'daily-log:'+f['dailyId'] in raw and '"90","min"' in raw and 'Asia/Riyadh' in raw;(out/'android-filtered-study.csv').write_text(raw);adb('shell','input','keyevent','4');results.append({'name':'Android system CSV sharing opened and exported cache file matches canonical study source, selected dates, units and timezone','status':'PASS'})
 elif stage=='native-source':
  rows=request('/self-care/entries?module=fitness&kind=log&limit=500')['items'];existing=next((e for e in rows if e['title']=='Reports Android Workout'),None)
  route('self-care/gym-edit'+('?id='+existing['id'] if existing else ''));find('Log Workout',20);fill('Workout name','Reports Android Workout');scroll('Date');tap(next(e.get('content-desc') for e in ui().iter('node') if e.get('content-desc','').startswith('Date:')));tap('20 October 2026');tap('OK');fill('Duration (minutes)','35');scroll('Mark as completed')
  if find('Mark as completed').get('checked')!='true':tap('Mark as completed')
  scroll('Save Workout');tap('Save Workout');time.sleep(2);rows=request('/self-care/entries?module=fitness&kind=log&limit=500')['items'];row=next(e for e in rows if e['title']=='Reports Android Workout');assert row['amount']==35 and row['status']=='completed';f['nativeWorkoutId']=row['id'];Path('/tmp/reports-parity-fixture.json').write_text(json.dumps(f));route('self-care/report-fitness');find('Fitness Report');scroll('1h 20m');shot('android-created-workout-report');results.append({'name':'Native-created workout contributes to canonical Reports training duration','status':'PASS'})
 elif stage=='native-sleep':
  route('self-care/sleep-edit');find('Log Sleep',20);fill('Name','Reports Android Sleep');scroll('Sleep Date (wake date)');tap(next(e.get('content-desc') for e in ui().iter('node') if e.get('content-desc','').startswith('Sleep Date (wake date):')));tap('21 October 2026');tap('OK');scroll('Save Sleep');tap('Save Sleep');time.sleep(2);rows=request('/self-care/entries?module=sleep&kind=log&limit=500')['items'];row=next(e for e in rows if e['title']=='Reports Android Sleep');f['nativeSleepId']=row['id'];Path('/tmp/reports-parity-fixture.json').write_text(json.dumps(f));route('self-care/report-sleep');find('Sleep Report');scroll('7.5 h');shot('android-created-sleep-report');results.append({'name':'Native-created sleep record persists and appears in the canonical Sleep report','status':'PASS'})
 elif stage=='empty':
  empty=json.loads(Path('/tmp/reports-empty-fixture.json').read_text());assert empty['email'].endswith('@example.test');n['account']=empty;n['login']();route('self-care/reports');find('Reports Home',40);top();scroll('report-metric-study');assert find('report-metric-study').get('text')=='0h 0m';shot('android-empty');n['account']=f;n['login']();route('self-care/reports');find('Reports Home',40);top();scroll('report-metric-study');assert find('report-metric-study').get('text')=='1h 30m';results.append({'name':'Empty synthetic account shows zero study and original account restores its isolated report data','status':'PASS'})
 elif stage=='habit-completion':
  expected=metric('habits','completed');route('self-care/report-habits');find('Habits Report');node=scroll('report-metric-completed');assert node.get('text')==str(int(expected))+' occurrences';shot('android-web-habit-completion');results.append({'name':'Native Habits report reflects completion made through the actual web checklist','status':'PASS'})
 elif stage=='deleted-source':
  assert metric('nutrition','calories')==0;route('self-care/report-nutrition');find('Nutrition & Water Report');scroll('Calories');tap('Calories');node=scroll('report-metric-calories');assert node.get('text')=='0 kcal';shot('android-deleted-food-report');results.append({'name':'Native Nutrition report recalculates after canonical food source deletion','status':'PASS'})
 elif stage=='web-edits':
  route('self-care/report-nutrition');find('Nutrition & Water Report');scroll('0.5 L');shot('android-web-water-edit');results.append({'name':'Native report recalculates a browser edit to the same source record','status':'PASS'})
except Exception as e:
 results.append({'name':stage,'status':'FAIL','error':str(e)});shot('android-failure-'+stage);raise
finally:(out/('android-'+stage+'-results.json')).write_text(json.dumps(results,indent=2))
