"""Gera data/prescricoes.json a partir de rx*.txt.
Formato: '## Título', 'chave: valor', '- item' (listas: uni, rec, ori, obs, alarme).
Linhas de 'rec': 'Medicamento | posologia | quantidade'.
Doses por peso: {{expressão JS com p (kg) ; casas decimais ; texto sem peso}}.
Uso: python3 build.py [-w]   (sem -w só valida)
Os 29 primeiros itens têm ordem fixa: os índices são usados nas rotas e favoritos (#/m/prescricoes/<i>)."""
import json, sys, os, glob, re, datetime
D = os.path.dirname(os.path.abspath(__file__))
ARQ = os.path.join(D, '..', '..', 'data', 'prescricoes.json')
LISTAS = ['uni', 'rec', 'ori', 'obs', 'alarme']
SIMPLES = ['cen', 'grp', 'cid', 'tipo', 'ped', 'ref']
CEN = {'UPA': ['UPA e pronto-socorro', '#be123c'], 'UBS': ['UBS / posto de saúde', '#15803d'],
       'PED': ['Pediatria', '#c2410c'], 'MULHER': ['Saúde da mulher', '#a21caf'],
       'MENTAL': ['Saúde mental', '#4338ca'], 'PROG': ['Programas do Ministério da Saúde', '#0e7490']}
TIPOS = ['Simples', 'Antimicrobiano (2 vias)', 'Controle especial (C1)', 'Notificação B (azul)', 'Notificação A (amarela)']
FIXOS = ['Dor e febre (adulto)', 'Náuseas e vômitos (adulto)', 'Cólica renal', 'Crise de asma (adulto)', 'Anafilaxia',
         'Urticária aguda e angioedema histaminérgico', 'Urgência hipertensiva (sem lesão de órgão-alvo)',
         'Síndrome coronariana aguda (prescrição inicial)', 'Edema agudo de pulmão', 'Hipoglicemia',
         'Crise convulsiva e estado de mal epiléptico', 'Agitação psicomotora', 'Intoxicação alcoólica aguda',
         'Faringoamigdalite bacteriana (adulto)', 'Rinossinusite bacteriana aguda', 'Pneumonia comunitária ambulatorial (adulto)',
         'Cistite não complicada (mulher)', 'Gastroenterite aguda com desidratação (adulto)', 'Dengue — Grupo A',
         'Lombalgia aguda e lombociatalgia', 'Escabiose', 'Parasitoses intestinais (tratamento empírico)',
         'Hipertensão arterial — início do tratamento', 'Diabetes tipo 2 — início do tratamento', 'Febre e dor (criança)',
         'Otite média aguda (criança)', 'Laringotraqueíte viral (crupe)', 'Diarreia aguda — Plano A (criança)',
         'Pré-natal — suplementação habitual']

RECEITUARIO = [
    {'t': 'Receita simples', 'cor': '#475569', 'q': 'Medicamentos sem controle especial (analgésicos, anti-hipertensivos, antidiabéticos etc.).',
     'v': 'Validade conforme o prescritor; uso contínuo pode ser dispensado repetidamente se indicado na receita.',
     'd': ['1 via, em nome do paciente.', 'Nome do medicamento (preferir denominação genérica — Lei 9.787/1999), concentração, forma, quantidade e posologia.', 'Data, assinatura e carimbo com CRM.']},
    {'t': 'Antimicrobianos', 'cor': '#0f766e', 'q': 'Antibióticos e antifúngicos/antivirais da lista da RDC 471/2021 (antiga RDC 20/2011).',
     'v': 'Válida por 10 dias a partir da emissão; 2 vias (a 1ª fica retida na farmácia, a 2ª com o paciente).',
     'd': ['Nome completo, idade e sexo do paciente.', 'Nome do medicamento, dose, forma, posologia e quantidade (pode ser em algarismos).', 'Identificação do emitente (nome, CRM, endereço), data e assinatura.', 'Tratamento prolongado: quantidade para até 90 dias, com indicação de uso contínuo.']},
    {'t': 'Receita de Controle Especial (branca, 2 vias)', 'cor': '#b45309', 'q': 'Listas C1 (antidepressivos, anticonvulsivantes, antipsicóticos, codeína e tramadol em associação, etc.), C5 e adendos de A1/A2 e B1 em baixa concentração.',
     'v': 'Válida por 30 dias em todo o território nacional; até 60 dias de tratamento (antiparkinsonianos e anticonvulsivantes: até 6 meses).',
     'd': ['2 vias: 1ª retida na farmácia, 2ª devolvida ao paciente.', 'Identificação do emitente com endereço completo, do paciente (nome e endereço) e do comprador na farmácia.', 'Quantidade por extenso, sem emendas ou rasuras.', 'Até 3 substâncias da lista C1 por receita (Portaria SVS/MS 344/1998, art. 52).']},
    {'t': 'Notificação de Receita B (azul)', 'cor': '#1d4ed8', 'q': 'Lista B1 — psicotrópicos (benzodiazepínicos: diazepam, clonazepam, alprazolam; zolpidem > 10 mg) e B2 — anorexígenos.',
     'v': 'Válida por 30 dias, apenas na unidade federativa em que foi emitida; até 60 dias de tratamento.',
     'd': ['Talonário numerado fornecido pela Vigilância Sanitária (impresso pelo próprio profissional cadastrado).', 'Uma substância por notificação.', 'Acompanha a receita com a posologia.', 'B2 (anorexígenos): Notificação B2 + Termo de Responsabilidade, até 30 dias.']},
    {'t': 'Notificação de Receita A (amarela)', 'cor': '#ca8a04', 'q': 'Listas A1 e A2 (morfina, metadona, oxicodona, fentanil, petidina, codeína isolada) e A3 (metilfenidato, lisdexanfetamina).',
     'v': 'Válida por 30 dias, em todo o território nacional para A1/A2 (A3: na UF de emissão, com exceções); até 30 dias de tratamento.',
     'd': ['Talonário fornecido pela Vigilância Sanitária ao profissional cadastrado.', 'Uma substância por notificação, quantidade por extenso.', 'Acompanha a receita com a posologia.']},
    {'t': 'Receituário especial (retinoides e talidomida)', 'cor': '#9f1239', 'q': 'Lista C2 (isotretinoína, acitretina) e C3 (talidomida).',
     'v': 'C2: Notificação de Receita Especial para Retinoides (branca), válida por 30 dias, com termo de consentimento. C3: Notificação de Receita de Talidomida, válida por 20 dias, somente em programas do SUS.',
     'd': ['Mulheres em idade fértil: 2 métodos contraceptivos e teste de gravidez negativo (risco teratogênico).', 'Termo de responsabilidade/esclarecimento assinado.']},
]


