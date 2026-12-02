/* JAMUMEDICINA – módulos adicionais: DiagnApp, Prescrições, Exames, CID-10, Vacinas, Checklists, Anotações e escores extras */
'use strict';

const copiarTexto = (t, msg = 'Copiado') => { try { navigator.clipboard.writeText(t).then(() => toast('📋 ' + msg), () => toast('Não foi possível copiar')); } catch { toast('Não foi possível copiar'); } };

/* ===================== DiagnApp (sem IA: base de regras) ===================== */
registrar({
  id: 'diagnapp', nome: 'DiagnApp', icone: '🧠', cor: '#ef7d12',
  render() {
    const D = DB.diagnapp || {}, S = D.sintomas || {};
    return `<h1>DiagnApp – diagnóstico diferencial</h1>
      <p class="mut" style="font-size:13px">Marque os sinais e sintomas presentes. A lista é ordenada pela compatibilidade com cada condição.</p>
      <input id="dgF" type="search" placeholder="Filtrar sintomas">
      <div class="card" id="dgS" style="max-height:340px;overflow:auto">${Object.entries(S).map(([k, t]) => `<label class="chk" data-t="${esc(norm(t))}"><input type="checkbox" value="${esc(k)}"> ${esc(t)}</label>`).join('')}</div>
      <div class="lin"><button class="bt sec" id="dgLimpar">Limpar</button></div>
      <div id="dgR"></div><p class="aviso">${esc(D.fonte || '')}</p>`;
  },
  depois() {
    const D = DB.diagnapp || {}, S = D.sintomas || {};
    const calc = () => {
      const sel = $$('#dgS input:checked').map(i => i.value);
      if (!sel.length) { $('#dgR').innerHTML = '<div class="card mut">Selecione ao menos um sintoma.</div>'; return; }
      const res = (D.condicoes || []).map(c => {
        const tot = Object.values(c.s).reduce((a, b) => a + b, 0);
        const hit = sel.filter(k => c.s[k]).reduce((a, k) => a + c.s[k], 0);
        const extras = sel.filter(k => !c.s[k]).length;
        const sc = hit / tot - extras * 0.04;
        return {c, sc, hit, ok: sel.filter(k => c.s[k]), falta: Object.keys(c.s).filter(k => !sel.includes(k))};
      }).filter(r => r.hit > 0).sort((a, b) => b.sc - a.sc).slice(0, 12);
      $('#dgR').innerHTML = `<h2>Hipóteses (${res.length})</h2>` + res.map(r => `<div class="card">
        <b>${esc(r.c.nome)}</b> <span class="tag">CID ${esc(r.c.cid)}</span>
        <div class="barra" style="margin:8px 0"><div style="width:${Math.max(4, Math.min(100, r.sc * 100)).toFixed(0)}%"></div></div>
        <small class="mut">Presentes: ${r.ok.map(k => esc(S[k])).join(', ')}${r.falta.length ? '<br>Pesquisar também: ' + r.falta.map(k => esc(S[k])).join(', ') : ''}</small>
        <p style="margin:6px 0"><b>⚠️ Alarme:</b> ${esc(r.c.alarme)}</p><p style="margin:6px 0"><b>Investigação:</b> ${esc(r.c.exames)}</p></div>`).join('');
    };
    $('#dgS').onchange = calc;
    $('#dgF').oninput = e => { const q = norm(e.target.value); $$('#dgS label').forEach(l => l.hidden = q && !l.dataset.t.includes(q)); };
    $('#dgLimpar').onclick = () => { $$('#dgS input').forEach(i => i.checked = false); calc(); };
    calc();
  }
});

/* ===================== Prescrições ===================== */
registrar({
  id: 'prescricoes', nome: 'Prescrições', icone: '📝', cor: '#3a6fd8',
  render(sub) {
    const it = DB.prescricoes?.itens || [];
    if (sub[0] !== undefined) {
      const p = it[+sub[0]]; if (!p) return '<p>Não encontrado.</p>';
      return `<div class="card">${botaoFav('#/m/prescricoes/' + sub[0], p.titulo)}<span class="tag">${esc(p.grupo)}</span><h1>${esc(p.titulo)}</h1>
        <pre style="white-space:pre-wrap;font:inherit;line-height:1.6">${esc(p.texto)}</pre>
        <button class="bt" id="prCopiar">📋 Copiar prescrição</button></div><p class="aviso">${esc(DB.prescricoes.fonte)}</p>`;
    }
    const g = {}; it.forEach((p, i) => (g[p.grupo] = g[p.grupo] || []).push([p, i]));
    return `<h1>Prescrições</h1><input id="psQ" type="search" placeholder="Filtrar"><div id="psL">${Object.entries(g).map(([k, l]) => `<h2>${esc(k)}</h2><ul class="lista card">${l.map(([p, i]) => `<li data-t="${esc(norm(p.titulo))}"><a href="#/m/prescricoes/${i}">${esc(p.titulo)}</a></li>`).join('')}</ul>`).join('')}</div>`;
  },
  depois(sub) {
    if (sub[0] !== undefined) { const p = DB.prescricoes.itens[+sub[0]]; if (p) $('#prCopiar').onclick = () => copiarTexto(p.titulo + '\n\n' + p.texto, 'Prescrição copiada'); return; }
    $('#psQ').oninput = e => { const q = norm(e.target.value); $$('#psL li').forEach(l => l.hidden = q && !l.dataset.t.includes(q)); };
  }
});

