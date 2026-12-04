"""Marca JAMUMEDICINA — vara de Esculápio formal em azul (opção "Azul real"), nome JAMU|MEDICINA em Inter
e pulso vermelho simétrico. Uso: python3 fontes/marca/gerar.py
Saídas: icon.svg, logo-mini.svg, logo-completo.svg (raiz); fontes/marca/icone-cheio.svg (maskable),
icone-frente.svg e icone-fundo.svg (Android adaptativo), abertura.html (trecho do index.html)."""
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(D, '..', '..'); sys.path.insert(0, D)
from glifo import texto
from esculapio_formal import desenho
T = lambda n: os.path.join(D, 'tipos', n)
NB, NL = T('Inter-ExtraBold.otf'), T('Inter-Light.otf')
AZC, AZ, MEIO, VM = '#1f5fbf', '#0b2a5b', '#174a9e', '#e5383b'
GRAD = f'<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{AZC}"/><stop offset="1" stop-color="{AZ}"/></linearGradient>'
LUZ = '<radialGradient id="lz" cx=".3" cy=".15" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>'
def svg(vb, c): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{c}</svg>\n'
def W(n, s, base=D): open(os.path.join(base, n), 'w').write(s)
def simbolo(esc=.88, k=1.25, fundo=MEIO, uid='a', anel=True, cy=256):
    a = f'<circle cx="256" cy="{cy}" r="204" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/>' if anel else ''
    return a + f'<g transform="translate(256 {cy}) scale({esc}) translate(-262 -268)">' + desenho(k=k, fundo=fundo, tras='#b9cbe8', uid=uid) + '</g>'
FUNDO = lambda rx=112: f'<rect width="512" height="512" rx="{rx}" fill="url(#g)"/><rect width="512" height="512" rx="{rx}" fill="url(#lz)"/>'

W('icon.svg', svg('0 0 512 512', f'<defs>{GRAD}{LUZ}</defs>' + FUNDO() + simbolo()), R)
W('logo-mini.svg', svg('0 0 512 512', f'<defs>{GRAD}{LUZ}</defs>' + FUNDO() + simbolo(esc=1.0, k=1.7, anel=False, uid='m')), R)
W('icone-cheio.svg', svg('0 0 512 512', f'<defs>{GRAD}{LUZ}</defs>' + FUNDO(0) + simbolo(esc=.74, uid='c').replace('r="204"', 'r="172"')))
W('icone-fundo.svg', svg('0 0 512 512', f'<defs>{GRAD}{LUZ}</defs>' + FUNDO(0)))
W('icone-frente.svg', svg('0 0 512 512', simbolo(esc=.64, uid='f').replace('r="204"', 'r="150"')))

# ---- nome centrado + pulso vermelho simétrico ----
def nome(cx, y, size, ls):
    _, w1 = texto(NB, 'JAMU', 0, 0, size, ls); _, w2 = texto(NL, 'MEDICINA', 0, 0, size, ls)
    x = cx - (w1 + ls + w2) / 2
    d1, _ = texto(NB, 'JAMU', x, y, size, ls); d2, _ = texto(NL, 'MEDICINA', x + w1 + ls, y, size, ls)
    return d1, d2, w1 + ls + w2
def pulso(cx, y, meia, a=1.0):
    """ECG simétrico: pico central + ondas espelhadas; devolve (lado esquerdo, lado direito), ambos partindo do centro"""
    # metade direita do complexo: centro (pico) -> descida -> retorno -> onda T -> linha
    dir_ = [(0, -62), (9, 26), (16, 0), (30, 0), (38, -12), (46, 0), (meia, 0)]
    f = lambda s: 'M' + ' L'.join(f'{cx + s*x*a:.1f} {y + yy*a:.1f}' for x, yy in [(0, -62)] + dir_[1:])
    return f(1), f(-1)
d1, d2, wn = nome(600, 432, 58, 4)
pd, pe = pulso(600, 512, 300, .75)
W('logo-completo.svg', svg('0 0 1200 630',
    f'<defs>{GRAD}{LUZ}<radialGradient id="bg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#1b56b3"/><stop offset="1" stop-color="#0a2552"/></radialGradient></defs>'
    f'<rect width="1200" height="630" fill="url(#bg)"/>'
    f'<g transform="translate(463 52) scale(.535)"><rect width="512" height="512" rx="112" fill="url(#g)"/><rect width="512" height="512" rx="112" fill="url(#lz)"/>{simbolo(uid="l")}</g>'
    f'<path d="{d1}" fill="#fff"/><path d="{d2}" fill="#fff"/>'
    f'<g fill="none" stroke="{VM}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="{pd}"/><path d="{pe}"/></g>'
    f'<text x="600" y="586" text-anchor="middle" font-family="Inter,Helvetica,Arial,sans-serif" font-size="24" letter-spacing="6" fill="#c9d7f0">MEDICINA DE BOLSO</text>'), R)

# ---- abertura ----
bk, bs, fr = desenho(k=1.25, fundo='#1b56b3', tras='#b9cbe8', uid='ab', partes=True)
n1, n2, wa = nome(0, 0, 64, 4)
pd, pe = pulso(300, 44, 292 / .78, .78)
ab = (f'<div id="abertura" aria-hidden="true">\n  <span class="ab-luz"></span>\n'
      f'  <svg class="ab-emb" viewBox="40 40 432 432"><defs><mask id="abMk" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">'
      f'<rect class="ab-rev" x="0" y="0" width="512" height="512" fill="#fff"/></mask></defs>'
      f'<circle class="ab-anel ab-anel-d" pathLength="1" cx="256" cy="256" r="204"/><circle class="ab-anel ab-anel-e" pathLength="1" cx="256" cy="256" r="204"/>'
      f'<g transform="translate(256 256) scale(.88) translate(-262 -268)">'
      f'<g mask="url(#abMk)"><g class="ab-tras">{bk}</g></g><g class="ab-bast">{bs}</g><g mask="url(#abMk)"><g class="ab-fr">{fr}</g></g></g>'
      f'<circle class="ab-brilho" cx="256" cy="256" r="204"/></svg>\n'
      f'  <svg class="ab-nome" viewBox="{-wa/2-6:.0f} -58 {wa+12:.0f} 74"><path class="ab-n1" d="{n1}"/><path class="ab-n2" d="{n2}"/></svg>\n'
      f'  <svg class="ab-pulso" viewBox="0 0 600 80"><path class="ab-p" pathLength="1" d="{pd}"/><path class="ab-p" pathLength="1" d="{pe}"/></svg>\n'
      f'  <p class="ab-lema">Medicina de bolso</p>\n</div>\n')
W('abertura.html', ab)
print('ok')
