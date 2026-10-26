"""Verify persisted custom media, replacement/removal, and real category/search controls."""
from pathlib import Path
import json,re,time,sys
from urllib.parse import quote
p=Path('apps/mobile/scripts/gym-parity-flow.py');n={'__file__':str(p.resolve())};exec(p.read_text().split('try:\n if')[0],n)
route,tap,find,adb,capture,scroll_to,fill,ui=[n[k] for k in ['route','tap','find','adb','capture','scroll_to','fill','ui']];request=n['request'];item=json.loads(Path('/tmp/gym-native-custom.json').read_text());results=[]
def top():
 for _ in range(6):adb('shell','input','swipe','540','600','540','1950','180')
 time.sleep(1)
def openedit():
 route('self-care/gym-edit?mode=custom&id='+quote(item['id'],safe=''));time.sleep(2);top();find('Name')
def detail():
 route('self-care/gym-exercise?exercise='+quote(item['id'],safe=''));find('Exercise Details');time.sleep(2)
try:
 route('self-care/fitness');time.sleep(4);route('self-care/gym-library');find('Exercise Library');tap('Chest');capture('android-final-library-chest');texts=[v.get('text','') for v in ui().iter('node')];assert 'Bench Press' in texts and 'Incline Dumbbell Press' in texts and 'Lat Pulldown' not in texts;results.append({'name':'Chest category renders only matching exercises and anatomy','status':'PASS'})
 tap('All muscles');fill('Search exercises','Bench Press');capture('android-final-library-search');assert not any(v.get('text')=='Plank' for v in ui().iter('node'));results.append({'name':'Exercise search filters the catalog','status':'PASS'});route('self-care/gym-exercise?exercise=bench-press');find('Exercise Details');capture('android-final-bench-details')
 detail();find(item['title']);capture('android-final-custom-original');adb('shell','am','force-stop','com.progressstack.app');route('self-care/fitness');time.sleep(5);detail();find(item['title']);capture('android-final-custom-restart');assert request('/self-care/entries/'+quote(item['id'],safe=''))['fileKey']==item['fileKey'];results.append({'name':'Saved custom photo survives Android process restart','status':'PASS'})
 openedit();scroll_to('Upload exercise photo');adb('push','packages/shared/assets/gym/bench-press.webp','/sdcard/Download/gym-replacement-qa.webp');tap('Upload exercise photo');time.sleep(2)
 tap('Show roots',12);tap('sdk_gphone64_x86_64',12);tap('Download',12);time.sleep(2)
 nodes=[v for v in ui().iter('node') if v.get('content-desc','').startswith('gym-replacement-qa.webp,')];assert nodes,'Replacement image missing from device storage';x1,y1,x2,y2=map(int,re.findall(r'\d+',nodes[0].get('bounds')));adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2));time.sleep(3);scroll_to('Cancel');capture('android-final-replacement-preview');tap('Save Exercise');time.sleep(2);saved=request('/self-care/entries/'+quote(item['id'],safe=''));assert saved['fileKey']!=item['fileKey'] and saved['fileName']=='gym-replacement-qa.webp';detail();capture('android-final-custom-replaced');results.append({'name':'Native photo replacement saves a new actual storage key and displays it','status':'PASS'})
 adb('shell','am','force-stop','com.progressstack.app');route('self-care/fitness');time.sleep(5);detail();capture('android-final-replacement-restart');assert request('/self-care/entries/'+quote(item['id'],safe=''))['fileKey']==saved['fileKey'];results.append({'name':'Replaced photo persists after Android restart','status':'PASS'})
 openedit();scroll_to('Remove photo');tap('Remove photo');scroll_to('Cancel');tap('Save Exercise');time.sleep(2);assert not request('/self-care/entries/'+quote(item['id'],safe=''))['fileKey'];detail();capture('android-final-custom-photo-removed');results.append({'name':'Removing custom photo persists and renders muscle fallback','status':'PASS'})
except Exception as error:
 results.append({'name':'Android image verification','status':'FAIL','error':str(error)});capture('android-final-images-failure');raise
finally:(n['out']/'android-final-image-results.json').write_text(json.dumps(results,indent=2))
