"""Local-only Android UI acceptance against the synthetic Playwright QA account."""
import os, json, re, shlex, subprocess, sys, time, urllib.request, xml.etree.ElementTree as ET
from pathlib import Path
root = Path(__file__).resolve().parents[3]
out = Path(os.environ.get('SELF_CARE_ANDROID_EVIDENCE_DIR', str(root / 'docs/self-care/evidence/android')))
out.mkdir(parents=True, exist_ok=True)
account = json.loads((root / 'apps/web/e2e/.auth/account.json').read_text())
assert account['email'].endswith('@example.test')
operations = {}
results = json.loads((out/'results.json').read_text()) if any(flag in sys.argv for flag in ['--notifications-only','--verify-web-deletion','--module-parity','--verify-module-deletion','--workout-only']) and (out/'results.json').exists() else []
def adb(*args):
    output = subprocess.check_output(['adb', *args], stderr=subprocess.STDOUT, timeout=25).decode()
    if len(args)>2 and args[0]=='shell' and args[1]=='input': operations[args[2]]=operations.get(args[2],0)+1
    if len(args)>3 and args[:3]==('shell','am','start'): operations['navigation']=operations.get('navigation',0)+1
    return output
def ui():
    if '--live-hierarchy' in sys.argv:
        adb('shell','rm','-f','/data/local/tmp/sc-live.xml')
        adb('shell','uiautomator','runtest','/data/local/tmp/dump-live.jar','-c','com.progressstack.qa.DumpLiveHierarchy')
        return ET.fromstring(adb('shell','cat','/data/local/tmp/sc-live.xml'))
    adb('shell', 'uiautomator', 'dump', '/sdcard/sc-e2e.xml')
    return ET.fromstring(adb('shell', 'cat', '/sdcard/sc-e2e.xml'))
def find(label, timeout=20):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        try:
            tree = ui()
        except (subprocess.CalledProcessError, ET.ParseError):
            time.sleep(.5)
            continue
        for n in tree.iter('node'):
            if n.get('enabled') != 'false' and label in [n.get('text'), n.get('content-desc'), n.get('resource-id')]:
                x1,y1,x2,y2=map(int,re.findall(r'\d+',n.get('bounds')))
                if x2>x1 and y2>y1 and 80<(y1+y2)//2<2390: return n
        time.sleep(.5)
    raise AssertionError('UI element missing: ' + label)
def tap(label, timeout=20):
    n = find(label, timeout)
    for _ in range(8):
        time.sleep(.25)
        latest = find(label, timeout)
        if latest.get('bounds') == n.get('bounds'):
            n = latest
            break
        n = latest
    else: raise AssertionError('UI control kept moving: ' + label)
    x1,y1,x2,y2 = map(int,re.findall(r'\d+', n.get('bounds')))
    adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2))
def fill(label, value):
    tap(label)
    adb('shell','input','text',value.replace(' ','%s'))
def route(path):
    adb('shell','am','start','-a','android.intent.action.VIEW','-d',shlex.quote('progressstack:///'+path),'com.progressstack.app')
    time.sleep(1)
def record(name, fn):
    try:
        fn()
        results.append({'scenario':name,'status':'PASS'})
        print('PASS:',name,flush=True)
    except Exception as e:
        results.append({'scenario':name,'status':'FAIL','error':str(e)})
        raise
    finally:
        (out/'results.json').write_text(json.dumps(results,indent=2))
        (out/'interactions.json').write_text(json.dumps({'scope':'Executed adb input events and deep-link navigations in this run; UI query attempts excluded', 'operations':operations},indent=2))
def request(path, data=None, method=None):
    body = None if data is None else json.dumps(data).encode()
    req=urllib.request.Request('http://127.0.0.1:8787/api'+path, body, method=method, headers={'Content-Type':'application/json', 'x-auth-mode':'token', **({'Authorization':'Bearer '+token} if 'token' in globals() else {})})
    return json.load(urllib.request.urlopen(req))
def screenshot(name):
    (out/(name+'.png')).write_bytes(subprocess.check_output(['adb','exec-out','screencap','-p']))
def login():
    route('self-care/water')
    try:
        find('Water Tracking',5)
        route('more')
        for _ in range(8):
            try:
                n=find('more-logout',2)
                break
            except AssertionError: adb('shell','input','swipe','540','1900','540','500','300')
        tap('more-logout')
        tap('android:id/button1')
    except AssertionError: pass
    route('login')
    try: find('login-email',3)
    except Exception: tap('Sign in')
    fill('login-email',account['email'])
    fill('login-password',account['password'])
    adb('shell','input','keyevent','4')
    tap('login-submit')
    find('header-search',30)
