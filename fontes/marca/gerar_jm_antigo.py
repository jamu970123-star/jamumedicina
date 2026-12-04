"""(ANTIGO, substituído por gerar.py com a J-estetoscópio; saídas em opcoes/jm_antigo)
Gera a marca JAMUMEDICINA (emblema JM, ícones e abertura) a partir do logo do autor.
Tipografia: Playfair Display (SIL OFL, em tipos/). Uso: python3 fontes/marca/gerar.py
Saídas: icon.svg, logo-completo.svg, fontes/marca/emblema.svg, fontes/marca/abertura.html (trecho do index)."""
import os, sys, math
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(D, 'opcoes', 'jm_antigo'); os.makedirs(R, exist_ok=True)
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

# ---- ícone médico: o anel externo vira um estetoscópio (olivas no alto, auscultador embaixo) e a estrela vira cruz ----
def cruzmed(cx, cy, a, b, r):
    """cruz médica: braço de meia-largura b e meio-comprimento a, cantos r"""
    return (f'<rect x="{cx-b}" y="{cy-a}" width="{2*b}" height="{2*a}" rx="{r}"/>'
            f'<rect x="{cx-a}" y="{cy-b}" width="{2*a}" height="{2*b}" rx="{r}"/>')
def emblema_med(verde=VERDE, ouro=OURO, g=1, jmcor=None, fundo=CREME):
    R0, GAPA = 198, math.radians(30)
    px = lambda t, r=R0: (256 + r * math.sin(t), 256 - r * math.cos(t))
    (xa, ya), (xb, yb_) = px(-GAPA), px(GAPA)
    sw = 13 * g
    tubo = f'M{xa:.1f} {ya:.1f} A{R0} {R0} 0 1 0 {xb:.1f} {yb_:.1f}'
    # hastes até as olivas (curvam para dentro, como um estetoscópio pendurado)
    h1 = f'M{xa:.1f} {ya:.1f} C{xa-16:.1f} {ya-34:.1f} {xa+4:.1f} {ya-62:.1f} {xa+30:.1f} {ya-70:.1f}'
    h2 = f'M{xb:.1f} {yb_:.1f} C{xb+16:.1f} {yb_-34:.1f} {xb-4:.1f} {yb_-62:.1f} {xb-30:.1f} {yb_-70:.1f}'
    # auscultador: sai do anel a 135° e desce para a direita
    (xc, yc) = px(math.radians(132))
    cx, cy = 448, 452
    t3 = f'M{xc:.1f} {yc:.1f} C{xc+30:.1f} {yc+6:.1f} {cx-30:.1f} {cy-58:.1f} {cx-6:.1f} {cy-34:.1f}'
    return (f'<g fill="none" stroke="{verde}" stroke-width="{sw}" stroke-linecap="round">'
            f'<path d="{tubo}"/><path d="{h1}"/><path d="{h2}"/><path d="{t3}"/></g>'
            f'<circle cx="{xa+34:.1f}" cy="{ya-71:.1f}" r="{11*g:.1f}" fill="{verde}"/><circle cx="{xb-34:.1f}" cy="{yb_-71:.1f}" r="{11*g:.1f}" fill="{verde}"/>'
            f'<circle cx="{cx}" cy="{cy}" r="34" fill="{fundo}" stroke="{verde}" stroke-width="{sw}"/><circle cx="{cx}" cy="{cy}" r="{14+2*g:.1f}" fill="{ouro}"/>'
            f'<path d="{ANEL_INT}" fill="none" stroke="{verde}" stroke-width="{3.5*g}" stroke-linecap="round"/>'
            f'<path d="{ECG_D}" fill="none" stroke="{ouro}" stroke-width="{5*g}" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{JM_D}" fill="{jmcor or verde}"/>'
            f'<g fill="{ouro}" stroke="{fundo}" stroke-width="{7*g:.1f}" paint-order="stroke">{cruzmed(256, 62, 30*min(g,1.25), 10.5*min(g,1.45), 3)}</g>'
            f'<g fill="{ouro}">{cruzmed(256, 62, 30*min(g,1.25), 10.5*min(g,1.45), 3)}</g>')
MED = lambda g=1, k=.84: f'<g transform="translate(256 256) scale({k}) translate(-266 -250)">' + emblema_med(g=g) + '</g>'

def svg(vb, corpo): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{corpo}</svg>\n'

# ícone (cantos arredondados) e versão sem cantos (maskable / Android)
open(os.path.join(R, 'icon.svg'), 'w').write(svg('0 0 512 512', f'<rect width="512" height="512" rx="112" fill="{CREME}"/>' + MED()))
open(os.path.join(R, 'icone-cheio.svg'), 'w').write(svg('0 0 512 512', f'<rect width="512" height="512" fill="{CREME}"/>' + MED(k=.76)))
open(os.path.join(R, 'icone-frente.svg'), 'w').write(svg('0 0 512 512', MED(k=.68)))  # Android adaptativo (108dp)
open(os.path.join(R, 'logo-mini.svg'), 'w').write(svg('0 0 512 512', f'<rect width="512" height="512" rx="112" fill="{CREME}"/>' + MED(g=1.8, k=.9)))  # cabeçalho e favicon
open(os.path.join(R, 'emblema.svg'), 'w').write(svg('0 0 512 512', emblema()))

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
open(os.path.join(R, 'abertura.html'), 'w').write(ab)
print('ok', round(wn), round(wm))
