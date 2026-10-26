from pathlib import Path
import json,time,sys
p=Path('apps/mobile/scripts/gym-parity-flow.py');n={'__file__':str(p.resolve())};exec(p.read_text().split('try:\n if')[0],n)
route,tap,find,adb,capture=[n[k] for k in ['route','tap','find','adb','capture']];original=n['request']('/auth/me')['preferences']['theme'];results=[]
try:
 for theme in ['Light','Dark']:
  route('settings/appearance');find('Appearance');tap(theme+' theme');route('self-care/gym-progress');find('Progress');time.sleep(2)
  for _ in range(4):adb('shell','input','swipe','540','600','540','1950','150')
  capture('android-'+theme.lower()+'-07');n['scroll_to']('Start of period');find('Change in period');capture('android-'+theme.lower()+'-07-bottom');results.append({'name':theme+' recorded Current / Start / Change summary with absent-change state','status':'PASS'})
except Exception as error:
 results.append({'name':'Native progress summary','status':'FAIL','error':str(error)});capture('android-progress-summary-failure');raise
finally:
 route('settings/appearance');find('Appearance');tap({'light':'Light theme','dark':'Dark theme','system':'System theme'}[original]);(n['out']/'android-progress-summary-results.json').write_text(json.dumps(results,indent=2))
