"""Gera data/interacoes.json: fármacos com marcadores, regras por mecanismo e pares específicos.
Uso: python3 build.py [-w]"""
import json, sys, os, datetime, itertools
D = os.path.dirname(os.path.abspath(__file__))
ARQ = os.path.join(D, '..', '..', 'data', 'interacoes.json')
GRAV = ['contraindicada', 'grave', 'moderada', 'leve']

def ler(n, campos):
    for i, l in enumerate(open(os.path.join(D, n), encoding='utf8'), 1):
        l = l.rstrip('\n')
        if not l.strip() or l.startswith('#'): continue
        p = [x.strip() for x in l.split('|')]
        if len(p) < campos: p += [''] * (campos - len(p))
        assert len(p) == campos, f'{n}:{i} campos={len(p)}'
        yield i, p

far = {}
for i, (nome, classe, tags, alias) in ler('farmacos.txt', 4):
    assert nome not in far, f'repetido {nome}'
    far[nome] = [nome, classe, tags.split(), [a.strip() for a in alias.split(',') if a.strip()]]
regras, usadas = [], set()
for i, (a, b, g, mec, ef, co) in ler('regras.txt', 6):
    assert g in GRAV and ef and co, f'regras:{i}'
    regras.append([a, b, g, mec, ef, co]); usadas |= {a, b}
tags = {t for f in far.values() for t in f[2]}
print('marcadores sem regra:', sorted(tags - usadas), '| regras sem fármaco:', sorted(usadas - tags))
pares = {}
for arq in ('pares_base.txt', 'pares.txt'):
    for i, (a, b, g, ef, co) in ler(arq, 5):
        assert a in far and b in far, f'{arq}:{i} fármaco desconhecido: {a if a not in far else b}'
        assert g in GRAV, f'{arq}:{i} {g}'
        pares[tuple(sorted((a, b)))] = [a, b, g, ef, co]
# contagem de pares com alguma interação
n = 0
for x, y in itertools.combinations(far.values(), 2):
    if tuple(sorted((x[0], y[0]))) in pares or any((r[0] in x[2] and r[1] in y[2]) or (r[0] in y[2] and r[1] in x[2]) for r in regras): n += 1
print(len(far), 'fármacos ·', len(regras), 'regras ·', len(pares), 'pares específicos ·', n, 'combinações com interação')
if '-w' in sys.argv:
    d = {'versao': datetime.date.today().strftime('%Y.%m.%d'), 'total': n,
         'fonte': 'Base própria construída a partir de bulas (Anvisa), Formulário Terapêutico Nacional/RENAME, guias de interação por mecanismo (CYP450, glicoproteína-P, QT — CredibleMeds), critérios de Beers e alertas de farmacovigilância. Não é exaustiva: confirme na bula e com o farmacêutico clínico.',
         'farmacos': sorted(far.values(), key=lambda f: f[0]), 'regras': regras, 'pares': list(pares.values())}
    json.dump(d, open(ARQ, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('gravado', ARQ)
