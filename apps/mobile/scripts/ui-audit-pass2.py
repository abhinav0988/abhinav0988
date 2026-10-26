"""Pass-2 native UI probe (local only): real sign-out/sign-in, then every parameter-free route via deep link.
Per route: screenshot + hierarchy, error/not-found text, text nodes outside the screen, then hardware Back.
Uses the disposable pass-2 @example.test account seeded with long-text/large-number records."""
from pathlib import Path
import subprocess, time, json, re, sys, xml.etree.ElementTree as E

root = Path(__file__).resolve().parents[3]
out = root / 'docs/qa/evidence/pass2/android'; out.mkdir(parents=True, exist_ok=True)
acct = json.loads(Path('/tmp/progressstack-pass2-account.json').read_text())
PKG = 'com.progressstack.app'
actions, results = [], []
ROUTES = next((a for a in sys.argv[1:] if not a.startswith('--')), '').split(',') if any(not a.startswith('--') for a in sys.argv[1:]) else [
    '', 'jobs', 'schedule', 'study', 'more', 'analytics', 'calendar', 'dev', 'notifications', 'search', 'dashboard/customise',
    *['r/' + r for r in ['companies', 'applications', 'interviews', 'tasks', 'targets', 'notes', 'resources', 'daily-logs', 'code-changes', 'journal', 'weak-points', 'communication']],
    'r/companies/edit', 'r/tasks/edit', 'r/targets/edit',
    *['salary/' + s for s in ['', 'market', 'offers', 'practice', 'profile', 'roadmap']],
    *['schedule/' + s for s in ['agenda', 'insights', 'missed', 'plans', 'report', 'review', 'routines']],
    *['study/' + s for s in ['board', 'notes', 'practice', 'productivity', 'progress', 'task', 'timer', 'topics']],
    *['settings/' + s for s in ['', 'account', 'appearance', 'connections', 'data', 'notifications', 'preferences', 'profile']],
    'self-care', *['self-care/' + m for m in ['medicine', 'water', 'food', 'fitness', 'skincare', 'sleep', 'reading', 'study', 'health', 'appointments', 'habits', 'reports']],
    *['self-care/' + s for s in ['medicine-today', 'medicine-history', 'medicine-inventory', 'medicine-log', 'medicine-settings',
      'gym-library', 'gym-history', 'gym-progress', 'gym-goals', 'gym-workout', 'gym-edit',
      'skin-routine', 'skin-log', 'skin-photos', 'skin-progress', 'skin-reminders', 'skin-edit',
      'sleep-history', 'sleep-insights', 'sleep-settings', 'sleep-tips', 'sleep-trends', 'sleep-edit',
      'reading-library', 'reading-history', 'reading-insights', 'reading-goals', 'reading-notes', 'reading-session', 'reading-edit',
      'health-add', 'health-appointments', 'health-insights', 'health-medicines', 'health-timeline', 'health-vitals',
      'appointment-add', 'appointment-calendar', 'appointment-history', 'appointment-provider', 'appointment-reminders',
      'habit-calendar', 'habit-insights', 'habit-reminders', 'habit-settings', 'habit-edit',
      'report-appointments', 'report-fitness', 'report-habits', 'report-health', 'report-nutrition', 'report-sleep', 'report-study']],
]
ERR = re.compile(r'render error|uncaught|something went wrong|unmatched route|page not found|this screen does(n.t| not) exist|typeerror|undefined is not', re.I)

def adb(*a): return subprocess.check_output(['adb', *a]).decode(errors='replace')
def save(): (out / 'results.json').write_text(json.dumps({'actions': len(actions), 'results': results}, indent=1))
def act(kind, label, fn): fn(); actions.append((kind, label))
def nodes():
    for _ in range(3):
        try:
            adb('shell', 'uiautomator', 'dump', '/sdcard/p2.xml'); x = adb('shell', 'cat', '/sdcard/p2.xml')
            return x, list(E.fromstring(x).iter('node'))
        except Exception: time.sleep(1)
    return '', []
