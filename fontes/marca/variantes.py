"""Gera 4 propostas de ícone (fontes/marca/opcoes/op1..op4.svg) para o autor escolher."""
import os, runpy, sys
D = os.path.dirname(os.path.abspath(__file__))
ns = runpy.run_path(os.path.join(D, 'gerar_jm_antigo.py'))
jm, svg, cruzmed, emblema_med, ECG_D = ns['jm'], ns['svg'], ns['cruzmed'], ns['emblema_med'], ns['ECG_D']
O = os.path.join(D, 'opcoes'); os.makedirs(O, exist_ok=True)
def grad(id_, a, b, ang='0 0 1 1'):
    x1, y1, x2, y2 = ang.split()
    return f'<linearGradient id="{id_}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
SOMBRA = '<filter id="sb" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#000" flood-opacity=".22"/></filter>'

# 1 — Bata branca: fundo branco, JM azul-marinho, selo com cruz vermelha
op1 = (f'<defs>{SOMBRA}</defs><rect width="512" height="512" rx="112" fill="#ffffff"/>'
       f'<path d="{jm(238, 282, 250, 350)}" fill="#14365f"/>'
       f'<g filter="url(#sb)"><circle cx="404" cy="112" r="62" fill="#e11d48"/></g>'
       f'<g fill="#fff">{cruzmed(404, 112, 36, 12.5, 4)}</g>')
# 2 — Turquesa cirúrgico: fundo verde-água, cruz grande translúcida, JM branco
op2 = (f'<defs>{grad("g2", "#14b8a6", "#0f6b74")}{SOMBRA}</defs><rect width="512" height="512" rx="112" fill="url(#g2)"/>'
       f'<g fill="#fff" opacity=".17">{cruzmed(256, 256, 196, 66, 26)}</g>'
       f'<g filter="url(#sb)"><path d="{jm(258, 262, 250, 340)}" fill="#fff"/></g>')
# 3 — Estetoscópio noturno: azul-marinho, estetoscópio ciano, cruz e ECG coral, JM branco
op3 = (f'<defs>{grad("g3", "#13294b", "#0a1730")}</defs><rect width="512" height="512" rx="112" fill="url(#g3)"/>'
       f'<g transform="translate(256 256) scale(.84) translate(-266 -250)">'
       + emblema_med(verde='#5ec8f0', ouro='#ff7a8a', jmcor='#ffffff', fundo='#0f2140') + '</g>')
# 4 — Pulso vital: degradê azul-violeta, linha de ECG dourada atravessando o JM
ecg = 'M48 400 H200 l12 -24 l16 52 l22 -96 l20 84 l12 -16 H464'
op4 = (f'<defs>{grad("g4", "#4338ca", "#2563eb", "0 0 1 1")}{SOMBRA}</defs><rect width="512" height="512" rx="112" fill="url(#g4)"/>'
       f'<path d="{ecg}" fill="none" stroke="#fbbf24" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>'
       f'<g filter="url(#sb)"><path d="{jm(256, 226, 220, 320)}" fill="#fff" stroke="#3b46c8" stroke-width="6" paint-order="stroke"/></g>'
       f'<g fill="#fbbf24">{cruzmed(420, 92, 24, 8.5, 3)}</g>')
for k, c in enumerate([op1, op2, op3, op4], 1):
    open(os.path.join(O, f'op{k}.svg'), 'w').write(svg('0 0 512 512', c))
print('ok')
