"""Gera a marca JAMUMEDICINA (emblema JM, ícones e abertura) a partir do logo do autor.
Tipografia: Playfair Display (SIL OFL, em tipos/). Uso: python3 fontes/marca/gerar.py
Saídas: icon.svg, logo-completo.svg, fontes/marca/emblema.svg, fontes/marca/abertura.html (trecho do index)."""
import os, sys, math
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(D, '..', '..')
sys.path.insert(0, D); from glifo import texto, caixa
T = lambda n: os.path.join(D, 'tipos', n)
JMF, NOMEF, NOMEF2 = T('playfair-display-latin-700-italic.woff2'), T('playfair-display-latin-600-normal.woff2'), T('playfair-display-latin-400-normal.woff2')
VERDE, OURO, CREME = '#4e7457', '#d9a531', '#f8f6f1'

# ---- emblema (viewBox 512, centro 256) ----
def jm(cx=258, cy=256, alt=196, larg=262):
    x0, y0, x1, y1 = caixa(JMF, 'JM', 100)
    k = min(alt / (y1 - y0), larg / (x1 - x0)); size = 100 * k
    w = (x1 - x0) * k
    d, _ = texto(JMF, 'JM', cx - w / 2 - x0 * k, cy - (y0 + y1) / 2 * k, size)
    return d
def estrela(cx, cy, r, q=.2):
    a, b = r, r * q
    return (f'M{cx} {cy-a} Q{cx+b} {cy-b} {cx+a} {cy} Q{cx+b} {cy+b} {cx} {cy+a} '
            f'Q{cx-b} {cy+b} {cx-a} {cy} Q{cx-b} {cy-b} {cx} {cy-a}Z')
RI = 176  # anel interno
GAP = 44  # meia largura da abertura do anel interno (onde passa o ECG)
yb = 256 + math.sqrt(RI**2 - GAP**2)
ANEL_INT = f'M{256-GAP} {yb:.1f} A{RI} {RI} 0 1 1 {256+GAP} {yb:.1f}'
ECG = [(256-GAP-14, yb), (238, yb), (245, yb-12), (252, yb+16), (261, yb-40), (270, yb+24), (277, yb), (256+GAP+14, yb)]
ECG_D = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in ECG)
JM_D = jm()

def emblema(verde=VERDE, ouro=OURO, cls=False, g=1):
    c = (lambda n: f' class="{n}"') if cls else (lambda n: '')
    pl = ' pathLength="1"' if cls else ''
    return (f'<circle{c("ab-a1")}{pl} transform="rotate(-90 256 256)" cx="256" cy="256" r="198" fill="none" stroke="{verde}" stroke-width="{13*g}"/>'
            f'<path{c("ab-a2")}{pl} d="{ANEL_INT}" fill="none" stroke="{verde}" stroke-width="{3.5*g}" stroke-linecap="round"/>'
            f'<path{c("ab-ecg")}{pl} d="{ECG_D}" fill="none" stroke="{ouro}" stroke-width="{5*g}" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path{c("ab-jm")} d="{JM_D}" fill="{verde}"/>'
            f'<path{c("ab-est")} d="{estrela(256, 58, 30*min(g,1.4))}" fill="{ouro}"/>')

def svg(vb, corpo): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{corpo}</svg>\n'

# ícone (cantos arredondados) e versão sem cantos (maskable / Android)
open(os.path.join(R, 'icon.svg'), 'w').write(svg('0 0 512 512', f'<rect width="512" height="512" rx="112" fill="{CREME}"/>' + emblema()))
open(os.path.join(D, 'icone-cheio.svg'), 'w').write(svg('0 0 512 512', f'<rect width="512" height="512" fill="{CREME}"/><g transform="translate(256 256) scale(.86) translate(-256 -256)">' + emblema() + '</g>'))
open(os.path.join(D, 'icone-frente.svg'), 'w').write(svg('0 0 512 512', '<g transform="translate(256 262) scale(.68) translate(-256 -256)">' + emblema() + '</g>'))  # Android adaptativo (108dp)
open(os.path.join(R, 'logo-mini.svg'), 'w').write(svg('0 0 512 512', f'<rect width="512" height="512" rx="112" fill="{CREME}"/><g transform="translate(256 262) scale(1.06) translate(-256 -256)">' + emblema(g=1.9) + '</g>'))  # cabeçalho e favicon
open(os.path.join(D, 'emblema.svg'), 'w').write(svg('0 0 512 512', emblema()))

# ---- nome: JAMU (600) + MEDICINA (400), com pulso dourado e cruz ----
def nome(x, y, size, ls, cor=VERDE):
    d1, w1 = texto(NOMEF, 'JAMU', x, y, size, ls)
    d2, w2 = texto(NOMEF2, 'MEDICINA', x + w1 + ls, y, size, ls)
    return d1, d2, w1 + ls + w2

# logo completo 1200x630
X = 500
n1, n2, wn = nome(X, 300, 76, 6)
pul = f'M{X} 362 H{X+wn*0.58:.0f} l10 -16 l12 34 l14 -58 l12 46 l9 -6 H{X+wn-24:.0f}'
cruz = f'<path d="{estrela(X+wn-4, 362, 15, .32)}" fill="{OURO}"/>'
lc = (f'<rect width="1200" height="630" fill="{CREME}"/><g transform="translate(36 112) scale(.8)">{emblema()}</g>'
      f'<path d="{n1}" fill="{VERDE}"/><path d="{n2}" fill="{VERDE}"/>'
      f'<path d="{pul}" fill="none" stroke="{OURO}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>{cruz}'
      f'<text x="{X+2}" y="430" font-family="Inter,Helvetica,Arial,sans-serif" font-size="27" letter-spacing="1" fill="#6b6457">Medicina de bolso, com dados oficiais do Brasil</text>')
open(os.path.join(R, 'logo-completo.svg'), 'w').write(svg('0 0 1200 630', lc))

# ---- trecho da abertura (index.html) ----
m1, m2, wm = nome(0, 60, 64, 6)
ab = (f'<div id="abertura" aria-hidden="true">\n'
      f'  <svg class="ab-emb" viewBox="0 0 512 512">{emblema("var(--abV)", "var(--abO)", True)}</svg>\n'
      f'  <svg class="ab-nome" viewBox="-4 0 {wm+8:.0f} 80"><path class="ab-n1" d="{m1}"/><path class="ab-n2" d="{m2}"/></svg>\n'
      f'  <p class="ab-lema">Medicina de bolso</p>\n</div>\n')
open(os.path.join(D, 'abertura.html'), 'w').write(ab)
print('ok', round(wn), round(wm))
