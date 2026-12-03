"""Gera data/antimicrobianos.json: base existente + resumos clínicos + novos patógenos e síndromes.
Uso: python3 build.py [-w]   (sem -w só valida)"""
import json, sys, os, datetime
D = os.path.dirname(os.path.abspath(__file__))
ARQ = os.path.join(D, '..', '..', 'data', 'antimicrobianos.json')
d = json.load(open(ARQ, encoding='utf8'))

def linhas(n, campos):
    out = []
    for i, l in enumerate(open(os.path.join(D, n), encoding='utf8'), 1):
        l = l.strip()
        if not l: continue
        p = [x.strip() for x in l.split('|')]
        assert len(p) == campos, f'{n}:{i} tem {len(p)} campos (esperado {campos})'
        assert all(p[k] for k in range(campos - 1)), f'{n}:{i} campo vazio'
        out.append(p)
    return out

ORDEM_P = ['Bactérias', 'Fungos', 'Parasitas', 'Vírus']
ORDEM_G = ['Respiratório', 'Cardiovascular', 'Urinário', 'Gastrointestinal', 'Pele e partes moles', 'Osteoarticular', 'SNC',
           'Cabeça e pescoço', 'Olhos', 'IST', 'Obstetrícia', 'Pediatria e neonatal', 'Sepse', 'Hospitalar', 'Tropicais', 'Profilaxia']

pat = {p['nome']: p for p in d['patogenos']}
for nome, res in linhas('pat_resumo.txt', 2):
    assert nome in pat, 'patógeno inexistente: ' + nome
    pat[nome]['resumo'] = res
for tipo, grupo, nome, res, pri, alt, obs in linhas('pat_novos.txt', 7):
    assert tipo in ORDEM_P, tipo
    if nome in pat: continue
    pat[nome] = {'tipo': tipo, 'grupo': grupo, 'nome': nome, 'resumo': res, 'primeira': pri, 'alternativa': alt if alt != '—' else '', 'obs': obs}
    d['patogenos'].append(pat[nome])

it = {s['sindrome']: s for s in d['itens']}
for s in d['itens']:
    if s['grupo'] == 'Abdominal': s['grupo'] = 'Gastrointestinal'
for nome, res in linhas('sind_resumo.txt', 2):
    assert nome in it, 'síndrome inexistente: ' + nome
    it[nome]['resumo'] = res
for grupo, nome, res, pri, alt, obs in linhas('sind_novos.txt', 6):
    assert grupo in ORDEM_G, grupo
    if nome in it: continue
    it[nome] = {'sindrome': nome, 'grupo': grupo, 'resumo': res, 'primeira': pri, 'alternativa': alt, 'obs': obs}
    d['itens'].append(it[nome])

for s in d['itens']: assert s['grupo'] in ORDEM_G, s['grupo']
# sem reordenar: os índices são usados nas rotas e nos favoritos (#/m/atb/<i>)
sem = [p['nome'] for p in d['patogenos'] if not p.get('resumo')] + [s['sindrome'] for s in d['itens'] if not s.get('resumo')]
print(len(d['patogenos']), 'patógenos ·', len(d['itens']), 'síndromes · sem resumo:', sem)
if '-w' in sys.argv:
    d['versao'] = datetime.date.today().strftime('%Y.%m.%d')
    json.dump(d, open(ARQ, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('gravado', ARQ)