def ler():
    itens, cur, key = [], None, None
    for f in sorted(glob.glob(os.path.join(D, 'rx*.txt'))):
        for n, l in enumerate(open(f, encoding='utf8'), 1):
            l = l.rstrip()
            if not l.strip(): continue
            onde = f'{os.path.basename(f)}:{n}'
            if l.startswith('## '):
                cur = {'titulo': l[3:].strip()}; itens.append(cur); key = None; continue
            if l.startswith('- '):
                assert cur is not None and key in LISTAS, f'{onde}: item fora de lista'
                cur[key].append(l[2:].strip()); continue
            k, _, resto = l.partition(':')
            k, resto = k.strip(), resto.strip()
            assert k in LISTAS + SIMPLES, f'{onde}: chave desconhecida {k!r}'
            assert k not in cur, f'{onde}: chave repetida {k}'
            key = k
            cur[k] = [] if k in LISTAS else resto
            if k in LISTAS: assert not resto, f'{onde}: lista com texto na mesma linha'
    return itens


TPL = re.compile(r'\{\{(.*?)\}\}')


def checa_txt(t, onde):
    assert t.count('{{') == t.count('}}'), f'{onde}: chaves desbalanceadas'
    for m in TPL.finditer(t):
        partes = m.group(1).split(';', 2)
        assert len(partes) == 3, f'{onde}: modelo deve ter 3 partes: {m.group(0)}'
        assert 'p' in partes[0], f'{onde}: expressão sem peso: {m.group(0)}'
        assert partes[1].strip().isdigit(), f'{onde}: casas decimais inválidas'
        assert partes[2].strip(), f'{onde}: falta texto sem peso'
    return bool(TPL.search(t))


itens = ler()
tit = [i['titulo'] for i in itens]
rep = {t for t in tit if tit.count(t) > 1}
assert not rep, f'títulos repetidos: {rep}'
falta = [t for t in FIXOS if t not in tit]
assert not falta, f'fixos ausentes: {falta}'
pos = {t: k for k, t in enumerate(FIXOS)}
itens.sort(key=lambda i: pos.get(i['titulo'], len(FIXOS)))  # estável: o resto mantém a ordem dos arquivos
for i in itens:
    t = i['titulo']
    for c in ('cen', 'grp', 'tipo', 'ref'): assert i.get(c), f'{t}: falta {c}'
    assert i['cen'] in CEN, f'{t}: cenário {i["cen"]}'
    assert i['tipo'] in TIPOS, f'{t}: tipo {i["tipo"]}'
    assert i.get('rec') or i.get('uni'), f'{t}: sem prescrição'
    tem = False
    for c in LISTAS:
        for k, v in enumerate(i.get(c, [])):
            assert v, f'{t}: item vazio em {c}'
            tem |= checa_txt(v, f'{t} [{c}]')
    for k, r in enumerate(i.get('rec', [])):
        partes = [x.strip() for x in r.split(' | ')]
        assert len(partes) in (1, 3), f'{t}: rec deve ter 1 ou 3 partes: {r}'
        assert all(partes), f'{t}: parte vazia em rec: {r}'
        i['rec'][k] = partes
    if i.get('ped'): i['ped'] = 1
    if tem: assert i.get('ped'), f'{t}: usa dose por peso mas falta "ped: 1"'
    i['grupo'] = i['grp']; del i['grp']
    for c in LISTAS:
        if c in i and not i[c]: del i[c]

cont = {c: sum(1 for i in itens if i['cen'] == c) for c in CEN}
print(len(itens), 'prescrições ·', cont, '· por peso:', sum(1 for i in itens if i.get('ped')))
if '-w' in sys.argv:
    d = {'versao': datetime.date.today().strftime('%Y.%m.%d'),
         'fonte': 'Modelos baseados em protocolos e PCDT do Ministério da Saúde, Formulário Terapêutico Nacional/RENAME, manuais da Anvisa e diretrizes de sociedades brasileiras. São sugestões para adaptar a cada paciente: confira doses, alergias, função renal, gestação e interações antes de prescrever.',
         'cenarios': CEN, 'tipos': TIPOS, 'receituario': RECEITUARIO, 'itens': itens}
    json.dump(d, open(ARQ, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('gravado', ARQ)
