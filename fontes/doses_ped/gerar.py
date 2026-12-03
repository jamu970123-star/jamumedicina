# Gera data/doses_ped.json – doses pediátricas por peso (referências: Harriet Lane, Nelson, bulas ANVISA, SBP)
import json, os
VO, IV, IM = 'via oral', 'endovenoso', 'intramuscular'
def A(t, d, freq, via=VO, conc=0, gt=0, u='mg', tipo='dose', div=1, maxd=0, mind=0, pres='', nota='', comp=0):
    x = {'t': t, 'd': d, 'freq': freq, 'via': via, 'u': u, 'tipo': tipo}
    for k, v in dict(conc=conc, gt=gt, div=div if tipo == 'dia' else 0, maxd=maxd, mind=mind, pres=pres, nota=nota, comp=comp).items():
        if v: x[k] = v
    return x
def F(t, faixas, pres='', nota=''):  # faixas: [[peso_max_kg, texto]]
    x = {'t': t, 'faixas': faixas}
    if pres: x['pres'] = pres
    if nota: x['nota'] = nota
    return x
D = []
def M(g, n, med, ap, obs=''):
    D.append({'g': g, 'n': n, 'med': med, 'ap': ap, **({'obs': obs} if obs else {})})

G = 'Analgésicos e antitérmicos'
M(G, 'Dipirona', 'dipirona', [
  A('Solução oral (gotas) 500 mg/mL (25 mg/gota)', [10, 25], 'a cada 6 horas se dor ou febre', conc=500, gt=20, maxd=1000, pres='Frasco gotejador de 10 ou 20 mL'),
  A('Solução oral 50 mg/mL', [10, 25], 'a cada 6 horas se dor ou febre', conc=50, maxd=1000, pres='Frasco de 100 mL'),
  A('Solução injetável 500 mg/mL', [10, 25], 'a cada 6 horas se dor ou febre', via='intramuscular ou endovenoso (lento)', conc=500, maxd=1000, pres='Ampola de 2 mL', nota='Via EV não recomendada em menores de 1 ano.')],
  'Não usar em menores de 3 meses ou com menos de 5 kg. Risco raro de agranulocitose.')
M(G, 'Paracetamol', 'paracetamol', [
  A('Solução oral (gotas) 200 mg/mL (≈ 13 mg/gota)', [10, 15], 'a cada 6 horas se dor ou febre', conc=200, gt=15, maxd=1000, pres='Frasco gotejador de 15 mL'),
  A('Suspensão oral 32 mg/mL (160 mg/5 mL)', [10, 15], 'a cada 6 horas se dor ou febre', conc=32, maxd=1000, pres='Frasco de 60 mL')],
  'Dose máxima diária de 75 mg/kg/dia (não exceder 4 g/dia). Hepatotóxico em superdosagem.')
M(G, 'Ibuprofeno', 'ibuprofeno', [
  A('Suspensão oral (gotas) 50 mg/mL (5 mg/gota)', [5, 10], 'a cada 6 a 8 horas se dor ou febre', conc=50, gt=10, maxd=400, pres='Frasco gotejador de 30 mL'),
  A('Suspensão oral (gotas) 100 mg/mL', [5, 10], 'a cada 6 a 8 horas se dor ou febre', conc=100, maxd=400, pres='Frasco de 20 mL'),
  A('Suspensão oral 20 mg/mL (100 mg/5 mL)', [5, 10], 'a cada 6 a 8 horas se dor ou febre', conc=20, maxd=400, pres='Frasco de 100 mL')],
  'Acima de 6 meses. Máximo de 40 mg/kg/dia. Evitar em suspeita de dengue, desidratação e doença renal.')
M(G, 'Tramadol', 'tramadol', [
  A('Solução oral (gotas) 100 mg/mL (2,5 mg/gota)', [1, 2], 'a cada 6 horas se dor', conc=100, gt=40, maxd=100, pres='Frasco gotejador de 10 mL'),
  A('Solução injetável 50 mg/mL', [1, 2], 'a cada 6 horas se dor', via='endovenoso lento ou intramuscular', conc=50, maxd=100, pres='Ampola de 1 ou 2 mL')],
  'Evitar em menores de 12 anos e após amigdalectomia/adenoidectomia (risco de depressão respiratória em metabolizadores ultrarrápidos).')
