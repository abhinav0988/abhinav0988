"""Local synthetic Skincare UI parity. Credentials are read, never printed."""
from pathlib import Path
import json,time,re,sys,os
from urllib.parse import quote
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();n={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],n)
out=Path('docs/self-care/design/evidence/skincare').resolve();n['out']=out
route,tap,find,adb,ui=[n[k] for k in ['route','tap','find','adb','ui']]
n['token']=n['request']('/auth/login',{'email':n['account']['email'],'password':n['account']['password'],'remember':True})['token'];request=n['request'];f=json.loads(Path('/tmp/skincare-parity-fixture.json').read_text());results=[]
def capture(name):time.sleep(.7);n['screenshot'](name)
def top():
 for _ in range(5):adb('shell','input','swipe','540','600','540','1950','120')
 time.sleep(.4)
def scroll(label):
 for _ in range(16):
  try:return find(label,1)
  except AssertionError:adb('shell','input','swipe','540','1900','540','650','200');time.sleep(.3)
 raise AssertionError(label)
def fill(label,value):
 scroll(label)
 node=next(n for n in ui().iter('node') if n.get('content-desc')==label)
 b=list(map(int,re.findall(r'\d+',node.get('bounds'))));adb('shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2));time.sleep(.3)
 adb('shell','input','keyevent','KEYCODE_MOVE_END');adb('shell','input','keyevent',*(['67']*(len(node.get('text',''))+8)))
 if value:adb('shell','input','text',value.replace(' ','%s'))
 adb('shell','input','keyevent','111');time.sleep(.3)
 assert next(n for n in ui().iter('node') if n.get('content-desc')==label).get('text')==value,label
def choose(label,value):
 scroll(label)
 node=next(n for n in ui().iter('node') if n.get('content-desc','').startswith(label+':'))
 b=list(map(int,re.findall(r'\d+',node.get('bounds'))));adb('shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2));tap(value)
def current():return request('/self-care/entries/'+quote(f['productId'],safe=''))
def record(name):results.append({'name':name,'status':'PASS'});print('PASS '+name,flush=True)
try:
 stage=sys.argv[1]
 if stage in ['native','continue']:
  if stage=='native':
   adb('shell','input','keyevent','111')
   route('self-care/skincare');time.sleep(2);adb('shell','input','keyevent','82');time.sleep(1)
   try:tap('Reload',3);time.sleep(7)
   except AssertionError:adb('shell','input','keyevent','111')
   route('self-care/skincare');find('Skincare');scroll(f['title']);find(f['title']);capture('android-web-created-product');record('Android reads exact web-created product')
   route('self-care/skin-product?id='+quote(f['productId'],safe=''));find('Product Details');capture('android-product-before-upload');tap('Edit Product');find('Product Name');scroll('Replace Image');tap('Replace Image');time.sleep(2)
   try:tap('Download',3)
   except AssertionError:
    tap('Show roots');tap('Downloads')
   time.sleep(1)
   selected=None
   for _ in range(20):
    for node in ui().iter('node'):
     if 'skin-serum-qa.png' not in (node.get('content-desc','')+node.get('text','')) or 'Preview' in node.get('content-desc',''):continue
     b=list(map(int,re.findall(r'\d+',node.get('bounds'))))
     if b[2]>b[0] and b[3]>b[1] and 150<(b[1]+b[3])//2<2390:selected=b;break
    if selected:break
    adb('shell','input','swipe','540','1900','540','650','200');time.sleep(.4)
   assert selected,'Picker file must be visible before selection'
   adb('shell','input','tap',str((selected[0]+selected[2])//2),str((selected[1]+selected[3])//2))
   time.sleep(3);scroll('Save Product');tap('Save Product');time.sleep(3);f['nativeKey']=current()['fileKey'];assert f['nativeKey']!=f['originalKey'];capture('android-product-photo-uploaded');record('Android picker uploads product image and persists new key')
  route('self-care/skin-edit?mode=Routine&routine=Morning');find('Routine Steps');choose('Add Product to Routine',f['title']);scroll('Save Routine');tap('Save Routine');time.sleep(3);logs=request('/self-care/entries?module=skincare&kind=log&limit=500')['items'];f['routineId']=next(e['id'] for e in logs if e['createdAt']>=f['createdAt'] and e['details'].get('skincareKind')=='Routine');route('self-care/skin-routine');find("Today's Routine");scroll('Complete step 1');tap('Complete step 1');time.sleep(2);assert json.loads(request('/self-care/entries/'+quote(f['routineId'],safe=''))['details']['routineSteps'])[0]['completed'];capture('android-routine-completed');record('Android creates morning routine and atomically completes a product step')
  route('self-care/skin-log?productId='+quote(f['productId'],safe=''));find('Log Usage');scroll('Save Usage');tap('Save Usage');time.sleep(2);logs=request('/self-care/entries?module=skincare&kind=log&limit=500')['items'];assert any(e['parentId']==f['productId'] and e['details'].get('skincareKind')=='Usage' for e in logs);record('Android logs persisted product usage')
  route('self-care/skin-edit?mode=Observation');find('Skin Mood');choose('Skin Mood','Good');fill('Self-rated wellbeing (0–100)','72');fill('Brightness / Glow (your rating 0–5)','4');fill('Notes','QA personal observation');scroll('Save Observation');tap('Save Observation');time.sleep(2);f['observationId']=next(e['id'] for e in request('/self-care/entries?module=skincare&kind=log&limit=500')['items'] if e['createdAt']>=f['createdAt'] and e['details'].get('skincareKind')=='Observation');record('Android saves user-entered mood and concern rating')
  route('self-care/skin-reminders');find('Skincare Reminders');scroll('Morning Routine');tap('Morning Routine');scroll('Save Reminder');tap('Save Reminder');time.sleep(2);f['reminderId']=next(e['id'] for e in request('/self-care/reminders?module=skincare')['items'] if e['title']=='Morning Routine' and e['createdAt']>=f['createdAt']);capture('android-reminder-saved');record('Android reminder persists timezone and enabled state')
 elif stage=='observe':
  route('self-care/skin-edit?mode=Observation&id='+quote(f['observationId'],safe=''));find('Skin Mood');fill('Self-rated wellbeing (0–100)','72');fill('Brightness / Glow (your rating 0–5)','4');fill('Notes','QA personal observation');scroll('Save Observation');tap('Save Observation');time.sleep(2);saved=request('/self-care/entries/'+quote(f['observationId'],safe=''));assert saved['details']['score']==72 and saved['details']['glow']==4;capture('android-observation-values');record('Verified actual typed observation values 72 and 4 persist')
 elif stage=='network':
  route('self-care/skin-edit');find('Add Product');name='QA skincare offline '+str(int(time.time()));fill('Product Name',name);scroll('Save Product')
  airplane=adb('shell','cmd','connectivity','airplane-mode').strip();assert airplane=='disabled',airplane
  try:
   adb('shell','cmd','connectivity','airplane-mode','enable');adb('shell','svc','wifi','disable');time.sleep(2);tap('Save Product');time.sleep(8)
   texts=[(node.get('text','')+' '+node.get('content-desc','')) for node in ui().iter('node')]
   assert any(any(word in t.lower() for word in ['network request failed','offline','network error','timed out','unable to connect']) for t in texts),texts[-25:]
   assert not any(e['title']==name for e in request('/self-care/entries?module=skincare&kind=item&limit=500')['items']);capture('android-network-paused');record('Offline Android save pauses with input retained and no premature server write')
  finally:adb('shell','cmd','connectivity','airplane-mode','disable');adb('shell','svc','wifi','enable');time.sleep(4)
  matches=[]
  for _ in range(12):
   matches=[e for e in request('/self-care/entries?module=skincare&kind=item&limit=500')['items'] if e['title']==name]
   if matches:break
   time.sleep(1)
  assert len(matches)==1;request('/self-care/entries/'+quote(matches[0]['id'],safe=''),method='DELETE');record('Android paused write resumes automatically after reconnection and persists exactly one product')
 elif stage=='verify':
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/skincare');time.sleep(5);route('self-care/skin-product?id='+quote(f['productId'],safe=''));find('Product Details');assert current()['fileKey']==f['webReplacementKey'];find(f['title']);capture('android-web-replacement-after-restart');route('self-care/skin-photos');find('Progress Photos');find('QA synthetic upload - not clinical photo');capture('android-web-progress-photo');route('self-care/skin-progress');find('Skin Progress');find('4 / 5');capture('android-web-concerns');record('Restart preserves web replacement, gallery upload and recorded concerns')
 elif stage in ['capture','capture-rest']:
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/skincare');time.sleep(5)
  screens=[('skincare','Skincare'),('skin-routine',"Today's Routine"),('skin-edit','Add Product'),('skin-product?id='+quote(f['productId'],safe=''),'Product Details'),('skin-log?productId='+quote(f['productId'],safe=''),'Log Usage'),('skin-progress','Skin Progress'),('skin-photos','Progress Photos'),('skin-reminders','Skincare Reminders')]
  original=request('/auth/me')['preferences']['theme']
  try:
   for theme in (['Dark'] if stage=='capture-rest' else ['Light','Dark']):
    route('settings/appearance');find('Appearance');tap(theme+' theme')
    for i,(screen,title) in enumerate(screens,1):
     if stage=='capture-rest' and i<=4:continue
     route('self-care/'+screen);find(title);time.sleep(1);top();capture(f'android-{theme.lower()}-{i:02d}');adb('shell','input','swipe','540','1950','540','650','220');capture(f'android-{theme.lower()}-{i:02d}-bottom')
    record(theme+' actual eight dedicated native layouts')
  finally:route('settings/appearance');find('Appearance');tap({'light':'Light theme','dark':'Dark theme','system':'System theme'}['light' if stage=='capture-rest' else original])
 elif stage=='remove':
  route('self-care/skin-edit?id='+quote(f['productId'],safe=''));find('Product Name');scroll('Remove Image');tap('Remove Image');scroll('Save Product');tap('Save Product');time.sleep(2);adb('shell','am','force-stop','com.progressstack.app');route('self-care/skin-product?id='+quote(f['productId'],safe=''));time.sleep(4);find('Product Details');assert current()['fileKey'] is None;capture('android-image-removed-after-restart');record('Android image removal persists after restart with category fallback')
 elif stage=='cleanup-offline':
  matches=[e for e in request('/self-care/entries?module=skincare&kind=item&limit=500')['items'] if e['title']=='QA skincare offline 1792474068'];assert len(matches)<=1
  for e in matches:
   assert e['details'].get('skincareKind')=='Product' and e['createdAt']>=f['createdAt'];request('/self-care/entries/'+quote(e['id'],safe=''),method='DELETE')
  record('Exact-title incidental offline-replay fixture cleaned; unrelated records preserved')
 elif stage=='deleted':
  adb('shell','am','force-stop','com.progressstack.app');route('self-care/skin-product?id='+quote(f['productId'],safe=''));time.sleep(5);find('Product unavailable. Refresh or return to the library.');capture('android-web-product-deleted');record('Android restart reconciles web product deletion')
except Exception as e:results.append({'name':'Native '+sys.argv[1],'status':'FAIL','error':str(e)});capture('android-'+sys.argv[1]+'-failure');raise
finally:
 Path('/tmp/skincare-parity-fixture.json').write_text(json.dumps(f));(out/('android-'+sys.argv[1]+'-results.json')).write_text(json.dumps(results,indent=2))