def texts(ns): return [n.get('text') or n.get('content-desc') for n in ns if (n.get('text') or n.get('content-desc'))]
def bounds(n): return list(map(int, re.findall(r'\d+', n.get('bounds'))))
def tap_label(label, exact=True):
    _, ns = nodes()
    m = [n for n in ns if ((n.get('text') or '') + '|' + (n.get('content-desc') or '')).casefold().find(label.casefold()) >= 0] if not exact else \
        [n for n in ns if label.casefold() in ((n.get('text') or '').casefold(), (n.get('content-desc') or '').casefold())]
    assert m, ('missing', label)
    x1, y1, x2, y2 = bounds(next((x for x in m if x.get('clickable') == 'true'), m[0]))
    act('tap', label, lambda: adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))); time.sleep(0.8)
def fill(label, value):
    _, ns = nodes()
    m = [n for n in ns if n.get('class') == 'android.widget.EditText' and label.casefold() in ((n.get('text') or '').casefold(), (n.get('content-desc') or '').casefold(), (n.get('hint') or '').casefold())]
    assert m, ('field', label)
    x1, y1, x2, y2 = bounds(m[0])
    def do():
        adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2)); adb('shell', 'input', 'keyevent', '123'); adb('shell', 'input', 'keyevent', '--longpress', '67')
        adb('shell', 'input', 'text', value.replace(' ', '%s').replace('@', '\\@'))
    act('fill', label, do); time.sleep(0.3)
def key(k, label): act('key', label, lambda: adb('shell', 'input', 'keyevent', str(k))); time.sleep(0.9)
def link(r): act('deeplink', r or '/', lambda: adb('shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', 'progressstack:///' + r, PKG)); time.sleep(2.2)
def shot(name):
    with (out / (name + '.png')).open('wb') as f: subprocess.run(['adb', 'exec-out', 'screencap', '-p'], stdout=f, check=True)
def focus(): return PKG in adb('shell', 'dumpsys', 'window').split('mCurrentFocus', 1)[-1][:200]

W = int(re.findall(r'(\d+)x\d+', adb('shell', 'wm', 'size'))[-1])
if '--switch' in sys.argv:
    link('more')
    for _ in range(8):
        if any('sign out' in (t or '').lower() for t in texts(nodes()[1])): break
        act('swipe', 'More scroll', lambda: adb('shell', 'input', 'swipe', '540', '1900', '540', '600', '300')); time.sleep(0.6)
    tap_label('Sign out'); tap_label('Sign out'); time.sleep(1.5); shot('auth-after-logout')
    key(4, 'Back after logout'); shot('auth-back-after-logout')
    _, ns = nodes(); results.append({'route': 'auth:back-after-logout', 'ok': not any('Good ' in (t or '') for t in texts(ns)), 'texts': texts(ns)[:8]})
    link('login'); shot('auth-login')
    fill('Email', acct['email']); fill('Password', acct['password']); key(4, 'Dismiss keyboard'); shot('auth-login-filled')
    tap_label('Sign in'); time.sleep(4); shot('auth-login-success')
    _, ns = nodes(); results.append({'route': 'auth:login-seeded-account', 'ok': any('Pass' in (t or '') for t in texts(ns)), 'texts': texts(ns)[:8]}); save()

for r in ROUTES:
    name = (r.strip('/') or 'home').replace('/', '_')
    link(r)
    xml, ns = nodes()
    if not ns: time.sleep(2); xml, ns = nodes()
    shot('route-' + name)
    tx = texts(ns)
    errs = [t for t in tx if ERR.search(t or '')]
    off = [{'text': (n.get('text') or n.get('content-desc'))[:50], 'b': bounds(n)} for n in ns
           if (n.get('text') or n.get('content-desc')) and n.get('class') in ('android.widget.TextView', 'android.widget.Button') and (bounds(n)[2] > W + 2 or bounds(n)[0] < -2)]
    key(4, 'Back from ' + (r or '/'))
    alive = focus()
    _, bn = nodes(); back_to = [t for t in texts(bn) if t][:4]
    results.append({'route': '/' + r, 'ok': not errs and not off and alive and bool(tx), 'errors': errs, 'offscreen': off[:6], 'blank': not tx,
                    'title': tx[:4], 'backAlive': alive, 'backTo': back_to})
    if not alive:
        act('launch', 'relaunch after Back exit', lambda: adb('shell', 'monkey', '-p', PKG, '-c', 'android.intent.category.LAUNCHER', '1')); time.sleep(3)
    save()
save()
bad = [x for x in results if not x['ok']]
print(json.dumps({'routes': len(results), 'actions': len(actions), 'bad': bad}, indent=1)[:6000])