M(G, 'Morfina', 'morfina', [
  A('Solução injetável 10 mg/mL (diluir)', [0.05, 0.1], 'a cada 4 horas se dor intensa', via='endovenoso lento', conc=10, maxd=5, pres='Ampola de 1 mL', nota='Diluir 1 mL em 9 mL de SF (1 mg/mL) para facilitar a aspiração.'),
  A('Solução oral 10 mg/mL', [0.2, 0.5], 'a cada 4 horas se dor intensa', conc=10, maxd=15, pres='Frasco de 60 mL')],
  'Monitorar sedação e frequência respiratória. Antídoto: naloxona.')
M(G, 'Codeína', 'codeina', [A('Solução oral 3 mg/mL', [0.5, 1], 'a cada 6 horas se dor', conc=3, maxd=60, pres='Frasco de 120 mL')],
  'Contraindicada em menores de 12 anos e após amigdalectomia (ANVISA/FDA).')

G = 'Anti-inflamatórios'
M(G, 'Cetoprofeno', 'cetoprofeno', [A('Solução oral (gotas) 20 mg/mL (1 mg/gota)', [0.5, 1], 'a cada 6 a 8 horas', conc=20, gt=20, maxd=50, pres='Frasco gotejador de 20 mL')], 'Acima de 1 ano. Evitar na dengue.')
M(G, 'Diclofenaco potássico', 'diclofenaco', [A('Suspensão oral (gotas) 15 mg/mL (0,5 mg/gota)', [0.5, 1], 'a cada 8 a 12 horas', conc=15, gt=30, maxd=50, pres='Frasco gotejador de 20 mL')], 'Acima de 1 ano. Máximo de 2 mg/kg/dia.')
M(G, 'Nimesulida', 'nimesulida', [A('Suspensão oral (gotas) 50 mg/mL (2,5 mg/gota)', [2.5, 2.5], 'a cada 12 horas', conc=50, gt=20, maxd=100, pres='Frasco gotejador de 15 mL')], 'Uso pediátrico controverso por hepatotoxicidade; preferir ibuprofeno. Não usar em menores de 12 anos segundo vários órgãos reguladores.')
M(G, 'Ácido acetilsalicílico (AAS)', 'acido acetilsalicilico', [
  A('Comprimido 100 mg – antiagregante', [3, 5], 'uma vez ao dia', comp=100, tipo='dia', div=1, maxd=100),
  A('Comprimido 100 mg – Kawasaki (fase aguda)', [30, 50], 'dividido a cada 6 horas', comp=100, tipo='dia', div=4, maxd=1000)],
  'Não usar como antitérmico em crianças (síndrome de Reye).')
M(G, 'Prednisolona', 'prednisolona', [
  A('Solução oral 3 mg/mL', [1, 2], 'uma vez ao dia, pela manhã', conc=3, tipo='dia', div=1, maxd=40, pres='Frasco de 60 ou 100 mL'),
  A('Solução oral 1 mg/mL', [1, 2], 'uma vez ao dia, pela manhã', conc=1, tipo='dia', div=1, maxd=40, pres='Frasco de 100 mL')],
  'Asma: 3 a 5 dias. Síndrome nefrótica: 2 mg/kg/dia (máx. 60 mg).')
M(G, 'Dexametasona', 'dexametasona', [
  A('Elixir 0,1 mg/mL (0,5 mg/5 mL) – crupe', [0.15, 0.6], 'dose única', conc=0.1, maxd=10, pres='Frasco de 120 mL'),
  A('Solução injetável 4 mg/mL – crupe', [0.15, 0.6], 'dose única', via='intramuscular ou endovenoso', conc=4, maxd=10, pres='Ampola de 2,5 mL'),
  A('Solução injetável 4 mg/mL – meningite bacteriana', [0.15, 0.15], 'a cada 6 horas por 2 a 4 dias', via='endovenoso, antes ou com o antibiótico', conc=4, maxd=10)])
M(G, 'Hidrocortisona', 'hidrocortisona', [
  A('Pó injetável 100 mg ou 500 mg (reconstituir para 50 mg/mL)', [2, 4], 'a cada 6 horas (asma grave)', via='endovenoso', conc=50, maxd=100),
  A('Pó injetável – crise adrenal', [2, 2], 'dose de ataque (≈ 50–100 mg/m²)', via='endovenoso', conc=50, maxd=100)])
