"""Seal existing Reading runtime evidence; never synthesize runtime PASS results."""
from pathlib import Path
import datetime,hashlib,json,re,subprocess
root=Path(__file__).resolve().parents[3]
out=root/'docs/self-care/design/evidence/reading'
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
base=json.loads((out/'source-capture-baseline.json').read_text())
changed=[name for name,h in base['files'].items() if not (root/name).exists() or digest(root/name)!=h]
assert not changed,changed
required=['web-create','web-verify-native','web-verify-log','web-replace','web-remove','web-reconcile','web-capture','web-delete','web-cleanup','web-cleanup-extra','android-pause','android-cover-edit','android-resume','android-log-note','android-replacement','android-removed','android-errors-repeat','android-capture-light-a','android-capture-light-b','android-capture-dark-a','android-capture-dark-b','android-deleted','android-cleanup-restart']
results={}
for name in required:
 rows=json.loads((out/(name+'-results.json')).read_text());assert rows and all(r['status']=='PASS' for r in rows),(name,rows);results[name]=rows
for theme in ['light','dark']:
 for i in range(1,9):
  for suffix in ['', '-bottom']:
   p=out/f'android-{theme}-{i:02}{suffix}.png';assert p.exists() and p.stat().st_size>10000
for p in [*root.glob('docs/self-care/qa/READING*.md'),*root.glob('docs/self-care/design/READING*.md')]:
 for target in re.findall(r'\]\(([^)]+)\)',p.read_text()):
  if '://' in target or target.startswith('#') or target.endswith('source-final.json'):continue
  assert (p.parent/target.split('#')[0]).exists(),(p,target)
manifest={'sealedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'captureBaselineAt':base['capturedAt'],'gitHead':subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip(),'workingTree':'uncommitted; preserved existing work','sourceFiles':base['files'],'sourceUnchangedDuringFinalCaptures':True,'evidenceFiles':{p.name:{'sha256':digest(p),'bytes':p.stat().st_size,'modifiedAt':datetime.datetime.fromtimestamp(p.stat().st_mtime,datetime.timezone.utc).isoformat()} for p in sorted(out.iterdir()) if p.is_file() and p.name not in ['source-final.json','verification-results.json']}}
(out/'source-final.json').write_text(json.dumps(manifest,indent=2))
(out/'verification-results.json').write_text(json.dumps({'status':'PASS','scope':'Evidence presence, final runtime result assertions, source continuity and report links; historical harness failures retained separately','sourceFiles':len(base['files']),'evidenceFiles':len(manifest['evidenceFiles']),'functionalResults':results,'visualStatus':'PARTIAL','releaseApproval':'not requested or applied'},indent=2))
print(f"PASS {len(base['files'])} unchanged source files; {len(manifest['evidenceFiles'])} evidence files; {len(required)} runtime result groups")
