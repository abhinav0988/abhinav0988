from pathlib import Path
import subprocess,time,json,xml.etree.ElementTree as E
out=Path(__file__).resolve().parents[3]/'docs/qa/evidence/asset-audit'
out.mkdir(parents=True,exist_ok=True)
routes={'dashboard':'','companies':'r/companies','applications':'r/applications','interviews':'r/interviews','salary':'salary','study':'study','daily-log':'r/daily-logs','targets':'r/targets','schedule':'schedule','tasks':'r/tasks','analytics':'analytics','calendar':'calendar','notes':'r/notes','resources':'r/resources','settings':'settings','dev':'dev','code-changes':'r/code-changes','journal':'r/journal','weak-points':'r/weak-points','communication':'r/communication','self-care':'self-care'}
for m in ['medicine','water','food','fitness','skincare','sleep','reading','health','appointments','habits','reports']:routes['self-care-'+m]='self-care/'+m
results=[]
for name,route in routes.items():
 subprocess.run(['adb','shell','am','start','-a','android.intent.action.VIEW','-d','progressstack:///'+route,'com.progressstack.app'],stdout=subprocess.DEVNULL,check=True)
 time.sleep(2)
 subprocess.run(['adb','shell','uiautomator','dump','/sdcard/audit.xml'],stdout=subprocess.DEVNULL)
 xml=subprocess.check_output(['adb','shell','cat','/sdcard/audit.xml']).decode();(out/f'android-{name}.xml').write_text(xml)
 texts=[n.get('text') for n in E.fromstring(xml).iter('node') if n.get('text')]
 with (out/f'android-{name}.png').open('wb') as f:subprocess.run(['adb','exec-out','screencap','-p'],stdout=f,check=True)
 results.append({'name':name,'route':route,'texts':texts,'missing':'Page not found' in texts,'loading':any('Loading' in t for t in texts)})
 (out/'android-results.json').write_text(json.dumps(results,indent=2));print(name,flush=True)