M(G, 'Metilprednisolona', 'metilprednisolona', [A('Pó injetável 125 mg (reconstituído 62,5 mg/mL)', [1, 2], 'dose de ataque, depois 1 mg/kg a cada 6 horas', via='endovenoso', conc=62.5, maxd=60)])

G = 'Antibióticos'
M(G, 'Amoxicilina', 'amoxicilina', [
  A('Suspensão oral 250 mg/5 mL (50 mg/mL)', [50, 50], 'a cada 8 horas', conc=50, tipo='dia', div=3, maxd=500, pres='Frasco de 150 mL', nota='Faringite, sinusite e infecções leves.'),
  A('Suspensão oral 400 mg/5 mL (80 mg/mL) – dose alta', [80, 90], 'a cada 12 horas', conc=80, tipo='dia', div=2, maxd=2000, pres='Frasco de 100 mL', nota='Otite média aguda e pneumonia.'),
  A('Suspensão oral 500 mg/5 mL (100 mg/mL) – dose alta', [80, 90], 'a cada 12 horas', conc=100, tipo='dia', div=2, maxd=2000, pres='Frasco de 150 mL')])
M(G, 'Amoxicilina + clavulanato', 'amoxicilina+clavulanato', [
  A('Suspensão oral 400 + 57 mg/5 mL (dose pela amoxicilina)', [45, 50], 'a cada 12 horas', conc=80, tipo='dia', div=2, maxd=875, pres='Frasco de 70 ou 140 mL'),
  A('Suspensão oral 250 + 62,5 mg/5 mL (dose pela amoxicilina)', [40, 40], 'a cada 8 horas', conc=50, tipo='dia', div=3, maxd=500, pres='Frasco de 75 ou 100 mL')])
M(G, 'Azitromicina', 'azitromicina', [A('Suspensão oral 200 mg/5 mL (40 mg/mL)', [10, 10], 'uma vez ao dia por 3 dias (ou 5 dias: 10 mg/kg no 1º dia e 5 mg/kg do 2º ao 5º)', conc=40, tipo='dia', div=1, maxd=500, pres='Frasco de 15 ou 22,5 mL')], 'Coqueluche em menores de 6 meses: 10 mg/kg/dia por 5 dias.')
M(G, 'Claritromicina', 'claritromicina', [A('Suspensão oral 250 mg/5 mL (50 mg/mL)', [15, 15], 'a cada 12 horas', conc=50, tipo='dia', div=2, maxd=500, pres='Frasco de 60 mL')])
M(G, 'Cefalexina', 'cefalexina', [A('Suspensão oral 250 mg/5 mL (50 mg/mL)', [50, 100], 'a cada 6 horas', conc=50, tipo='dia', div=4, maxd=1000, pres='Frasco de 60 ou 100 mL')])
M(G, 'Cefadroxila', 'cefadroxila', [A('Suspensão oral 250 mg/5 mL (50 mg/mL)', [30, 30], 'a cada 12 horas', conc=50, tipo='dia', div=2, maxd=1000, pres='Frasco de 100 mL')])
M(G, 'Cefuroxima', 'cefuroxima', [A('Suspensão oral 250 mg/5 mL (50 mg/mL)', [30, 30], 'a cada 12 horas', conc=50, tipo='dia', div=2, maxd=500, pres='Frasco de 50 ou 70 mL')])
M(G, 'Sulfametoxazol + trimetoprima', 'sulfametoxazol+trimetoprima', [A('Suspensão oral 200 + 40 mg/5 mL (dose pela trimetoprima)', [8, 8], 'a cada 12 horas', conc=8, tipo='dia', div=2, maxd=160, pres='Frasco de 50 ou 100 mL')], 'Acima de 2 meses. Pneumocistose: 15–20 mg/kg/dia de TMP.')
M(G, 'Penicilina G benzatina', 'benzilpenicilina benzatina', [F('Pó injetável 600.000 e 1.200.000 UI – faringite / febre reumática', [[27, '600.000 UI intramuscular em dose única'], [999, '1.200.000 UI intramuscular em dose única']]),
  A('Sífilis congênita / adquirida da criança', [50000, 50000], 'intramuscular em dose única (ou semanal conforme estágio)', via='intramuscular', u='UI', maxd=2400000)],
  'Aplicar no vasto lateral da coxa em lactentes. Não aplicar EV.')
