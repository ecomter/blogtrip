"""Run with fonttools and brotli. Pass Adobe's SourceHanSansCN-VF.ttf
from source-han-sans/release/Variable/TTF/Subset (SIL OFL 1.1).
"""
import re
import sys
from pathlib import Path
from fontTools import subset

root = Path(__file__).resolve().parents[1]
theme = root / 'wordpress/ecomter-material'
files = [p for p in theme.iterdir() if p.suffix in {'.php','.js','.css'} and '.min.' not in p.name]
files.extend((root / 'assets/js').glob('*.js'))
chars = set(re.findall(r'[\u3000-\u303f\u4e00-\u9fff\uff01-\uff65]', ''.join(p.read_text(encoding='utf8') for p in files)))
options = subset.Options()
font = subset.load_font(sys.argv[1], options)
builder = subset.Subsetter(options)
builder.populate(text=''.join(sorted(chars)))
builder.subset(font)
for record in font['name'].names:
    if record.nameID in (1,3,4,6,16,25):
        record.string = ('BlogtripUI' if record.nameID in (6,25) else 'Blogtrip UI').encode(record.getEncoding())
font.flavor = 'woff2'
font.save(root / 'assets/fonts/reading/blogtrip-ui.woff2')
