import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
_c={}
def fonte(p):
    if p not in _c: _c[p]=TTFont(p)
    return _c[p]
def texto(path, s, x, y, size, ls=0, kern=None):
    """devolve (d, largura) para o texto com linha de base em y"""
    f=fonte(path); gs=f.getGlyphSet(); cmap=f.getBestCmap(); upm=f['head'].unitsPerEm; k=size/upm
    pen=SVGPathPen(gs); cx=0
    for i,ch in enumerate(s):
        g=cmap[ord(ch)]
        tp=TransformPen(pen,(k,0,0,-k,x+cx,y)); gs[g].draw(tp)
        cx+=gs[g].width*k+ls+(kern[i] if kern and i<len(kern) else 0)
    return pen.getCommands(), cx-ls
def largura(path,s,size,ls=0):
    return texto(path,s,0,0,size,ls)[1]
def caixa(path, s, size, ls=0):
    """(xmin, ymin, xmax, ymax) em coordenadas SVG para o texto em (0,0)"""
    from fontTools.pens.boundsPen import BoundsPen
    f=fonte(path); gs=f.getGlyphSet(); cmap=f.getBestCmap(); upm=f['head'].unitsPerEm; k=size/upm
    bp=BoundsPen(gs); cx=0
    for ch in s:
        g=cmap[ord(ch)]; gs[g].draw(TransformPen(bp,(k,0,0,-k,cx,0))); cx+=gs[g].width*k+ls
    return bp.bounds