M(G, 'Ceftriaxona', 'ceftriaxona', [
  A('Pó injetável 1 g (EV: diluir em 10 mL = 100 mg/mL)', [50, 100], 'uma vez ao dia (meningite: 100 mg/kg/dia, podendo dividir a cada 12 horas)', via='endovenoso ou intramuscular', conc=100, tipo='dia', div=1, maxd=4000),
  ], 'Não usar com soluções com cálcio em neonatos.')
M(G, 'Ampicilina', 'ampicilina', [A('Pó injetável 1 g (diluir em 10 mL = 100 mg/mL)', [100, 200], 'a cada 6 horas (meningite: 300–400 mg/kg/dia)', via='endovenoso', conc=100, tipo='dia', div=4, maxd=2000)])
M(G, 'Oxacilina', 'oxacilina', [A('Pó injetável 500 mg (diluir em 5 mL = 100 mg/mL)', [100, 200], 'a cada 6 horas', via='endovenoso', conc=100, tipo='dia', div=4, maxd=2000)])
M(G, 'Gentamicina', 'gentamicina', [A('Solução injetável 40 mg/mL', [5, 7.5], 'uma vez ao dia', via='endovenoso ou intramuscular', conc=40, tipo='dia', div=1, maxd=400)], 'Ajustar pela função renal; monitorar nível sérico em uso prolongado.')
M(G, 'Metronidazol', 'metronidazol', [
  A('Suspensão oral (benzoilmetronidazol) 40 mg/mL', [30, 30], 'a cada 8 horas (giardíase: 15 mg/kg/dia por 5–7 dias)', conc=40, tipo='dia', div=3, maxd=500, pres='Frasco de 80 ou 120 mL'),
  A('Solução injetável 5 mg/mL', [30, 30], 'a cada 8 horas', via='endovenoso', conc=5, tipo='dia', div=3, maxd=500, pres='Bolsa de 100 mL')])
M(G, 'Clindamicina', 'clindamicina', [A('Solução injetável 150 mg/mL', [20, 40], 'a cada 6 a 8 horas', via='endovenoso (diluir)', conc=150, tipo='dia', div=3, maxd=900, pres='Ampola de 2 ou 4 mL')])
M(G, 'Vancomicina', 'vancomicina', [A('Pó injetável 500 mg (diluir em 10 mL = 50 mg/mL)', [15, 15], 'a cada 6 horas', via='endovenoso em 60 minutos', conc=50, maxd=1000)], 'Infundir lentamente (síndrome do homem vermelho). Ajustar por nível sérico e função renal.')

G = 'Antivirais, antifúngicos e antiparasitários'
M(G, 'Aciclovir', 'aciclovir', [
  A('Suspensão oral 200 mg/5 mL (40 mg/mL) – varicela', [20, 20], 'a cada 6 horas por 5 dias', conc=40, maxd=800, pres='Frasco de 50 mL'),
  A('Pó injetável 250 mg – encefalite / imunossuprimido', [10, 20], 'a cada 8 horas', via='endovenoso em 1 hora', maxd=800)])
M(G, 'Oseltamivir', 'oseltamivir', [F('Cápsulas 30, 45 e 75 mg (abrir e diluir) – tratamento 5 dias', [[15, '30 mg via oral a cada 12 horas'], [23, '45 mg via oral a cada 12 horas'], [40, '60 mg via oral a cada 12 horas'], [999, '75 mg via oral a cada 12 horas']], nota='Menores de 1 ano: 3 mg/kg/dose a cada 12 horas. Profilaxia: mesma dose 1 vez ao dia por 10 dias.')])
M(G, 'Nistatina', 'nistatina', [F('Suspensão oral 100.000 UI/mL – candidíase oral', [[5, '1 mL na boca (0,5 mL em cada lado) a cada 6 horas'], [999, '2 a 4 mL na boca a cada 6 horas']], pres='Frasco de 50 mL', nota='Manter por 2 dias após o desaparecimento das lesões.')])
M(G, 'Fluconazol', 'fluconazol', [A('Cápsula 50/100/150 mg ou solução manipulada', [6, 6], 'no 1º dia, depois 3 mg/kg uma vez ao dia', tipo='dia', div=1, maxd=400)])
M(G, 'Albendazol', 'albendazol', [F('Suspensão oral 40 mg/mL ou comprimido 400 mg', [[999, '400 mg (10 mL da suspensão) via oral em dose única; repetir em 2 semanas se necessário. Entre 1 e 2 anos: 200 mg (5 mL)']], nota='Estrongiloidíase e larva migrans: 400 mg/dia por 3 dias.')])
M(G, 'Mebendazol', 'mebendazol', [F('Suspensão oral 20 mg/mL ou comprimido 100 mg', [[999, '100 mg (5 mL) via oral a cada 12 horas por 3 dias (independe do peso, acima de 1 ano)']])])
M(G, 'Nitazoxanida', 'nitazoxanida', [A('Suspensão oral 20 mg/mL', [7.5, 7.5], 'a cada 12 horas por 3 dias', conc=20, maxd=500, pres='Frasco de 45 ou 100 mL')], 'Acima de 1 ano.')
M(G, 'Ivermectina', 'ivermectina', [A('Comprimido 6 mg', [0.2, 0.2], 'em dose única (repetir em 7–10 dias na escabiose)', comp=6, maxd=18)], 'Apenas acima de 15 kg.')
M(G, 'Permetrina', 'permetrina', [F('Loção 5% (escabiose) / 1% (pediculose)', [[999, 'Aplicar do pescoço aos pés à noite, retirar após 8–12 horas; repetir em 7 dias']])])

