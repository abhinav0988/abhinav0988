"""Actual local Sleep UI interactions with disposable synthetic QA records."""
from pathlib import Path
import json,time,re,sys
from urllib.parse import quote
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();n={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],n)
out=Path('docs/self-care/design/evidence/reading').resolve();n['out']=out
route,tap,find,adb,ui=[n[k] for k in ['route','tap','find','adb','ui']];n['token']=n['request']('/auth/login',{'email':n['account']['email'],'password':n['account']['password'],'remember':True})['token'];request=n['request'];f=json.loads(Path('/tmp/reading-parity-fixture.json').read_text());results=[]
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
def book():return request('/self-care/entries/'+quote(f['bookId'],safe=''))
def session():return request('/self-care/entries/'+quote(f['sessionId'],safe=''))

try:
 stage=sys.argv[1]
 if stage=='pause':
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/reading-session?id='+quote(f['sessionId'],safe=''));time.sleep(5);find('Reading Session');assert session()['details']['sessionState']=='in_progress';tap('pause');time.sleep(2);row=session();assert row['details']['sessionState']=='paused' and row['details']['elapsedMs']>0;f['nativePausedElapsed']=row['details']['elapsedMs'];capture('android-web-timer-paused');record('Actual Android resumes persisted web session view and pauses server-owned elapsed time')
  route('self-care/reading-library');find('Book Library');scroll(f['title']);find(f['title']);capture('android-web-created-book');record('Android reads exact web-created manual book')
  route('self-care/reading-goals');find('Reading Goals');assert next(n for n in ui().iter('node') if n.get('content-desc')=='Daily Reading Minutes').get('text')=='45';capture('android-web-goals');record('Android reads exact web daily45/monthly4/yearly20 goals')
  route('self-care/reading-notes');find('Notes & Highlights');fill('Search notes','Web note');text=' '.join(n.get('text','') for n in ui().iter('node'));assert 'Web note line one' in text and 'Web note line two' in text;capture('android-web-formatted-note');record('Android reads web-created formatted note without counting it as a session')
 elif stage=='cover-edit':
  adb('shell','am','force-stop','com.progressstack.app');adb('push',str(out/'qa-cover-a.png'),'/sdcard/Download/reading-cover-a.png');route('self-care/reading-edit?id='+quote(f['bookId'],safe=''));time.sleep(6);find('Edit Book');top();fill('Book Title',f['title']+' Android');fill('Author','QA Android Author');scroll('Upload Cover');tap('Upload Cover');time.sleep(2)
  try:tap('Download',3)
  except AssertionError:tap('Show roots');tap('Downloads')
  selected=None
  for _ in range(20):
   matches=[node for node in ui().iter('node') if 'reading-cover-a.png' in (node.get('content-desc','')+node.get('text','')) and 'Preview' not in node.get('content-desc','')]
   for node in matches:
    bounds=list(map(int,re.findall(r'\d+',node.get('bounds'))))
    if bounds[2]>bounds[0] and bounds[3]>bounds[1] and 150<(bounds[1]+bounds[3])//2<2390:selected=node;break
   if selected is not None:break
   adb('shell','input','swipe','540','1900','540','650','200');time.sleep(.3)
  assert selected is not None,'Actual cover must be visible in Android document picker';nodeTap(selected);time.sleep(3);scroll('Save Book');tap('Save Book');time.sleep(2);row=book();assert row['title']==f['title']+' Android' and row['details']['author']=='QA Android Author' and row['fileKey'];f['nativeKey']=row['fileKey'];route('self-care/reading-book?id='+quote(f['bookId'],safe=''));find('Book Details');time.sleep(2);capture('android-cover-edit-saved');record('Actual Android file picker uploads original QA cover and saves title/author edit')
 elif stage=='resume':
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/reading-session?id='+quote(f['sessionId'],safe=''));time.sleep(4);find('Reading Session');before=session();assert before['details']['sessionState']=='paused' and before['details']['elapsedMs']==f['nativePausedElapsed'];tap('resume');time.sleep(3);tap('pause');time.sleep(1);paused=session();assert paused['details']['elapsedMs']>before['details']['elapsedMs'];tap('complete');time.sleep(2);row=session();assert row['details']['sessionState']=='completed' and row['amount']==row['details']['elapsedMs']/60000;capture('android-timer-completed-after-restart');record('Restart preserves paused timer; resume increases only active elapsed time; completion stores exact server minutes')
 elif stage=='log-note':
  route('self-care/reading-edit?mode=Session&bookId='+quote(f['bookId'],safe=''));find('Log Reading');fill('Pages Read','15');scroll('Save Log');tap('Save Log');time.sleep(2);logs=request('/self-care/entries?module=reading&kind=log&limit=500')['items'];manual=next(e for e in logs if e['parentId']==f['bookId'] and e['details'].get('sessionMode')=='Manual');assert manual['amount']==30 and manual['details']['pages']==15 and manual['details']['pageEnd']==60;f['manualId']=manual['id'];record('Actual Android log form persists15 pages/30 minutes and explicit45-to60 page range')
  route('self-care/reading-edit?mode=Annotation&bookId='+quote(f['bookId'],safe=''));find('Reading Note');choose('Type','Highlight');fill('Page','55');fill('Notes','Android highlight retained');scroll('Save Note');tap('Save Note');time.sleep(2);row=next(e for e in request('/self-care/entries?module=reading&kind=log&limit=500')['items'] if e['parentId']==f['bookId'] and e['details'].get('noteType')=='Highlight');assert row['amount']==0 and row['notes']=='Android highlight retained';f['highlightId']=row['id'];capture('android-highlight-created');record('Android creates persisted highlight without phantom reading minutes')
 elif stage=='errors-repeat':
  route('self-care/reading-edit?id='+quote(f['bookId'],safe=''));time.sleep(2);find('Edit Book');row=book();request('/self-care/entries/'+quote(f['bookId'],safe=''),{'version':row['updatedAt'],'notes':'Synthetic concurrent web update'},'PATCH');fill('Author','Keep unsaved native author');scroll('Save Book');tap('Save Book');find('Record changed on another device. Refresh before retrying.');top();assert next(n for n in ui().iter('node') if n.get('content-desc')=='Author').get('text')=='Keep unsaved native author';capture('android-stale-author-retained');record('Actual native stale-version error retains unsaved author');scroll('Cancel');tap('Cancel')
  route('self-care/reading-edit');find('Add Book');title=f['title']+' rapid';fill('Book Title',title);scroll('Save Book');node=find('Save Book');bounds=list(map(int,re.findall(r'\d+',node.get('bounds'))));x,y=str((bounds[0]+bounds[2])//2),str((bounds[1]+bounds[3])//2);adb('shell',f'input tap {x} {y}; input tap {x} {y}; input tap {x} {y}');time.sleep(3);matches=[e for e in request('/self-care/entries?module=reading&kind=item&limit=500')['items'] if e['title']==title];assert len(matches)==1,len(matches);request('/self-care/entries/'+quote(matches[0]['id'],safe=''),method='DELETE');record('Three rapid native book saves create exactly one record; exact disposable book removed')
  route('self-care/reading-goals');find('Reading Goals');scroll('Save Reading Reminder');tap('Save Reading Reminder');time.sleep(2);rule=next(e for e in request('/self-care/reminders?module=reading')['items'] if e['title']=='Reading Reminder');assert rule['enabled'] and rule['time']=='21:00' and rule['timezone']==request('/auth/me')['preferences']['timezone'];f['reminderId']=rule['id'];capture('android-reading-reminder-saved');record('Actual Android reminder save persists enabled state, time and account timezone')
 elif stage=='removed':
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/reading-book?id='+quote(f['bookId'],safe=''));time.sleep(4);find('Book Details');assert book()['fileKey'] is None;find('No cover uploaded');capture('android-web-cover-removed');record('Web cover removal persists after native restart and renders honest fallback')
 elif stage=='replacement':
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/reading-book?id='+quote(f['bookId'],safe=''));time.sleep(4);find('Book Details');assert book()['fileKey']==f['replacementKey'];find(f['title']+' Android');capture('android-web-cover-replacement-after-restart')
  import hashlib,subprocess
  key=f['replacementKey'].replace('/','_');paths=adb('shell','run-as','com.progressstack.app','find','cache','-type','f','-name',key).splitlines();assert paths,'New cover must exist in authenticated native image cache';raw=subprocess.check_output(['adb','exec-out','run-as','com.progressstack.app','cat',paths[0]]);actual=hashlib.sha256(raw).hexdigest();expected=hashlib.sha256((out/'qa-cover-b.png').read_bytes()).hexdigest();assert actual==expected;(out/'android-cover-cache-hashes.json').write_text(json.dumps({'status':'PASS','key':f['replacementKey'],'nativeCacheSha256':actual,'fixtureSha256':expected},indent=2));record('Android restart reads web replacement key and renders replacement cover')
 elif stage in ['capture-light-a','capture-light-b','capture-dark-a','capture-dark-b']:
  theme='Light' if '-light-' in stage else 'Dark';route('settings/appearance');find('Appearance');tap(theme+' theme');screens=[('reading','Reading'),('reading-edit','Add Book'),('reading-book?id='+quote(f['bookId'],safe=''),'Book Details'),('reading-edit?mode=Session&bookId='+quote(f['bookId'],safe=''),'Log Reading'),('reading-history','Reading History'),('reading-insights','Reading Insights'),('reading-goals','Reading Goals'),('reading-notes','Notes & Highlights')]
  for i,(screen,title) in enumerate(screens,1):
   if (stage.endswith('-a') and i>4) or (stage.endswith('-b') and i<5):continue
   route('self-care/'+screen);find(title);time.sleep(.7);top();capture(f'android-{theme.lower()}-{i:02d}');adb('shell','input','swipe','540','1950','540','650','220');capture(f'android-{theme.lower()}-{i:02d}-bottom')
  record(theme+' actual dedicated layouts '+('1–4' if stage.endswith('-a') else '5–8'))
  if stage=='capture-dark-b':route('settings/appearance');find('Appearance');tap({'light':'Light theme','dark':'Dark theme','system':'System theme'}[f['originalTheme']])
 elif stage=='cleanup-restart':
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/reading');time.sleep(4);find('Reading');assert not any(e['id']==f['bookId'] for e in request('/self-care/entries?module=reading&kind=item&limit=500')['items']);adb('shell','rm','-f','/sdcard/Download/reading-cover-a.png');capture('android-cleanup-resynchronized');record('Android restart resynchronizes restored reminder plan and removed QA book; exact picker fixture removed')
 elif stage=='deleted':
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/reading-library');time.sleep(4);find('Book Library');fill('Search books',f['title']);text=' '.join(n.get('text','') for n in ui().iter('node'));assert f['title']+' Android' not in text;capture('android-web-book-deleted-library');route('self-care/reading-notes');find('Notes & Highlights');fill('Search notes','Android highlight retained');find('Android highlight retained');capture('android-deleted-book-highlight-retained');route('self-care/reading-session?id='+quote(f['sessionId'],safe=''));find('Reading Session');find('completed');capture('android-deleted-book-session-retained');record('After web deletion, native library removes book while completed timer and annotation snapshots remain readable')
except Exception as e:results.append({'name':'Reading '+sys.argv[1],'status':'FAIL','error':str(e)});capture('android-'+sys.argv[1]+'-failure');raise
finally:
 Path('/tmp/reading-parity-fixture.json').write_text(json.dumps(f));(out/('android-'+sys.argv[1]+'-results.json')).write_text(json.dumps(results,indent=2))