if not any(flag in sys.argv for flag in ['--notifications-only','--verify-web-deletion','--module-parity','--verify-module-deletion','--workout-only']): record('Sign in on Android with the same synthetic web account',login)
token=request('/auth/login',{'email':account['email'],'password':account['password'],'remember':True})['token']
def water():
    before=request('/self-care/entries?module=water&kind=log')['total']
    route('self-care/water')
    find('Water Tracking')
    for _ in range(5):
        try:
            tap('+ 250 ml',2)
            break
        except AssertionError: adb('shell','input','swipe','540','1900','540','700','300')
    else: raise AssertionError('Water quick action unavailable after scrolling')
    end=time.monotonic()+15
    while time.monotonic()<end:
        if request('/self-care/entries?module=water&kind=log')['total']==before+1: break
        time.sleep(.5)
    else: raise AssertionError('Device write did not persist to API')
    screenshot('water-after-device-write')
if not any(flag in sys.argv for flag in ['--notifications-only','--verify-web-deletion','--module-parity','--verify-module-deletion','--workout-only']): record('Android quick water write persists through the local shared API',water)
def restart():
    adb('shell','am','force-stop','com.progressstack.app')
    route('self-care/water')
    find('Water Tracking',30)
    find('Water Tracking')
    screenshot('water-after-restart')
if not any(flag in sys.argv for flag in ['--notifications-only','--verify-web-deletion','--module-parity','--verify-module-deletion','--workout-only']): record('Android app restart retains login and reloads water history',restart)

def edit_web_record():
    rows=request('/self-care/entries?module=water&kind=log')['items']
    row=next(r for r in rows if r['title']=='E2E morning water')
    route('self-care/detail?id='+row['id'])
    find('E2E morning water')
    route('self-care/edit?id='+row['id'])
    n=find('care-amount')
    tap('care-amount')
    adb('shell','input','keyevent','123')
    for _ in range(len(n.get('text',''))): adb('shell','input','keyevent','67')
    adb('shell','input','text','875')
    adb('shell','input','keyevent','4')
    for _ in range(4):
        try:
            tap('care-save',2)
            break
        except AssertionError: adb('shell','input','swipe','540','1900','540','500','350')
    end=time.monotonic()+15
    while time.monotonic()<end:
        if request('/self-care/entries/'+row['id'])['amount']==875: break
        time.sleep(.5)
    else: raise AssertionError('Android edit did not persist')
    screenshot('web-record-edited-on-android')
if not any(flag in sys.argv for flag in ['--notifications-only','--verify-web-deletion','--module-parity','--verify-module-deletion','--workout-only']): record('Read browser-created water record and edit amount on Android',edit_web_record)

def notifications():
    from datetime import datetime, timezone, timedelta
    preferences=request('/me/preferences')
    request('/me/preferences',{'quietHoursEnabled':False},method='PATCH')
    at=datetime.now(timezone.utc)+timedelta(minutes=2)
    reminder=request('/self-care/reminders',{'module':'water','title':'QA Android device notification','date':at.strftime('%Y-%m-%d'),'time':at.strftime('%H:%M'),'timezone':'UTC','repeat':'once'})
    adb('shell','am','force-stop','com.progressstack.app')
    route('self-care/reminder?module=water&id='+reminder['id'])
    tap('Enable Android notifications')
    try:
        find('Allow',3)
        tap('Allow')
    except AssertionError: pass
    tree=ui()
    texts=' '.join(n.get('text','') for n in tree.iter('node'))
    if 'Android reminders enabled' not in texts: raise AssertionError('Native notification permission not enabled: '+texts)
    screenshot('notification-permission-enabled')
    print('Android permission granted; waiting for real scheduled notification',flush=True)
    end=time.monotonic()+150
    while time.monotonic()<end:
        output=adb('shell','dumpsys','notification','--noredact')
        if 'QA Android device notification' in output and reminder['id'] in output: break
        time.sleep(3)
    else: raise AssertionError('OS notification was not observed within 150 seconds')
    (out/'notification-observed.txt').write_text('Observed synthetic QA Android device notification in dumpsys notification.\n')
    request('/self-care/reminders/'+reminder['id'],method='DELETE')
    request('/me/preferences',{'quietHoursEnabled':preferences['quietHoursEnabled']},method='PATCH')
if not any(flag in sys.argv for flag in ['--verify-web-deletion','--module-parity','--verify-module-deletion','--workout-only']): record('Android notification permission and actual scheduled OS delivery',notifications)

def verify_web_deletion():
    path=out.parent/'water-platform-parity.json'
    evidence=json.loads(path.read_text())
    from urllib.parse import quote
    route('self-care/detail?id='+quote(evidence['sourceId'],safe=''))
    find('Self-care record not found',25)
    evidence['nativeDeletionRead']='PASS'
    path.write_text(json.dumps(evidence,indent=2))
    screenshot('web-deletion-visible-on-android')