G = 'Respiratório e alergia'
M(G, 'Salbutamol', 'salbutamol', [
  F('Aerossol 100 mcg/jato com espaçador – crise', [[20, '4 a 6 jatos a cada 20 minutos na 1ª hora'], [999, '6 a 10 jatos a cada 20 minutos na 1ª hora']]),
  A('Solução para nebulização 5 mg/mL (0,25 mg/gota)', [0.15, 0.15], 'nebulizar em 3–5 mL de SF a cada 20 minutos na crise', via='inalatório', conc=5, gt=20, maxd=5, mind=1.25)])
M(G, 'Brometo de ipratrópio', 'ipratropio', [F('Solução para nebulização 0,25 mg/mL (20 gotas = 0,25 mg)', [[20, '125–250 mcg (10–20 gotas) junto ao salbutamol a cada 20 minutos (3 doses)'], [999, '250–500 mcg (20–40 gotas) junto ao salbutamol a cada 20 minutos (3 doses)']])])
M(G, 'Adrenalina inalatória (crupe)', 'epinefrina', [A('Ampola 1 mg/mL (1:1.000) pura', [0.5, 0.5], 'nebulizar sem diluir; observar 2–4 horas', via='inalatório', u='mL', maxd=5)])
M(G, 'Sulfato de magnésio (asma grave)', 'magnesio', [A('Solução injetável 50% (500 mg/mL)', [25, 50], 'em 20 minutos, diluído', via='endovenoso', conc=500, maxd=2000)])
M(G, 'Dexclorfeniramina', 'dexclorfeniramina', [A('Solução oral 2 mg/5 mL (0,4 mg/mL)', [0.15, 0.15], 'a cada 8 horas', conc=0.4, tipo='dia', div=3, maxd=2, pres='Frasco de 100 mL')], 'Contraindicada em menores de 2 anos.')
M(G, 'Hidroxizina', 'hidroxizina', [A('Solução oral 2 mg/mL', [1, 2], 'a cada 8 horas', conc=2, tipo='dia', div=3, maxd=25, pres='Frasco de 120 mL')], 'Causa sonolência.')
M(G, 'Loratadina', 'loratadina', [F('Xarope 1 mg/mL', [[30, '5 mg (5 mL) via oral uma vez ao dia'], [999, '10 mg (10 mL) via oral uma vez ao dia']], pres='Frasco de 100 mL', nota='Acima de 2 anos.')])
M(G, 'Cetirizina', 'cetirizina', [F('Solução oral 1 mg/mL', [[20, '2,5 mg (2,5 mL) via oral a cada 12 horas (2 a 6 anos)'], [999, '5 mg (5 mL) a cada 12 horas ou 10 mg uma vez ao dia']], pres='Frasco de 120 mL')])

G = 'Gastrointestinais'
M(G, 'Ondansetrona', 'ondansetrona', [
  A('Solução injetável 2 mg/mL', [0.15, 0.15], 'a cada 8 horas se vômitos', via='endovenoso lento ou intramuscular', conc=2, maxd=4, pres='Ampola de 2 ou 4 mL'),
  F('Comprimido orodispersível 4 e 8 mg', [[15, '2 mg (½ comprimido de 4 mg) dissolver na boca'], [30, '4 mg dissolver na boca'], [999, '8 mg dissolver na boca']])],
  'Acima de 6 meses. Pode prolongar o QT.')
