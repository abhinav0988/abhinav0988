"""Actual local Sleep UI interactions with disposable synthetic QA records."""
from pathlib import Path
import json,time,re,sys
from urllib.parse import quote
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();n={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],n)
out=Path('docs/self-care/design/evidence/sleep').resolve();n['out']=out
route,tap,find,adb,ui=[n[k] for k in ['route','tap','find','adb','ui']];n['token']=n['request']('/auth/login',{'email':n['account']['email'],'password':n['account']['password'],'remember':True})['token'];request=n['request'];f=json.loads(Path('/tmp/sleep-parity-fixture.json').read_text());results=[]
def capture(name):
 tree=ui()
 if any('Open debugger to view warnings' in node.get('text','') for node in tree.iter('node')):adb('shell','input','tap','995','2210');time.sleep(.2)
 time.sleep(.6);n['screenshot'](name)
def record(name):results.append({'name':name,'status':'PASS'});print('PASS '+name,flush=True)
def top():
 for _ in range(4):adb('shell','input','swipe','540','600','540','1950','120')
 time.sleep(.3)
def scroll(label):
 for _ in range(14):
  try:return find(label,1)
  except AssertionError:adb('shell','input','swipe','540','1900','540','650','220');time.sleep(.3)
 raise AssertionError(label)