if '--verify-web-deletion' in sys.argv: record('Web deletion of the Android-edited water record is reflected on Android',verify_web_deletion)

if '--module-parity' in sys.argv:
    record('Sign in for module parity with the current synthetic web account', login)
    parity_path=Path('/tmp/progressstack-module-parity.json')
    parity=json.loads(parity_path.read_text())
    def module_edit(row):
        route('self-care/detail?id='+row['id'])
        find(row['title'])
        route('self-care/edit?id='+row['id'])
        node=find('care-amount')
        tap('care-amount')
        adb('shell','input','keyevent','123')
        for _ in range(len(node.get('text',''))): adb('shell','input','keyevent','67')
        adb('shell','input','text','11')
        adb('shell','input','keyevent','4')
        for _ in range(12):
            try:
                tap('care-save',2)
                break
            except AssertionError: adb('shell','input','swipe','540','1900','540','500','300')
        else: raise AssertionError('Save action unavailable')
        end=time.monotonic()+15
        while time.monotonic()<end:
            if request('/self-care/entries/'+row['id'])['amount']==11: break
            time.sleep(.5)
        else: raise AssertionError('Native edit did not persist')
        # API persistence precedes query invalidation and router.back; wait for the editor to leave before the next deep link.
        end=time.monotonic()+15
        while time.monotonic()<end:
            try: find('care-save',1)
            except AssertionError: break
        else: raise AssertionError('Editor did not close after successful save')
        row['nativeReadEdit']='PASS'
        parity_path.write_text(json.dumps(parity,indent=2))
        screenshot('module-parity-'+row['module'])
    for row in parity['rows']:
        record('Android reads web record and persists edit: '+row['module'],lambda row=row:module_edit(row))
    parity['scope']='Rendered web create/reload and actual Android read/edit; web deletion and native deletion read pending'
    parity_path.write_text(json.dumps(parity,indent=2))
def workout_set_roundtrip():
    adb('shell','am','force-stop','com.progressstack.app')
    from datetime import datetime, timezone
    row=request('/self-care/entries',{'module':'fitness','kind':'log','title':'QA native saved set','date':datetime.now(timezone.utc).strftime('%Y-%m-%d'),'time':'09:00','amount':0,'status':'planned','details':{'workoutSets':json.dumps([{'exercise':'Squat','reps':10,'weight':20,'unit':'kg','completed':False,'restSeconds':60}])}})
    def scroll_tap(label):
        for _ in range(8):
            try:
                tap(label,2)
                return
            except AssertionError: adb('shell','input','swipe','540','1900','540','650','300')
        raise AssertionError('Workout control missing: '+label)
    route('self-care/detail?id='+row['id'])
    scroll_tap('start')
    find('pause')
    scroll_tap('Complete set 1')
    find('Undo set 1')
    current=request('/self-care/entries/'+row['id'])
    assert json.loads(current['details']['workoutSets'])[0]['completed'] is True
    assert current['details']['restUntil']>time.time()*1000
    adb('shell','am','force-stop','com.progressstack.app')
    route('self-care/detail?id='+row['id'])
    scroll_tap('Undo set 1')
    end=time.monotonic()+10
    while time.monotonic()<end:
        current=request('/self-care/entries/'+row['id'])
        if not json.loads(current['details']['workoutSets'])[0]['completed']: break
        time.sleep(.5)
    else: raise AssertionError('Undo set did not persist after restart')
    assert current['details']['restUntil']==0
    screenshot('native-workout-set-after-restart')
    request('/self-care/entries/'+row['id'],method='DELETE')
if '--module-parity' in sys.argv or '--workout-only' in sys.argv:
    record('Native workout set and rest deadline persist through restart and undo',workout_set_roundtrip)

if '--verify-module-deletion' in sys.argv:
    adb('shell','am','force-stop','com.progressstack.app')
    parity_path=Path('/tmp/progressstack-module-parity.json')
    parity=json.loads(parity_path.read_text())
    from urllib.parse import quote
    for row in parity['rows']:
        def verify_module(row=row):
            assert row['webDeletion']=='PASS'
            route('self-care/detail?id='+quote(row['id'],safe=''))
            find('Self-care record not found',25)
            row['nativeDeletionRead']='PASS'
            parity_path.write_text(json.dumps(parity,indent=2))
            screenshot('deleted-module-'+row['module'])
        record('Android observes web deletion: '+row['module'],verify_module)
    parity['scope']='Ten basic log CRUD round trips: rendered web create/reload, native read/edit, rendered web read/delete, native deletion read. Dedicated module acceptance remains separate.'
    parity_path.write_text(json.dumps(parity,indent=2))
