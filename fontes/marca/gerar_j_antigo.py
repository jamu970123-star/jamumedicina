"""(ANTIGO: saídas em opcoes/j_antigo) Marca JAMUMEDICINA — J-estetoscópio (J da Playfair Display Italic cuja bola final vira o auscultador).
Cores: fundo branco, J azul-marinho, detalhes vermelho-médico. Uso: python3 fontes/marca/gerar.py
Saídas: icon.svg, logo-mini.svg, logo-completo.svg (raiz); fontes/marca/icone-cheio.svg (maskable),
icone-frente.svg (Android adaptativo), emblema.svg, abertura.html (trecho do index.html)."""
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D); R = D = os.path.join(D, 'opcoes', 'j_antigo'); os.makedirs(D, exist_ok=True)
from glifo import texto, caixa
T = lambda n: os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tipos', n)
FJ, FN1, FN2 = T('playfair-display-latin-700-italic.woff2'), T('playfair-display-latin-600-normal.woff2'), T('playfair-display-latin-400-normal.woff2')
AZUL, VERM, BRANCO = '#12305a', '#e11d48', '#ffffff'

# J com altura 380 centrada em (256,256): bola ~(133,412), travessão y 222 (x 192–352), ponta ~(404,74)
x0, y0, x1, y1 = caixa(FJ, 'J', 100); k = 380 / (y1 - y0)
J_D, _ = texto(FJ, 'J', 256 - (x0 + x1) / 2 * k, 256 - (y0 + y1) / 2 * k, 100 * k)
def cruz(cx, cy, a, b, r=4): return f'<rect x="{cx-b}" y="{cy-a}" width="{2*b}" height="{2*a}" rx="{r}"/><rect x="{cx-a}" y="{cy-b}" width="{2*a}" height="{2*b}" rx="{r}"/>'

def emblema(azul=AZUL, verm=VERM, fundo=BRANCO, cls=False, g=1):
    c = (lambda n: f' class="{n}"') if cls else (lambda n: '')
    return (f'<path{c("ab-j")} d="{J_D}" fill="{azul}"/>'
            f'<g{c("ab-aus")}><circle cx="133" cy="412" r="44" fill="{fundo}" stroke="{verm}" stroke-width="{13*g}"/>'
            f'<circle cx="133" cy="412" r="{17*g:.1f}" fill="{azul}"/></g>'
            f'<circle{c("ab-oliva")} cx="404" cy="74" r="{16*g:.1f}" fill="{verm}"/>'
            f'<g{c("ab-cruz")} fill="{verm}">{cruz(410, 318, 32, 11.5)}</g>')
CENTRO = (252, 258)  # centro visual do conjunto
def grupo(esc, corpo, cy=256):
    return f'<g transform="translate(256 {cy}) scale({esc}) translate({-CENTRO[0]} {-CENTRO[1]})">{corpo}</g>'
SOMBRA = '<filter id="sb" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#12305a" flood-opacity=".18"/></filter>'
def svg(vb, corpo): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{corpo}</svg>\n'
W = lambda n, s, base=D: open(os.path.join(base, n), 'w').write(s)

W('icon.svg', svg('0 0 512 512', f'<defs>{SOMBRA}</defs><rect width="512" height="512" rx="112" fill="{BRANCO}"/>' + grupo(.88, f'<g filter="url(#sb)">{emblema()}</g>')), R)
W('logo-mini.svg', svg('0 0 512 512', f'<rect width="512" height="512" rx="112" fill="{BRANCO}"/>' + grupo(.98, emblema(g=1.25))), R)
W('icone-cheio.svg', svg('0 0 512 512', f'<rect width="512" height="512" fill="{BRANCO}"/>' + grupo(.74, emblema())))
W('icone-frente.svg', svg('0 0 512 512', grupo(.62, emblema())))
W('emblema.svg', svg('0 0 512 512', emblema()))

# nome: JAMU (azul, 600) + MEDICINA (vermelho, 400)
def nome(x, y, size, ls):
    d1, w1 = texto(FN1, 'JAMU', x, y, size, ls)
    d2, w2 = texto(FN2, 'MEDICINA', x + w1 + ls, y, size, ls)
    return d1, d2, w1 + ls + w2
X = 520; n1, n2, wn = nome(X, 318, 72, 5)
W('logo-completo.svg', svg('0 0 1200 630',
    f'<defs>{SOMBRA}</defs><rect width="1200" height="630" fill="{BRANCO}"/>'
    f'<g transform="translate(30 70) scale(.96)"><g filter="url(#sb)">{emblema()}</g></g>'
    f'<path d="{n1}" fill="{AZUL}"/><path d="{n2}" fill="{VERM}"/>'
    f'<path d="M{X} 362 H{X+wn:.0f}" stroke="{AZUL}" stroke-width="2" opacity=".25"/>'
    f'<text x="{X}" y="414" font-family="Inter,Helvetica,Arial,sans-serif" font-size="27" letter-spacing="1" fill="#5b6475">Medicina de bolso, com dados oficiais do Brasil</text>'), R)

# ---- abertura: a J é "escrita" por uma máscara que segue o traço central ----
TRACO = ('M196 172 C150 166 122 128 150 98 C182 66 232 88 270 102 C320 120 372 104 404 74 '
         'M398 82 C330 140 282 210 258 300 C240 368 214 430 168 440 C140 446 118 430 122 410')
TRAV = 'M186 222 H358'
m1, m2, wm = nome(0, 60, 64, 6)
ab = (f'<div id="abertura" aria-hidden="true">\n'
      f'  <span class="ab-luz"></span>\n'
      f'  <svg class="ab-emb" viewBox="40 40 432 432"><defs><mask id="abMask" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">'
      f'<path class="ab-tr" pathLength="1" d="{TRACO}" fill="none" stroke="#fff" stroke-width="92" stroke-linecap="round" stroke-linejoin="round"/>'
      f'<path class="ab-tv" pathLength="1" d="{TRAV}" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round"/></mask></defs>'
      f'<circle class="ab-onda" cx="133" cy="412" r="44"/><circle class="ab-onda ab-onda2" cx="133" cy="412" r="44"/>'
      f'<g mask="url(#abMask)">{emblema("var(--abA)", "var(--abV)", "var(--abF)", True).split("<g class=")[0]}</g>'
      + '<g class=' + '<g class='.join(emblema("var(--abA)", "var(--abV)", "var(--abF)", True).split('<g class=')[1:]).replace('<circle class="ab-oliva"', '</g><circle class="ab-oliva"', 0) +
      f'</svg>\n'
      f'  <svg class="ab-nome" viewBox="-4 0 {wm+8:.0f} 80"><path class="ab-n1" d="{m1}"/><path class="ab-n2" d="{m2}"/></svg>\n'
      f'  <svg class="ab-ecg" viewBox="0 0 300 44"><path pathLength="1" d="M0 26 H104 l7 -9 l7 9 h10 l7 -24 l9 40 l8 -30 l6 14 h12 l8 -10 l8 10 H300"/></svg>\n'
      f'  <p class="ab-lema">Medicina de bolso</p>\n</div>\n')
W('abertura.html', ab)
print('ok', round(wn), round(wm))