M(G, 'Bromoprida', 'bromoprida', [A('Solução oral (gotas) 4 mg/mL', [0.5, 1], 'a cada 8 horas', conc=4, tipo='dia', div=3, maxd=10, pres='Frasco de 20 mL')], 'Risco de reações extrapiramidais; evitar em menores de 1 ano.')
M(G, 'Domperidona', 'domperidona', [A('Suspensão oral 1 mg/mL', [0.25, 0.25], 'a cada 8 horas, antes das refeições', conc=1, maxd=10, pres='Frasco de 100 mL')])
M(G, 'Omeprazol', 'omeprazol', [A('Cápsula 10/20 mg ou suspensão manipulada 2 mg/mL', [1, 1], 'uma vez ao dia, em jejum', conc=2, tipo='dia', div=1, maxd=40)])
M(G, 'Simeticona', 'simeticona', [F('Gotas 75 mg/mL', [[10, '3 a 5 gotas via oral até 3 vezes ao dia'], [999, '5 a 10 gotas via oral até 3 vezes ao dia']])])
M(G, 'Lactulose', 'lactulose', [A('Xarope 667 mg/mL', [1, 2], 'por dia, divididos em 1 a 2 tomadas', u='mL', tipo='dia', div=1, maxd=60, pres='Frasco de 120 mL')])
M(G, 'Zinco (diarreia aguda)', '', [F('Solução oral 4 mg/mL ou comprimido 20 mg', [[7, '10 mg via oral uma vez ao dia por 10 dias (menores de 6 meses)'], [999, '20 mg via oral uma vez ao dia por 10 dias']])])
M(G, 'Soro de reidratação oral', '', [A('Plano B – reidratação na unidade', [50, 100], 'em 4 horas, em pequenos volumes frequentes', u='mL', maxd=4000), F('Plano A – após cada evacuação', [[10, '50–100 mL após cada evacuação'], [30, '100–200 mL após cada evacuação'], [999, 'à vontade (≈ 200–400 mL) após cada evacuação']])])

G = 'Vitaminas e minerais'
M(G, 'Sulfato ferroso', 'sulfato ferroso', [
  A('Gotas 25 mg/mL de ferro elementar (1,25 mg/gota) – profilaxia', [1, 1], 'uma vez ao dia', conc=25, gt=20, tipo='dia', div=1, maxd=60, pres='Frasco de 30 mL'),
  A('Gotas 25 mg/mL de ferro elementar – tratamento', [3, 5], 'uma vez ao dia, longe das refeições', conc=25, gt=20, tipo='dia', div=1, maxd=60)])
M(G, 'Vitamina D (colecalciferol)', 'colecalciferol', [F('Gotas (verificar UI/gota do produto)', [[999, '400 UI por dia no 1º ano; 600 UI por dia após 1 ano']])])

G = 'Neurológicos e sedação'
M(G, 'Diazepam', 'diazepam', [
  A('Solução injetável 5 mg/mL – crise convulsiva', [0.2, 0.3], 'podendo repetir 1 vez em 5 minutos', via='endovenoso lento', conc=5, maxd=10, pres='Ampola de 2 mL'),
  A('Solução injetável 5 mg/mL – via retal', [0.5, 0.5], 'dose única', via='retal', conc=5, maxd=20)])
M(G, 'Midazolam', 'midazolam', [
  A('Solução injetável 5 mg/mL – crise convulsiva', [0.2, 0.2], 'dose única, pode repetir 1 vez', via='intramuscular ou intranasal', conc=5, maxd=10),
  A('Solução injetável 5 mg/mL – sedação', [0.05, 0.1], 'titular a cada 3–5 minutos', via='endovenoso', conc=5, maxd=5)])
M(G, 'Fenobarbital', 'fenobarbital', [
  A('Solução injetável 100 mg/mL – ataque', [20, 20], 'em 20 minutos', via='endovenoso', conc=100, maxd=1000),
  A('Solução oral (gotas) 40 mg/mL (1 mg/gota) – manutenção', [3, 5], 'uma vez ao dia', conc=40, gt=40, tipo='dia', div=1, maxd=180)])
