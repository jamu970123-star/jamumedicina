"""6 propostas formais com a vara de Esculápio (azul, branco e vermelho). Saída: opcoes/f1..f6.svg"""
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
from esculapio_formal import desenho
O = os.path.join(D, 'opcoes'); os.makedirs(O, exist_ok=True)
AZ, AZ2, AZC, VM, BR = '#0b2a5b', '#123f8c', '#1f5fbf', '#d62839', '#ffffff'
def grad(i, a, b): return f'<linearGradient id="{i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
LUZ = '<radialGradient id="lz" cx=".3" cy=".15" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>'
SB = '<filter id="sb" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#0b2a5b" flood-opacity=".25"/></filter>'
def esc(s, c, dy=0): return f'<g transform="translate(256 {256+dy}) scale({s}) translate(-262 -268)">{c}</g>'
QUAD = lambda f: f'<rect width="512" height="512" rx="112" fill="{f}"/>'
SVG = lambda c: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{c}</svg>\n'
def cruz(cx, cy, a, b, r): return f'<path d="M{cx-b} {cy-a+r} q0 -{r} {r} -{r} h{2*b-2*r} q{r} 0 {r} {r} v{a-b-r} h{a-b-r} q{r} 0 {r} {r} v{2*b-2*r} q0 {r} -{r} {r} h-{a-b-r} v{a-b-r} q0 {r} -{r} {r} h-{2*b-2*r} q-{r} 0 -{r} -{r} v-{a-b-r} h-{a-b-r} q-{r} 0 -{r} -{r} v-{2*b-2*r} q0 -{r} {r} -{r} h{a-b-r}z"/>'
ops = {
 # 1 Azul real: degradê azul, símbolo branco, anel fino branco
 'f1': (f'<defs>{grad("g", AZC, AZ)}{LUZ}</defs>{QUAD("url(#g)")}{QUAD("url(#lz)")}'
        f'<circle cx="256" cy="256" r="204" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/>'
        + esc(.88, desenho(k=1.25, fundo='#174a9e', tras='#b9cbe8', uid='1'))),
 # 2 Clínico branco: fundo branco, símbolo azul-marinho, duplo anel azul e cruzinha vermelha
 'f2': (f'<defs>{SB}</defs>{QUAD(BR)}<circle cx="256" cy="256" r="206" fill="none" stroke="{AZ}" stroke-width="8"/>'
        f'<circle cx="256" cy="256" r="192" fill="none" stroke="{AZ}" stroke-width="2"/>'
        f'<g fill="{VM}">{cruz(256, 50, 16, 6, 2)}</g>'
        + esc(.84, desenho(cor=AZ, tras='#8aa2c8', bastao=AZ, fundo=BR, k=1.25, olho=BR, uid='2'))),
 # 3 Escudo: azul-marinho, escudo com contorno branco, símbolo branco
 'f3': (f'<defs>{grad("g", AZ2, "#081d42")}{LUZ}</defs>{QUAD("url(#g)")}{QUAD("url(#lz)")}'
        f'<path d="M256 46 L424 104 V248 C424 352 352 428 256 468 C160 428 88 352 88 248 V104 Z" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>'
        f'<path d="M256 66 L406 118 V248 C406 340 342 408 256 446 C170 408 106 340 106 248 V118 Z" fill="none" stroke="{VM}" stroke-width="3" stroke-linejoin="round"/>'
        + esc(.7, desenho(k=1.35, fundo='#0f3270', tras='#b9cbe8', uid='3'), 4)),
 # 4 Medalha: fundo branco, círculo azul-marinho com aro vermelho, símbolo branco
 'f4': (f'<defs>{grad("g", AZ2, AZ)}{SB}</defs>{QUAD(BR)}'
        f'<circle cx="256" cy="256" r="198" fill="url(#g)" stroke="{VM}" stroke-width="10" filter="url(#sb)"/>'
        f'<circle cx="256" cy="256" r="178" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>'
        + esc(.78, desenho(k=1.3, fundo='#0f3270', tras='#b9cbe8', uid='4'))),
 # 5 Cruz azul: fundo branco, cruz médica azul arredondada, símbolo branco
 'f5': (f'<defs>{grad("g", AZC, AZ)}{SB}</defs>{QUAD(BR)}'
        f'<g fill="url(#g)" filter="url(#sb)">{cruz(256, 256, 196, 66, 18)}</g>'
        + esc(.7, desenho(k=1.3, fundo='#164a9c', tras='#b9cbe8', uid='5'))),
 # 6 Azul-noite com pulso: símbolo branco, linha de ECG vermelha fina na base
 'f6': (f'<defs>{grad("g", "#13306a", "#06132e")}{LUZ}</defs>{QUAD("url(#g)")}{QUAD("url(#lz)")}'
        f'<path d="M64 404 H190 l10 -16 l12 30 l14 -52 l14 44 l9 -6 H448" fill="none" stroke="{VM}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
        + esc(.76, desenho(k=1.3, fundo='#0c2250', tras='#b9cbe8', uid='6'), -22)),
}
for n, c in ops.items(): open(os.path.join(O, n + '.svg'), 'w').write(SVG(c))
print('ok')
