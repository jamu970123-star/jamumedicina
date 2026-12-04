"""Gera data/exames.json a partir de e*.txt e paineis.txt.
e*.txt: '# Matriz | Sistema', '## Nome | sinônimos', linhas 'r: rótulo: valor', '+: aumento', '-: diminuição', 'i: interpretação', 'p: preparo'.
paineis.txt: '## Painel | ícone' seguido de '- Nome do exame'.  Uso: python3 build.py [-w]"""
import json, sys, os, glob, datetime
D = os.path.dirname(os.path.abspath(__file__))
ARQ = os.path.join(D, '..', '..', 'data', 'exames.json')
MAT = ['Sangue', 'Urina', 'Fezes', 'Líquidos corporais', 'Secreções e outros']
CH = {'+': 'alta', '-': 'baixa', 'i': 'int', 'p': 'prep'}
itens, cur, mat, sis = [], None, None, None
for f in sorted(glob.glob(os.path.join(D, 'e*.txt'))):
    for n, l in enumerate(open(f, encoding='utf8'), 1):
        l = l.rstrip(); onde = f'{os.path.basename(f)}:{n}'
        if not l.strip(): continue
        if l.startswith('## '):
            nome, _, sin = l[3:].partition('|')
            cur = {'n': nome.strip(), 'sin': sin.strip(), 'm': mat, 's': sis, 'r': []}; itens.append(cur); continue
        if l.startswith('# '):
            mat, _, sis = l[2:].partition('|'); mat, sis = mat.strip(), sis.strip()
            assert mat in MAT and sis, onde; continue
        k, _, v = l.partition(': '); v = v.strip()
        assert cur and v, f'{onde}: linha inválida'
        if k == 'r':
            a, _, b = v.partition(': '); assert b, f'{onde}: r sem rótulo'; cur['r'].append([a.strip(), b.strip()])
        else:
            assert k in CH, f'{onde}: chave {k!r}'; c = CH[k]; assert c not in cur, f'{onde}: repetida'; cur[c] = v
nomes = [i['n'] for i in itens]
rep = {x for x in nomes if nomes.count(x) > 1}; assert not rep, rep
for i in itens:
    assert i['r'], f"{i['n']}: sem referência"
    if not i['sin']: del i['sin']
pain, p = [], None
for n, l in enumerate(open(os.path.join(D, 'paineis.txt'), encoding='utf8'), 1):
    l = l.rstrip()
    if not l.strip(): continue
    if l.startswith('## '):
        t, _, ic = l[3:].partition('|'); p = {'t': t.strip(), 'ic': ic.strip(), 'e': []}; pain.append(p)
    else:
        assert l.startswith('- ') and p, f'paineis:{n}'
        x = l[2:].strip(); assert x in nomes, f'paineis:{n}: exame inexistente {x!r}'; p['e'].append(nomes.index(x))
sist = {}
for i in itens: sist.setdefault(i['m'], [])
for i in itens:
    if i['s'] not in sist[i['m']]: sist[i['m']].append(i['s'])
print(len(itens), 'exames ·', {m: sum(1 for i in itens if i['m'] == m) for m in MAT}, '·', len(pain), 'painéis')
if '-w' in sys.argv:
    d = {'versao': datetime.date.today().strftime('%Y.%m.%d'),
         'fonte': 'Valores de referência usuais para adultos (SBPC/ML, diretrizes brasileiras e literatura). Os intervalos variam conforme o método e o laboratório — use sempre o valor de referência do laudo e interprete no contexto clínico.',
         'matrizes': MAT, 'sistemas': sist, 'paineis': pain, 'itens': itens}
    json.dump(d, open(ARQ, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('gravado')
