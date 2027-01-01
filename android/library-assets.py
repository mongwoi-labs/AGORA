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