/* ===================== Exames laboratoriais ===================== */
registrar({
  id: 'exames', nome: 'Exames Laboratoriais', icone: '🔬', cor: '#7a4bc4',
  render() {
    return `<h1>Exames – valores de referência</h1><input id="exQ" type="search" placeholder="Ex.: potássio, TSH, ferritina"><div id="exL"></div><p class="aviso">${esc(DB.exames?.fonte || '')}</p>`;
  },
  depois() {
    const f = () => {
      const q = norm($('#exQ').value), g = {};
      (DB.exames?.itens || []).filter(e => !q || norm(e.n + ' ' + e.g).includes(q)).forEach(e => (g[e.g] = g[e.g] || []).push(e));
      $('#exL').innerHTML = Object.entries(g).map(([k, l]) => `<h2>${esc(k)}</h2><div class="card"><table>${l.map(e => `<tr><td><b>${esc(e.n)}</b><br>${esc(e.v)}${e.i ? `<br><small class="mut">${esc(e.i)}</small>` : ''}</td></tr>`).join('')}</table></div>`).join('') || '<p class="mut">Nada encontrado.</p>';
    };
    $('#exQ').oninput = f; f();
  }
});

/* ===================== CID-10 ===================== */
registrar({
  id: 'cid', nome: 'CID-10', icone: '🏷️', cor: '#5a6b78',
  render() {
    const C = DB.cid10 || {};
    return `<h1>CID-10</h1><p class="mut" style="font-size:13px">${(C.itens || []).length.toLocaleString('pt-BR')} códigos · ${esc(C.fonte || '')}</p>
      <input id="cdQ2" type="search" placeholder="Código ou doença (ex.: I10, dengue, pneumonia)">
      ${sel('cdC', 'Capítulo', [['', 'Todos'], ...(C.capitulos || []).map(c => [c[0], `${c[1]} – ${c[2]} (${c[3]}–${c[4]})`])])}
      <ul class="lista card" id="cdL2"></ul>`;
  },
  depois() {
    const f = () => {
      const q = norm($('#cdQ2').value).trim(), cap = $('#cdC').value, termos = q.split(/\s+/).filter(Boolean);
      const it = DB.cid10?.itens || [], out = [];
      if (!q && !cap) { $('#cdL2').innerHTML = '<li class="it mut">Digite um código ou nome, ou escolha um capítulo.</li>'; return; }
      for (let i = 0; i < it.length && out.length < 150; i++) {
        const c = it[i]; if (cap && String(c[2]) !== cap) continue;
        const h = norm(c[0] + ' ' + c[0].replace('.', '') + ' ' + c[1]);
        if (termos.every(t => h.includes(t))) out.push(c);
      }
      $('#cdL2').innerHTML = out.map(c => `<li class="it"><b>${esc(c[0])}</b> ${esc(c[1])} <a href="#" data-cp="${esc(c[0] + ' – ' + c[1])}" style="float:right">copiar</a></li>`).join('') || '<li class="it mut">Nada encontrado.</li>';
    };
    $('#cdQ2').oninput = f; $('#cdC').onchange = f;
    $('#cdL2').onclick = e => { const c = e.target.dataset.cp; if (c) { e.preventDefault(); copiarTexto(c, 'CID copiado'); } };
    f();
  }
});