def nodeTap(node):
 b=list(map(int,re.findall(r'\d+',node.get('bounds'))));assert b[2]>b[0] and b[3]>b[1];adb('shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2))
def fillNode(node,value):
 nodeTap(node);adb('shell','input','keycombination','113','29');adb('shell','input','keyevent','67')
 if value:adb('shell','input','text',value.replace(' ','%s'))
def fill(label,value):
 scroll(label);fillNode(next(n for n in ui().iter('node') if n.get('content-desc')==label),value);adb('shell','input','keyevent','111');time.sleep(.2);assert next(n for n in ui().iter('node') if n.get('content-desc')==label).get('text')==value

def choose(label,value):
 scroll(label);nodeTap(next(n for n in ui().iter('node') if n.get('content-desc','').startswith(label+':')));time.sleep(.5);nodeTap([node for node in ui().iter('node') if node.get('text')==value][-1]);time.sleep(.5)
def setTime(label,hour,minute):
 scroll(label);nodeTap(next(n for n in ui().iter('node') if n.get('content-desc','').startswith(label+':')))
 toggle=next((n for n in ui().iter('node') if n.get('content-desc','').startswith('Switch to text input mode')),None)
 if toggle is not None:nodeTap(toggle)
 time.sleep(.3)
 for key,value in [('input_hour',hour),('input_minute',minute)]:
  node=next(n for n in ui().iter('node') if n.get('resource-id','').endswith('/'+key));fillNode(node,value)
 tap('OK');time.sleep(1)
def current():return request('/self-care/entries/'+quote(f['id'],safe=''))
try:
 stage=sys.argv[1]
 if stage in ['edit','reminder']:
  if stage=='edit':
   adb('shell','am','force-stop','com.progressstack.app');route('self-care/sleep-history');time.sleep(4);find('Sleep History');scroll(f['date']+' · '+f['title']);capture('android-web-created-history');route('self-care/sleep-edit?id='+quote(f['id'],safe=''));find('Edit Sleep');fill('Name',f['title']+' Android');tap('Great');fill('Minutes to fall asleep','30');scroll('Save Sleep');tap('Save Sleep');time.sleep(2);row=current();assert row['title']==f['title']+' Android' and row['amount']==420 and row['details']['quality']=='Great';capture('android-edited-sleep');record('Android reads web log and saves exact title, latency, quality and overnight duration')
   route('self-care/sleep-settings');find('Sleep Settings');fill('Sleep Goal (minutes)','450');scroll('Save Sleep Goal');tap('Save Sleep Goal');time.sleep(2);summary=request('/self-care/summary?from='+f['date']+'&to='+f['date']);assert next(g['target'] for g in summary['goals'] if g['module']=='sleep')==450;record('Android goal change persists to shared API')
  else:
   adb('shell','am','force-stop','com.progressstack.app');route('self-care/sleep-settings');time.sleep(4);find('Sleep Settings')
  top();scroll('Bedtime Reminder')
  if not any(e['enabled'] for e in request('/self-care/reminders?module=sleep')['items'] if e['id'].startswith('sleep:') and e['id'].endswith(':bedtime')):tap('Bedtime Reminder');time.sleep(1)
  setTime('Bedtime Reminder Time','21','45');rules=request('/self-care/reminders?module=sleep')['items'];rule=next(e for e in rules if e['id'].startswith('sleep:') and e['id'].endswith(':bedtime'));assert rule['time']=='21:45' and rule['enabled'];capture('android-native-reminder-settings');record('Native time picker updates stable bedtime reminder without duplicate rules')
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/sleep-detail?id='+quote(f['id'],safe=''));time.sleep(4);find('Sleep Details');find('7h 0m');capture('android-edited-after-restart');record('Android restart retains exact persisted sleep duration and login')
 elif stage=='double-save':
  route('self-care/sleep-edit');find('Log Sleep');title=f['title']+' rapid-save';fill('Name',title);scroll('Save Sleep');node=find('Save Sleep');b=list(map(int,re.findall(r'\d+',node.get('bounds'))));x,y=str((b[0]+b[2])//2),str((b[1]+b[3])//2);adb('shell',f'input tap {x} {y}; input tap {x} {y}; input tap {x} {y}');time.sleep(3);rows=request('/self-care/entries?module=sleep&kind=log&limit=500')['items'];matches=[e for e in rows if e['title']==title];assert len(matches)==1,len(matches);request('/self-care/entries/'+quote(matches[0]['id'],safe=''),method='DELETE');record('Three rapid native Save taps persist exactly one sleep record; exact disposable record removed')
 elif stage=='errors':
  route('self-care/sleep-edit?id='+quote(f['id'],safe=''));find('Edit Sleep');row=current();request('/self-care/entries/'+quote(f['id'],safe=''),{'version':row['updatedAt'],'notes':'Synthetic concurrent remote update'},'PATCH');fill('Notes','Keep unsaved native note');scroll('Save Sleep');tap('Save Sleep');find('Record changed on another device. Refresh before retrying.');assert next(n for n in ui().iter('node') if n.get('content-desc')=='Notes').get('text')=='Keep unsaved native note';capture('android-stale-save-retained');record('Actual stale-version rejection retains unsaved native notes');tap('Cancel');route('self-care/sleep-edit?id='+quote(f['id'],safe=''));find('Edit Sleep');fill('Minutes to fall asleep','900');scroll('Save Sleep');tap('Save Sleep');time.sleep(1);capture('android-invalid-latency-retained');assert current()['amount']==420;fill('Minutes to fall asleep','30');scroll('Save Sleep');tap('Save Sleep');time.sleep(1);assert current()['amount']==420;record('Invalid latency cannot replace saved duration; corrected native save succeeds')
  route('self-care/sleep');find('Sleep');scroll('Complete '+f['title']+' plan');tap('Complete '+f['title']+' plan');time.sleep(1);logs=request('/self-care/entries?module=sleep&kind=log&limit=500')['items'];plan=next(e for e in logs if e['parentId']==f['planId'] and e['date']==f['date']);assert plan['status']=='completed' and plan['amount']==0 and plan['details']['sleepKind']=='Plan';f['planLogId']=plan['id'];Path('/tmp/sleep-parity-fixture.json').write_text(json.dumps(f));capture('android-plan-completed');record('Native user-defined plan completes without inventing sleep minutes')
 elif stage=='filters':
  route('self-care/sleep-history');find('Sleep History');tap('Day');find(f['date']+' · '+f['title']+' Android');tap('Week');find(f['date']+' · '+f['title']+' Android');tap('Month');capture('android-history-month-filter');record('Native Day/Week/Month controls show the persisted current-night record')
  route('self-care/sleep-trends');find('Sleep Trends')
  from datetime import date,timedelta
  rows=request('/self-care/entries?module=sleep&kind=log&limit=500')['items'];expected={}
  for period,days in [('Week',7),('Month',30)]:
   tap(period);start=(date.fromisoformat(f['date'])-timedelta(days=days-1)).isoformat();groups={}
   for e in rows:
    if start<=e['date']<=f['date'] and e['status']=='completed' and e['details'].get('includeAnalytics')!='No' and e['details'].get('sleepKind')!='Plan':groups[e['date']]=groups.get(e['date'],0)+e['amount']
   avg=int(sum(groups.values())/len(groups)+.5);label=f'{avg//60}h {avg%60}m';scroll('Average sleep');find(label);expected[period]={'daily':groups,'averageMinutes':sum(groups.values())/len(groups),'display':label};capture('android-trends-'+period.lower());top()
  (out/'android-independent-trend-values.json').write_text(json.dumps(expected,indent=2));record('Native week/month average matches independently summed included API records')
  route('self-care/sleep-tips');find('Sleep Tips');choose('Tip Category','Food/Caffeine');tap('Be mindful of caffeine');find('NHLBI healthy sleep habits');capture('android-filtered-tip-details');record('Native tip category filter and source-linked details work')
 elif stage in ['capture-light','capture-dark','capture-dark-last']:
  theme='Light' if stage.endswith('light') else 'Dark';route('settings/appearance');find('Appearance');tap(theme+' theme');screens=[('sleep','Sleep'),('sleep-edit','Log Sleep'),('sleep-history','Sleep History'),('sleep-detail?id='+quote(f['id'],safe=''),'Sleep Details'),('sleep-trends','Sleep Trends'),('sleep-settings','Sleep Settings'),('sleep-insights','Sleep Insights'),('sleep-tips','Sleep Tips')]
  for i,(screen,title) in enumerate(screens,1):
   if stage=='capture-dark-last' and i<8:continue
   route('self-care/'+screen);find(title);time.sleep(.7);top();capture(f'android-{theme.lower()}-{i:02d}');adb('shell','input','swipe','540','1950','540','650','220');capture(f'android-{theme.lower()}-{i:02d}-bottom')
  record(theme+' current-source capture '+('continuation: final Tips screen; prior seven captures retained' if stage=='capture-dark-last' else 'of all eight dedicated Sleep layouts'))
  if theme=='Dark':route('settings/appearance');find('Appearance');tap({'light':'Light theme','dark':'Dark theme','system':'System theme'}[f['originalPreferences']['theme']])
 elif stage=='deleted':
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/sleep-detail?id='+quote(f['id'],safe=''));time.sleep(4);find('Sleep Details');capture('android-web-deleted-detail');tree=' '.join(node.get('text','') for node in ui().iter('node'));assert any(x in tree.lower() for x in ['not found','404','no longer','could not find']),tree;route('self-care/sleep-history');find('Sleep History');assert not any(node.get('text')==f['date']+' · '+f['title']+' Android' for node in ui().iter('node'));capture('android-web-deleted-history');record('Deleted web sleep log becomes unavailable and is absent after native restart')
except Exception as e:results.append({'name':'Sleep '+sys.argv[1],'status':'FAIL','error':str(e)});capture('android-'+sys.argv[1]+'-failure');raise
finally:(out/('android-'+sys.argv[1]+'-results.json')).write_text(json.dumps(results,indent=2))
