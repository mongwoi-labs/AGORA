"""Release smoke test on a disposable emulator. No provider credentials or live submissions."""
import re
import os
import subprocess
import time
from pathlib import Path
from xml.etree import ElementTree

assert os.environ.get('GITHUB_ACTIONS') == 'true'
assert subprocess.check_output(['adb', 'shell', 'getprop', 'ro.kernel.qemu']).strip() == b'1'
out = Path('android/out/screenshots')
out.mkdir(exist_ok=True, parents=True)
app = 'me.mongwoilabs.agora'

def adb(*args):
    return subprocess.check_output(['adb', *args], timeout=45)

def screen(label):
    (out / (label + '.png')).write_bytes(adb('exec-out', 'screencap', '-p'))

def elements():
    # Use a fresh device-side snapshot. A live WebView can interrupt /dev/tty output.
    filename = '/data/local/tmp/agora-ui.xml'
    for _ in range(5):
        adb('shell','rm','-f',filename)
        state = adb('shell','uiautomator','dump','--compressed',filename)
        try:
            dump = adb('exec-out','cat',filename)
            root = ElementTree.fromstring(dump)
            if root.tag=='hierarchy' and len(root):
                return list(root.iter('node'))
        except (subprocess.CalledProcessError,ElementTree.ParseError):
            print('Retrying UI snapshot', state.decode(errors='replace')[:120], flush=True)
            time.sleep(1)
    screen('missing-snapshot')
    raise AssertionError('Missing screen contents')

def find(label, retries=5):
    for _ in range(retries):
        nodes = elements()
        # The emulator can boot slowly enough to present a launcher-only ANR dialog.
        # Choose Wait only for that exact system prompt. Never suppress an AGORA failure.
        if any(n.get('package')=='android' and n.get('text','').replace('’',"'")=="Pixel Launcher isn't responding" for n in nodes):
            wait = next((n for n in nodes if n.get('package')=='android' and n.get('text')=='Wait'),None)
            if wait is not None:
                tap(wait)
                continue
        for n in nodes:
            if any(' '.join(n.get(a,'').casefold().split())==' '.join(label.casefold().split()) for a in ('text','content-desc')):
                return n
        time.sleep(.7)
    screen('unexpected')
    print(adb('logcat','-d','-t','80','AndroidRuntime:E','*:S').decode(errors='replace')[-1800:])
    print([n.get('text','')[:30] for n in nodes if n.get('package')==app][:36])
    raise AssertionError('Missing '+label)

def tap(node):
    x,y,a,b = map(int,re.findall(r'\d+',node.get('bounds')))
    adb('shell','input','tap',str((x+a)//2),str((y+b)//2))
    time.sleep(.55)

def click(label):
    tap(find(label))

def install(version):
    print(adb('install','-r','downloads/AGORA-'+version+'-Android.apk').decode())
    adb('shell','am','start','-W','-n',app+'/.MainActivity')
    time.sleep(1)
    find('Team dashboard')

install('2.6.0')
tap(next(n for n in elements() if n.get('class')=='android.widget.EditText'))
adb('shell','input','text','DraftBeforeUpdate')
time.sleep(1.5)
find('DraftBeforeUpdate')
install('2.7.0')
find('DraftBeforeUpdate')
find('Prompt library')
screen('dashboard')
click('API chat')
find('Connection', 9)
adb('shell','input','keyevent','4')
find('DraftBeforeUpdate')
print('Opened local API chat, returned to intact project')
click('Team map')
find('Choose an agent')
screen('team-map')
click('02   Builder  ·  Ready')
find('Switch agent  ·  Builder')
click('Grid')
find('DraftBeforeUpdate')
print('Team map focused Builder and returned to the saved brief')
print('Signed 2.6 to 2.7 update retained the project brief')
click('Prompt library')
find('Get the free PDF   ↗')
screen('library')
if not any(n.get('text')=='View full example' for n in elements()):
    adb('shell','input','swipe','550','1840','550','1160','400')
click('View full example')
find('Example')
screen('example')
adb('shell','input','keyevent','4')
click('Close')
click('Open team')
find('Open up to 12 tabs')
screen('team')
click('Open panels')
time.sleep(3)
nodes=elements()
if any(n.get('text')=='Separate sessions unavailable' for n in nodes):
    click('OK')
    find('External browser mode')
    print('External browser fallback verified on a single-profile WebView')
else:
    click('Open')
    find('Grid')
    for n in [4,5]:
        click('+ Panel')
        click('Claude')
        click('Open panel')
        find(str(n)+' / 12 tabs')
    print('Five AI tabs created with no credentials')
    for mode in ['Pair','Focus','Grid']:
        click(mode)
        find('5 / 12 tabs')
        screen(mode.lower())
screen('sessions')
# A second visit to the chat must leave any existing provider profiles intact.
click('‹ Board')
find('DraftBeforeUpdate')
click('API chat')
find('Connection',9)
adb('shell','input','keyevent','4')
click('Sessions')
if not any(n.get('text')=='Separate sessions unavailable' for n in nodes):
    find('5 / 12 tabs')
else:
    find('External browser mode')
print('Reopening local chat preserved the session layout')
print('Android library, worked example, team picker and session controls passed')