/* ===================== Vacinas ===================== */
registrar({
  id: 'vacinas', nome: 'Calendário Vacinal', icone: '💉', cor: '#1f9e8f',
  render() {
    const V = DB.vacinas || {};
    return `<h1>Calendário de vacinação (PNI)</h1>` + (V.grupos || []).map(g => `<h2>${esc(g.grupo)}</h2><div class="card"><table>${g.itens.map(([a, b]) => `<tr><td style="width:34%"><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</table></div>`).join('') +
      `<p><a class="bt" style="display:inline-block;text-decoration:none" target="_blank" rel="noopener" href="${esc(V.link || '#')}">Calendário oficial (Ministério da Saúde)</a></p><p class="aviso">${esc(V.fonte || '')}</p>`;
  }
});

/* ===================== Checklists ===================== */
registrar({
  id: 'checklists', nome: 'Checklists', icone: '✅', cor: '#1d5fa8',
  render(sub) {
    const it = DB.checklists?.itens || [];
    if (sub[0] !== undefined) {
      const c = it[+sub[0]]; if (!c) return '<p>Não encontrado.</p>';
      return `<div class="card">${botaoFav('#/m/checklists/' + sub[0], c.titulo)}<h1>${esc(c.titulo)}</h1>${c.passos.map((p, i) => `<label class="chk"><input type="checkbox"> ${i + 1}. ${esc(p)}</label>`).join('')}
        <p class="mut" id="ckP"></p><button class="bt sec" id="ckZ">Desmarcar tudo</button></div><p class="aviso">${esc(DB.checklists.fonte)}</p>`;
    }
    return `<h1>Checklists</h1><ul class="lista card">${it.map((c, i) => `<li><a href="#/m/checklists/${i}">${esc(c.titulo)}<br><small>${c.passos.length} itens</small></a></li>`).join('')}</ul>`;
  },
  depois(sub) {
    if (sub[0] === undefined) return;
    const card = $('#ckP').parentElement;
    const f = () => { const t = $$('.chk input', card), m = t.filter(x => x.checked).length; $('#ckP').textContent = `${m} de ${t.length} concluídos`; };
    card.addEventListener('change', f); $('#ckZ').onclick = () => { $$('#app .chk input').forEach(x => x.checked = false); f(); }; f();
  }
});

/* ===================== Anotações ===================== */
registrar({
  id: 'notas', nome: 'Anotações', icone: '🗒️', cor: '#c9a227',
  render() {
    return `<h1>Minhas anotações</h1><div class="card"><input id="ntT" placeholder="Título"><textarea id="ntX" rows="5" placeholder="Escreva sua anotação" style="margin-top:8px"></textarea>
      <div class="lin" style="margin-top:8px"><button class="bt" id="ntS">Salvar</button><button class="bt sec" id="ntE">Copiar todas</button></div></div>
      <input id="ntQ" type="search" placeholder="Buscar nas anotações"><div id="ntL"></div>
      <p class="aviso">As anotações ficam salvas somente neste aparelho.</p>`;
  },
  depois() {
    let ed = null;
    const L = () => cfg.get('notas', []);
    const f = () => {
      const q = norm($('#ntQ').value);
      $('#ntL').innerHTML = L().map((n, i) => [n, i]).filter(([n]) => !q || norm(n.t + ' ' + n.x).includes(q)).map(([n, i]) => `<div class="card"><b>${esc(n.t || 'Sem título')}</b> <small class="mut">${esc(new Date(n.d).toLocaleString('pt-BR'))}</small>
        <p style="white-space:pre-wrap">${esc(n.x)}</p><div class="lin"><button class="bt sec" data-ed="${i}">Editar</button><button class="bt mau" data-rm="${i}">Excluir</button></div></div>`).join('') || '<p class="mut">Nenhuma anotação.</p>';
      $$('[data-rm]').forEach(b => confirmarToque(b, () => { const l = L(); l.splice(+b.dataset.rm, 1); cfg.set('notas', l); f(); }));
    };
    $('#ntS').onclick = () => {
      const t = $('#ntT').value.trim(), x = $('#ntX').value.trim(); if (!t && !x) return;
      const l = L(); const n = {t, x, d: Date.now()}; if (ed !== null) l[ed] = n; else l.unshift(n);
      cfg.set('notas', l); ed = null; $('#ntT').value = $('#ntX').value = ''; $('#ntS').textContent = 'Salvar'; toast('Anotação salva'); f();
    };
    $('#ntL').addEventListener('click', e => { const i = e.target.dataset.ed; if (i !== undefined) { const n = L()[+i]; ed = +i; $('#ntT').value = n.t; $('#ntX').value = n.x; $('#ntS').textContent = 'Salvar alteração'; window.scrollTo(0, 0); } });
    $('#ntE').onclick = () => copiarTexto(L().map(n => `# ${n.t}\n${n.x}`).join('\n\n'), 'Anotações copiadas');
    $('#ntQ').oninput = f; f();
  }
});

/* ===================== Escores e calculadoras extras ===================== */
Object.assign(CALC, {
  // Cardiologia
  heart: {cat: 'Cardiologia', t: 'HEART (dor torácica)', s: [
    ['História', [[0, 'Pouco suspeita'], [1, 'Moderadamente suspeita'], [2, 'Altamente suspeita']]],
    ['ECG', [[0, 'Normal'], [1, 'Alteração de repolarização inespecífica'], [2, 'Infra de ST significativo']]],
    ['Idade', [[0, '< 45 anos'], [1, '45–64 anos'], [2, '≥ 65 anos']]],
    ['Fatores de risco', [[0, 'Nenhum'], [1, '1–2 fatores'], [2, '≥ 3 ou aterosclerose conhecida']]],
    ['Troponina', [[0, '≤ limite normal'], [1, '1–3x o limite'], [2, '> 3x o limite']]]],
    f: s => s <= 3 ? 'Baixo risco (MACE ~1,7%) – considerar alta com seguimento' : s <= 6 ? 'Risco intermediário (~12–17%) – observação e investigação' : 'Alto risco (~50–65%) – estratégia invasiva precoce'},
  timi: {cat: 'Cardiologia', t: 'TIMI (SCA sem supra)', e: ESC(['Idade ≥ 65 anos', '≥ 3 fatores de risco para DAC', 'Estenose coronariana conhecida ≥ 50%', 'Uso de AAS nos últimos 7 dias', '≥ 2 episódios de angina em 24h', 'Desvio de ST ≥ 0,5 mm', 'Marcador de necrose positivo'], s => `Risco de eventos em 14 dias: ${['4,7', '4,7', '8,3', '13,2', '19,9', '26,2', '40,9', '40,9'][s]}% ${s >= 3 ? '– considerar estratégia invasiva' : ''}`)},
  killip: {cat: 'Cardiologia', t: 'Killip-Kimball (IAM)', s: [['Classe', [[1, 'I – sem sinais de IC'], [2, 'II – estertores basais, B3, turgência jugular'], [3, 'III – edema agudo de pulmão'], [4, 'IV – choque cardiogênico']]]], f: s => `Mortalidade hospitalar aproximada: ${['', '6%', '17%', '38%', '67–81%'][s]}`},
  lee: {cat: 'Cardiologia', t: 'Risco cardíaco pré-operatório (Lee/RCRI)', e: ESC(['Cirurgia de alto risco (intraperitoneal, intratorácica, vascular suprainguinal)', 'Doença arterial coronariana', 'Insuficiência cardíaca', 'Doença cerebrovascular', 'Diabetes em uso de insulina', 'Creatinina > 2 mg/dL'], s => `Classe ${['I', 'II', 'III', 'IV'][Math.min(s, 3)]} – risco de eventos cardíacos maiores ${['3,9%', '6,0%', '10,1%', '15%'][Math.min(s, 3)]}`)},
  ldl: {cat: 'Cardiologia', t: 'LDL (Friedewald)', h: campo('a', 'Colesterol total (mg/dL)') + campo('b', 'HDL (mg/dL)') + campo('c', 'Triglicerídeos (mg/dL)'), c: () => { const t = v('a'), h = v('b'), g = v('c'); if (!(t && h && g)) return; if (g >= 400) return 'TG ≥ 400: Friedewald não é válido (dosar LDL direto).'; return `LDL: <b>${fmt(t - h - g / 5, 0)} mg/dL</b> · Não-HDL: <b>${fmt(t - h, 0)} mg/dL</b>`; }},
  // Pneumologia / emergência
  wellsTvp: {cat: 'Pneumologia/Vascular', t: 'Wells para TVP', e: ESC(['Câncer ativo', 'Paralisia, paresia ou imobilização gessada recente de MMII', 'Acamado ≥ 3 dias ou cirurgia maior em 12 semanas', 'Dor à palpação no trajeto venoso profundo', 'Edema de todo o membro', 'Panturrilha > 3 cm maior que a contralateral', 'Edema com cacifo no membro sintomático', 'Veias superficiais colaterais (não varicosas)', 'TVP prévia documentada', ['Diagnóstico alternativo tão ou mais provável', -2]], s => s >= 2 ? 'TVP provável – Doppler venoso' : 'TVP improvável – D-dímero; se positivo, Doppler')},
  perc: {cat: 'Pneumologia/Vascular', t: 'PERC (exclusão de TEP)', e: ESC(['Idade ≥ 50 anos', 'FC ≥ 100 bpm', 'SpO2 < 95%', 'Hemoptise', 'Uso de estrogênio', 'TVP/TEP prévio', 'Edema unilateral de membro inferior', 'Cirurgia ou trauma com internação em 4 semanas'], s => s === 0 ? 'PERC negativo: em baixa probabilidade clínica, TEP excluído sem D-dímero' : 'PERC positivo: prosseguir investigação (D-dímero/angio-TC)')},
  padua: {cat: 'Pneumologia/Vascular', t: 'Pádua (profilaxia de TEV clínico)', e: ESC([['Câncer ativo', 3], ['TEV prévio', 3], ['Mobilidade reduzida ≥ 3 dias', 3], ['Trombofilia conhecida', 3], ['Trauma ou cirurgia ≤ 1 mês', 2], 'Idade ≥ 70 anos', 'Insuficiência cardíaca ou respiratória', 'IAM ou AVC isquêmico', 'Infecção aguda ou doença reumatológica', 'Obesidade (IMC ≥ 30)', 'Tratamento hormonal'], s => s >= 4 ? 'Alto risco – indicar profilaxia farmacológica (se sem contraindicação)' : 'Baixo risco – profilaxia farmacológica não indicada')},
  aa: {cat: 'Pneumologia/Vascular', t: 'Gradiente alvéolo-arterial e P/F', h: campo('a', 'FiO2 (%)', 'value="21"') + campo('b', 'PaO2 (mmHg)') + campo('c', 'PaCO2 (mmHg)') + campo('e', 'Idade (anos)'), c: () => { const fi = v('a') / 100, po = v('b'), pc = v('c'), id = v('e'); if (!(fi && po && pc)) return; const pa = fi * (760 - 47) - pc / 0.8, g = pa - po; return `PAO2: ${fmt(pa, 0)} · Gradiente A-a: <b>${fmt(g, 0)} mmHg</b>${id ? ` (esperado ≤ ${fmt(id / 4 + 4, 0)})` : ''}<br>P/F: <b>${fmt(po / fi, 0)}</b> ${po / fi < 100 ? '(SDRA grave)' : po / fi < 200 ? '(moderada)' : po / fi < 300 ? '(leve)' : ''}`; }},
  news2: {cat: 'Emergência/UTI', t: 'NEWS2', h: campo('a', 'Frequência respiratória') + campo('b', 'SpO2 (%)') + sel('c', 'O2 suplementar', [['0', 'Não (ar ambiente)'], ['2', 'Sim']]) + campo('e', 'PAS (mmHg)') + campo('f', 'FC (bpm)') + sel('d', 'Consciência', [['0', 'Alerta'], ['3', 'Confusão nova / voz / dor / não responde']]) + campo('g', 'Temperatura (°C)'),
    c: () => { const fr = v('a'), sp = v('b'), pas = v('e'), fc = v('f'), t = v('g'); if (![fr, sp, pas, fc, t].every(isFinite)) return; const p = [fr <= 8 ? 3 : fr <= 11 ? 1 : fr <= 20 ? 0 : fr <= 24 ? 2 : 3, sp <= 91 ? 3 : sp <= 93 ? 2 : sp <= 95 ? 1 : 0, +$('#c').value, pas <= 90 ? 3 : pas <= 100 ? 2 : pas <= 110 ? 1 : pas <= 219 ? 0 : 3, fc <= 40 ? 3 : fc <= 50 ? 1 : fc <= 90 ? 0 : fc <= 110 ? 1 : fc <= 130 ? 2 : 3, +$('#d').value, t <= 35 ? 3 : t <= 36 ? 1 : t <= 38 ? 0 : t <= 39 ? 1 : 2]; const s = p.reduce((a, b) => a + b, 0), tres = p.some(x => x === 3); return `NEWS2: <b>${s}</b> — ${s >= 7 ? 'risco ALTO: avaliação de emergência / UTI' : s >= 5 ? 'risco MÉDIO: avaliação médica urgente' : tres ? 'baixo-médio (parâmetro isolado = 3): avaliação médica' : 'risco baixo'}`; }},
  sirs: {cat: 'Emergência/UTI', t: 'SIRS', e: ESC(['Temperatura > 38 °C ou < 36 °C', 'FC > 90 bpm', 'FR > 20 irpm ou PaCO2 < 32 mmHg', 'Leucócitos > 12.000, < 4.000 ou > 10% bastões'], s => s >= 2 ? 'SIRS presente' : 'Critérios de SIRS ausentes')},
  sofa: {cat: 'Emergência/UTI', t: 'SOFA', s: [
    ['Respiratório (PaO2/FiO2)', [[0, '≥ 400'], [1, '< 400'], [2, '< 300'], [3, '< 200 com suporte ventilatório'], [4, '< 100 com suporte ventilatório']]],
    ['Coagulação (plaquetas ×10³)', [[0, '≥ 150'], [1, '< 150'], [2, '< 100'], [3, '< 50'], [4, '< 20']]],
    ['Fígado (bilirrubina mg/dL)', [[0, '< 1,2'], [1, '1,2–1,9'], [2, '2,0–5,9'], [3, '6,0–11,9'], [4, '≥ 12']]],
    ['Cardiovascular', [[0, 'PAM ≥ 70'], [1, 'PAM < 70'], [2, 'Dopamina ≤ 5 ou dobutamina'], [3, 'Dopamina > 5 ou nora/adrenalina ≤ 0,1'], [4, 'Dopamina > 15 ou nora/adrenalina > 0,1']]],
    ['SNC (Glasgow)', [[0, '15'], [1, '13–14'], [2, '10–12'], [3, '6–9'], [4, '< 6']]],
    ['Renal (creatinina mg/dL ou diurese)', [[0, '< 1,2'], [1, '1,2–1,9'], [2, '2,0–3,4'], [3, '3,5–4,9 ou < 500 mL/dia'], [4, '≥ 5 ou < 200 mL/dia']]]],
    f: s => `Aumento ≥ 2 pontos em relação à basal = disfunção orgânica (sepse). Mortalidade cresce com a pontuação (> 11: > 80%).`},
  parkland: {cat: 'Emergência/UTI', t: 'Queimados – Parkland', h: campo('a', 'Peso (kg)') + campo('b', 'Superfície corporal queimada (% – 2º e 3º graus)'), c: () => { const p = v('a'), q = v('b'); if (!(p && q)) return; const t = 4 * p * q; return `Ringer lactato em 24h: <b>${fmt(t, 0)} mL</b> (4 mL/kg/%)<br>Primeiras 8h: <b>${fmt(t / 2, 0)} mL</b> (${fmt(t / 16, 0)} mL/h) · 16h seguintes: ${fmt(t / 2, 0)} mL (${fmt(t / 32, 0)} mL/h)<br><small class="mut">Fórmula modificada (2 mL/kg/%) também aceita; titular por diurese 0,5 mL/kg/h.</small>`; }},
  nexus: {cat: 'Emergência/UTI', t: 'NEXUS (imagem de coluna cervical)', e: ESC(['Dor à palpação na linha média posterior', 'Déficit neurológico focal', 'Alteração do nível de consciência', 'Sinais de intoxicação', 'Lesão dolorosa que distrai'], s => s ? 'Indicada imagem da coluna cervical' : 'Imagem não necessária (todos os critérios ausentes)')},
  ottawa: {cat: 'Emergência/UTI', t: 'Regras de Ottawa (tornozelo/pé)', e: ESC(['Dor na região maleolar + dor na borda posterior/ponta do maléolo lateral (6 cm distais)', 'Dor na região maleolar + dor na borda posterior/ponta do maléolo medial', 'Dor no mediopé + dor na base do 5º metatarso', 'Dor no mediopé + dor no navicular', 'Incapacidade de dar 4 passos (no trauma e no PS)'], s => s ? 'Indicado RX' : 'RX não necessário')},
  // Neurologia
  nihss: {cat: 'Neurologia', t: 'NIHSS', s: [
    ['1a Nível de consciência', [[0, 'Alerta'], [1, 'Desperta a estímulo leve'], [2, 'Só a estímulo repetido/doloroso'], [3, 'Não responde']]],
    ['1b Perguntas (mês, idade)', [[0, 'Ambas corretas'], [1, 'Uma correta'], [2, 'Nenhuma']]],
    ['1c Comandos (olhos, mão)', [[0, 'Ambos'], [1, 'Um'], [2, 'Nenhum']]],
    ['2 Olhar conjugado', [[0, 'Normal'], [1, 'Paralisia parcial'], [2, 'Desvio forçado']]],
    ['3 Campos visuais', [[0, 'Normal'], [1, 'Hemianopsia parcial'], [2, 'Hemianopsia completa'], [3, 'Bilateral/cegueira']]],
    ['4 Paralisia facial', [[0, 'Normal'], [1, 'Leve'], [2, 'Parcial'], [3, 'Completa']]],
    ['5a Motor braço esquerdo', [[0, 'Sem queda'], [1, 'Queda antes de 10 s'], [2, 'Algum esforço contra gravidade'], [3, 'Sem esforço contra gravidade'], [4, 'Nenhum movimento']]],
    ['5b Motor braço direito', [[0, 'Sem queda'], [1, 'Queda antes de 10 s'], [2, 'Algum esforço contra gravidade'], [3, 'Sem esforço contra gravidade'], [4, 'Nenhum movimento']]],
    ['6a Motor perna esquerda', [[0, 'Sem queda'], [1, 'Queda antes de 5 s'], [2, 'Algum esforço contra gravidade'], [3, 'Sem esforço contra gravidade'], [4, 'Nenhum movimento']]],
    ['6b Motor perna direita', [[0, 'Sem queda'], [1, 'Queda antes de 5 s'], [2, 'Algum esforço contra gravidade'], [3, 'Sem esforço contra gravidade'], [4, 'Nenhum movimento']]],
    ['7 Ataxia de membros', [[0, 'Ausente'], [1, 'Em 1 membro'], [2, 'Em 2 membros']]],
    ['8 Sensibilidade', [[0, 'Normal'], [1, 'Perda leve a moderada'], [2, 'Perda grave/total']]],
    ['9 Linguagem', [[0, 'Normal'], [1, 'Afasia leve a moderada'], [2, 'Afasia grave'], [3, 'Mudo/afasia global']]],
    ['10 Disartria', [[0, 'Normal'], [1, 'Leve a moderada'], [2, 'Grave']]],
    ['11 Extinção/negligência', [[0, 'Ausente'], [1, 'Em uma modalidade'], [2, 'Profunda/em mais de uma']]]],
    f: s => s === 0 ? 'Sem déficit' : s <= 4 ? 'AVC leve' : s <= 15 ? 'AVC moderado' : s <= 20 ? 'AVC moderado a grave' : 'AVC grave'},
  abcd2: {cat: 'Neurologia', t: 'ABCD² (AIT)', s: [['Idade', [[0, '< 60 anos'], [1, '≥ 60 anos']]], ['PA na avaliação', [[0, '< 140/90'], [1, '≥ 140/90']]], ['Clínica', [[0, 'Outros'], [1, 'Alteração da fala sem fraqueza'], [2, 'Fraqueza unilateral']]], ['Duração', [[0, '< 10 min'], [1, '10–59 min'], [2, '≥ 60 min']]], ['Diabetes', [[0, 'Não'], [1, 'Sim']]]],
    f: s => `Risco de AVC em 2 dias: ${s <= 3 ? 'baixo (~1%)' : s <= 5 ? 'moderado (~4%)' : 'alto (~8%)'}`},
  // Gastro
  alvarado: {cat: 'Gastroenterologia', t: 'Alvarado (apendicite)', e: ESC(['Dor migratória para FID', 'Anorexia', 'Náuseas/vômitos', ['Dor à palpação em FID', 2], 'Descompressão brusca positiva', 'Temperatura ≥ 37,3 °C', ['Leucocitose > 10.000', 2], 'Desvio à esquerda (> 75% neutrófilos)'], s => s >= 7 ? 'Apendicite provável – avaliação cirúrgica' : s >= 5 ? 'Compatível – imagem/observação' : 'Improvável')},
  gbs: {cat: 'Gastroenterologia', t: 'Glasgow-Blatchford (HDA)', h: campo('a', 'Ureia (mg/dL)') + campo('b', 'Hemoglobina (g/dL)') + sel('d', 'Sexo', [['m', 'Masculino'], ['f', 'Feminino']]) + campo('e', 'PAS (mmHg)') + campo('f', 'FC (bpm)') + `<label class="chk"><input type="checkbox" id="g1"> Melena</label><label class="chk"><input type="checkbox" id="g2"> Síncope</label><label class="chk"><input type="checkbox" id="g3"> Doença hepática</label><label class="chk"><input type="checkbox" id="g4"> Insuficiência cardíaca</label>`,
    c: () => { const u = v('a') / 6.006, hb = v('b'), pas = v('e'), fc = v('f'), m = $('#d').value === 'm'; if (![u, hb, pas, fc].every(isFinite)) return; let s = u >= 25 ? 6 : u >= 10 ? 4 : u >= 8 ? 3 : u >= 6.5 ? 2 : 0; s += m ? (hb < 10 ? 6 : hb < 12 ? 3 : hb < 13 ? 1 : 0) : (hb < 10 ? 6 : hb < 12 ? 1 : 0); s += pas < 90 ? 3 : pas < 100 ? 2 : pas < 110 ? 1 : 0; s += fc >= 100 ? 1 : 0; s += ($('#g1').checked ? 1 : 0) + ($('#g2').checked ? 2 : 0) + ($('#g3').checked ? 2 : 0) + ($('#g4').checked ? 2 : 0); return `Glasgow-Blatchford: <b>${s}</b> — ${s <= 1 ? 'muito baixo risco: considerar manejo ambulatorial' : 'necessita avaliação/EDA hospitalar'}`; }},
  bisap: {cat: 'Gastroenterologia', t: 'BISAP (pancreatite)', e: ESC(['Ureia > 53 mg/dL (BUN > 25)', 'Alteração do estado mental', 'SIRS', 'Idade > 60 anos', 'Derrame pleural'], s => s >= 3 ? 'Alto risco de mortalidade (≥ 3)' : 'Baixo risco')},
  // Infecto / ORL
  centor: {cat: 'Infectologia', t: 'Centor / McIsaac (faringite)', s: [['Febre > 38 °C', [[0, 'Não'], [1, 'Sim']]], ['Ausência de tosse', [[0, 'Não'], [1, 'Sim']]], ['Adenomegalia cervical anterior dolorosa', [[0, 'Não'], [1, 'Sim']]], ['Exsudato ou edema amigdaliano', [[0, 'Não'], [1, 'Sim']]], ['Idade', [[1, '3–14 anos'], [0, '15–44 anos'], [-1, '≥ 45 anos']]]],
    f: s => s <= 1 ? 'Não testar nem tratar' : s <= 3 ? 'Teste rápido/cultura; tratar se positivo' : 'Teste rápido ou tratamento empírico'},
  // Nefro
  fena: {cat: 'Nefrologia', t: 'FENa / FEUreia', h: campo('a', 'Sódio urinário') + campo('b', 'Creatinina urinária') + campo('c', 'Sódio sérico') + campo('e', 'Creatinina sérica') + campo('f', 'Ureia urinária (opcional)') + campo('g', 'Ureia sérica (opcional)'),
    c: () => { const un = v('a'), uc = v('b'), pn = v('c'), pc = v('e'), uu = v('f'), pu = v('g'); if (!(un && uc && pn && pc)) return; const fe = un * pc / (pn * uc) * 100; let s = `FENa: <b>${fmt(fe, 2)}%</b> — ${fe < 1 ? 'sugere pré-renal' : fe > 2 ? 'sugere NTA' : 'indeterminado'}`; if (uu && pu) { const fu = uu * pc / (pu * uc) * 100; s += `<br>FEUreia: <b>${fmt(fu, 1)}%</b> — ${fu < 35 ? 'pré-renal' : 'renal'}`; } return s; }},
  schwartz: {cat: 'Nefrologia', t: 'TFG pediátrica (Schwartz)', h: campo('a', 'Estatura (cm)') + campo('b', 'Creatinina (mg/dL)'), c: () => { const h = v('a'), c = v('b'); if (!(h && c)) return; return `TFG: <b>${fmt(0.413 * h / c, 0)} mL/min/1,73m²</b>`; }},
  // Pediatria / Obstetrícia
  hvped: {cat: 'Pediatria', t: 'Hidratação venosa pediátrica', h: campo('a', 'Peso (kg)') + sel('b', 'Desidratação', [['0', 'Sem desidratação (só manutenção)'], ['5', 'Leve/moderada (~5%)'], ['10', 'Grave (~10%)']]),
    c: () => { const p = v('a'), d = v('b'); if (!(p > 0)) return; const m = p <= 10 ? 100 * p : p <= 20 ? 1000 + 50 * (p - 10) : 1500 + 20 * (p - 20); let s = `Manutenção (Holliday-Segar): <b>${fmt(m, 0)} mL/dia</b> = ${fmt(m / 24, 1)} mL/h<br><small class="mut">Solução isotônica (SF 0,9% ou balanceada) com glicose 5%; KCl 20 mEq/L após diurese.</small>`; if (d > 0) s += `<br>Déficit estimado: <b>${fmt(p * d * 10, 0)} mL</b><br>Expansão: SF 0,9% <b>${fmt(p * 20, 0)} mL</b> (20 mL/kg) em 20–30 min, reavaliar e repetir se necessário (máx. 60 mL/kg na 1ª hora, cuidado em cardiopatas/desnutridos).`; return s; }},
  apgar: {cat: 'Pediatria', t: 'Apgar', s: [['Frequência cardíaca', [[0, 'Ausente'], [1, '< 100 bpm'], [2, '≥ 100 bpm']]], ['Respiração', [[0, 'Ausente'], [1, 'Irregular/fraca'], [2, 'Choro forte']]], ['Tônus muscular', [[0, 'Flácido'], [1, 'Alguma flexão'], [2, 'Movimento ativo']]], ['Irritabilidade reflexa', [[0, 'Ausente'], [1, 'Careta'], [2, 'Choro/espirro']]], ['Cor', [[0, 'Cianose/palidez'], [1, 'Extremidades cianóticas'], [2, 'Rosado']]]], f: s => s >= 7 ? 'Normal' : s >= 4 ? 'Asfixia moderada' : 'Asfixia grave'},
  silverman: {cat: 'Pediatria', t: 'Boletim de Silverman-Andersen', s: [['Tiragem intercostal', [[0, 'Ausente'], [1, 'Discreta'], [2, 'Intensa']]], ['Retração xifoide', [[0, 'Ausente'], [1, 'Discreta'], [2, 'Intensa']]], ['Batimento de asa nasal', [[0, 'Ausente'], [1, 'Discreto'], [2, 'Intenso']]], ['Gemido expiratório', [[0, 'Ausente'], [1, 'Audível com estetoscópio'], [2, 'Audível sem estetoscópio']]], ['Movimento tórax/abdome', [[0, 'Sincrônico'], [1, 'Declínio inspiratório do tórax'], [2, 'Balancim']]]], f: s => s === 0 ? 'Sem desconforto respiratório' : s <= 3 ? 'Desconforto leve' : s <= 6 ? 'Desconforto moderado' : 'Desconforto grave'},
  westley: {cat: 'Pediatria', t: 'Westley (crupe)', s: [['Nível de consciência', [[0, 'Normal'], [5, 'Desorientado']]], ['Cianose', [[0, 'Nenhuma'], [4, 'Com agitação'], [5, 'Em repouso']]], ['Estridor', [[0, 'Nenhum'], [1, 'Com agitação'], [2, 'Em repouso']]], ['Entrada de ar', [[0, 'Normal'], [1, 'Diminuída'], [2, 'Muito diminuída']]], ['Retrações', [[0, 'Nenhuma'], [1, 'Leves'], [2, 'Moderadas'], [3, 'Graves']]]], f: s => s <= 2 ? 'Leve – dexametasona dose única' : s <= 7 ? 'Moderada – dexametasona + adrenalina nebulizada' : s <= 11 ? 'Grave – adrenalina + dexametasona, considerar UTI' : 'Insuficiência respiratória iminente'},
  capurro: {cat: 'Pediatria', t: 'Capurro somático (idade gestacional do RN)', s: [['Textura da pele', [[0, 'Muito fina, gelatinosa'], [5, 'Fina e lisa'], [10, 'Algo mais grossa, descamação superficial'], [15, 'Grossa, sulcos superficiais'], [20, 'Grossa, apergaminhada, sulcos profundos']]], ['Forma da orelha', [[0, 'Chata, disforme'], [8, 'Borda parcialmente encurvada'], [16, 'Encurvada em toda a borda superior'], [24, 'Totalmente encurvada']]], ['Glândula mamária', [[0, 'Não palpável'], [5, '< 5 mm'], [10, '5–10 mm'], [15, '> 10 mm']]], ['Formação do mamilo', [[0, 'Apenas visível'], [5, 'Aréola lisa < 7,5 mm'], [10, 'Aréola pontilhada, borda não levantada'], [15, 'Aréola pontilhada, borda levantada']]], ['Pregas plantares', [[0, 'Ausentes'], [5, 'Marcas mal definidas na metade anterior'], [10, 'Marcas definidas na metade anterior e sulcos no terço anterior'], [15, 'Sulcos na metade anterior'], [20, 'Sulcos em mais da metade anterior']]]],
    f: s => { const d = 204 + s; return `IG estimada: <b>${Math.floor(d / 7)} semanas e ${d % 7} dias</b> (${d} dias)`; }},
  bishop: {cat: 'Obstetrícia', t: 'Índice de Bishop', s: [['Dilatação', [[0, '0 cm'], [1, '1–2 cm'], [2, '3–4 cm'], [3, '≥ 5 cm']]], ['Apagamento', [[0, '0–30%'], [1, '40–50%'], [2, '60–70%'], [3, '≥ 80%']]], ['Altura da apresentação', [[0, '−3'], [1, '−2'], [2, '−1 / 0'], [3, '+1 / +2']]], ['Consistência', [[0, 'Firme'], [1, 'Média'], [2, 'Amolecida']]], ['Posição', [[0, 'Posterior'], [1, 'Intermediária'], [2, 'Anterior']]]], f: s => s >= 8 ? 'Colo favorável à indução' : s >= 6 ? 'Moderadamente favorável' : 'Colo desfavorável – considerar preparo cervical'},
  // Saúde mental / enfermagem
  phq9: {cat: 'Saúde mental', t: 'PHQ-9 (depressão)', s: ['Pouco interesse ou prazer', 'Sentir-se para baixo, deprimido ou sem esperança', 'Dificuldade para dormir ou dormir demais', 'Cansaço ou pouca energia', 'Falta ou excesso de apetite', 'Sentir-se mal consigo mesmo', 'Dificuldade de concentração', 'Lentidão ou agitação', 'Pensamentos de que seria melhor estar morto ou de se ferir'].map(q => [q, [[0, 'Nenhuma vez'], [1, 'Vários dias'], [2, 'Mais da metade dos dias'], [3, 'Quase todos os dias']]]),
    f: s => (s < 5 ? 'Mínima' : s < 10 ? 'Leve' : s < 15 ? 'Moderada' : s < 20 ? 'Moderadamente grave' : 'Grave') + '. Qualquer pontuação no item 9: avaliar risco de suicídio (CVV 188).'},
  gad7: {cat: 'Saúde mental', t: 'GAD-7 (ansiedade)', s: ['Sentir-se nervoso, ansioso ou no limite', 'Não conseguir parar ou controlar as preocupações', 'Preocupar-se demais com coisas diferentes', 'Dificuldade para relaxar', 'Inquietação', 'Irritabilidade', 'Medo de que algo terrível aconteça'].map(q => [q, [[0, 'Nenhuma vez'], [1, 'Vários dias'], [2, 'Mais da metade dos dias'], [3, 'Quase todos os dias']]]),
    f: s => s < 5 ? 'Ansiedade mínima' : s < 10 ? 'Leve' : s < 15 ? 'Moderada' : 'Grave'},
  cage: {cat: 'Saúde mental', t: 'CAGE (álcool)', e: ESC(['Já sentiu que deveria diminuir (Cut down) a bebida?', 'As pessoas o aborrecem (Annoyed) criticando seu modo de beber?', 'Sente-se culpado (Guilty) pela maneira como bebe?', 'Bebe pela manhã para diminuir a ressaca (Eye-opener)?'], s => s >= 2 ? 'Positivo – suspeita de uso problemático de álcool' : 'Negativo')},
  auditc: {cat: 'Saúde mental', t: 'AUDIT-C (álcool)', s: [['Com que frequência consome bebida alcoólica?', [[0, 'Nunca'], [1, 'Mensalmente ou menos'], [2, '2–4 vezes/mês'], [3, '2–3 vezes/semana'], [4, '≥ 4 vezes/semana']]], ['Quantas doses num dia típico?', [[0, '1–2'], [1, '3–4'], [2, '5–6'], [3, '7–9'], [4, '≥ 10']]], ['Com que frequência toma ≥ 6 doses numa ocasião?', [[0, 'Nunca'], [1, 'Menos que mensalmente'], [2, 'Mensalmente'], [3, 'Semanalmente'], [4, 'Diariamente']]]], f: s => `Positivo se ≥ 4 (homens) ou ≥ 3 (mulheres). ${s >= 4 ? 'Rastreamento positivo.' : ''}`},
  braden: {cat: 'Enfermagem', t: 'Braden (lesão por pressão)', s: [['Percepção sensorial', [[1, 'Totalmente limitada'], [2, 'Muito limitada'], [3, 'Levemente limitada'], [4, 'Nenhuma limitação']]], ['Umidade', [[1, 'Constantemente úmida'], [2, 'Muito úmida'], [3, 'Ocasionalmente úmida'], [4, 'Raramente úmida']]], ['Atividade', [[1, 'Acamado'], [2, 'Confinado à cadeira'], [3, 'Anda ocasionalmente'], [4, 'Anda frequentemente']]], ['Mobilidade', [[1, 'Totalmente imóvel'], [2, 'Bastante limitada'], [3, 'Levemente limitada'], [4, 'Sem limitação']]], ['Nutrição', [[1, 'Muito pobre'], [2, 'Provavelmente inadequada'], [3, 'Adequada'], [4, 'Excelente']]], ['Fricção e cisalhamento', [[1, 'Problema'], [2, 'Problema potencial'], [3, 'Nenhum problema']]]],
    f: s => s <= 9 ? 'Risco muito alto' : s <= 12 ? 'Risco alto' : s <= 14 ? 'Risco moderado' : s <= 18 ? 'Risco baixo' : 'Sem risco'},
  morse: {cat: 'Enfermagem', t: 'Morse (risco de queda)', s: [['Histórico de quedas', [[0, 'Não'], [25, 'Sim']]], ['Diagnóstico secundário', [[0, 'Não'], [15, 'Sim']]], ['Auxílio na deambulação', [[0, 'Nenhum / acamado / auxiliado por profissional'], [15, 'Muletas, bengala, andador'], [30, 'Apoia-se no mobiliário']]], ['Terapia endovenosa', [[0, 'Não'], [20, 'Sim']]], ['Marcha', [[0, 'Normal / sem deambulação'], [10, 'Fraca'], [20, 'Comprometida / cambaleante']]], ['Estado mental', [[0, 'Orientado'], [15, 'Superestima capacidade / esquece limitações']]]], f: s => s < 25 ? 'Baixo risco' : s < 45 ? 'Risco moderado' : 'Alto risco'}
});
