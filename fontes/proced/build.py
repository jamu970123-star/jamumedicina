"""Gera data/procedimentos.json a partir de p*.txt (formato: '## Título', 'chave: texto', '- item').
Uso: python3 build.py [-w]   (sem -w só valida)
A ordem dos 7 primeiros é fixa: os índices são usados nas rotas e favoritos (#/m/proced/<i>)."""
import json, sys, os, glob, datetime
D = os.path.dirname(os.path.abspath(__file__))
ARQ = os.path.join(D, '..', '..', 'data', 'procedimentos.json')
CH = {'reg': 'regiao', 'def': 'definicao', 'ind': 'indicacoes', 'ci': 'contraindicacoes', 'comp': 'complicacoes',
      'mat': 'materiais', 'anest': 'anestesia', 'tec': 'tecnica', 'pos': 'pos', 'dica': 'dicas'}
OBRIG = ['regiao', 'definicao', 'indicacoes', 'contraindicacoes', 'complicacoes', 'materiais', 'tecnica']
REGIOES = ['Via aérea', 'Tórax', 'Vascular', 'Abdome', 'Urogenital', 'Coluna e SNC', 'Pele e partes moles', 'Musculoesquelético',
           'Cabeça e pescoço', 'Obstetrícia e ginecologia', 'Pediatria e neonatal', 'Analgesia e sedação']
FIXOS = ['Paracentese', 'Toracocentese', 'Punção lombar', 'Acesso venoso central (jugular interna guiado por USG)',
         'Sondagem vesical de demora', 'Drenagem torácica', 'Intubação orotraqueal (sequência rápida)']

itens, cur, key = [], None, None
for f in sorted(glob.glob(os.path.join(D, 'p*.txt'))):
    for n, l in enumerate(open(f, encoding='utf8'), 1):
        l = l.rstrip()
        if not l.strip(): continue
        onde = f'{os.path.basename(f)}:{n}'
        if l.startswith('## '):
            cur = {'titulo': l[3:].strip()}; itens.append(cur); key = None; continue
        if l.startswith('- '):
            assert cur is not None and key and isinstance(cur[key], list), onde
            cur[key].append(l[2:].strip()); continue
        k, _, resto = l.partition(':')
        assert k in CH, f'{onde}: chave desconhecida {k!r}'
        key = CH[k]; resto = resto.strip()
        cur[key] = resto if key in ('regiao', 'definicao') else ([resto] if resto else [])

tit = [i['titulo'] for i in itens]
assert len(tit) == len(set(tit)), 'títulos repetidos'
assert tit[:7] == FIXOS, tit[:7]
for i in itens:
    for c in OBRIG: assert i.get(c), f"{i['titulo']}: falta {c}"
    assert i['regiao'] in REGIOES, i['regiao']
    for c, v in i.items():
        if isinstance(v, list): assert all(v), f"{i['titulo']}: item vazio em {c}"
cont = {r: sum(1 for i in itens if i['regiao'] == r) for r in REGIOES}
print(len(itens), 'procedimentos ·', cont)
if '-w' in sys.argv:
    d = {'versao': datetime.date.today().strftime('%Y.%m.%d'),
         'fonte': 'Roteiros técnicos baseados em ATLS, ACLS/AHA, SBP, ACOG/FEBRASGO e literatura de procedimentos em emergência. Execute somente com treinamento e supervisão adequados; confira doses e protocolos institucionais.',
         'regioes': REGIOES, 'itens': itens}
    json.dump(d, open(ARQ, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('gravado', ARQ)
