"""Build native vector resources from the same 24-unit paths as the web app."""
from pathlib import Path
from xml.etree import ElementTree as xml
import json
import re
import sys

src = Path('../src/domain')
out = Path(sys.argv[1])
icons = out / 'res/drawable'
icons.mkdir(exist_ok=True)
topics = json.loads((src / 'libraryTopics.json').read_text())
android = 'http://schemas.android.com/apk/res/android'
xml.register_namespace('android', android)


def attrs(**values):
    return {'{' + android + '}' + key: value for key, value in values.items()}


for n, topic in enumerate(topics.values()):
    if not re.fullmatch(r'#[0-9a-f]{6}', topic['dark']):
        raise ValueError('Invalid topic color')
    icon = 'topic_' + str(n)
    vector = xml.Element('vector', attrs(width='24dp', height='24dp',
                                         viewportWidth='24', viewportHeight='24'))
    xml.SubElement(vector, 'path', attrs(pathData=topic.pop('path'), strokeWidth='1.8',
                                          strokeColor=topic['dark'], strokeLineCap='round',
                                          strokeLineJoin='round', fillColor='#00000000'))
    xml.ElementTree(vector).write(icons / (icon + '.xml'), encoding='utf-8')
    topic['icon'] = icon
(out / 'assets/topics.json').write_text(json.dumps(topics))

# Android uses the exact paths from the web brand. The launcher is inset to keep
# the bottom corners within the safe circle on round and squircle launchers.
mark = xml.parse('../public/brand/logo-secondary.svg').getroot()
assert mark.get('viewBox') == '0 0 1254 1254'
paths = mark.findall('{http://www.w3.org/2000/svg}path')
assert len(paths) == 3
for name, size, scale in [('agora_mark', '32dp', '1'), ('agora', '108dp', '.51')]:
    vector = xml.Element('vector', attrs(width=size, height=size,
                                         viewportWidth='1254', viewportHeight='1254'))
    group = xml.SubElement(vector, 'group', attrs(pivotX='627', pivotY='627',
                                                  scaleX=scale, scaleY=scale))
    for item in paths:
        xml.SubElement(group, 'path', attrs(pathData=item.attrib['d'], fillColor=item.attrib['fill']))
    xml.ElementTree(vector).write(icons / (name + '.xml'), encoding='utf-8')
