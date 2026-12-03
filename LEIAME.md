# JAMUMEDICINA

Guia médico de bolso (PWA instalável no Android/iPhone), em português, com base de dados brasileira e botão **Atualizar**.

## Módulos
Especialidades (33 condutas) · Flashcards · Diagnóstico diferencial (assistente por idade, sexo, região, fatores de risco e sintomas) · Prescrições · Exames laboratoriais · CID-10 (DATASUS) · Calendário vacinal · Checklists · Anotações · Diretrizes de cardiologia · Preços CMED · Bulas (monografias + registros ANVISA + link à bula oficial) · Doses pediátricas · Distúrbios hidroeletrolíticos · Intubação (SRI) · Assistente de reanimação (cronômetro, metrônomo, registro) · Infusões contínuas · Curvas de crescimento OMS · Gasometria · Guia antimicrobiano · Procedimentos · Notícias (RSS gov.br) · Interações · Calculadoras (IMC, CKD-EPI, Cockcroft-Gault, Glasgow, CURB-65, qSOFA, CHA2DS2-VASc, HAS-BLED, Wells, Child-Pugh, MELD, QTc, IG/DPP…)

## Como funciona a atualização
1. `scripts/atualizar_dados.py` baixa os dados oficiais (lista de medicamentos registrados da ANVISA e notícias do Ministério da Saúde/ANVISA), grava em `data/` e regenera `data/manifest.json`.
2. O botão **Atualizar** do app lê `manifest.json`, baixa só as bases que mudaram e guarda no aparelho (funciona offline depois).
3. No GitHub, o workflow `.github/workflows/atualizar-dados.yml` roda o script toda semana sozinho.

Para editar conteúdo clínico (doses, protocolos, antimicrobianos…), edite os JSON em `data/` e rode `python3 scripts/atualizar_dados.py --offline` para atualizar o manifest.

## Publicar (grátis) com GitHub Pages
1. Crie um repositório no GitHub e envie esta pasta.
2. Settings → Pages → "Deploy from branch" → `main` / raiz.
3. Abra o endereço no celular (Chrome) → menu ⋮ → **Instalar app**.

## Testar no computador
`python3 -m http.server 8000` nesta pasta e abra http://localhost:8000

Conteúdo de apoio para profissionais de saúde; não substitui a bula oficial nem o julgamento clínico.
