"""Check architecture, executable attributes, symlinks and payload across the two private macOS archives."""
import stat,hashlib,zipfile,plistlib,struct,pathlib,sys
from pathlib import Path
def digest(b):return hashlib.sha256(b).digest()
app=Path('out/AGORA-win32-x64/resources/app.asar').read_bytes()
for tag,cpu in [('Apple-Silicon',0x0100000c),('Intel',0x01000007)]:
 with zipfile.ZipFile('out/AGORA-2.6.0-Mac-'+tag+'.zip') as z:
  assert z.testzip() is None
  base='AGORA.app/Contents/'
  assert z.read(base+'Resources/app.asar')==app
  entries=z.namelist()
  link=base+'Frameworks/Electron Framework.framework/Versions/Current'
  assert stat.S_ISLNK(z.getinfo(link).external_attr>>16)
  assert z.read(link)==b'A'
  plist=plistlib.loads(z.read(base+'Info.plist'))
  assert plist['CFBundleIdentifier']=='me.mongwoilabs.agora'
  assert plist['CFBundleExecutable']=='AGORA'
  assert plist['CFBundleShortVersionString']=='2.6.0'
  icon=plist['CFBundleIconFile']
  if not icon.endswith('.icns'): icon+='.icns'
  assert z.read(base+'Resources/'+icon)==Path('artwork/agora.icns').read_bytes()
  assert plist['ElectronAsarIntegrity']['Resources/app.asar']['hash']==hashlib.sha256(app[16:16+struct.unpack_from('<I',app,12)[0]]).hexdigest()
  cr=plistlib.loads(z.read(base+'_CodeSignature/CodeResources'))
  assert cr['files2']['Resources/app.asar']['hash2']==digest(app)
  total=0
  for entry in entries:
   mode=z.getinfo(entry).external_attr>>16
   if not stat.S_ISREG(mode) or not mode&0o111: continue
   executable=z.read(entry)
   if executable[:4]!=b'\xcf\xfa\xed\xfe':continue
   assert struct.unpack_from('<I',executable,4)[0]==cpu
   total+=1
  assert total>=6
  print(tag,'bundle ID, archive integrity, links, payload and',total,'native executables verified')
exe=Path('out/AGORA-win32-x64/AGORA.exe').read_bytes()
off=struct.unpack_from('<I',exe,0x3C)[0]
assert exe[off:off+6]==b'PE\0\0\x64\x86'
print('Windows x64 executable and AGORA payload',digest(app).hex())
