"""Gera data/scores.json a partir de s*.txt.
'## Nome', 'id:', 'esp:', 'sub:', 's: pergunta' + 'o: pontos | opção', 'c: pontos | item marcável',
'f: min-max | rótulo | nível 0-3 | texto', 'def/quando/porque/interp/lim/prox:' texto, 'ref:' (várias). Uso: python3 build.py [-w]"""
import json, sys, os, glob, re, datetime
D = os.path.dirname(os.path.abspath(__file__))
ARQ = os.path.join(D, '..', '..', 'data', 'scores.json')
TXT = ['def', 'quando', 'porque', 'interp', 'lim', 'prox']
ESP = {'Neurologia': '#7c3aed', 'Emergência e UTI': '#dc2626', 'Cardiologia': '#e11d48', 'Pneumologia': '#0284c7',
       'Hematologia e trombose': '#9f1239', 'Gastroenterologia': '#b45309', 'Cirurgia e perioperatório': '#475569',
       'Obstetrícia e neonatologia': '#c026d3', 'Pediatria': '#ea580c', 'Saúde mental': '#4f46e5',
       'Infectologia': '#15803d', 'Geriatria e enfermagem': '#0f766e'}
num = lambda x: float(x) if '.' in x else int(x)
itens, cur = [], None
for f in sorted(glob.glob(os.path.join(D, 's*.txt'))):
    for n, l in enumerate(open(f, encoding='utf8'), 1):
        l = l.rstrip(); onde = f'{os.path.basename(f)}:{n}'
        if not l.strip(): continue
        if l.startswith('## '):
            cur = {'t': l[3:].strip(), 'q': [], 'f': [], 'ref': []}; itens.append(cur); continue
        k, _, v = l.partition(': '); v = v.strip(); assert cur and v, onde
        if k == 's': cur['q'].append({'t': v, 'o': []})
        elif k == 'o':
            p, _, t = v.partition(' | '); assert t and cur['q'] and 'o' in cur['q'][-1], onde; cur['q'][-1]['o'].append([num(p), t])
        elif k == 'c':
            p, _, t = v.partition(' | '); assert t, onde; cur['q'].append({'t': t, 'c': num(p)})
        elif k == 'f':
            r, lab, niv, tx = [x.strip() for x in v.split(' | ', 3)]
            m = re.match(r'^(-?[\d.]+)-(-?[\d.]+)$', r); assert m, f'{onde}: faixa {r}'
            cur['f'].append([num(m[1]), num(m[2]), lab, int(niv), tx])
        elif k == 'ref': cur['ref'].append(v)
        elif k in ('id', 'esp', 'sub') or k in TXT: assert k not in cur, f'{onde}: repetido'; cur[k] = v
        else: raise AssertionError(f'{onde}: chave {k!r}')
ids = [i['id'] for i in itens]; assert len(ids) == len(set(ids)), 'ids repetidos'
for i in itens:
    for c in ['id', 'esp', 'sub', 'ref'] + TXT: assert i.get(c), f"{i['t']}: falta {c}"
    assert i['esp'] in ESP, i['esp']; assert i['q'] and i['f'], i['t']
    for q in i['q']:
        if 'o' in q: assert len(q['o']) >= 2, f"{i['t']}: {q['t']} com < 2 opções"
    # todas as somas possíveis precisam cair em exatamente uma faixa
    S = {0}
    for q in i['q']:
        S = {s + p for s in S for p in ([o[0] for o in q['o']] if 'o' in q else [0, q['c']])}
    for s in S:
        h = [fx for fx in i['f'] if fx[0] <= s <= fx[1]]
        assert len(h) == 1, f"{i['t']}: soma {s} em {len(h)} faixas"
    i['min'], i['max'] = min(S), max(S)
print(len(itens), 'scores ·', {e: sum(1 for i in itens if i['esp'] == e) for e in ESP})
if '-w' in sys.argv:
    d = {'versao': datetime.date.today().strftime('%Y.%m.%d'),
         'fonte': 'Escores conforme as publicações originais e diretrizes atuais citadas em cada um. Escores apoiam — e não substituem — o julgamento clínico.',
         'especialidades': ESP, 'itens': itens}
    json.dump(d, open(ARQ, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print('gravado')
