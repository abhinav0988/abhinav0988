"""Local-only UI audit. Requires a synthetic signed-in emulator account."""
from pathlib import Path
import subprocess,time,json,re,xml.etree.ElementTree as E
root=Path(__file__).resolve().parents[3];out=root/'docs/qa/evidence/complete-audit/android';out.mkdir(parents=True,exist_ok=True)
actions=[];checks=[]
def adb(*args):return subprocess.check_output(['adb',*args]).decode(errors='replace')
def save(): (out/'results.json').write_text(json.dumps({'actions':actions,'checks':checks},indent=2))
def action(kind,label,fn):
 fn();actions.append({'kind':kind,'label':label});save()
def nodes():
 adb('shell','uiautomator','dump','/sdcard/complete-audit.xml');return list(E.fromstring(adb('shell','cat','/sdcard/complete-audit.xml')).iter('node'))
def texts():return [n.get('text') for n in nodes() if n.get('text')]
def tap(label):
 ns=nodes();matches=[n for n in ns if n.get('content-desc','').casefold()==label.casefold() or n.get('text','').casefold()==label.casefold()];assert matches,('missing',label)
 n=next((x for x in matches if x.get('clickable')=='true'),matches[0]);x1,y1,x2,y2=map(int,re.findall(r'\d+',n.get('bounds')))
 action('tap',label,lambda:adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2)));time.sleep(.6)
def fill(label,value):
 matches=[n for n in nodes() if n.get('class')=='android.widget.EditText' and (n.get('content-desc','').casefold()==label.casefold() or n.get('text','').casefold()==label.casefold())];assert matches,('field missing',label)
 x1,y1,x2,y2=map(int,re.findall(r'\d+',matches[0].get('bounds')))
 def do():
  adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2));adb('shell','input','keyevent','123');adb('shell','input','keyevent','--longpress','67');adb('shell','input','text',value.replace(' ','%s'));adb('shell','input','keyevent','4')
 action('fill',label,do);time.sleep(.3)
def key(k,label):action('key',label,lambda:adb('shell','input','keyevent',str(k)));time.sleep(.5)
def route(r):action('deeplink',r or '/',lambda:adb('shell','am','start','-a','android.intent.action.VIEW','-d','progressstack:///'+r,'com.progressstack.app'));time.sleep(1.5)
def shot(name):
 with (out/(name+'.png')).open('wb') as f:subprocess.run(['adb','exec-out','screencap','-p'],stdout=f,check=True)
 ns=nodes();(out/(name+'.xml')).write_text(E.tostring(E.Element('empty'),encoding='unicode') if not ns else adb('shell','cat','/sdcard/complete-audit.xml'))
def check(name,test):checks.append({'name':name,'passed':bool(test)});save();assert test,name
try:
 route('more')
 for i in range(8):
  if 'Sign out' in texts():break
  action('swipe','More scroll',lambda:adb('shell','input','swipe','530','2000','530','450','350'))
 tap('Sign out');shot('logout-confirm');tap('Sign out');time.sleep(1);shot('after-logout');check('logout shows onboarding','Sign in' in texts())
 key(4,'Back after logout');check('Back cannot reveal dashboard',not any('Good morning' in x or 'Good Afternoon' in x for x in texts()))
 route('login');tap('Sign in');shot('login-required');check('required validation displayed','Invalid email' in texts())
 fill('Email','wrong-audit@example.test');fill('Password','WrongPass1!');tap('Show password');tap('Hide password');tap('Sign in');time.sleep(1);shot('invalid-login');check('invalid login error',any('invalid' in t.lower() for t in texts()))
 tap('Forgot password?');shot('forgot-password');key(4,'Back from forgot password');tap('Create an account');shot('signup');tap('Create account');shot('signup-required')
 email='native-full-'+str(int(time.time()))+'@example.test';password='Secret1!'
 (out/'account-reference.txt').write_text('Synthetic account only; credentials retained under /tmp, not evidence.\n')
 Path('/tmp/progressstack-complete-native-account.json').write_text(json.dumps({'email':email,'password':password}));Path('/tmp/progressstack-complete-native-account.json').chmod(0o600)
 fill('Full name','Complete Audit');fill('Email',email);fill('Password',password);tap('Create account');time.sleep(2);shot('signup-success');check('signup opens dashboard',any('Complete' in t for t in texts()))
 action('restart','force stop',lambda:adb('shell','am','force-stop','com.progressstack.app'));action('launch','launcher',lambda:adb('shell','monkey','-p','com.progressstack.app','-c','android.intent.category.LAUNCHER','1'));time.sleep(3)
 for attempt in range(10):
  if any('Complete' in t for t in texts()):break
  time.sleep(1)
 shot('session-restored');check('restart restores account',any('Complete' in t for t in texts()))
 for r,title in [('r/companies','Companies'),('r/applications','Applications'),('r/interviews','Interviews'),('r/tasks','Tasks'),('r/targets','Targets'),('r/notes','Notes'),('r/resources','Resources'),('dev','Dev'),('self-care','Self-Care')]:
  route(r);shot(r.replace('/','-'));check(r+' renders',not ('Page not found' in texts()));key(4,'Back from '+r);shot('back-'+r.replace('/','-'))
 route('r/companies/edit');shot('company-form');key(4,'Cancel company form');shot('company-cancel')
except Exception as e:
 checks.append({'name':'execution','passed':False,'error':str(e)});save();shot('failure');raise
finally:save()
