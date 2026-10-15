"""Capture existing native routes on an already authenticated local development emulator."""
from pathlib import Path
import subprocess,time,json,argparse,re,xml.etree.ElementTree as ET
parser=argparse.ArgumentParser()
parser.add_argument("--theme", choices=["light", "dark"], default="light")
args=parser.parse_args()
root=Path(__file__).resolve().parents[3]
out=root/f'docs/design/evidence/android-{args.theme}';out.mkdir(parents=True,exist_ok=True)
routes={'dashboard':'','companies':'r/companies','applications':'r/applications','interviews':'r/interviews','study-plan':'r/study-topics','daily-log':'r/daily-logs','targets':'r/targets','schedule':'schedule','tasks':'r/tasks','analytics':'analytics','calendar':'calendar','notes':'r/notes','resources':'r/resources','dev':'dev','code-changes':'r/code-changes','microservices':'r/microservices','journal':'r/journal','weak-points':'r/weak-points','communication':'r/communication','salary':'salary','search':'search','notifications':'notifications','settings':'settings','appearance':'settings/appearance'}
for group, names in {
 'salary': ['market','offers','practice','profile','roadmap'],
 'settings': ['account','connections','data','notifications','preferences','profile'],
 'schedule': ['agenda','insights','missed','plans','report','review','routines'],
 'study': ['board','productivity'],
 'dashboard': ['customise'],
}.items():
 for name in names: routes[f'{group}-{name}']=f'{group}/{name}'
for resource in ['companies','applications','interviews','study-topics','daily-logs','targets','tasks','notes','resources','code-changes','microservices','journal','weak-points','communication']:
 routes[f'create-{resource}']=f'r/{resource}/edit'
expected={}
for source in (root/'apps/mobile/src/features').glob('*/configs.tsx'):
 for key,singular in re.findall(r"key: '([^']+)',\s*(?:[^\n]+\n)*?\s*singular: '([^']+)'",source.read_text()):
  expected[f'create-{key}']='Add '+singular.lower()
results=[]
for name,route in routes.items():
 subprocess.run(['adb','shell','am','start','-a','android.intent.action.VIEW','-d',f'progressstack:///{route}','com.progressstack.app'],check=True,stdout=subprocess.DEVNULL)
 time.sleep(3)
 actual=[]
 for attempt in range(3):
  subprocess.run(['adb','shell','uiautomator','dump','/sdcard/design-qa.xml'],check=True,stdout=subprocess.DEVNULL)
  xml=subprocess.check_output(['adb','shell','cat','/sdcard/design-qa.xml']).decode()
  actual=[node.get('text') for node in ET.fromstring(xml).iter('node') if node.get('text')]
  if name not in expected or expected[name] in actual: break
  time.sleep(2)
 verified=name not in expected or expected[name] in actual
 shot=out/f'{name}.png'
 with shot.open('wb') as f:subprocess.run(['adb','exec-out','screencap','-p'],check=True,stdout=f)
 results.append({'screen':name,'route':route,'screenshot':str(shot.relative_to(root)),'theme':args.theme,'expectedTitle':expected.get(name),'visibleText':actual,'routeMatched':verified,'status':'CAPTURED — requires visual inspection'})
 print(name,flush=True)
(out/'capture-results.json').write_text(json.dumps(results,indent=2))
# Restore the opening screen after this read-only sweep.
subprocess.run(['adb','shell','am','start','-a','android.intent.action.VIEW','-d','progressstack:///','com.progressstack.app'],stdout=subprocess.DEVNULL)
