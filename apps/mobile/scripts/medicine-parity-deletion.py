from pathlib import Path
import json,time
p=Path('apps/mobile/scripts/self-care-e2e.py').resolve();ns={'__file__':str(p)};exec(p.read_text().split('if not any(flag in sys.argv')[0],ns)
out=Path('docs/self-care/design/evidence/medicine').resolve();ns['out']=out
f=json.loads(Path('/tmp/medicine-parity-fixture.json').read_text());results=[]
try:
 ns['route']('self-care/medicine');ns['find']('Medicine');tree=ns['ui']();assert not any(f['title'] in n.get('text','') for n in tree.iter('node'));ns['screenshot']('android-web-deletion');results.append({'name':'Web-deleted medicine absent on Android','status':'PASS'})
 ns['route']('self-care/medicine-history');ns['find']('Dose History');ns['find'](f['title']+' Android');ns['screenshot']('android-deleted-medicine-history');results.append({'name':'Completed dose remains in native history after medicine deletion','status':'PASS'})
except Exception as e:results.append({'name':'Native deletion verification','status':'FAIL','error':str(e)});raise
finally:(out/'android-deletion-results.json').write_text(json.dumps(results,indent=2))
