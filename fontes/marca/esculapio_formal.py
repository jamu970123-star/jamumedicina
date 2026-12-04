"""Vara de Esculápio formal: serpente gerada como hélice 3D projetada, corpo afilado (fita preenchida),
partes de trás atrás do bastão e da frente por cima. viewBox 512, eixo em x=256."""
import math
def _centro(voltas=2.15, y0=436, y1=170, A=58, fase=-1.9, n=420):
    P = []
    for i in range(n + 1):
        t = i / n
        a = A * (0.55 + 0.45 * min(1, t * 3))          # cauda começa mais fechada
        f = fase + 2 * math.pi * voltas * t
        P.append((256 + a * math.sin(f), y0 + (y1 - y0) * t, math.cos(f), t))
    # pescoço e cabeça: segue a tangente final e curva para a direita/cima
    x, y, _, _ = P[-1]; px, py, _, _ = P[-2]
    dx, dy = x - px, y - py; L = math.hypot(dx, dy); dx, dy = dx / L, dy / L
    c1 = (x + dx * 46, y + dy * 46); alvo = (318, 112); c2 = (alvo[0] - 34, alvo[1] + 6)
    for i in range(1, 121):
        u = i / 120
        bx = (1-u)**3*x + 3*(1-u)**2*u*c1[0] + 3*(1-u)*u*u*c2[0] + u**3*alvo[0]
        by = (1-u)**3*y + 3*(1-u)**2*u*c1[1] + 3*(1-u)*u*u*c2[1] + u**3*alvo[1]
        P.append((bx, by, 1.0, 1 + u))
    # cabeça: prolonga em linha reta na direção final
    x, y = P[-1][:2]; px, py = P[-2][:2]; dx, dy = x - px, y - py; L = math.hypot(dx, dy); dx, dy = dx / L, dy / L
    for i in range(1, 41):
        P.append((x + dx * 44 * i / 40, y + dy * 44 * i / 40, 1.0, 2 + i / 40))
    return P
def _larg(t, k):
    if t <= 1:  # corpo: cauda fina -> máximo no meio -> afina no pescoço
        return k * (2 + 17 * math.sin(math.pi * min(1, t / 1.05) * .62) ** 1.2 - 5 * max(0, t - .7) / .3)
    if t <= 2:  # pescoço
        u = t - 1; return k * (12 - 2 * u)
    u = t - 2   # cabeça: alarga e termina em focinho arredondado
    return k * (10 + 12 * math.sin(math.pi * min(1, u / .82)) ** .8 * (1 if u < .6 else 1) - 6 * max(0, u - .7) / .3)
def _fitas(P, k):
    E, D = [], []
    for i, (x, y, z, t) in enumerate(P):
        a = P[max(0, i - 1)]; b = P[min(len(P) - 1, i + 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]; L = math.hypot(tx, ty) or 1
        nx, ny = -ty / L, tx / L; w = _larg(t, k) / 2
        E.append((x + nx * w, y + ny * w)); D.append((x - nx * w, y - ny * w))
    return E, D
def _poli(E, D, i, j):
    pts = E[i:j + 1] + D[i:j + 1][::-1]
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'
def desenho(cor='#fff', tras='#cfd8e6', bastao='#fff', fundo='#0b2a5b', k=1.0, olho=None, voltas=2.15, uid='a', partes=False):
    P = _centro(voltas); E, D = _fitas(P, k)
    corridas, ini = [], 0
    for i in range(1, len(P)):
        if (P[i][2] > 0) != (P[ini][2] > 0) or i == len(P) - 1:
            corridas.append((ini, i, P[ini][2] > 0)); ini = i - 1 if i < len(P) - 1 else i
    back = ''.join(f'<path d="{_poli(E, D, i, j)}" fill="{tras}" stroke="{tras}" stroke-width=".6"/>' for i, j, fr in corridas if not fr)
    fr_d = [_poli(E, D, i, j) for i, j, fr in corridas if fr]
    # contorno (cor do fundo) só perto do bastão, para dar o efeito de "passar por cima" sem costuras nas curvas
    front = (f'<clipPath id="cl{uid}"><rect x="{256-26*k:.1f}" y="0" width="{52*k:.1f}" height="512"/></clipPath>'
             f'<g clip-path="url(#cl{uid})">' + ''.join(f'<path d="{d}" fill="{fundo}" stroke="{fundo}" stroke-width="{7*k:.1f}" stroke-linejoin="round"/>' for d in fr_d) + '</g>'
             + ''.join(f'<path d="{d}" fill="{cor}" stroke="{cor}" stroke-width=".6"/>' for d in fr_d))
    # bastão: haste afilada com remate
    bast = (f'<path d="M{256-6.5*k:.1f} 96 L{256-9*k:.1f} 458 Q256 {466:.0f} {256+9*k:.1f} 458 L{256+6.5*k:.1f} 96 Z" fill="{bastao}"/>'
            f'<path d="M{256-11*k:.1f} 96 Q256 {66:.0f} {256+11*k:.1f} 96 Z" fill="{bastao}"/>'
            f'<rect x="{256-13*k:.1f}" y="96" width="{26*k:.1f}" height="{5*k:.1f}" rx="{2.5*k:.1f}" fill="{bastao}"/>')
    # olho: na cabeça, um pouco acima do eixo
    x, y = P[-24][:2]; px, py = P[-26][:2]; dx, dy = x - px, y - py; L = math.hypot(dx, dy); nx, ny = dy / L, -dx / L
    olho_s = f'<ellipse cx="{x + nx*4.5*k:.1f}" cy="{y + ny*4.5*k:.1f}" rx="{2.6*k:.1f}" ry="{2*k:.1f}" fill="{olho or fundo}"/>'
    if partes: return back, bast, front + olho_s
    return f'<g class="as-tras">{back}</g><g class="as-bast">{bast}</g><g class="as-frente">{front}{olho_s}</g>'
