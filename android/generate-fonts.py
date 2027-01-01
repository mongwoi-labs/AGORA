from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from pathlib import Path
src=Path(__file__).resolve().parents[1] / 'public/fonts'
out=Path(__file__).resolve().parent / 'fonts'
out.mkdir(exist_ok=True)
for name,source,w in [('Heading','dm-serif-display-latin-400-normal',None),('Body','manrope-latin-wght-normal',510),('Strong','manrope-latin-wght-normal',750)]:
 f=TTFont(src/(source+'.woff2'),recalcTimestamp=False)
 if w: instantiateVariableFont(f,{'wght':w},inplace=True)
 f.flavor=None
 f.save(out/(name+'.ttf'))
 print(name,(out/(name+'.ttf')).stat().st_size)
