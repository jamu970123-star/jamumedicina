"""Vara de Esculápio desenhada em vetor (viewBox 512). desenho(...) devolve o SVG interno."""
# cobra: segmentos entre cruzamentos com o bastão (x=256). frente=True passa por cima do bastão.
SEG = [  # (d, frente)
    ('M226 446 C250 440 300 428 318 406 C334 386 300 372 256 364', False),
    ('M256 364 C206 356 176 340 186 318 C196 298 230 294 256 292', True),
    ('M256 292 C290 290 326 280 326 258 C326 236 290 228 256 224', False),
    ('M256 224 C220 220 190 206 196 186 C202 166 232 160 250 150', True),
]
PESCOCO = 'M250 150 C268 140 278 128 290 120'
def desenho(cor='#fff', fundo='#0f766e', bastao=None, lingua='#e11d48', w=1.0, olho=None, cls=False, tras_cor=None):
    b = bastao or cor; c = (lambda n: f' class="{n}"') if cls else (lambda n: '')
    def corpo(d, i):
        lw = (14 + 2.5 * i) * w  # cauda fina, engrossa para a cabeça
        k = f' class="as-s{i}" pathLength="1"' if cls else ''
        return f'<path{k} d="{d}" fill="none" stroke="{cc}" stroke-width="{lw:.1f}" stroke-linecap="round"/>'
    cc = tras_cor or cor
    tras = ''.join(corpo(d, i) for i, (d, f) in enumerate(SEG) if not f)
    cc = cor
    frente = ''.join(f'<path{f' class="as-s{i}" pathLength="1"' if cls else ''} d="{d}" fill="none" stroke="{fundo}" stroke-width="{(14+2.5*i)*w+10:.1f}" stroke-linecap="butt"/>' + corpo(d, i) for i, (d, f) in enumerate(SEG) if f)
    cab = (f'<path d="{PESCOCO}" fill="none" stroke="{cor}" stroke-width="{24*w:.1f}" stroke-linecap="round"/>'
           f'<ellipse cx="302" cy="114" rx="{24*w:.1f}" ry="{15*w:.1f}" transform="rotate(-24 302 114)" fill="{cor}"/>'
           f'<circle cx="306" cy="108" r="{3.6*w:.1f}" fill="{olho or fundo}"/>'
           f'<path d="M324 104 l16 -8 m-16 8 l18 2" stroke="{lingua}" stroke-width="{3.2*w:.1f}" stroke-linecap="round" fill="none"/>')
    bast = (f'<path d="M{256-8*w:.1f} 86 L{256-12*w:.1f} 452 Q256 {462+4*w:.1f} {256+12*w:.1f} 452 L{256+8*w:.1f} 86 Z" fill="{b}"/>'
            f'<circle cx="256" cy="80" r="{16*w:.1f}" fill="{b}"/>')
    return f'<g{c("as-tras")}>{tras}</g><g{c("as-bast")}>{bast}</g><g{c("as-frente")}>{frente}</g><g{c("as-cab")}>{cab}</g>'