M(G, 'Fenitoína', 'fenitoina', [A('Solução injetável 50 mg/mL – ataque', [20, 20], 'diluir em SF, máximo 1 mg/kg/min', via='endovenoso', conc=50, maxd=1500)])
M(G, 'Levetiracetam', 'levetiracetam', [A('Solução injetável 100 mg/mL – ataque', [40, 60], 'em 15 minutos', via='endovenoso', conc=100, maxd=3000), A('Solução oral 100 mg/mL – manutenção', [10, 30], 'a cada 12 horas', conc=100, maxd=1500)])
M(G, 'Cetamina', 'cetamina', [A('Solução injetável 50 mg/mL', [1, 2], 'dose de indução/sedação', via='endovenoso', conc=50, maxd=150)])
M(G, 'Manitol 20%', 'manitol', [A('Solução 20% (200 mg/mL)', [500, 1000], 'em 20 minutos', via='endovenoso', conc=200, maxd=50000)])

G = 'Emergência'
M(G, 'Adrenalina', 'epinefrina', [
  A('PCR: diluir 1 mL de 1 mg/mL em 9 mL (0,1 mg/mL)', [0.01, 0.01], 'a cada 3–5 minutos', via='endovenoso ou intraósseo', conc=0.1, maxd=1),
  A('Anafilaxia: ampola 1 mg/mL pura', [0.01, 0.01], 'repetir a cada 5–15 minutos se necessário', via='intramuscular na coxa', conc=1, maxd=0.5)])
M(G, 'Atropina', 'atropina', [A('Solução injetável 0,25 mg/mL', [0.02, 0.02], 'repetir 1 vez se necessário', via='endovenoso', conc=0.25, maxd=0.5, mind=0.1)])
M(G, 'Amiodarona', 'amiodarona', [A('Solução injetável 50 mg/mL', [5, 5], 'em bolus na PCR (até 3 doses) ou em 20–60 min na taquicardia', via='endovenoso', conc=50, maxd=300)])
M(G, 'Adenosina', 'adenosina', [A('Solução injetável 3 mg/mL – 1ª dose', [0.1, 0.1], 'em bolus rápido + flush de SF', via='endovenoso', conc=3, maxd=6), A('2ª dose', [0.2, 0.2], 'em bolus rápido + flush de SF', via='endovenoso', conc=3, maxd=12)])
M(G, 'Glicose', 'glicose', [A('Glicose 10% (hipoglicemia)', [2, 5], 'em bolus', via='endovenoso', u='mL', maxd=250)])
M(G, 'Gluconato de cálcio 10%', 'gluconato calcio', [A('Solução injetável 100 mg/mL', [50, 100], 'lento, em 10 minutos', via='endovenoso', conc=100, maxd=2000)])
M(G, 'Bicarbonato de sódio 8,4%', 'bicarbonato sodio', [A('Solução injetável 1 mEq/mL', [1, 1], 'diluir 1:1 em lactentes', via='endovenoso', u='mEq', conc=1, maxd=50)])
M(G, 'Naloxona', 'naloxona', [A('Solução injetável 0,4 mg/mL', [0.1, 0.1], 'repetir a cada 2–3 minutos', via='endovenoso, intramuscular ou intranasal', conc=0.4, maxd=2)])
M(G, 'Soro fisiológico 0,9% (expansão)', 'cloreto sodio', [A('Bolus de cristaloide', [10, 20], 'em 5–20 minutos; reavaliar após cada bolus', via='endovenoso', u='mL', maxd=1000)])
M(G, 'Rocurônio', 'rocuronio', [A('Solução injetável 10 mg/mL', [1, 1.2], 'para intubação em sequência rápida', via='endovenoso', conc=10, maxd=100)])
M(G, 'Desfibrilação e cardioversão', '', [F('Energia por peso', [[999, 'calc:choque']])])

out = {'versao': '2026.12.03', 'fonte': 'Doses pediátricas de referência (Harriet Lane Handbook, Nelson, bulas registradas na ANVISA e documentos da SBP). Confirme sempre a apresentação disponível, o número de gotas por mL do fabricante, a função renal e hepática e a bula.', 'itens': D}
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data', 'doses_ped.json')
json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(D), 'medicamentos', sum(len(x['ap']) for x in D), 'apresentações')
