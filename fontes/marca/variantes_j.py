"""4 propostas de ícone só com a letra J (Playfair Display Italic). Saída: fontes/marca/opcoes/j1..j4.svg
Referências com a J de altura 380 centrada em (256,256): bola terminal ~(133,412) r~33,
travessão de x 192 a 352 em y 222, ponta superior ~(404,74)."""
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
from glifo import texto, caixa
F = os.path.join(D, 'tipos', 'playfair-display-latin-700-italic.woff2')
x0, y0, x1, y1 = caixa(F, 'J', 100); k = 380 / (y1 - y0)
J, _ = texto(F, 'J', 256 - (x0 + x1) / 2 * k, 256 - (y0 + y1) / 2 * k, 100 * k)
O = os.path.join(D, 'opcoes'); os.makedirs(O, exist_ok=True)
def cruz(cx, cy, a, b, r=4): return f'<rect x="{cx-b}" y="{cy-a}" width="{2*b}" height="{2*a}" rx="{r}"/><rect x="{cx-a}" y="{cy-b}" width="{2*a}" height="{2*b}" rx="{r}"/>'
def esc(s, c, dx=0, dy=0): return f'<g transform="translate({256+dx} {256+dy}) scale({s}) translate(-256 -256)">{c}</g>'
def grad(i, a, b, x2=1, y2=1): return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
SOMBRA = '<filter id="sb" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity=".25"/></filter>'
BRILHO = '<radialGradient id="br" cx=".3" cy=".2" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>'
FUNDO = lambda f: f'<rect width="512" height="512" rx="112" fill="{f}"/><rect width="512" height="512" rx="112" fill="url(#br)"/>'
SVG = lambda c: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{c}</svg>\n'

# 1 — J-estetoscópio: a bola da J vira o auscultador; fundo verde-água; olivas na ponta superior
est = (f'<circle cx="133" cy="412" r="44" fill="#0f5f63" stroke="#f5c451" stroke-width="13"/><circle cx="133" cy="412" r="17" fill="#fff"/>'
       f'<circle cx="404" cy="74" r="16" fill="#f5c451"/>')
j1 = (f'<defs>{grad("g1", "#19b3a5", "#0b5560")}{SOMBRA}{BRILHO}</defs>{FUNDO("url(#g1)")}'
      + esc(.86, f'<g filter="url(#sb)"><path d="{J}" fill="#fff"/>{est}</g>', -6, 6)
      + f'<g fill="#f5c451">{cruz(400, 330, 30, 11)}</g>')
# 2 — J-cruz: o travessão da J vira uma cruz médica vermelha; fundo branco, J azul-marinho
j2 = (f'<defs>{SOMBRA}{BRILHO}</defs><rect width="512" height="512" rx="112" fill="#fff"/>'
      + esc(.9, f'<path d="{J}" fill="#12305a"/><g fill="#e11d48" stroke="#fff" stroke-width="10" paint-order="stroke" filter="url(#sb)">{cruz(272, 222, 70, 22, 6)}</g>', 0, 8))
# 3 — J-pulso: o travessão vira um traçado de ECG dourado; fundo azul-noite
ecg = 'M70 222 H214 l14 -28 l18 64 l22 -120 l20 100 l12 -16 H452'
j3 = (f'<defs>{grad("g3", "#1e2a78", "#0b1238")}{SOMBRA}{BRILHO}<filter id="gl"><feGaussianBlur stdDeviation="6"/></filter></defs>{FUNDO("url(#g3)")}'
      + esc(.88, f'<path d="{J}" fill="#fff" filter="url(#sb)"/>'
        f'<path d="{ecg}" fill="none" stroke="#fbbf24" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" opacity=".45" filter="url(#gl)"/>'
        f'<path d="{ecg}" fill="none" stroke="#fbbf24" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>', 0, 10))
# 4 — Selo dourado: J dourada num anel fino, cruz no alto do anel, fundo verde-esmeralda
OURO = '<linearGradient id="au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".5" stop-color="#d4a12a"/><stop offset="1" stop-color="#f6d77a"/></linearGradient>'
j4 = (f'<defs>{grad("g4", "#1d6b47", "#0c3324")}{OURO}{SOMBRA}{BRILHO}</defs>{FUNDO("url(#g4)")}'
      f'<circle cx="256" cy="256" r="196" fill="none" stroke="url(#au)" stroke-width="6"/>'
      f'<circle cx="256" cy="256" r="181" fill="none" stroke="url(#au)" stroke-width="2" opacity=".7"/>'
      f'<g fill="url(#au)" stroke="#155a3c" stroke-width="12" paint-order="stroke">{cruz(256, 60, 30, 11, 4)}</g>'
      + esc(.74, f'<path d="{J}" fill="url(#au)" filter="url(#sb)"/>', 4, 8))
for n, c in enumerate([j1, j2, j3, j4], 1): open(os.path.join(O, f'j{n}.svg'), 'w').write(SVG(c))
print('ok')
