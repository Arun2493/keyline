# Prints the outline of a letter from our headline typeface as an SVG path. Units: 1000 per em, y down, baseline at 0.
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cmap = f.getBestCmap(); up = f['head'].unitsPerEm
for ch in sys.argv[2]:
    p = SVGPathPen(gs, ntos=lambda v: str(round(v, 1)))
    gs[cmap[ord(ch)]].draw(TransformPen(p, (1000/up, 0, 0, -1000/up, 0, 0)))
    from fontTools.pens.boundsPen import BoundsPen
    b = BoundsPen(gs); gs[cmap[ord(ch)]].draw(b)
    print(ch, gs[cmap[ord(ch)]].width*1000/up, [round(x*1000/up) for x in b.bounds]); print(p.getCommands())
