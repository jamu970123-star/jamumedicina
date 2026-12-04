"""4 propostas de ícone com a vara de Esculápio. Saída: fontes/marca/opcoes/a1..a4.svg"""
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
from asclepio import desenho
O = os.path.join(D, 'opcoes'); os.makedirs(O, exist_ok=True)
def grad(i, a, b, x2=1, y2=1): return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
BR = '<radialGradient id="br" cx=".28" cy=".18" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient>'
OURO = '<linearGradient id="au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".5" stop-color="#d4a12a"/><stop offset="1" stop-color="#f7d57a"/></linearGradient>'
SB = '<filter id="sb" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity=".28"/></filter>'
GL = '<filter id="gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
def esc(s, c, dy=0): return f'<g transform="translate(256 {256+dy}) scale({s}) translate(-256 -268)">{c}</g>'
FUNDO = lambda f: f'<rect width="512" height="512" rx="112" fill="{f}"/><rect width="512" height="512" rx="112" fill="url(#br)"/>'
SVG = lambda c: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{c}</svg>\n'

# 1 — Esmeralda: serpente branca, bastão dourado, anel dourado fino
a1 = (f'<defs>{grad("g1", "#14a37f", "#075e54")}{OURO}{BR}{SB}</defs>{FUNDO("url(#g1)")}'
      f'<circle cx="256" cy="256" r="206" fill="none" stroke="url(#au)" stroke-width="5" opacity=".9"/>'
      + esc(.9, f'<g filter="url(#sb)">{desenho(w=1.22, cor="#ffffff", fundo="#0b7a66", bastao="url(#au)", tras_cor="#d7efe8")}</g>'))
# 2 — Cruz vermelha: fundo branco, cruz vermelha arredondada, vara branca por cima
cruz = '<path d="M196 70 h120 a18 18 0 0 1 18 18 v108 h108 a18 18 0 0 1 18 18 v120 a18 18 0 0 1 -18 18 h-108 v108 a18 18 0 0 1 -18 18 h-120 a18 18 0 0 1 -18 -18 v-108 h-108 a18 18 0 0 1 -18 -18 v-120 a18 18 0 0 1 18 -18 h108 v-108 a18 18 0 0 1 18 -18z"/>'
a2 = (f'<defs>{grad("g2", "#f43f5e", "#be123c")}{SB}</defs><rect width="512" height="512" rx="112" fill="#fff"/>'
      f'<g fill="url(#g2)" filter="url(#sb)">{cruz}</g>'
      + esc(.8, desenho(w=1.22, cor="#ffffff", fundo="#d61f45", tras_cor="#fbd5dc", lingua="#ffffff"), 2))
# 3 — Neon: azul-noite, vara ciano brilhante, linha de ECG
a3 = (f'<defs>{grad("g3", "#102a5c", "#050d24")}{BR}{GL}</defs>{FUNDO("url(#g3)")}'
      f'<path d="M40 420 H150 l12 -22 l14 44 l18 -70 l16 58 l10 -10 H472" fill="none" stroke="#ff4d6d" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".9" filter="url(#gl)"/>'
      + esc(.8, f'<g filter="url(#gl)">{desenho(w=1.22, cor="#5ee7ff", fundo="#0a1a3d", bastao="#ffffff", tras_cor="#2aa9cf", lingua="#ff4d6d")}</g>', -14))
# 4 — Selo de ouro: azul-marinho profundo, vara dourada, duplo anel e estrelinha
a4 = (f'<defs>{grad("g4", "#17305e", "#0b1733")}{OURO}{BR}{SB}</defs>{FUNDO("url(#g4)")}'
      f'<circle cx="256" cy="256" r="200" fill="none" stroke="url(#au)" stroke-width="9"/>'
      f'<circle cx="256" cy="256" r="184" fill="none" stroke="url(#au)" stroke-width="2.5" opacity=".75"/>'
      + esc(.74, f'<g filter="url(#sb)">{desenho(w=1.22, cor="url(#au)", fundo="#11264c", bastao="#f4f1e8", tras_cor="#b88a24", lingua="#f43f5e", olho="#11264c")}</g>'))
for n, c in enumerate([a1, a2, a3, a4], 1): open(os.path.join(O, f'a{n}.svg'), 'w').write(SVG(c))
print('ok')
