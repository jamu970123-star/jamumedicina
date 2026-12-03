/* JAMUMEDICINA – módulos clínicos */
'use strict';

/* ===================== Utilidades de formulário ===================== */
const campo = (id, rot, extra = '') => `<div><label for="${id}">${rot}</label><input id="${id}" inputmode="decimal" ${extra}></div>`;
const sel = (id, rot, ops) => `<div><label for="${id}">${rot}</label><select id="${id}">${ops.map(o => Array.isArray(o) ? `<option value="${esc(o[0])}">${esc(o[1])}</option>` : `<option>${esc(o)}</option>`).join('')}</select></div>`;
const v = id => num($('#' + id)?.value);
const pesoGlobal = { get: () => cfg.get('pesoPac', ''), set: p => cfg.set('pesoPac', p) };
function ligar(ids, f) { ids.forEach(i => { const e = $('#' + i); if (e) { e.addEventListener('input', f); e.addEventListener('change', f); } }); f(); }

/* ===================== Página de uma condição (Especialidades e Doenças) ===================== */
function telaCondicao(i, rota, extra = '') {
  const p = (DB.protocolos.itens || [])[i]; if (!p) return '<p>Não encontrado.</p>';
  const refs = (DB.diretrizes?.itens || {})[p.titulo] || [];
  const corpo = p.doenca ? (() => {
    const partes = p.texto.split(/\n(?=## )/).slice(1).map(x => { const k = x.indexOf('\n'); return [x.slice(3, k), x.slice(k + 1)]; });
    return `<div class="acc">${partes.map(([t, v], k) => `<details${k < 1 ? ' open' : ''}><summary>${esc(t)}</summary><div>${md(v)}</div></details>`).join('')}</div>`;
  })() : md(p.texto);
  return `
    <div class="card">${botaoFav(rota, p.titulo)}${p.esp ? `<span class="tag">${esc(p.esp)}</span>` : `<span class="tag">${esc(p.bloco)}</span><span class="tag">${esc(p.sistema)}</span>`}${p.bloco === 'Doenças raras' ? '<span class="tag rara">Doença rara</span>' : ''}${p.cid ? `<span class="tag">CID-10 ${esc(p.cid)}</span>` : ''}<h1>${esc(p.titulo)}</h1>${corpo}</div>
    ${extra}
    ${refs.length ? `<h2>Diretrizes e revisões mais recentes</h2><ul class="lista card atual">${refs.map(r => `<li><a target="_blank" rel="noopener" href="${r.doi ? 'https://doi.org/' + esc(r.doi) : 'https://pubmed.ncbi.nlm.nih.gov/' + esc(r.pmid) + '/'}">${esc(r.t)}<br><small>${esc(r.j)} · ${esc(r.d)}</small></a></li>`).join('')}</ul>
      <p class="mut" style="font-size:12px">Lista atualizada automaticamente toda semana (PubMed) · ${esc(DB.diretrizes.versao || '')}</p>` : ''}
    <p class="aviso">${esc(DB.protocolos.fonte || '')}</p>`;
}

/* ===================== 0. Doenças (aba própria) ===================== */
const COR_ESP = ['#1e8a5a', '#c62828', '#2f7fc1', '#b7791f', '#7444d0', '#178f80', '#c03d7b', '#d1661f', '#3667d6', '#25853f', '#9440c4', '#1a8aa0', '#52606f', '#a21caf'];
const doencas = () => (DB.protocolos.itens || []).map((p, i) => [p, i]).filter(([p]) => p.esp);
const linhaDoenca = ([p, i]) => `<li><a href="#/m/doencas/d/${i}">${esc(p.titulo)}${p.bloco === 'Doenças raras' ? ' <span class="tag rara">rara</span>' : ''}<br><small>${esc(p.esp)}${p.cid ? ' · CID ' + esc(p.cid) : ''}</small></a></li>`;
const listaAZ = l => { l = [...l].sort(([a], [c]) => a.titulo.localeCompare(c.titulo, 'pt')); const L = [...new Set(l.map(([p]) => norm(p.titulo)[0].toUpperCase()))];
  return L.map(x => `<h3 class="letra">${x}</h3><ul class="lista card">${l.filter(([p]) => norm(p.titulo)[0].toUpperCase() === x).map(linhaDoenca).join('')}</ul>`).join(''); };
registrar({
  id: 'doencas', nome: 'Doenças', icone: '🩺', cor: '#0f766e',
  render(sub) {
    const it = doencas();
    if (sub[0] === 'd') {
      const i = +sub[1], p = (DB.protocolos.itens || [])[i]; if (!p) return '<p>Não encontrado.</p>';
      const mesma = it.filter(([q, j]) => q.esp === p.esp && j !== i).sort(([a], [c]) => a.titulo.localeCompare(c.titulo, 'pt'));
      const extra = mesma.length ? `<details class="acc1"><summary>Outras doenças em ${esc(p.esp)} (${mesma.length})</summary><ul class="lista">${mesma.map(linhaDoenca).join('')}</ul></details>` : '';
      return telaCondicao(i, '#/m/doencas/d/' + i, extra);
    }
    if (sub[0] === 'e') { const e = sub[1], l = it.filter(([p]) => p.esp === e); return `<h1>${esc(e)}</h1><p class="mut">${l.length} doenças</p>${listaAZ(l)}`; }
    if (sub[0] === 'raras') { const l = it.filter(([p]) => p.bloco === 'Doenças raras'); return `<h1>Doenças raras</h1><p class="mut">${l.length} doenças</p>${listaAZ(l)}`; }
    if (sub[0] === 'az') return `<h1>Todas as doenças (A–Z)</h1><p class="mut">${it.length} doenças</p>${listaAZ(it)}`;
    const esps = [...new Set(it.map(([p]) => p.esp))].sort((a, c) => a.localeCompare(c, 'pt'));
    const n = e => it.filter(([p]) => p.esp === e).length;
    return `<h1>Doenças</h1><p class="mut">${it.length} doenças com resumo médico: definição, epidemiologia, fisiopatologia, quadro clínico, diagnóstico, diferenciais, tratamento e prognóstico.</p>
      <div class="buscaMod">${ico('buscar')}<input id="qDoe" type="search" placeholder="Busque doença, sintoma, exame ou CID"></div>
      <div id="rDoe"></div>
      <div id="cDoe"><div class="cartoes">${cartao('#/m/doencas/az', 'Todas as doenças (A–Z)', '#0f766e', 'buscar', it.length + ' doenças')}${cartao('#/m/doencas/raras', 'Doenças raras', '#a21caf', 'diagnapp', it.filter(([p]) => p.bloco === 'Doenças raras').length + ' doenças')}</div>
      <h2>Por especialidade</h2>
      <div class="cartoes">${esps.map((e, k) => cartao('#/m/doencas/e/' + encodeURIComponent(e), e, COR_ESP[k % COR_ESP.length], icoSistema(e), n(e) + (n(e) === 1 ? ' doença' : ' doenças'))).join('')}</div></div>`;
  },
  depois(sub) {
    if (sub[0] !== undefined) return;
    $('#qDoe').oninput = e => {
      const q = norm(e.target.value).trim(), termos = q.split(/\s+/);
      $('#cDoe').hidden = !!q;
      if (!q) { $('#rDoe').innerHTML = ''; return; }
      const l = doencas().map(([p, i]) => { const t = norm(p.titulo + ' ' + (p.cid || '')), c = norm(p.texto + ' ' + p.esp);
        const ok = termos.every(x => t.includes(x) || c.includes(x)); return ok ? [p, i, termos.filter(x => t.includes(x)).length] : null; })
        .filter(Boolean).sort((a, c) => c[2] - a[2] || a[0].titulo.localeCompare(c[0].titulo, 'pt'));
      $('#rDoe').innerHTML = l.length ? `<p class="mut">${l.length} resultado${l.length > 1 ? 's' : ''}</p><ul class="lista card">${l.map(linhaDoenca).join('')}</ul>` : '<p class="mut">Nada encontrado.</p>';
    };
  }
});

/* ===================== 1. Especialidades (protocolos) ===================== */
registrar({
  id: 'especialidades', nome: 'Especialidades', icone: '⚕️', cor: '#2fa860',
  render(sub) {
    const it = DB.protocolos.itens || [], dec = decodeURIComponent;
    const lista = l => `<ul class="lista card">${l.map(([p, i]) => `<li><a href="#/m/especialidades/${i}">${esc(p.titulo)}<br><small>${esc(p.bloco)} · ${esc(p.sistema)}</small></a></li>`).join('')}</ul>`;
    if (sub[0] === 'az') {
      const l = it.map((p, i) => [p, i]).sort(([a], [c]) => a.titulo.localeCompare(c.titulo, 'pt'));
      const letras = [...new Set(l.map(([p]) => norm(p.titulo)[0].toUpperCase()))];
      return `<h1>Todas as condições (A–Z)</h1><p class="mut">${l.length} condições</p>${letras.map(L => `<h2 id="az${L}">${L}</h2>${lista(l.filter(([p]) => norm(p.titulo)[0].toUpperCase() === L))}`).join('')}`;
    }
    if (sub[0] === 'b') {
      const b = dec(sub[1] || ''), cor = COR_BLOCO[b] || '#64748b', doBloco = it.map((p, i) => [p, i]).filter(([p]) => p.bloco === b);
      if (sub[2] !== undefined) {
        const s = dec(sub[2]);
        return `<h1>${esc(s)}</h1>${lista(doBloco.filter(([p]) => p.sistema === s))}`;
      }
      const sis = [...new Set(doBloco.map(([p]) => p.sistema))].sort((a, c) => a.localeCompare(c, 'pt'));
      return `<h1>${esc(b)}</h1>
        <div class="cartoes">${sis.map(s => cartao(`#/m/especialidades/b/${encodeURIComponent(b)}/${encodeURIComponent(s)}`, s, cor, icoSistema(s), doBloco.filter(([p]) => p.sistema === s).length + ' condiç' + (doBloco.filter(([p]) => p.sistema === s).length === 1 ? 'ão' : 'ões'))).join('')}</div>`;
    }
    if (sub[0] !== undefined) {
      return telaCondicao(+sub[0], '#/m/especialidades/' + sub[0]);
    }
    const blocos = DB.protocolos.blocos || [...new Set(it.map(p => p.bloco))];
    return `<h1>Especialidades</h1><div class="buscaMod">${ico('buscar')}<input id="qEsp" type="search" placeholder="Busque uma condição"></div>
      <div id="rEsp"></div>
      <div class="cartoes" id="cEsp">${cartao('#/m/especialidades/az', 'Todas as condições (A–Z)', '#0f766e', 'buscar', it.length + ' condições')}${blocos.map(b => cartao('#/m/especialidades/b/' + encodeURIComponent(b), b, COR_BLOCO[b] || '#64748b', ICO_BLOCO[b] || 'especialidades', it.filter(p => p.bloco === b).length + ' condições')).join('')}</div>`;
  },
  depois(sub) {
    if (sub[0] !== undefined) return;
    $('#qEsp').oninput = e => {
      const q = norm(e.target.value), it = DB.protocolos.itens || [];
      $('#cEsp').hidden = !!q;
      $('#rEsp').innerHTML = q ? (() => { const l = it.map((p, i) => [p, i]).filter(([p]) => norm(p.titulo + ' ' + p.sistema + ' ' + p.bloco + ' ' + (p.cid || '') + ' ' + p.texto).includes(q)).sort(([a], [c]) => (norm(c.titulo).includes(q) - norm(a.titulo).includes(q)));
        return l.length ? `<ul class="lista card">${l.map(([p, i]) => `<li><a href="#/m/especialidades/${i}">${esc(p.titulo)}<br><small>${esc(p.bloco)} · ${esc(p.sistema)}</small></a></li>`).join('')}</ul>` : '<p class="mut">Nada encontrado.</p>'; })() : '';
    };
  }
});
const COR_BLOCO = {'Cirurgia': '#f08a24', 'Clínica': '#f2a33a', 'Emergência': '#e5484d', 'Ginecologia': '#e9b308', 'Obstetrícia': '#4aa3c8', 'Odontologia': '#4fb3a9', 'Pediatria': '#2f7fc1', 'Preventiva': '#7c5cc4', 'Doenças raras': '#a21caf'};
const ICO_BLOCO = {'Cirurgia': 'bisturi', 'Clínica': 'maleta', 'Emergência': 'sirene', 'Ginecologia': 'utero', 'Obstetrícia': 'bebe', 'Odontologia': 'dente', 'Pediatria': 'doses', 'Preventiva': 'maocoracao', 'Doenças raras': 'diagnapp'};

/* ===================== 2. Flashcards ===================== */
registrar({
  id: 'flashcards', nome: 'Flashcards', icone: '❓', cor: '#24414f',
  render() {
    const temas = [...new Set((DB.flashcards.itens || []).map(f => f.tema))];
    return `<h1>Flashcards</h1>${sel('fcTema', 'Tema', [['', 'Todos'], ...temas.map(t => [t, t])])}
    <div class="card flash" id="fc"></div>
    <div class="lin"><button class="bt mau" id="fcErrei">✗ Errei</button><button class="bt ok" id="fcAcertei">✓ Acertei</button></div>
    <p class="mut" id="fcPlacar"></p>`;
  },
  depois() {
    let fila = [], atual = null, virado = false, ac = 0, er = 0;
    const st = cfg.get('fcStats', {});
    const montar = () => {
      const t = $('#fcTema').value;
      fila = (DB.flashcards.itens || []).filter(f => !t || f.tema === t)
        .map(f => ({f, w: (st[f.p]?.e || 0) * 2 - (st[f.p]?.a || 0) + Math.random() * 2}))
        .sort((a, b) => b.w - a.w).map(x => x.f);
      prox();
    };
    const prox = () => {
      atual = fila.shift(); virado = false;
      $('#fc').innerHTML = atual ? `<div><small class="mut">${esc(atual.tema)} · toque para ver a resposta</small><p>${esc(atual.p)}</p></div>` : '<div>🎉 Fim do baralho!<br><small class="mut">Mude o tema ou volte mais tarde.</small></div>';
      $('#fcPlacar').textContent = `Acertos: ${ac} · Erros: ${er} · Restantes: ${fila.length + (atual ? 1 : 0)}`;
    };
    $('#fc').onclick = () => { if (!atual) return; virado = !virado; $('#fc').innerHTML = `<div><small class="mut">${virado ? 'Resposta' : 'Pergunta'}</small><p>${esc(virado ? atual.r : atual.p)}</p></div>`; };
    const marcar = ok => { if (!atual) return; const s = st[atual.p] = st[atual.p] || {a: 0, e: 0}; ok ? (s.a++, ac++) : (s.e++, er++, fila.splice(Math.min(3, fila.length), 0, atual)); cfg.set('fcStats', st); prox(); };
    $('#fcAcertei').onclick = () => marcar(true); $('#fcErrei').onclick = () => marcar(false);
    $('#fcTema').onchange = montar; montar();
  }
});

/* ===================== 3. Bulas ===================== */
const linkBulario = nome => 'https://consultas.anvisa.gov.br/#/bulario/q/?nomeProduto=' + encodeURIComponent(String(nome).replace(/\(.*?\)/g, '').split(/[+,]/)[0].trim());
/* ---------- Fichas de medicamentos ---------- */
const SAIS_RE = /\b(cloridrato|dicloridrato|bromidrato|maleato|besilato|mesilato|dimesilato|succinato|hemifumarato|fumarato|hemitartarato|tartarato|oxalato|citrato|sulfato|bissulfato|fosfato|acetato|valerato|dipropionato|propionato|furoato|trometamol|potassic[oa]|potassio|sodic[oa]|sodio|calcic[oa]|magnesic[oa]|zincic[oa]|monoidratad[oa]|di-?hidratad[oa]|tri-?hidratad[oa]|sesqui-?hidratad[oa]|hemi-?hidratad[oa]|hemiidratad[oa]|triidratad[oa]|anidr[oa]|[a-z]*idratad[oa]|malato|olamina|dimeglumina|micronizad[oa]|arginina|betaciclodextrina|colestiramina|mofetila|nitrato|benzoato|fendizoato|suina|bovina|desoproxila|dietilamonio|dietilamina|propanodiol|resinato|hiclato|pamoato|estolato|estearato|tosilato|esilato|hidrobrometo|trissodic[oa]|dissodic[oa]|monossodic[oa]|lisinato|clonixinato|sodio monoidratado|medoxomila|cilexetila|axetil|de|do|da)\b/g;
const ANIONS = /^(cloreto|bicarbonato|sulfato|gluconato|carbonato|citrato|oxido|hidroxido|fosfato|acetato|lactato|iodeto|fluoreto)$/;
const basesPA = pa => norm(pa).split(/,\s*/).map(p => { const b = p.replace(SAIS_RE, ' ').replace(/\s+/g, ' ').trim().replace(/ acido$/, ''); return ANIONS.test(b) ? p.replace(/\b(de|do|da)\b/g, ' ').replace(/\s+/g, ' ').trim() : b; }).filter(Boolean);
let _idxMed = null;
function idxMed() {
  if (_idxMed && _idxMed.n === DB.medicamentos.itens) return _idxMed;
  const s = {}, c = {}, sub = [];
  DB.medicamentos.itens.forEach(m => (m.chaves || [norm(m.nome.split(/[ (]/)[0])]).forEach(k => { if (k[0] === '~') sub.push([k.slice(1).split('+'), m]); else if (k.includes('+')) c[k] = c[k] || m; else s[k] = s[k] || m; }));
  return (_idxMed = {n: DB.medicamentos.itens, s, c, sub});
}
function monosDe(pa) {
  const bs = basesPA(pa), ix = idxMed(), combo = ix.c[[...bs].sort().join('+')];
  if (combo) return [combo];
  const fam = ix.sub.find(([req]) => req.every(r => bs.includes(r)));
  if (fam) return [fam[1]];
  const out = []; bs.forEach(b => { const m = ix.s[b]; if (m && !out.includes(m)) out.push(m); });
  return out;
}
function regsDe(m) {
  const ks = m.chaves || [], out = [], regs = DB.anvisa_registros.itens || [];
  regs.forEach((r, i) => { const bs = basesPA(r[1]); if (ks.some(k => k.includes('+') ? k === [...bs].sort().join('+') : bs.includes(k))) out.push(i); });
  return out;
}
function fichaMed(m) {
  const S = [['ind', 'Indicações', 'atb'], ['apresentacoes', 'Apresentações', 'bulas'], ['adulto', 'Posologia – adulto', 'doses'], ['pediatrico', 'Posologia – pediatria', 'doses'],
    ['renal', 'Insuficiência renal / hepática', 'hidro'], ['gestacao', 'Gestação e lactação', 'especialidades'], ['contra', 'Contraindicações', 'pcr'],
    ['adv', 'Efeitos adversos', 'gaso'], ['obs', 'Observações e interações', 'notas']];
  return `<div class="card ficha">${S.filter(([k]) => m[k]).map(([k, t]) => `<section><h3>${t}</h3><p>${esc(m[k])}</p></section>`).join('')}</div>`;
}

/* Índice de produtos (nomes comerciais): registros ANVISA + produtos só da CMED */
const CAP = t => String(t || '').replace(/^[-\s]+/, '');
const PA_CAP = t => { t = String(t || '').replace(/;/g, ', '); return t.charAt(0).toUpperCase() + t.slice(1); };
const CHIPS = [
  ['Analgésicos', /analgesic/], ['Anti-inflamatórios', /antinflam|anti-inflam/], ['Antibióticos', /antibiot|cefalospor|penicilin|quinolon|macrolid|sulfonam/],
  ['Anti-hipertensivos', /hipertens|betabloq|diuretic|bloqueador.*calcio|inibidor.*eca|antagonista.*angiot/], ['Antidiabéticos', /antidiabet|insulin/],
  ['Antidepressivos', /antidepress/], ['Ansiolíticos e hipnóticos', /ansiolit|hipnotic|sedativ|benzodiaz/], ['Antipsicóticos', /antipsicot|neurolept/],
  ['Anticonvulsivantes', /anticonvuls|antiepilep/], ['Antialérgicos', /anti-histamin|antialerg/], ['Antilipêmicos', /antilipem|hipolipem/],
  ['Corticoides', /glicocortic|corticost/], ['Gastro', /antiulcer|antiacid|antiemet|laxativ|antidiarr|antiespasm|digestiv|hepat/],
  ['Respiratório', /broncodilat|expector|mucolit|antituss|antiasma|descongest/], ['Cardiovascular', /cardio|vasodilat|antiarritm|antianginos|antitromb|anticoag|antiagreg/],
  ['Antimicóticos', /antimicot|antifung/], ['Antivirais', /antivir/], ['Antiparasitários', /anti-helm|antihelm|antiparasit|escabic|antiprotoz|antimalar/],
  ['Hormônios', /anticoncep|estrogen|progest|hormon|tireo|androg/], ['Oftalmológicos', /oftalm|glaucom/], ['Dermatológicos', /dermat|topic|acne|queratol/],
  ['Vitaminas e minerais', /vitamin|mineral|suplement|ferro|calcio/], ['Oncologia', /antineopl|neoplas|imunossup/], ['Urológicos', /urinari|prostat|disfuncao eret/],
  ['Anestésicos', /anestes/], ['Vacinas e soros', /vacin|soro|imunoglob/], ['Fitoterápicos', /fitoter/]
];
const CHIP_COR = ['#f59e0b,#f97316', '#fbbf24,#f59e0b', '#fb923c,#f43f5e', '#34d399,#14b8a6', '#60a5fa,#6366f1', '#a78bfa,#ec4899'];
let _prods = null;
function produtos() {
  const R = DB.anvisa_registros.itens || [], P = DB.anvisa_precos?.itens || [];
  if (_prods && _prods.R === R && _prods.P === P) return _prods;
  const vistos = new Set(), nomes = new Set(), l = [];
  R.forEach((r, i) => {
    if (!r[0] || /baixo risco|dinamizado|radiof|gases/i.test(r[4])) return;
    const n = CAP(r[0]), k = norm(n) + '|' + basesPA(r[1]).sort().join('+');
    nomes.add(norm(n));
    if (vistos.has(k)) return; vistos.add(k);
    l.push({n, pa: PA_CAP(r[1]), c: r[5] || '', h: '#/m/bulas/r' + i});
  });
  P.forEach((p, i) => {
    const n = CAP(p[0]), k = norm(n) + '|' + basesPA(p[1].replace(/;/g, ',')).sort().join('+');
    if (!n || nomes.has(norm(n)) || vistos.has(k)) return; vistos.add(k);
    l.push({n, pa: PA_CAP(p[1]), c: '', h: '#/m/bulas/c' + i});
  });
  l.forEach(x => { x.k = norm(x.n + ' ' + x.pa); x.g = CHIPS.findIndex(([, re]) => re.test(norm(x.c))); const c = norm(x.n).charAt(0); x.L = /[a-z]/.test(c) ? c.toUpperCase() : '#'; });
  l.sort((a, b) => a.n.localeCompare(b.n, 'pt', {sensitivity: 'base'}) || a.pa.localeCompare(b.pa, 'pt'));
  return (_prods = {R, P, l});
}
/* Farmácia Popular (lista do Ministério da Saúde; chaves de princípio ativo) */
const FARM_POP = new Set(['losartana', 'captopril', 'enalapril', 'atenolol', 'propranolol', 'hidroclorotiazida', 'anlodipino', 'espironolactona', 'metformina', 'glibenclamida',
  'insulina regular', 'insulina humana regular', 'insulina nph', 'insulina humana', 'sinvastatina', 'salbutamol', 'ipratropio', 'brometo ipratropio', 'beclometasona', 'budesonida',
  'carbidopa+levodopa', 'benserazida+levodopa', 'alendronato', 'timolol', 'etinilestradiol+levonorgestrel', 'noretisterona', 'medroxiprogesterona', 'dapagliflozina']);
const SAIS_W = new RegExp('^' + SAIS_RE.source.replace(/\\b/g, '') + '$');
function tituloPA(pa) {
  const vistos = new Set(), out = [];
  String(pa).split(/[,;]\s*/).forEach(p => {
    let w = p.trim().split(/\s+/).filter(x => !SAIS_W.test(norm(x)));
    if (!w.length || ANIONS.test(norm(w.join(' ')))) w = p.trim().split(/\s+/);
    if (w.length > 1 && norm(w[w.length - 1]) === 'acido') w.pop();
    const t = w.join(' '), k = norm(t);
    if (t && !vistos.has(k)) { vistos.add(k); out.push(PA_CAP(t)); }
  });
  return out.join(' + ');
}
function secoesMed(ms, pa, prod) {
  // ms: monografias (0..n); pa: princípio ativo; prod: {r: linha registro} | {c: linha CMED}
  ms = (Array.isArray(ms) ? ms : [ms]).filter(Boolean); const m = ms[0];
  const R = DB.anvisa_registros.itens || [];
  const bs = [...new Set(basesPA(pa || (m && (m.chaves || []).join(', ')) || ''))], kc = [...bs].sort().join('+');
  const K = pa ? [kc] : ms.flatMap(x => (x.chaves || []).filter(k => k[0] !== '~'));
  const casaK = txt => K.includes([...new Set(basesPA(txt))].sort().join('+'));
  const mesmos = [];
  if (K.length) R.forEach((r, i) => { if (!r[1] || /baixo risco|dinamizado/i.test(r[4])) return; if (casaK(r[1])) mesmos.push(i); });
  const marcas = {}, gen = [];
  mesmos.forEach(i => { const r = R[i]; if (r[4] === 'Genérico') gen.push(r); else { const n = CAP(r[0]); (marcas[n] = marcas[n] || []).push(r[2]); } });
  if (!Object.keys(marcas).length && K.length) (DB.anvisa_precos?.itens || []).forEach(p => {
    if (casaK(p[1].replace(/;/g, ', '))) { if (p[4] === 'Genérico') gen.push([p[0], '', p[3]]); else { const n = CAP(p[0]); (marcas[n] = marcas[n] || []).push(p[3]); } }
  });
  const g = k => { const l = ms.filter(x => x[k]); if (!l.length) return ''; return l.length === 1 && ms.length === 1 ? esc(l[0][k]) : l.map(x => `<p><b>${esc(x.nome)}:</b> ${esc(x[k])}</p>`).join(''); };
  const fp = bs.length && (FARM_POP.has(kc) || bs.every(b => FARM_POP.has(b)));
  const tarja = (() => { const t = norm(bs[0] || ''); if (!t) return ''; const it = DB.anvisa_precos?.itens || []; for (const p of it) if (norm(p[1]).includes(t) && p[9] && !p[9].includes('(*)')) return p[9]; return ''; })();
  const recDeriv = tarja ? `${tarja}${/preta/i.test(tarja) ? ' — medicamento sujeito a controle especial (Portaria SVS/MS 344/98).' : /restri/i.test(tarja) ? ' — venda sob prescrição com retenção da receita.' : /sem tarja/i.test(tarja) ? ' — isento de prescrição (MIP).' : ' — venda sob prescrição médica.'}` : '';
  const apr = norm(ms.map(x => (x.apresentacoes || '') + ' ' + (x.dil || '')).join(' ') + ' ' + (pa || ''));
  const vOral = /comprimid|capsul|xarope|gotas|solucao oral|suspens|sache|drage|pastilha|granulad|elixir|flaconete|efervesc/.test(apr);
  const vParent = /ampola|frasco|bolsa|injet|seringa|\biv\b|\bim\b|\bsc\b/.test(apr);
  const vLocal = /creme|pomada|\bgel\b|locao|xampu|esmalte|colirio|nasal|aerossol|inala|vaginal|adesivo|spray|colutorio|topic|oftalm/.test(apr);
  const viaTxt = [vOral && 'oral', vParent && 'parenteral (injetável)', vLocal && 'tópica/local'].filter(Boolean).join(', ');
  const padrao = {
    dil: viaTxt ? `Via ${viaTxt}, conforme a apresentação. ${vOral ? 'Formas orais: engolir com um copo de água; não partir/triturar comprimidos revestidos ou de liberação modificada. ' : ''}${vLocal ? 'Formas locais: aplicar na área indicada após higiene, lavar as mãos depois. ' : ''}Sem reconstituição/diluição especial descrita.` : '',
    periop: m ? 'Sem recomendação específica de suspensão no perioperatório; manter conforme a indicação clínica e alinhar com a equipe cirúrgica/anestésica.' : '',
    ali: m ? (vOral ? 'Sem interação clinicamente relevante com alimentos descrita; pode ser tomado com ou sem alimentos, de preferência sempre no mesmo horário.' : 'Sem interação com alimentos (uso não oral).') : '',
    sng: m ? (vOral ? 'Sem dados específicos de administração por sonda; preferir a forma líquida, quando existir, e lavar a sonda com 20–30 mL de água antes e depois. Não triturar formas revestidas ou de liberação modificada.' : 'Não se aplica (medicamento de uso não oral).') : ''
  };
  const G = k => g(k) || esc(padrao[k] || '');
  const S = [
    ['Nomes comerciais', Object.keys(marcas).length ? `<ul class="nomes">${Object.entries(marcas).sort((a, b) => a[0].localeCompare(b[0], 'pt')).map(([n, e]) => `<li><b>${esc(n)}</b> <small>${esc([...new Set(e)].slice(0, 2).join(', '))}</small></li>`).join('')}</ul>` : gen.length ? `<p>Sem marca de referência: comercializado como genérico pelo nome do princípio ativo (${esc([...new Set(gen.map(r => r[2]))].slice(0, 6).join(', '))}).</p>` : R.length && m ? '<p>Sem produto com nome comercial próprio no registro da ANVISA — uso principalmente hospitalar ou manipulado, dispensado pelo nome do princípio ativo.</p>' : ''],
    ['Genérico / Farmácia Popular', (gen.length || fp || (R.length && m)) ? `<p>${gen.length ? `Há <b>genérico</b> registrado (${[...new Set(gen.map(r => r[2]))].length} fabricantes): ${esc([...new Set(gen.map(r => r[2]))].slice(0, 6).join(', '))}.` : 'Sem genérico registrado na ANVISA até a última atualização.'}</p>${fp ? '<p>Disponível no programa <b>Farmácia Popular</b> (gratuito com receita e documento; confira a apresentação na farmácia credenciada).</p>' : '<p>Não consta na lista do programa Farmácia Popular.</p>'}` : ''],
    ['Classe terapêutica', [ms.map(x => esc(x.classe)).join(' · '), prod && prod.r && prod.r[5] ? esc(prod.r[5]) : ''].filter(Boolean).join(' · ')],
    ['Mecanismo de ação', g('mec')],
    ['Pico de concentração e meia-vida', g('pk')],
    ['Tipo de receituário', g('rec') || esc(recDeriv)],
    ['Apresentações', g('apresentacoes')],
    ['Formas de administração / reconstituição e diluição', G('dil')],
    ['Indicações', g('ind')],
    ['Contraindicações', g('contra')],
    ['Posologia adultos', g('adulto')],
    ['Posologia crianças', g('pediatrico')],
    ['Ajuste de dose', g('renal')],
    ['Esquecimento de dose', g('esq') || esc('Tomar assim que lembrar. Se estiver próximo do horário da dose seguinte, pular a dose esquecida e manter o esquema habitual. Não dobrar a dose.')],
    ['Interações medicamentosas', m ? `${g('obs')}${ms.map(x => `<p><a href="#/m/interacoes/${encodeURIComponent(x.nome)}">Verificar interações de ${esc(x.nome)} ›</a></p>`).join('')}` : ''],
    ['Interações com alimentos', G('ali')],
    ['Uso na gestação', g('gestacao')],
    ['Uso na lactação', g('lact')],
    ['Uso geriátrico', g('ger')],
    ['Uso perioperatório', G('periop')],
    ['Uso em sonda nasogástrica', G('sng')],
    ['Efeitos colaterais', g('adv')]
  ];
  const nd = `<p class="mut">Informação ainda não disponível na base do aplicativo para este princípio ativo. Consulte a bula oficial${prod ? '' : ''}.</p>`;
  return `<div class="acc">${S.filter(([, v]) => v).map(([t, v]) => `<details><summary>${t}</summary><div>${/^</.test(v) ? v : `<p>${v}</p>`}</div></details>`).join('')}</div>`;
}

registrar({
  id: 'bulas', nome: 'Bulas', icone: '💊', cor: '#ffffff',
  render(sub) {
    if (sub[0] !== undefined) {
      const k = sub[0];
      if (k.startsWith('r') || k.startsWith('c')) {
        const ehR = k[0] === 'r', idx = +k.slice(1), row = ehR ? (DB.anvisa_registros.itens || [])[idx] : (DB.anvisa_precos?.itens || [])[idx];
        if (!row) return '<p>Não encontrado.</p>';
        const nome = CAP(row[0]), pa = ehR ? row[1] : row[1].replace(/;/g, ', '), emp = ehR ? row[2] : row[3];
        const ms = monosDe(pa);
        const corpo = secoesMed(ms, pa, ehR ? {r: row} : {c: row});
        const tit = tituloPA(pa);
        return `<div class="cabMed">${botaoFav('#/m/bulas/' + k, nome)}<h1>${esc(tit)}</h1>
          <p><b>${esc(nome)}</b> · ${esc(emp)}${row[4] ? ` <span class="tag">${esc(row[4])}</span>` : ''}</p></div>
          ${corpo}
          ${precosHtml(pa)}
          ${ehR ? `<details class="acc1"><summary>Registro ANVISA</summary><table>${[['Registro', row[3]], ['Empresa', row[2]], ['Categoria', row[4]], ['Classe terapêutica', row[5]], ['Vencimento do registro', row[6]]].filter(x => x[1]).map(([a, v]) => `<tr><th>${a}</th><td>${esc(v)}</td></tr>`).join('')}</table></details>` : ''}
          <p class="aviso">${esc(DB.anvisa_registros.fonte || '')}. ${ms.length ? esc(DB.medicamentos.fonte) : ''} Confirme sempre na bula oficial. <a target="_blank" rel="noopener" href="${linkBulario(nome)}">Bula no site da ANVISA</a></p>`;
      }
      const m = DB.medicamentos.itens[+k]; if (!m) return '<p>Não encontrado.</p>';
      return `<div class="cabMed">${botaoFav('#/m/bulas/' + k, m.nome)}<h1>${esc(m.nome)}</h1><p>${esc(m.classe)}</p></div>
        ${secoesMed([m], '', null)}
        ${precosHtml(m.nome)}
        <p class="aviso">${esc(DB.medicamentos.fonte)}</p>`;
    }
    const L = produtos().l;
    return `<div class="bulasTopo"><h1>Bulas</h1>
      <div class="buscaMod">${ico('buscar')}<input id="qMed" type="search" placeholder="Busque pelo medicamento" autocomplete="off"></div>
      <div class="chips" id="chMed"><button class="on" data-g="-1">Todos</button>${CHIPS.map(([t], i) => `<button data-g="${i}" style="--g:linear-gradient(135deg,${CHIP_COR[i % CHIP_COR.length]})">${t}</button>`).join('')}</div></div>
      <p class="mut" id="nMed" style="font-size:12px;margin:4px 0 8px">${L.length.toLocaleString('pt-BR')} medicamentos · ${DB.medicamentos.itens.length} fichas clínicas completas</p>
      <div class="bulasCorpo"><ul class="lstMed" id="lMed"></ul><nav class="az" id="azMed"></nav></div>`;
  },
  depois(sub) {
    if (sub[0] !== undefined) return;
    const L = produtos().l, LET = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
    let grupo = -1, letra = 'A';
    const casa = (k, toks) => { const w = k.split(/[^a-z0-9]+/); return toks.every(t => w.some(x => x.startsWith(t))); };
    const item = x => `<li><a href="${x.h}"><b>${esc(x.n)}</b><small>${esc(x.pa.length > 110 ? x.pa.slice(0, 110) + '…' : x.pa)}</small></a></li>`;
    const desenhar = () => {
      const q = norm($('#qMed').value).trim(), toks = q.split(/\s+/).filter(Boolean);
      let l = grupo < 0 ? L : L.filter(x => x.g === grupo);
      $('#azMed').hidden = !!toks.length;
      if (toks.length) {
        l = l.filter(x => casa(x.k, toks)).sort((a, b) => (norm(b.n).startsWith(q) - norm(a.n).startsWith(q)));
        $('#nMed').textContent = l.length.toLocaleString('pt-BR') + ' resultados';
        $('#lMed').innerHTML = l.slice(0, 300).map(item).join('') || '<li class="vazio">Nenhum medicamento encontrado.</li>';
        return;
      }
      const tem = new Set(l.map(x => x.L));
      if (!tem.has(letra)) letra = LET.find(c => tem.has(c)) || 'A';
      $('#azMed').innerHTML = LET.map(c => `<a data-l="${c}" class="${c === letra ? 'on' : ''} ${tem.has(c) ? '' : 'off'}">${c}</a>`).join('');
      const da = l.filter(x => x.L === letra);
      $('#nMed').textContent = l.length.toLocaleString('pt-BR') + ' medicamentos' + (grupo < 0 ? ` · ${DB.medicamentos.itens.length} fichas clínicas completas` : '') + ` · letra ${letra}: ${da.length}`;
      $('#lMed').innerHTML = `<li class="letra">${letra}</li>` + da.map(item).join('');
    };
    $('#qMed').oninput = desenhar;
    $('#chMed').onclick = e => { const b = e.target.closest('button'); if (!b) return; grupo = +b.dataset.g; $('#chMed').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); desenhar(); };
    $('#azMed').onclick = e => { const a = e.target.closest('a'); if (!a || a.classList.contains('off')) return; letra = a.dataset.l; desenhar(); window.scrollTo({top: 0}); };
    desenhar();
  }
});

/* ===================== 4. Doses pediátricas ===================== */
// tipo 'dose': mg/kg por dose; 'dia': mg/kg/dia dividido em 'div' tomadas. conc = unidade/mL
/* Doses pediátricas: lista por classe → ficha com cálculo pelo peso (data/doses_ped.json) */
const dpFmt = (x, u = 'mg') => u === 'UI' ? Math.round(x).toLocaleString('pt-BR') : fmt(x, x < 1 ? 2 : x < 100 ? 1 : 0);
const dpVol = x => x < 1 ? fmt(x, 2) : x < 10 ? fmt(x, 1) : fmt(Math.round(x * 2) / 2, 1);
const dpComp = n => { const r = Math.max(0.5, Math.round(n * 2) / 2), i = Math.floor(r), m = r - i ? '½' : ''; return (i ? i + m : m) + (r > 1 ? ' comprimidos' : ' comprimido'); };
function dpQtd(a, x) {
  if (a.comp) return dpComp(x / a.comp);
  if (a.conc) { const v = x / a.conc; return a.gt ? Math.max(1, Math.round(v * a.gt)) + ' gotas' : dpVol(v) + ' mL'; }
  return dpFmt(x, a.u) + ' ' + a.u;
}
function dpCalc(a, p) {
  const ok = p > 0 && p < 150;
  if (a.faixas) {
    if (a.faixas[0][1] === 'calc:choque') return {chip: ok ? fmt(2 * p, 0) + ' J' : '— J', txt: 'desfibrilação (1º choque)', det: ok ? [`2º choque: ${fmt(4 * p, 0)} J · seguintes até ${fmt(Math.min(10 * p, 200), 0)} J`, `Cardioversão sincronizada: ${fmt(0.5 * p, 1)}–${fmt(p, 0)} J; se falhar, ${fmt(2 * p, 0)} J`] : []};
    const f = ok ? a.faixas.find(([m]) => p <= m) : null;
    return {txt: f ? f[1] : 'Informe o peso para ver a dose recomendada.', det: [], faixa: true};
  }
  const un = a.u || 'mg', fr = a.tipo === 'dia' ? 1 / a.div : 1;
  const porKg = `${a.d[0] === a.d[1] ? fmt(a.d[0], 3) : fmt(a.d[0], 3) + '–' + fmt(a.d[1], 3)} ${un}/kg/${a.tipo === 'dia' ? 'dia' : 'dose'}`;
  const vazio = a.comp ? '— comprimido' : a.conc ? (a.gt ? '— gotas' : '— mL') : '— ' + un;
  if (!ok) return {chip: vazio, txt: `${a.via} ${a.freq}`, det: [porKg]};
  let lo = a.d[0] * p * fr, hi = a.d[1] * p * fr, lim = false;
  if (a.maxd && hi > a.maxd) { hi = a.maxd; lim = true; lo = Math.min(lo, a.maxd); }
  if (a.mind && lo < a.mind) { lo = a.mind; hi = Math.max(hi, a.mind); }
  const q1 = dpQtd(a, lo), q2 = dpQtd(a, hi);
  const chip = q1 === q2 ? q2 : q1.replace(/\s.*$/, '') + '–' + q2;
  const mg = dpFmt(lo, un) === dpFmt(hi, un) ? dpFmt(hi, un) : dpFmt(lo, un) + '–' + dpFmt(hi, un);
  const det = [`= ${mg} ${un} por dose (${porKg})`];
  if (a.tipo === 'dia' && a.div > 1) det.push(`Total diário: ${dpFmt(lo * a.div, un)}${dpFmt(lo, un) === dpFmt(hi, un) ? '' : '–' + dpFmt(hi * a.div, un)} ${un}`);
  if (a.maxd) det.push(`Dose máxima de ${dpQtd(a, a.maxd)} por dose${a.conc || a.comp ? ` (${dpFmt(a.maxd, un)} ${un})` : ''}${lim ? ' — atingida' : ''}`);
  return {chip, txt: `${a.via} ${a.freq}`, det, lim};
}
const dpMed = d => { if (!d.med) return -1; const k = norm(d.med); return (DB.medicamentos?.itens || []).findIndex(m => (m.chaves || []).some(c => norm(c) === k)); };
registrar({
  id: 'doses', nome: 'Doses Pediátricas', icone: '🍼', cor: '#f4f1ea',
  get subitens() { return (DB.doses_ped?.itens || []).map((d, i) => ({t: d.n + ' – dose pediátrica', rota: '#/m/doses/' + i})); },
  render(sub) {
    const L = DB.doses_ped?.itens || [];
    if (sub[0] !== undefined) {
      const d = L[+sub[0]]; if (!d) return '<p>Não encontrado.</p>';
      const mi = dpMed(d), m = mi >= 0 ? DB.medicamentos.itens[mi] : null;
      const bula = mi >= 0 ? `<a class="dp-bula" href="#/m/bulas/${mi}">${ico('bulas')} Ver bula</a>` : `<a class="dp-bula" target="_blank" rel="noopener" href="${linkBulario(d.n)}">${ico('bulas')} Ver bula (ANVISA)</a>`;
      return `<div class="dp-cab"><h1>${esc(d.n)}</h1><div class="dp-acoes">${bula}${botaoFav('#/m/doses/' + sub[0], d.n + ' (dose pediátrica)')}</div></div>
        <div class="dp-peso"><label for="dpP">Peso da criança</label><div class="dp-pc"><button id="dpMenos" aria-label="Diminuir">−</button><input id="dpP" type="number" inputmode="decimal" min="0" step="0.1" placeholder="0" value="${esc(pesoGlobal.get())}"><span>kg</span><button id="dpMais" aria-label="Aumentar">+</button></div></div>
        <div id="dpR"></div>
        ${d.obs || m?.pediatrico ? `<div class="card dp-obs">${d.obs ? `<p>⚠️ ${esc(d.obs)}</p>` : ''}${m?.pediatrico ? `<p><b>Posologia pediátrica (ficha clínica):</b> ${esc(m.pediatrico)}</p>` : ''}${m?.contra ? `<p><b>Contraindicações:</b> ${esc(m.contra)}</p>` : ''}</div>` : ''}
        <p class="aviso">${esc(DB.doses_ped.fonte)}</p>`;
    }
    const g = {}; L.forEach((d, i) => (g[d.g] = g[d.g] || []).push([d, i]));
    return `<h1>Doses pediátricas</h1>
      <div class="buscaMod dp-busca">${ico('buscar')}<input id="dpQ" type="search" placeholder="Buscar medicamento" autocomplete="off"></div>
      <p class="mut" style="font-size:12px;margin:6px 2px">${L.length} medicamentos · cálculo automático pelo peso</p>
      <div id="dpL">${Object.entries(g).map(([k, l]) => `<section class="dp-grp"><h2>${esc(k)}</h2><ul class="dp-lst">${l.map(([d, i]) => `<li data-t="${esc(norm(d.n + ' ' + d.med + ' ' + k))}"><a href="#/m/doses/${i}"><span><b>${esc(d.n)}</b><small>${d.ap.length} ${d.ap.length > 1 ? 'apresentações' : 'apresentação'}</small></span><i>›</i></a></li>`).join('')}</ul></section>`).join('')}</div>
      <p class="aviso">${esc(DB.doses_ped?.fonte || '')}</p>`;
  },
  depois(sub) {
    if (sub[0] === undefined) {
      $('#dpQ').oninput = e => { const q = norm(e.target.value).trim(); $$('.dp-grp').forEach(s => { let n = 0; $$('li', s).forEach(li => { const h = q && !li.dataset.t.includes(q); li.hidden = h; if (!h) n++; }); s.hidden = !n; }); };
      return;
    }
    const d = DB.doses_ped.itens[+sub[0]]; if (!d) return;
    const desenhar = () => {
      const p = parseFloat(String($('#dpP').value).replace(',', '.'));
      if (isFinite(p)) pesoGlobal.set(p);
      $('#dpR').innerHTML = d.ap.map(a => { const r = dpCalc(a, p);
        return `<div class="card dp-ap"><h3>${esc(a.t)}</h3>
          ${r.faixa ? `<p class="dp-linha">${esc(r.txt)}</p>` : `<p class="dp-linha"><span class="dp-chip${r.lim ? ' lim' : ''}">${esc(r.chip)}</span> ${esc(r.txt)}</p>`}
          <ul>${r.det.map(t => `<li>${esc(t)}</li>`).join('')}${a.pres ? `<li>Apresentação: ${esc(a.pres)}</li>` : ''}${a.nota ? `<li>${esc(a.nota)}</li>` : ''}</ul></div>`; }).join('');
    };
    const passo = s => { const el = $('#dpP'), v = parseFloat(String(el.value).replace(',', '.')) || 0; el.value = Math.max(0, Math.round((v + s) * 10) / 10); desenhar(); };
    $('#dpP').oninput = desenhar; $('#dpMenos').onclick = () => passo(-1); $('#dpMais').onclick = () => passo(1);
    desenhar();
  }
});

/* ===================== 5. Distúrbios hidroeletrolíticos ===================== */
const HE = {
  na: {t: 'Sódio corrigido pela glicemia', h: campo('a', 'Sódio (mEq/L)') + campo('b', 'Glicemia (mg/dL)'),
    c: () => { const na = v('a'), g = v('b'); if (!(na && g)) return; return `Katz (1,6): <b>${fmt(na + 1.6 * (g - 100) / 100)}</b> mEq/L<br>Hillier (2,4): <b>${fmt(na + 2.4 * (g - 100) / 100)}</b> mEq/L`; }},
  agua: {t: 'Déficit de água livre (hipernatremia)', h: campo('a', 'Peso (kg)') + campo('b', 'Sódio atual (mEq/L)') + sel('c', 'Paciente', [['0.6', 'Homem adulto / criança (0,6)'], ['0.5', 'Mulher adulta / homem idoso (0,5)'], ['0.45', 'Mulher idosa (0,45)']]),
    c: () => { const p = v('a'), na = v('b'), f = v('c'); if (!(p && na)) return; const act = p * f, def = act * (na / 140 - 1); return `Água corporal total: ${fmt(act)} L<br>Déficit de água livre: <b>${fmt(def, 2)} L</b><br><small class="mut">Corrigir no máximo 10 mEq/L em 24h (hipernatremia crônica). Somar perdas insensíveis.</small>`; }},
  adrogue: {t: 'Correção do sódio (Adrogué-Madias)', h: campo('a', 'Peso (kg)') + campo('b', 'Sódio atual (mEq/L)') + sel('c', 'Paciente', [['0.6', 'Homem adulto / criança (0,6)'], ['0.5', 'Mulher / homem idoso (0,5)'], ['0.45', 'Mulher idosa (0,45)']]) +
      sel('d', 'Solução', [['513|0', 'NaCl 3% (513 mEq/L)'], ['154|0', 'SF 0,9% (154 mEq/L)'], ['130|4', 'Ringer lactato (130 + K 4)'], ['77|0', 'NaCl 0,45% (77 mEq/L)'], ['34|0', 'SG 5% + NaCl 0,2% (34)'], ['0|0', 'SG 5% / água livre (0)']]) + campo('e', 'Variação desejada em 24h (mEq/L)', 'value="8"'),
    c: () => { const p = v('a'), na = v('b'), f = v('c'), [ni, ki] = $('#d').value.split('|').map(Number), alvo = v('e'); if (!(p && na)) return; const act = p * f, delta = (ni + ki - na) / (act + 1); if (Math.abs(delta) < 1e-6) return 'Esta solução não altera o sódio.'; const vol = Math.abs(alvo / delta); return `Cada 1 L muda o sódio em <b>${fmt(delta, 2)} mEq/L</b><br>Volume para ${fmt(alvo)} mEq/L: <b>${fmt(vol * 1000, 0)} mL</b> em 24h = <b>${fmt(vol * 1000 / 24, 1)} mL/h</b><br><small class="mut">Hiponatremia sintomática grave: NaCl 3% 150 mL em 20 min (até 3x) visando +4–6 mEq/L. Dosar Na a cada 2–4h. Limite 8–10 mEq/L em 24h. NaCl 3%: 890 mL SF 0,9% + 110 mL NaCl 20%.</small>`; }},
  ca: {t: 'Cálcio corrigido pela albumina', h: campo('a', 'Cálcio total (mg/dL)') + campo('b', 'Albumina (g/dL)'),
    c: () => { const c = v('a'), a = v('b'); if (!(c && a)) return; return `Cálcio corrigido: <b>${fmt(c + 0.8 * (4 - a), 2)} mg/dL</b>`; }},
  osm: {t: 'Osmolaridade sérica', h: campo('a', 'Sódio (mEq/L)') + campo('b', 'Glicemia (mg/dL)') + campo('c', 'Ureia (mg/dL)'),
    c: () => { const n = v('a'), g = v('b'), u = v('c'); if (!(n && g && u >= 0)) return; const o = 2 * n + g / 18 + u / 6; return `Osmolaridade calculada: <b>${fmt(o)} mOsm/L</b> (normal 285–295)<br>Osmolaridade efetiva (tonicidade): ${fmt(2 * n + g / 18)}`; }},
  bic: {t: 'Déficit de bicarbonato', h: campo('a', 'Peso (kg)') + campo('b', 'HCO3 atual (mEq/L)') + campo('c', 'HCO3 desejado (mEq/L)', 'value="15"'),
    c: () => { const p = v('a'), b = v('b'), c = v('c'); if (!(p && b >= 0 && c)) return; const d = 0.4 * p * (c - b); return `Déficit: <b>${fmt(d, 0)} mEq</b> (= ${fmt(d, 0)} mL de NaHCO3 8,4%)<br><small class="mut">Repor 1/2 em 4–6h e reavaliar gasometria. Indicação restrita (pH < 7,1–7,2, perdas de bicarbonato).</small>`; }},
  holl: {t: 'Hidratação de manutenção (Holliday-Segar)', h: campo('a', 'Peso (kg)'),
    c: () => { const p = v('a'); if (!(p > 0)) return; const d = p <= 10 ? 100 * p : p <= 20 ? 1000 + 50 * (p - 10) : 1500 + 20 * (p - 20); return `Volume: <b>${fmt(d, 0)} mL/dia</b> = <b>${fmt(d / 24, 1)} mL/h</b><br><small class="mut">Preferir solução isotônica (SF 0,9% ou balanceada) com glicose 5% e KCl conforme necessidade.</small>`; }},
  k: {t: 'Reposição de potássio (referência)', h: campo('a', 'Potássio sérico (mEq/L)'),
    c: () => { const k = v('a'); if (!k) return; let s = ''; if (k >= 3.5) s = 'Potássio normal ou alto: não repor.'; else if (k >= 3) s = 'Hipocalemia leve: preferir via oral (KCl 6% xarope ou comprimidos), 40–100 mEq/dia divididos.'; else if (k >= 2.5) s = 'Hipocalemia moderada: KCl IV 10–20 mEq/h em veia periférica (concentração ≤ 40–60 mEq/L), dosar a cada 4–6h.'; else s = 'Hipocalemia grave: KCl IV até 20 mEq/h periférico ou até 40 mEq/h em acesso central com monitorização cardíaca; corrigir magnésio.'; return s + '<br><small class="mut">1 ampola KCl 19,1% (10 mL) = 25,6 mEq. Cada 10 mEq eleva K em ~0,1 mEq/L. Nunca em bolus.</small>'; }}
};
/* ===================== Distúrbios hidroeletrolíticos: eletrólitos → avaliação, cálculo e conduta ===================== */
const ELX_REF = ['Adrogué HJ, Madias NE. Hyponatremia / Hypernatremia. N Engl J Med 2000;342:1581-9 e 1493-9.',
  'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia. Eur J Endocrinol 2014;170:G1-47.',
  'Sterns RH. Disorders of plasma sodium. N Engl J Med 2015;372:55-65.',
  'Palmer BF, Clegg DJ. Physiology and pathophysiology of potassium homeostasis / Hyperkalemia. N Engl J Med 2015; KDIGO Controversies Conference on potassium, 2020.',
  'Kraft MD et al. Treatment of electrolyte disorders in adult patients in the intensive care unit. Am J Health Syst Pharm 2005;62:1663-82.',
  'Cooper MS, Gittoes NJ. Diagnosis and management of hypocalcaemia. BMJ 2008;336:1298-302; Minisola S et al. Hypercalcemia. BMJ 2015;350:h2723.',
  'Kliegman RM et al. Nelson Textbook of Pediatrics, 22ª ed.; The Harriet Lane Handbook, 23ª ed. (seção de fluidos e eletrólitos).',
  'Berend K, de Vries AP, Gans RO. Physiological approach to assessment of acid-base disturbances. N Engl J Med 2014;371:1434-45.'];
const ELX = {
  na: {s: 'Na', q: '+', nome: 'Sódio', cor: '#6366f1', desc: 'Hipo e hipernatremia · NaCl 3% · água livre'},
  k: {s: 'K', q: '+', nome: 'Potássio', cor: '#f59e0b', desc: 'Reposição de KCl · hipercalemia'},
  ca: {s: 'Ca', q: '2+', nome: 'Cálcio', cor: '#ef4444', desc: 'Correção pela albumina · gluconato'},
  mg: {s: 'Mg', q: '2+', nome: 'Magnésio', cor: '#10b981', desc: 'Sulfato de magnésio · torsades'},
  p: {s: 'PO', sub: '4', q: '3−', nome: 'Fosfato', cor: '#06b6d4', desc: 'Reposição em mmol · quelantes'},
  hco3: {s: 'HCO', sub: '3', q: '−', nome: 'Bicarbonato', cor: '#94a3b8', desc: 'Ânion gap · Winter · déficit de HCO₃'}
};
const elxBadge = (k, cls = '') => { const e = ELX[k]; return `<span class="elx-b ${cls}" style="--e:${e.cor}">${e.s}${e.sub ? `<sub>${e.sub}</sub>` : ''}<sup>${e.q}</sup></span>`; };
const elxCampo = (id, rot, ph, chips = []) => `<label class="elx-f"><span>${rot}</span><input id="${id}" type="text" inputmode="decimal" placeholder="${ph}" autocomplete="off">${chips.length ? `<span class="elx-chips">${chips.map(([t, v, c]) => `<i class="${c || ''}">${t} <b>${v}</b></i>`).join('')}</span>` : ''}</label>`;
const elxSeg = (id, opts) => `<div class="elx-seg" id="${id}">${opts.map(([v, t], i) => `<button type="button" data-v="${v}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>`;
const elxChk = (id, t) => `<label class="chk elx-chk"><input type="checkbox" id="${id}"> ${t}</label>`;
const elxPI = () => elxCampo('ePeso', 'Peso (kg)', '70') + elxCampo('eIdade', 'Idade (anos)', '35', [['&lt;16 anos', '= pediátrico', 'ped']]);
const ELX_FORM = {
  na: () => elxCampo('eNa', 'Sódio sérico (mEq/L)', '128', [['Adulto', '135–145'], ['Ped', '135–145', 'ped']]) + elxCampo('eGl', 'Glicemia (mg/dL) — opcional', '100', [['Corrige se', '&gt; 100', 'av']]) + elxPI() +
    `<span class="elx-rot">Sexo</span>${elxSeg('eSx', [['M', 'Masculino'], ['F', 'Feminino']])}<span class="elx-rot">Instalação</span>${elxSeg('eTp', [['c', 'Crônica / desconhecida'], ['a', 'Aguda (&lt; 48 h)']])}` +
    elxChk('eSg', 'Sintomas graves (convulsão, rebaixamento, vômitos, desconforto respiratório)') + elxChk('eRisco', 'Alto risco de desmielinização (etilismo, desnutrição, hipocalemia, hepatopatia, Na ≤ 105)'),
  k: () => elxCampo('eK', 'Potássio sérico (mEq/L)', '3,1', [['Adulto', '3,5–5,0'], ['Ped', '3,5–5,0', 'ped']]) + elxPI() + `<span class="elx-rot">Acesso venoso</span>${elxSeg('eAc', [['p', 'Periférico'], ['c', 'Central']])}` +
    elxChk('eEcg', 'Alteração no ECG (onda T apiculada, QRS largo, arritmia / onda U)') + elxChk('eVo', 'Aceita via oral') + elxChk('eGlh', 'Glicemia &gt; 250 mg/dL'),
  ca: () => `<span class="elx-rot">Tipo de cálcio</span>${elxSeg('eTc', [['t', 'Cálcio total'], ['i', 'Cálcio ionizado']])}<div id="eCaT">` + elxCampo('eCa', 'Cálcio total (mg/dL)', '9,5', [['Adulto', '8,5–10,5'], ['Ped', '8,8–10,8', 'ped']]) + elxCampo('eAlb', 'Albumina (g/dL)', '3,5', [['Corrigir se', '&lt; 4', 'av']]) + `</div><div id="eCaI" hidden>` + elxCampo('eCai', 'Cálcio ionizado (mmol/L)', '1,20', [['Normal', '1,12–1,32']]) + '</div>' + elxPI() +
    elxChk('eSg', 'Sintomas (tetania, espasmo carpopedal, convulsão, QT longo) ou alteração do sensório'),
  mg: () => elxCampo('eMg', 'Magnésio sérico (mg/dL)', '1,4', [['Adulto', '1,7–2,4'], ['Ped', '1,7–2,3', 'ped']]) + elxPI() + elxChk('eSg', 'Arritmia / torsades de pointes, convulsão ou tetania') + elxChk('eIr', 'Insuficiência renal (TFG &lt; 30)'),
  p: () => elxCampo('eP', 'Fósforo sérico (mg/dL)', '1,8', [['Adulto', '2,5–4,5'], ['Criança', '4,0–6,5', 'ped']]) + elxPI() + elxChk('eSg', 'Sintomas / grave (fraqueza, insuficiência respiratória, rabdomiólise, hemólise)') + elxChk('eKb', 'Potássio &lt; 4 mEq/L (preferir fosfato de potássio)') + elxChk('eIr', 'Insuficiência renal'),
  hco3: () => elxCampo('eHc', 'Bicarbonato (mEq/L)', '14', [['Normal', '22–26']]) + elxCampo('ePh', 'pH arterial', '7,25', [['Normal', '7,35–7,45']]) + elxCampo('ePc', 'pCO₂ (mmHg) — opcional', '30', [['Normal', '35–45']]) +
    elxCampo('eNa', 'Sódio (mEq/L) — para ânion gap', '140') + elxCampo('eCl', 'Cloro (mEq/L) — para ânion gap', '105') + elxCampo('eAlb', 'Albumina (g/dL) — opcional', '4') + elxPI()
};
const ELX_REQ = {na: ['eNa', 'ePeso', 'eIdade'], k: ['eK', 'ePeso', 'eIdade'], ca: ['ePeso', 'eIdade'], mg: ['eMg', 'ePeso', 'eIdade'], p: ['eP', 'ePeso', 'eIdade'], hco3: ['eHc', 'ePeso', 'eIdade']};
const eN = id => { const el = $('#' + id); if (!el) return NaN; const x = parseFloat(String(el.value).replace(',', '.')); return isFinite(x) ? x : NaN; };
const eS = id => $('#' + id + ' .on')?.dataset.v;
const eC = id => !!$('#' + id)?.checked;
const f1 = (x, d = 1) => fmt(x, d);
const mL = x => x < 10 ? fmt(x, 1) : fmt(Math.round(x), 0);
function elxCalc(k) {
  const p = eN('ePeso'), id = eN('eIdade'), ped = id < 16, R = {cls: '', niv: 'ok', calc: [], cond: [], alerta: []};
  const nv = (t, n) => { R.cls = t; R.niv = n; };
  if (k === 'na') {
    const na = eN('eNa'), gl = eN('eGl'), fem = eS('eSx') === 'F', aguda = eS('eTp') === 'a', sg = eC('eSg'), risco = eC('eRisco');
    const f = ped ? 0.6 : fem ? (id > 65 ? 0.45 : 0.5) : (id > 65 ? 0.5 : 0.6), act = p * f;
    R.calc.push(`Água corporal total: ${f1(act)} L (${fmt(f, 2)} × ${f1(p)} kg)`);
    let nac = na;
    if (gl > 100) { nac = na + 1.6 * (gl - 100) / 100; R.calc.push(`Sódio corrigido pela glicemia: ${f1(nac)} (Katz) · ${f1(na + 2.4 * (gl - 100) / 100)} mEq/L (Hillier)`); }
    if (na < 135 && nac >= 135) { nv('Pseudo-hiponatremia / hiponatremia hipertônica (hiperglicemia)', 'leve'); R.cond.push('Tratar a hiperglicemia; o sódio sobe com a correção da glicemia. Não usar salina hipertônica.'); return R; }
    if (nac < 135) {
      nv(`Hiponatremia ${nac < 125 ? 'grave' : nac < 130 ? 'moderada' : 'leve'}`, nac < 125 || sg ? 'grave' : nac < 130 ? 'mod' : 'leve');
      const d3 = (513 - na) / (act + 1), dsf = (154 - na) / (act + 1), lim = risco ? 6 : 8;
      R.calc.push(`1 L de NaCl 3% eleva o Na em ≈ ${f1(d3)} mEq/L · 1 L de SF 0,9% em ≈ ${f1(dsf)} mEq/L (Adrogué-Madias)`);
      R.calc.push(`Volume de NaCl 3% para subir ${lim} mEq/L em 24 h: ≈ ${mL(lim / d3 * 1000)} mL (${mL(lim / d3 * 1000 / 24)} mL/h)`);
      if (sg) R.cond.push(ped ? `Emergência: NaCl 3% ${mL(Math.min(2 * p, 100))} mL (2 mL/kg, máx. 100 mL) IV em 10–20 min; repetir até 2 vezes até melhora dos sintomas ou aumento de 5 mEq/L.` : 'Emergência: NaCl 3% 150 mL IV em 20 min; dosar Na e repetir até 2–3 vezes até melhora dos sintomas ou aumento de 5 mEq/L.');
      R.cond.push('Preparo do NaCl 3%: SF 0,9% 890 mL + NaCl 20% 110 mL (ou SF 0,9% 445 mL + NaCl 20% 55 mL).');
      if (!sg) R.cond.push('Sem sintomas graves: avaliar volemia, osmolalidade sérica e urinária e Na urinário antes de tratar.', 'Hipovolêmica (Na urinário &lt; 30): SF 0,9% e tratar perdas. Euvolêmica (SIADH): restrição hídrica 800–1.000 mL/dia, sal oral, ureia 15–30 g/dia. Hipervolêmica (IC, cirrose, nefrótica): restrição hídrica e de sal + diurético de alça.');
      R.alerta.push(`Não ultrapassar ${lim} mEq/L em 24 h${aguda ? ' (hiponatremia aguda tolera correção mais rápida)' : ''}. Dosar Na a cada 2–4 h. Se ultrapassar: SG 5% ± desmopressina 2 mcg IV para relowering.`);
    } else if (nac > 145) {
      nv(`Hipernatremia ${nac >= 160 ? 'grave' : nac >= 150 ? 'moderada' : 'leve'}`, nac >= 160 ? 'grave' : nac >= 150 ? 'mod' : 'leve');
      const def = act * (na / 140 - 1), dsg = (0 - na) / (act + 1), d045 = (77 - na) / (act + 1), alvo = aguda ? 12 : 10;
      R.calc.push(`Déficit de água livre: ${f1(def, 2)} L`, `1 L de SG 5% reduz o Na em ≈ ${f1(-dsg)} mEq/L · 1 L de NaCl 0,45% em ≈ ${f1(-d045)} mEq/L`);
      R.calc.push(`SG 5% para reduzir ${alvo} mEq/L em 24 h: ≈ ${mL(alvo / -dsg * 1000)} mL (${mL(alvo / -dsg * 1000 / 24)} mL/h) + perdas insensíveis${ped ? '' : ' (≈ 30–50 mL/h)'} e perdas urinárias`);
      R.cond.push('Choque ou hipovolemia: primeiro restaurar volume com SF 0,9% (ou Ringer).', 'Preferir água livre por via oral ou sonda quando possível; senão SG 5% IV.', 'Investigar diabetes insípido (poliúria com urina diluída): desmopressina.');
      R.alerta.push(aguda ? 'Hipernatremia aguda (&lt; 48 h): pode corrigir ≈ 1 mEq/L/h.' : `Crônica: reduzir no máximo 10 mEq/L em 24 h (≈ 0,5 mEq/L/h)${ped ? '; se Na &gt; 160, corrigir em 48–72 h' : ''}. Dosar Na a cada 4–6 h.`);
    } else { nv('Sódio normal', 'ok'); R.cond.push('Sem necessidade de correção.'); }
  }
  if (k === 'k') {
    const kk = eN('eK'), ecg = eC('eEcg'), vo = eC('eVo'), cen = eS('eAc') === 'c', glh = eC('eGlh');
    if (kk < 3.5) {
      nv(`Hipocalemia ${kk < 2.5 ? 'grave' : kk < 3 ? 'moderada' : 'leve'}`, kk < 2.5 || ecg ? 'grave' : kk < 3 ? 'mod' : 'leve');
      if (!ped) R.calc.push(`Déficit corporal estimado: ≈ ${fmt((4 - kk) * 200, 0)}–${fmt((4 - kk) * 400, 0)} mEq (repor em etapas e dosar)`);
      if (ped) {
        const a = Math.min(0.5 * p, 40), b = Math.min(1 * p, 40);
        R.calc.push(`Dose IV: ${f1(a)}–${f1(b)} mEq (0,5–1 mEq/kg, máx. 40 mEq) = ${f1(a / 2.56)}–${f1(b / 2.56)} mL de KCl 19,1% (2,56 mEq/mL)`);
        R.cond.push(vo && kk >= 3 && !ecg ? `Via oral: ${f1(1 * p)}–${f1(2 * p)} mEq/dia divididos em 2–4 tomadas (KCl xarope 6% = 0,8 mEq/mL → ${mL(p / 0.8)}–${mL(2 * p / 0.8)} mL/dia).` : `IV em 1–2 h (máx. 0,5 mEq/kg/h, com monitor), diluído a no máximo ${cen ? '150–200' : '80'} mEq/L: volume mínimo de ${mL(b / (cen ? 150 : 80) * 1000)} mL.`);
      } else {
        if (vo && kk >= 3 && !ecg) R.cond.push('Via oral: KCl 40–80 mEq/dia divididos (KCl xarope 6%: 15 mL = 12 mEq; comprimido 600 mg = 8 mEq).');
        else {
          R.cond.push(cen ? 'IV em acesso central: até 20 mEq/h (até 40 mEq/h só com monitor em UTI). Ex.: SF 0,9% 100 mL + KCl 19,1% 8 mL (20 mEq) em 1 h.' : 'IV em acesso periférico: até 10 mEq/h, concentração ≤ 40–60 mEq/L. Ex.: SF 0,9% 1.000 mL + KCl 19,1% 15 mL (38 mEq) a 250 mL/h (≈ 10 mEq/h).');
          R.cond.push('Repor 40–60 mEq por etapa e dosar K a cada 2–4 h. Diluir em SF (evitar SG, que reduz o K).');
        }
      }
      R.cond.push('Dosar e corrigir magnésio (hipocalemia refratária se Mg baixo). Tratar a causa (diuréticos, diarreia, vômitos, insulina).');
      R.alerta.push('Nunca administrar KCl em bolus ou sem diluição. Monitor cardíaco se &gt; 10 mEq/h ou alteração no ECG.');
    } else if (kk > 5) {
      const em = kk >= 6.5 || ecg;
      nv(`Hipercalemia ${kk >= 6.5 ? 'grave' : kk >= 6 ? 'moderada' : 'leve'}${ecg ? ' com alteração no ECG' : ''}`, em ? 'grave' : kk >= 6 ? 'mod' : 'leve');
      if (ped) {
        if (em || kk >= 6) R.cond.push(`1) Estabilizar membrana: gluconato de cálcio 10% ${mL(Math.min(1 * p, 20))} mL (0,5–1 mL/kg, máx. 20 mL) IV em 5–10 min, com monitor.`);
        R.cond.push(`2) Insulina regular ${f1(Math.min(0.1 * p, 10))} UI (0,1 UI/kg) + glicose ${f1(0.5 * p)} g (SG 10% ${mL(5 * p)} mL)${glh ? ' — com glicemia &gt; 250, glicose pode ser dispensada' : ''}.`,
          `3) Salbutamol nebulização ${p < 25 ? '2,5 mg (10 gotas)' : '5 mg (20 gotas)'} da solução 5 mg/mL.`, `4) Se acidose: bicarbonato de sódio 1–2 mEq/kg = ${f1(p)}–${f1(2 * p)} mL de NaHCO₃ 8,4% (diluir 1:1).`,
          `5) Remover K: furosemida 1 mg/kg (${f1(p)} mg) IV; poliestirenossulfonato de cálcio 1 g/kg (${f1(Math.min(p, 30))} g) VO/retal; diálise se refratária.`);
      } else {
        if (em || kk >= 6) R.cond.push('1) Estabilizar membrana: gluconato de cálcio 10% 10–30 mL IV em 2–5 min; repetir em 5 min se o ECG persistir alterado.');
        R.cond.push(`2) Insulina regular 10 UI IV${glh ? '' : ' + glicose 25 g (SG 50% 50 mL)'}; glicemia capilar de 1/1 h por 6 h.`, '3) Salbutamol 10–20 mg nebulizado (5 mg/mL: 2–4 mL = 40–80 gotas).',
          '4) Bicarbonato de sódio 8,4% 50–100 mL apenas se acidose metabólica.', '5) Remover K: furosemida 40–80 mg IV (se volemia adequada); poliestirenossulfonato de cálcio 30 g VO 8/8 h; hemodiálise se refratária, oligúria ou IRA grave.');
      }
      R.cond.push('Suspender IECA/BRA, espironolactona, AINE, suplementos de K, heparina e trimetoprima. Descartar pseudo-hipercalemia (hemólise, coleta).');
      R.alerta.push('ECG imediato e monitorização contínua. Dosar K a cada 1–2 h nas primeiras horas.');
    } else { nv('Potássio normal', 'ok'); R.cond.push('Sem necessidade de correção.'); }
  }
  if (k === 'ca') {
    const ion = eS('eTc') === 'i', sg = eC('eSg');
    let baixo, alto, grave, txt;
    if (ion) { const ci = eN('eCai'); if (!(ci > 0)) return null; txt = `Cálcio ionizado: ${fmt(ci, 2)} mmol/L (${fmt(ci * 4, 1)} mg/dL)`; baixo = ci < 1.12; alto = ci > 1.32; grave = ci < 0.9 || ci > 1.6; R.calc.push(txt); }
    else {
      const ca = eN('eCa'), alb = eN('eAlb'); if (!(ca > 0)) return null;
      const cc = alb > 0 && alb < 4 ? ca + 0.8 * (4 - alb) : ca;
      R.calc.push(alb > 0 && alb < 4 ? `Cálcio corrigido pela albumina: ${f1(cc)} mg/dL (Ca + 0,8 × (4 − albumina))` : `Cálcio total: ${f1(ca)} mg/dL`);
      const lo = ped ? 8.8 : 8.5, hi = ped ? 10.8 : 10.5; baixo = cc < lo; alto = cc > hi; grave = cc < 7.5 || cc >= 14;
      if (alto) nv(`Hipercalcemia ${cc >= 14 ? 'grave' : cc >= 12 ? 'moderada' : 'leve'}`, cc >= 14 ? 'grave' : cc >= 12 ? 'mod' : 'leve');
    }
    if (baixo) {
      nv(`Hipocalcemia ${grave || sg ? 'grave / sintomática' : 'leve'}`, grave || sg ? 'grave' : 'leve');
      if (grave || sg) {
        if (ped) R.cond.push(`Gluconato de cálcio 10% ${mL(Math.min(p, 20))} mL (1 mL/kg = 100 mg/kg, máx. 20 mL) diluído 1:1 em SG 5% IV em 10–20 min, com monitor cardíaco.`, `Manutenção: gluconato de cálcio 10% 2–5 mL/kg/dia (${mL(2 * p)}–${mL(Math.min(5 * p, 100))} mL/dia) em infusão contínua.`);
        else R.cond.push('Gluconato de cálcio 10% 10–20 mL (1–2 g) em 50–100 mL de SG 5% IV em 10–20 min, com monitor.', `Manutenção: gluconato de cálcio 10% 100 mL + SG 5% 900 mL (≈ 0,93 mg/mL de Ca elementar) a ${mL(0.5 * p / 0.93)}–${mL(1.5 * p / 0.93)} mL/h (0,5–1,5 mg/kg/h).`);
        R.alerta.push('Não misturar com bicarbonato ou fosfato (precipita). Extravasamento causa necrose: preferir veia calibrosa.');
      } else R.cond.push(ped ? 'Cálcio elementar VO 30–75 mg/kg/dia dividido + vitamina D conforme a causa.' : 'Carbonato de cálcio VO 1–2 g de cálcio elementar/dia dividido (1.250 mg de carbonato = 500 mg de Ca) + vitamina D (colecalciferol) ou calcitriol se hipoparatireoidismo/DRC.');
      R.cond.push('Dosar e corrigir magnésio (repor se &lt; 1,6 mg/dL). Solicitar PTH, fósforo, 25-OH-vitamina D e creatinina.');
    } else if (alto) {
      if (ion) nv(`Hipercalcemia${grave ? ' grave' : ''}`, grave ? 'grave' : 'mod');
      if (ped) R.cond.push(`Hidratação: SF 0,9% ${mL(10 * p)}–${mL(20 * p)} mL (10–20 mL/kg) e depois 2–3 vezes a manutenção.`, `Calcitonina 4 UI/kg = ${fmt(4 * p, 0)} UI SC/IM 12/12 h.`, `Pamidronato 0,5–1 mg/kg (${f1(0.5 * p)}–${f1(Math.min(p, 90))} mg) IV em 4–6 h.`);
      else R.cond.push('Hidratação vigorosa: SF 0,9% 200–300 mL/h ajustando para diurese de 100–150 mL/h (cautela em IC/DRC).', `Calcitonina 4 UI/kg = ${fmt(4 * p, 0)} UI SC/IM 12/12 h (efeito rápido, por 48 h).`, 'Ácido zoledrônico 4 mg IV em 15 min (ou pamidronato 60–90 mg em 2–4 h); denosumabe 120 mg SC se insuficiência renal.', 'Corticoide (prednisona 40–60 mg/dia) se linfoma, doença granulomatosa ou intoxicação por vitamina D. Furosemida só após volume e se congestão.', 'Hemodiálise se Ca &gt; 18 mg/dL, alteração neurológica ou insuficiência renal.');
      R.cond.push('Investigar: PTH, PTHrP, 25-OH e 1,25-OH-vitamina D, eletroforese de proteínas, fósforo. Suspender tiazídicos, lítio, cálcio e vitamina D.');
    } else if (!R.cls) { nv('Cálcio normal', 'ok'); R.cond.push('Sem necessidade de correção.'); }
  }
  if (k === 'mg') {
    const mg = eN('eMg'), sg = eC('eSg'), ir = eC('eIr');
    if (mg < 1.7) {
      nv(`Hipomagnesemia ${mg < 1.2 ? 'grave' : 'leve a moderada'}`, mg < 1.2 || sg ? 'grave' : 'mod');
      if (ped) { const a = Math.min(25 * p, 2000), b = Math.min(50 * p, 2000); R.cond.push(`Sulfato de magnésio ${fmt(a, 0)}–${fmt(b, 0)} mg (25–50 mg/kg, máx. 2 g) IV em 20–60 min${sg ? ' (torsades: em 1–2 min)' : ''} = ${f1(a / 500)}–${f1(b / 500)} mL de MgSO₄ 50% ou ${f1(a / 100)}–${f1(b / 100)} mL de MgSO₄ 10%.`); }
      else if (sg) R.cond.push('Torsades / instabilidade: MgSO₄ 2 g IV em 1–2 min (4 mL de MgSO₄ 50% diluídos em 10 mL).', 'Depois: MgSO₄ 4–6 g em 12–24 h (ex.: MgSO₄ 50% 12 mL = 6 g em SF 0,9% 500 mL em 24 h).');
      else if (mg < 1.2) R.cond.push('MgSO₄ 1–2 g IV em 15–60 min e depois 4–6 g/dia em infusão contínua por 3–5 dias.');
      else R.cond.push('MgSO₄ 2–4 g IV em 4–12 h ou reposição oral (cloreto/óxido de magnésio 400–800 mg/dia) se assintomático.');
      R.cond.push('MgSO₄ 50% = 500 mg/mL (4 mEq/mL); MgSO₄ 10% = 100 mg/mL. Repor também K e Ca, que só corrigem após o Mg.');
      if (ir) R.alerta.push('Insuficiência renal: reduzir a dose pela metade e dosar Mg a cada 6–12 h (risco de hipermagnesemia).');
      R.alerta.push('Monitorar reflexos patelares, frequência respiratória e PA durante a infusão.');
    } else if (mg > 2.6) {
      nv(`Hipermagnesemia ${mg > 7.2 ? 'grave (risco de parada)' : mg >= 4.8 ? 'moderada (sintomática)' : 'leve'}`, mg > 7.2 ? 'grave' : mg >= 4.8 ? 'mod' : 'leve');
      R.cond.push('Suspender toda fonte de magnésio (antiácidos, laxantes, MgSO₄).');
      if (mg >= 4.8) R.cond.push(ped ? `Gluconato de cálcio 10% ${mL(Math.min(p, 20))} mL (1 mL/kg, máx. 20 mL) IV em 10 min.` : 'Gluconato de cálcio 10% 10–20 mL IV em 10 min (antagonista imediato).', ped ? `SF 0,9% + furosemida 1 mg/kg (${f1(p)} mg) se função renal preservada.` : 'SF 0,9% + furosemida 40–80 mg IV se função renal preservada.', 'Hemodiálise se insuficiência renal ou sintomas graves (hiporreflexia, bradicardia, depressão respiratória).');
      R.alerta.push('Faixa terapêutica na pré-eclâmpsia: 4,8–8,4 mg/dL. Arreflexia ≈ 8–12 mg/dL; parada respiratória/cardíaca &gt; 12 mg/dL.');
    } else { nv('Magnésio normal', 'ok'); R.cond.push('Sem necessidade de correção.'); }
  }
  if (k === 'p') {
    const ph = eN('eP'), sg = eC('eSg'), kb = eC('eKb'), ir = eC('eIr'), crian = id < 12, lo = crian ? 4 : 2.5, hi = crian ? 6.5 : 4.5;
    if (ph < lo) {
      const grave = ph < 1 || sg, mod = ph < (crian ? 3 : 2);
      nv(`Hipofosfatemia ${grave ? 'grave' : mod ? 'moderada' : 'leve'}`, grave ? 'grave' : mod ? 'mod' : 'leve');
      if (!grave && !mod) R.cond.push(ped ? 'Reposição oral: 1–2 mmol/kg/dia de fósforo dividido em 3–4 tomadas.' : 'Reposição oral: 1–2 g/dia de fósforo (32–64 mmol) dividido em 3–4 tomadas; leite é boa fonte.');
      else {
        const [a, b, mx] = ped ? (grave ? [0.15, 0.3, 15] : [0.08, 0.15, 15]) : (grave ? [0.32, 0.64, 45] : [0.16, 0.32, 30]);
        let x = a * p, y = b * p; if (ir) { x /= 2; y /= 2; } x = Math.min(x, mx); y = Math.min(y, mx);
        R.calc.push(`Dose IV: ${f1(x)}–${f1(y)} mmol de fósforo (${a}–${b} mmol/kg${ir ? ', reduzida 50% pela IR' : ''}, máx. ${mx} mmol por dose)`);
        R.cond.push(`Infundir em ${grave ? '6–12' : '4–6'} h (máx. 7,5 mmol/h no adulto). Glicerofosfato de sódio (1 mmol de P/mL): ${f1(x)}–${f1(y)} mL diluídos em SF 0,9% ou SG 5% 250 mL.`);
        if (kb) R.cond.push('Com K &lt; 4: preferir fosfato de potássio (confirmar mmol de P e mEq de K por mL na apresentação) e contar o K na reposição.');
      }
      R.cond.push('Dosar P, Ca, K e Mg a cada 6–12 h. Investigar síndrome de realimentação, cetoacidose, etilismo, hiperparatireoidismo.');
      R.alerta.push('Reposição IV rápida pode causar hipocalcemia e precipitação de fosfato de cálcio. Não infundir com soluções que contêm cálcio.');
    } else if (ph > hi) {
      nv(`Hiperfosfatemia${ph > 7 ? ' grave' : ''}`, ph > 7 ? 'grave' : 'mod');
      R.cond.push('Restringir fósforo na dieta (800–1.000 mg/dia).', ped ? 'Quelante às refeições: carbonato de cálcio 30–50 mg/kg/dose com as refeições.' : 'Quelantes às refeições: carbonato de cálcio 500–1.000 mg ou sevelâmer 800–1.600 mg 3x/dia.', 'Função renal normal (ex.: lise tumoral): hidratação com SF 0,9%. Hemodiálise se insuficiência renal com hipocalcemia sintomática.');
      R.alerta.push('Produto Ca × P &gt; 70 aumenta o risco de calcificação metastática.');
    } else { nv('Fósforo normal', 'ok'); R.cond.push('Sem necessidade de correção.'); }
  }
  if (k === 'hco3') {
    const hc = eN('eHc'), ph = eN('ePh'), pc = eN('ePc'), na = eN('eNa'), cl = eN('eCl'), alb = eN('eAlb');
    let ag = NaN;
    if (na > 0 && cl > 0) { ag = na - (cl + hc); const agc = alb > 0 ? ag + 2.5 * (4 - alb) : ag; R.calc.push(`Ânion gap: ${f1(ag)}${alb > 0 ? ` · corrigido pela albumina: ${f1(agc)}` : ''} (normal 8–12)`); ag = agc; }
    if (hc < 22 && !(ph > 7.45)) {
      nv(`Acidose metabólica${ph < 7.1 ? ' grave' : ''}${isFinite(ag) ? (ag > 12 ? ' com ânion gap elevado' : ' com ânion gap normal (hiperclorêmica)') : ''}`, ph < 7.1 ? 'grave' : ph < 7.25 ? 'mod' : 'leve');
      const e = 1.5 * hc + 8; R.calc.push(`pCO₂ esperada (Winter): ${f1(e - 2)}–${f1(e + 2)} mmHg${pc > 0 ? (pc > e + 2 ? ' → acidose respiratória associada' : pc < e - 2 ? ' → alcalose respiratória associada' : ' → compensação adequada') : ''}`);
      if (isFinite(ag) && ag > 12) { const dd = (ag - 12) / (24 - hc); R.calc.push(`Delta/delta: ${fmt(dd, 2)}${dd < 1 ? ' → acidose de ânion gap normal associada' : dd > 2 ? ' → alcalose metabólica associada' : ''}`); R.cond.push('Causas de ânion gap elevado: cetoacidose (diabética, alcoólica, jejum), acidose lática (choque, sepse), insuficiência renal, intoxicações (metanol, etilenoglicol, salicilatos). Tratar a causa.'); }
      else if (isFinite(ag)) R.cond.push('Ânion gap normal: diarreia, fístulas, acidose tubular renal, excesso de SF 0,9%. Calcular ânion gap urinário.');
      const def = 0.5 * p * Math.max(0, 15 - hc);
      if (def > 0) R.calc.push(`Déficit de bicarbonato (alvo 15 mEq/L): ${fmt(def, 0)} mEq = ${fmt(def, 0)} mL de NaHCO₃ 8,4% (0,5 × peso × (15 − HCO₃))`);
      if (ph < 7.1 || (!(ph > 0) && hc < 10)) R.cond.push(`Reposição indicada (pH &lt; 7,1 ou HCO₃ &lt; 8–10 com perda de bicarbonato): repor metade do déficit (${fmt(def / 2, 0)} mL de NaHCO₃ 8,4%) em 4–6 h e repetir a gasometria.${ped ? ' Em menores de 2 anos usar a solução 4,2% (diluir 1:1).' : ''}`);
      else R.cond.push('Bicarbonato em geral não indicado com pH ≥ 7,1 (especialmente na cetoacidose e acidose lática): tratar a causa.');
      R.alerta.push('Riscos do bicarbonato: hipocalemia, hipocalcemia ionizada, sobrecarga de sódio/volume e hipercapnia. Na cetoacidose, só se pH &lt; 6,9.');
    } else if (hc > 26 && !(ph < 7.35)) {
      nv('Alcalose metabólica', ph > 7.55 ? 'grave' : 'mod');
      const e = 0.7 * hc + 21; R.calc.push(`pCO₂ esperada: ${f1(e - 2)}–${f1(e + 2)} mmHg${pc > 0 ? (pc > e + 2 ? ' → acidose respiratória associada' : pc < e - 2 ? ' → alcalose respiratória associada' : ' → compensação adequada') : ''}`);
      R.cond.push('Cloro urinário &lt; 20 mEq/L (responsiva a volume: vômitos, sonda, diuréticos prévios): SF 0,9% + repor KCl.', 'Cloro urinário &gt; 20 mEq/L (resistente: hiperaldosteronismo, hipocalemia grave, uso atual de diurético): tratar a causa, repor K, considerar espironolactona.', ped ? `Hipervolêmico: acetazolamida 5 mg/kg (${f1(5 * p)} mg).` : 'Hipervolêmico: acetazolamida 250–500 mg VO/IV.');
    } else { nv(ph > 0 && (ph < 7.35 || ph > 7.45) ? 'Distúrbio primariamente respiratório' : 'Bicarbonato normal', ph > 0 && (ph < 7.35 || ph > 7.45) ? 'leve' : 'ok'); R.cond.push(ph > 0 && (ph < 7.35 || ph > 7.45) ? 'Avaliar ventilação (pCO₂) e a causa respiratória.' : 'Sem necessidade de correção.'); }
  }
  return R;
}
registrar({
  id: 'hidro', nome: 'Distúrbios Hidroeletrolíticos', icone: '⚗️', cor: '#1f5e7a',
  subitens: [...Object.entries(ELX).map(([k, e]) => ({t: e.nome + ' – distúrbio e reposição', rota: '#/m/hidro/e/' + k})), ...Object.entries(HE).map(([k, x]) => ({t: x.t, rota: '#/m/hidro/' + k}))],
  render(sub) {
    if (sub[0] === 'e' && ELX[sub[1]]) {
      const k = sub[1], e = ELX[k];
      return `<div class="card elx-form" style="--e:${e.cor}"><div class="elx-cab">${elxBadge(k, 'g')}<div><h1>${e.nome}</h1><small>${e.desc}</small></div>${botaoFav('#/m/hidro/e/' + k, e.nome + ' – eletrólitos')}</div>
        ${ELX_FORM[k]()}<button class="bt elx-calc" id="eCalc" disabled>${ico('calc')} Calcular conduta</button></div><div id="eRes"></div>
        <p class="aviso">Apoio à decisão baseado em diretrizes e literatura (ver Referências). Confirme as concentrações disponíveis no seu serviço e individualize a conduta.</p>`;
    }
    if (sub[0] === 'ref') return `<h1>Referências bibliográficas</h1><ol class="card elx-refs">${ELX_REF.map(r => `<li>${esc(r)}</li>`).join('')}</ol>`;
    const x = HE[sub[0]];
    if (x) return `<div class="card">${botaoFav('#/m/hidro/' + sub[0], x.t)}<h1>${esc(x.t)}</h1>${x.h}<div class="res" id="r">Preencha os campos.</div></div>`;
    return `<div class="elx-topo"><h1>Distúrbios hidroeletrolíticos</h1><p>Avaliação, cálculo e conduta · adulto e pediatria</p></div>
      <div class="elx-grade">${Object.entries(ELX).map(([k, e]) => `<a class="elx-t" href="#/m/hidro/e/${k}" style="--e:${e.cor}">${elxBadge(k)}<b>${e.nome}</b></a>`).join('')}</div>
      <h2 class="elx-h2">Outras calculadoras</h2><ul class="lista card elx-out">${Object.entries(HE).map(([k, x]) => `<li><a href="#/m/hidro/${k}">${esc(x.t)}</a></li>`).join('')}</ul>
      <a class="elx-refbt" href="#/m/hidro/ref">${ico('bulas')} Referências bibliográficas</a>`;
  },
  depois(sub) {
    if (sub[0] === 'e' && ELX[sub[1]]) {
      const k = sub[1], bt = $('#eCalc');
      const pr = pesoGlobal.get(); if (pr && $('#ePeso')) $('#ePeso').value = String(pr).replace('.', ',');
      $$('.elx-seg').forEach(s => s.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; $$('button', s).forEach(x => x.classList.toggle('on', x === b)); if (s.id === 'eTc') { $('#eCaT').hidden = b.dataset.v === 'i'; $('#eCaI').hidden = b.dataset.v !== 'i'; } verif(); if ($('#eRes').innerHTML) mostrar(); });
      const reqOk = () => ELX_REQ[k].every(id => eN(id) > 0) && (k !== 'ca' || (eS('eTc') === 'i' ? eN('eCai') > 0 : eN('eCa') > 0));
      const verif = () => { bt.disabled = !reqOk(); };
      const NV = {ok: ['Normal', 'var(--ok)'], leve: ['Leve', 'var(--warn)'], mod: ['Moderado', '#f97316'], grave: ['Grave', 'var(--bad)']};
      const mostrar = () => {
        if (!reqOk()) return;
        const p = eN('ePeso'); if (p > 0) pesoGlobal.set(p);
        const R = elxCalc(k); if (!R) return;
        const n = NV[R.niv], ped = eN('eIdade') < 16;
        $('#eRes').innerHTML = `<div class="card elx-res" style="--n:${n[1]}"><div class="elx-rcab"><span class="elx-niv">${n[0]}</span><span class="elx-pub">${ped ? 'Pediátrico' : 'Adulto'} · ${fmt(p, 1)} kg</span></div><h2>${R.cls}</h2>
          ${R.calc.length ? `<h3>Cálculos</h3><ul>${R.calc.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}
          ${R.cond.length ? `<h3>Conduta</h3><ul class="elx-cond">${R.cond.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}
          ${R.alerta.length ? `<div class="elx-al">${R.alerta.map(t => `<p>⚠️ ${t}</p>`).join('')}</div>` : ''}</div>`;
      };
      $$('.elx-form input').forEach(i => { i.oninput = i.onchange = () => { verif(); if ($('#eRes').innerHTML) mostrar(); }; });
      bt.onclick = () => { mostrar(); $('#eRes').scrollIntoView({behavior: 'smooth', block: 'start'}); };
      verif(); return;
    }
    const x = HE[sub[0]]; if (x) ligar(['a', 'b', 'c', 'd', 'e'], () => { $('#r').innerHTML = x.c() || 'Preencha os campos.'; });
  }
});

/* ===================== 8. Infusões e drippings: lista → calculadora dose ⇄ vazão ===================== */
// u: unidade da dose · f: [mín, máx] usual · d: dose inicial · st: passo · s: soluções [conc, unidade, preparo]
const INF = [
  {n: 'Adrenalina', u: 'mcg/kg/min', f: [0.01, 0.5], d: 0.1, s: [[16, 'mcg', '4 ampolas 1 mg/mL (4 mL) + 246 mL de SG 5% ou SF 0,9%'], [40, 'mcg', '10 ampolas 1 mg/mL (10 mL) + 240 mL de SG 5% ou SF 0,9%'], [60, 'mcg', '6 ampolas 1 mg/mL (6 mL) + 94 mL de SG 5% ou SF 0,9%']], obs: 'Preferir acesso venoso central. Choque refratário, bradicardia sintomática, anafilaxia.'},
  {n: 'Alfentanil', u: 'mcg/kg/min', f: [0.5, 3], d: 1, s: [[25, 'mcg', '2 ampolas 0,5 mg/mL (10 mL = 5 mg) + 190 mL de SF 0,9%'], [500, 'mcg', 'Puro: 0,5 mg/mL']], obs: 'Analgesia/sedação em ventilação mecânica. Ataque 10–50 mcg/kg.'},
  {n: 'Amiodarona', u: 'mg/min', f: [0.5, 1], d: 1, st: 0.1, s: [[1.8, 'mg', '6 ampolas 150 mg/3 mL (900 mg) + 482 mL de SG 5%'], [2.4, 'mg', '4 ampolas 150 mg/3 mL (600 mg) + 238 mL de SG 5%']], obs: '1 mg/min por 6 h, depois 0,5 mg/min por 18 h. Diluir somente em SG 5%; acesso central se > 2 mg/mL.'},
  {n: 'Atracúrio', u: 'mcg/kg/min', f: [4, 12], d: 6, s: [[500, 'mcg', '2 ampolas 50 mg/5 mL (100 mg) + 190 mL de SF 0,9%'], [10000, 'mcg', 'Puro: 10 mg/mL']], obs: 'Bloqueador neuromuscular: só com sedação e analgesia adequadas. Libera histamina.'},
  {n: 'Cetamina', u: 'mg/kg/h', f: [0.1, 2], d: 0.5, s: [[5, 'mg', '1 frasco 50 mg/mL (10 mL = 500 mg) + 90 mL de SF 0,9%'], [1, 'mg', '5 mL de 50 mg/mL (250 mg) + 245 mL de SF 0,9%']], obs: 'Analgesia 0,1–0,3 mg/kg/h; sedação 0,5–2 mg/kg/h. Útil na instabilidade hemodinâmica e no broncoespasmo.'},
  {n: 'Cisatracúrio', u: 'mcg/kg/min', f: [1, 3], d: 1.5, st: 0.1, s: [[400, 'mcg', '4 ampolas 2 mg/mL (20 mL = 40 mg) + 80 mL de SF 0,9%'], [2000, 'mcg', 'Puro: 2 mg/mL']], obs: 'Bloqueador neuromuscular de escolha na insuficiência renal/hepática (eliminação de Hofmann).'},
  {n: 'Dexmedetomidina', u: 'mcg/kg/h', f: [0.2, 1.4], d: 0.4, st: 0.1, s: [[4, 'mcg', '1 ampola 100 mcg/mL (2 mL = 200 mcg) + 48 mL de SF 0,9%'], [8, 'mcg', '2 ampolas 100 mcg/mL (4 mL = 400 mcg) + 46 mL de SF 0,9%']], obs: 'Sem dose de ataque em pacientes instáveis. Pode causar bradicardia e hipotensão.'},
  {n: 'Diltiazem', u: 'mg/h', f: [5, 15], d: 10, s: [[1, 'mg', '2 frascos 50 mg (100 mg) reconstituídos + 100 mL de SF 0,9%']], obs: 'Controle de frequência na FA/flutter. Ataque 0,25 mg/kg IV em 2 min. Evitar na IC com FE reduzida.'},
  {n: 'Dobutamina', u: 'mcg/kg/min', f: [2.5, 20], d: 5, s: [[1000, 'mcg', '1 ampola 250 mg/20 mL + 230 mL de SG 5% ou SF 0,9%'], [2000, 'mcg', '2 ampolas 250 mg/20 mL + 210 mL de SG 5% ou SF 0,9%'], [4000, 'mcg', '4 ampolas 250 mg/20 mL + 170 mL de SG 5% ou SF 0,9%']], obs: 'Inotrópico. Pode causar taquicardia, arritmias e hipotensão.'},
  {n: 'Dopamina', u: 'mcg/kg/min', f: [2, 20], d: 5, s: [[1000, 'mcg', '5 ampolas 50 mg/10 mL (250 mg) + 200 mL de SG 5%'], [2000, 'mcg', '10 ampolas 50 mg/10 mL (500 mg) + 150 mL de SG 5%']], obs: '5–10 mcg/kg/min: efeito β (inotrópico); > 10: efeito α (vasopressor).'},
  {n: 'Esmolol', u: 'mcg/kg/min', f: [50, 300], d: 50, s: [[10000, 'mcg', 'Puro: ampola 100 mg/10 mL (10 mg/mL)'], [10000, 'mcg', '1 frasco 2,5 g/10 mL + 240 mL de SF 0,9% (10 mg/mL)']], obs: 'Ataque 500 mcg/kg em 1 min. Aumentar 50 mcg/kg/min a cada 4–5 min.'},
  {n: 'Fentanil', u: 'mcg/kg/h', f: [0.7, 10], d: 1, s: [[10, 'mcg', '2 ampolas 50 mcg/mL (20 mL = 1.000 mcg) + 80 mL de SF 0,9%'], [25, 'mcg', '50 mL de 50 mcg/mL (2.500 mcg) + 50 mL de SF 0,9%'], [50, 'mcg', 'Puro: 50 mcg/mL']], obs: 'Analgesia 1–3 mcg/kg/h. Risco de rigidez torácica em bolus rápido.'},
  {n: 'Furosemida', u: 'mg/h', f: [10, 40], d: 10, s: [[2, 'mg', '10 ampolas 10 mg/mL (20 mL = 200 mg) + 80 mL de SF 0,9%'], [10, 'mg', 'Puro: 10 mg/mL']], obs: 'Ataque 40–100 mg IV antes da infusão. Proteger da luz.'},
  {n: 'Heparina não fracionada', u: 'UI/kg/h', f: [12, 18], d: 18, st: 1, s: [[100, 'UI', '1 frasco 5.000 UI/mL (5 mL = 25.000 UI) + 245 mL de SF 0,9%'], [50, 'UI', '1 frasco 5.000 UI/mL (5 mL = 25.000 UI) + 495 mL de SF 0,9%']], obs: 'TEV: ataque 80 UI/kg + 18 UI/kg/h. SCA: ataque 60 UI/kg (máx. 4.000) + 12 UI/kg/h (máx. 1.000 UI/h). Ajustar pelo TTPa.'},
  {n: 'Insulina regular', u: 'UI/kg/h', f: [0.05, 0.1], d: 0.1, st: 0.01, s: [[1, 'UI', '100 UI (1 mL) + 99 mL de SF 0,9%'], [0.5, 'UI', '50 UI (0,5 mL) + 99,5 mL de SF 0,9%']], obs: 'CAD/EHH: iniciar só com K ≥ 3,3. Glicemia capilar de 1/1 h. Desprezar 20 mL no equipo (adsorção).'},
  {n: 'Isoproterenol', u: 'mcg/min', f: [2, 10], d: 2, st: 1, s: [[4, 'mcg', '5 ampolas 0,2 mg/mL (1 mg) + 245 mL de SG 5%'], [20, 'mcg', '5 ampolas 0,2 mg/mL (1 mg) + 45 mL de SG 5%']], obs: 'Bradicardia refratária / torsades de pointes (ponte até marca-passo).'},
  {n: 'Levosimendana', u: 'mcg/kg/min', f: [0.05, 0.2], d: 0.1, st: 0.01, s: [[50, 'mcg', '1 frasco 2,5 mg/mL (5 mL = 12,5 mg) + 245 mL de SG 5%'], [25, 'mcg', '1 frasco 2,5 mg/mL (5 mL = 12,5 mg) + 495 mL de SG 5%']], obs: 'Infusão por 24 h. Sem ataque se PAS < 100 mmHg. Pode causar hipotensão e hipocalemia.'},
  {n: 'Lidocaína', u: 'mg/min', f: [1, 4], d: 1, st: 0.5, s: [[4, 'mg', 'Lidocaína 2% sem vasoconstritor 50 mL (1 g) + 200 mL de SG 5%'], [8, 'mg', 'Lidocaína 2% sem vasoconstritor 100 mL (2 g) + 150 mL de SG 5%']], obs: 'Arritmia ventricular: ataque 1–1,5 mg/kg. Toxicidade: parestesia, convulsão, confusão.'},
  {n: 'Midazolam', u: 'mg/kg/h', f: [0.02, 0.2], d: 0.05, st: 0.01, s: [[1, 'mg', '3 ampolas 50 mg/10 mL (150 mg) + 120 mL de SF 0,9%'], [0.5, 'mg', '2 ampolas 50 mg/10 mL (100 mg) + 180 mL de SF 0,9%'], [5, 'mg', 'Puro: 5 mg/mL']], obs: 'Acúmulo na insuficiência renal/hepática e em infusões prolongadas.'},
  {n: 'Milrinona', u: 'mcg/kg/min', f: [0.125, 0.75], d: 0.375, st: 0.125, s: [[200, 'mcg', '1 ampola 1 mg/mL (20 mL = 20 mg) + 80 mL de SG 5%'], [400, 'mcg', '2 ampolas 1 mg/mL (40 mL = 40 mg) + 60 mL de SG 5%']], obs: 'Reduzir a dose na insuficiência renal. Pode causar hipotensão.'},
  {n: 'Morfina', u: 'mg/h', f: [1, 10], d: 2, s: [[1, 'mg', '10 ampolas 10 mg/mL (100 mg) + 90 mL de SF 0,9%'], [0.5, 'mg', '5 ampolas 10 mg/mL (50 mg) + 95 mL de SF 0,9%']], obs: 'Ajustar na insuficiência renal (metabólito ativo). Antídoto: naloxona.'},
  {n: 'Nitroglicerina', u: 'mcg/min', f: [5, 200], d: 10, s: [[200, 'mcg', '1 ampola 5 mg/mL (10 mL = 50 mg) + 240 mL de SG 5%'], [400, 'mcg', '2 ampolas 5 mg/mL (20 mL = 100 mg) + 230 mL de SG 5%']], obs: 'Frasco de vidro e equipo próprio. Aumentar 5–10 mcg/min a cada 3–5 min. Contraindicada com inibidor de PDE-5.'},
  {n: 'Nitroprussiato', u: 'mcg/kg/min', f: [0.3, 10], d: 0.5, st: 0.1, s: [[200, 'mcg', '1 frasco 50 mg/2 mL + 248 mL de SG 5%'], [400, 'mcg', '2 frascos 50 mg/2 mL + 246 mL de SG 5%']], obs: 'Proteger da luz. Toxicidade por cianeto/tiocianato em doses altas ou prolongadas.'},
  {n: 'Noradrenalina', u: 'mcg/kg/min', f: [0.01, 1], d: 0.1, s: [[64, 'mcg', '4 ampolas 4 mg/4 mL (16 mg) + 234 mL de SG 5%'], [32, 'mcg', '2 ampolas 4 mg/4 mL (8 mg) + 242 mL de SG 5%'], [128, 'mcg', '8 ampolas 4 mg/4 mL (32 mg) + 218 mL de SG 5%']], obs: 'Vasopressor de 1ª escolha no choque séptico. Alvo PAM ≥ 65 mmHg. Preferir acesso central.'},
  {n: 'Ocitocina', u: 'mUI/min', f: [1, 20], d: 2, st: 1, s: [[10, 'mUI', '1 ampola 5 UI + 500 mL de SG 5% ou SF 0,9%'], [20, 'mUI', '2 ampolas 5 UI + 500 mL de SG 5% ou SF 0,9%']], obs: 'Indução: iniciar 1–2 mUI/min e aumentar 1–2 mUI/min a cada 30–40 min. Hemorragia pós-parto: 20–40 UI em 500–1.000 mL.'},
  {n: 'Pancurônio', u: 'mcg/kg/min', f: [0.8, 1.7], d: 1, st: 0.1, s: [[200, 'mcg', '5 ampolas 2 mg/mL (10 mL = 20 mg) + 90 mL de SF 0,9%']], obs: 'Bloqueador de longa duração; acúmulo na insuficiência renal. Pode causar taquicardia.'},
  {n: 'Propofol', u: 'mg/kg/h', f: [0.3, 4], d: 1, st: 0.1, s: [[10, 'mg', 'Propofol 1% puro (10 mg/mL)'], [20, 'mg', 'Propofol 2% puro (20 mg/mL)']], obs: 'Trocar o frasco e o equipo a cada 12 h. Risco de síndrome de infusão do propofol se > 4 mg/kg/h por > 48 h.'},
  {n: 'Remifentanil', u: 'mcg/kg/min', f: [0.05, 0.5], d: 0.1, st: 0.01, s: [[50, 'mcg', '1 frasco 5 mg reconstituído + 100 mL de SF 0,9%'], [20, 'mcg', '1 frasco 2 mg reconstituído + 100 mL de SF 0,9%']], obs: 'Início e fim de ação muito rápidos: planejar a analgesia antes de suspender.'},
  {n: 'Rocurônio', u: 'mcg/kg/min', f: [5, 12], d: 8, s: [[2500, 'mcg', '5 frascos 50 mg/5 mL (250 mg) + 75 mL de SF 0,9%'], [10000, 'mcg', 'Puro: 10 mg/mL']], obs: 'Reversão com sugamadex. Só com sedação adequada.'},
  {n: 'Sufentanil', u: 'mcg/kg/h', f: [0.1, 1], d: 0.3, st: 0.1, s: [[2.5, 'mcg', '1 ampola 50 mcg/mL (5 mL = 250 mcg) + 95 mL de SF 0,9%'], [1, 'mcg', '1 ampola 50 mcg/mL (5 mL = 250 mcg) + 245 mL de SF 0,9%']], obs: 'Opioide 5–10 vezes mais potente que o fentanil.'},
  {n: 'Sulfato de magnésio', u: 'g/h', f: [1, 2], d: 1, st: 0.5, s: [[10, 'mg', 'MgSO₄ 50% 10 mL (5 g) + 490 mL de SG 5% (Zuspan)'], [40, 'mg', 'MgSO₄ 50% 40 mL (20 g) + 460 mL de SG 5%']], obs: 'Pré-eclâmpsia: ataque 4 g IV em 20 min + 1 g/h por 24 h. Monitorar reflexo patelar, FR e diurese. Antídoto: gluconato de cálcio.'},
  {n: 'Tiopental', u: 'mg/kg/h', f: [1, 5], d: 2, st: 0.5, s: [[10, 'mg', '1 frasco 1 g reconstituído em 100 mL de SF 0,9%'], [25, 'mg', '1 frasco 1 g em 40 mL de água destilada (2,5%)']], obs: 'Estado de mal epiléptico refratário / hipertensão intracraniana. Hipotensão frequente: ter vasopressor disponível.'},
  {n: 'Vasopressina', u: 'UI/min', f: [0.01, 0.04], d: 0.03, st: 0.01, s: [[0.2, 'UI', '1 ampola 20 UI/mL + 99 mL de SF 0,9%'], [0.1, 'UI', '1 ampola 20 UI/mL + 199 mL de SF 0,9%']], obs: 'Choque séptico: dose fixa de 0,03 UI/min associada à noradrenalina. Não titular como vasopressor isolado.'},
  {n: 'Vecurônio', u: 'mcg/kg/min', f: [0.8, 1.7], d: 1, st: 0.1, s: [[200, 'mcg', '2 frascos 10 mg reconstituídos + 100 mL de SF 0,9%'], [1000, 'mcg', '1 frasco 10 mg em 10 mL de água destilada (puro)']], obs: 'Bloqueador sem liberação de histamina. Acúmulo na insuficiência hepática.'}
];
const INF_UN = ['mcg/kg/min', 'mcg/kg/h', 'mg/kg/min', 'mg/kg/h', 'mcg/min', 'mcg/h', 'mg/min', 'mg/h', 'g/h', 'UI/kg/h', 'UI/min', 'UI/h', 'mUI/min'];
const INF_F = {g: 1e6, mg: 1e3, mcg: 1, UI: 1e3, mUI: 1};
const infClasse = u => /UI/.test(u) ? 'ui' : 'massa';
const infPartes = un => { const [m, ...r] = un.split('/'); return {m, kg: r.includes('kg'), min: r.includes('min')}; };
// fator: dose (na unidade un) → mL/h, dada concentração c (unidade cu por mL)
function infK(un, c, cu, p) {
  const {m, kg, min} = infPartes(un);
  if (infClasse(m) !== infClasse(cu) || !(c > 0)) return NaN;
  if (kg && !(p > 0)) return NaN;
  return INF_F[m] * (kg ? p : 1) * (min ? 60 : 1) / (c * INF_F[cu]);
}
const infNum = s => { const x = parseFloat(String(s).replace(/\./g, '').replace(',', '.')); return isFinite(x) ? x : NaN; };
const infNumP = s => { const x = parseFloat(String(s).replace(',', '.')); return isFinite(x) ? x : NaN; };
const infDec = x => { if (!(x > 0)) return 2; const e = Math.floor(Math.log10(x)); return Math.max(0, Math.min(4, 1 - e)); };
const infFmt = (x, d) => isFinite(x) ? x.toLocaleString('pt-BR', {minimumFractionDigits: d, maximumFractionDigits: d}) : '';
const infConc = (c, cu) => cu === 'mcg' && c >= 1000 ? fmt(c / 1000, 2) + ' mg/mL' : cu === 'mg' && c < 1 ? fmt(c * 1000, 0) + ' mcg/mL' : cu === 'mUI' && c >= 1000 ? fmt(c / 1000, 2) + ' UI/mL' : fmt(c, c < 1 ? 2 : c < 10 ? 2 : 0) + ' ' + cu + '/mL';
const infPasso = x => x.st || Math.pow(10, Math.floor(Math.log10(x.f[0])));
const infBula = n => { const k = norm(n.split(' ')[0]); return (DB.medicamentos?.itens || []).findIndex(m => norm(m.nome).startsWith(k)); };
const VZ = [['mlh', 'mL/h', 1], ['gtt', 'gotas/min', 1 / 3], ['mgt', 'microgotas/min', 1]];
const infCampo = (id, val, un, unBt) => `<div class="if-pill"><button type="button" class="if-pm" data-c="${id}" data-s="-1" aria-label="Diminuir">−</button><input id="${id}" inputmode="decimal" autocomplete="off" value="${val}"><span class="if-un">${unBt || un}</span><button type="button" class="if-pm" data-c="${id}" data-s="1" aria-label="Aumentar">+</button></div>`;
const CONV = [
  ['pct', '%', 'mg/mL'], ['gts', 'mL/h', 'gotas/min'], ['kgmin', 'mcg/kg/min', 'mL/h'], ['mcgmin', 'mL/h', 'mcg/min']
];
function infConvForm(k) {
  const c = (id, r, ph) => `<label class="if-cf"><span>${r}</span><input id="${id}" inputmode="decimal" placeholder="${ph}" autocomplete="off"></label>`;
  if (k === 'pct') return `<div class="if-cg">${c('cA', 'Concentração (%)', '2')}${c('cB', 'mg/mL', '20')}</div><p class="if-ch">1% = 1 g em 100 mL = 10 mg/mL</p>`;
  if (k === 'gts') return `<div class="if-cg">${c('cA', 'Vazão (mL/h)', '60')}${c('cB', 'Macrogotas/min', '20')}</div><p class="if-ch" id="cX">Macrogota: 20 gotas = 1 mL · microgota: 60 microgotas = 1 mL (microgotas/min = mL/h)</p>`;
  if (k === 'kgmin') return `<div class="if-cg">${c('cP', 'Peso (kg)', '70')}${c('cC', 'Concentração (mcg/mL)', '64')}</div><div class="if-cg">${c('cA', 'Dose (mcg/kg/min)', '0,1')}${c('cB', 'Vazão (mL/h)', '6,6')}</div><p class="if-ch">mL/h = dose × peso × 60 ÷ concentração</p>`;
  return `<div class="if-cg">${c('cC', 'Concentração (mcg/mL)', '200')}<span></span></div><div class="if-cg">${c('cA', 'Vazão (mL/h)', '3')}${c('cB', 'Dose (mcg/min)', '10')}</div><p class="if-ch">mcg/min = mL/h × concentração ÷ 60</p>`;
}
function infConvLigar(k) {
  const g = id => infNumP($('#' + id)?.value), put = (id, x, d = 2) => { $('#' + id).value = isFinite(x) ? String(+x.toFixed(d)).replace('.', ',') : ''; };
  const ab = {pct: [a => a * 10, b => b / 10], gts: [a => a / 3, b => b * 3]}[k];
  const fk = () => k === 'kgmin' ? g('cP') * 60 / g('cC') : 60 / g('cC'); // dose→mL/h (kgmin) ; mcgmin: mL/h→mcg/min = x*c/60
  const doA = () => { const a = g('cA'); if (ab) put('cB', ab[0](a)); else if (k === 'kgmin') put('cB', a * fk()); else put('cB', a * g('cC') / 60); };
  const doB = () => { const b = g('cB'); if (ab) put('cA', ab[1](b), 3); else if (k === 'kgmin') put('cA', b / fk(), 4); else put('cA', b * 60 / g('cC'), 2); };
  let ult = 'A';
  $('#cA').oninput = () => { ult = 'A'; doA(); }; $('#cB').oninput = () => { ult = 'B'; doB(); };
  ['cP', 'cC'].forEach(id => { if ($('#' + id)) $('#' + id).oninput = () => ult === 'A' ? doA() : doB(); });
}
registrar({
  id: 'infusoes', nome: 'Infusões e Drippings', icone: '💧', cor: '#58b878',
  subitens: [...INF.map((x, i) => ({t: x.n + ' – infusão contínua (mL/h)', rota: '#/m/infusoes/' + i})), {t: 'Conversões: % ⇄ mg/mL, mL/h ⇄ gotas/min, mcg/kg/min ⇄ mL/h', rota: '#/m/infusoes/conv'}],
  render(sub) {
    const s0 = sub[0];
    const abas = at => `<div class="if-abas"><a href="#/m/infusoes" class="${at === 'i' ? 'on' : ''}">Infusões</a><a href="#/m/infusoes/conv" class="${at === 'c' ? 'on' : ''}">Conversões</a></div>`;
    const topo = `<div class="if-topo"><h1>Infusões e drippings</h1><a class="if-novo" href="#/m/infusoes/novo" aria-label="Infusão personalizada" title="Infusão personalizada">+</a></div>`;
    if (s0 === 'conv') return topo + abas('c') + `<div class="if-convs">${CONV.map(([k, a, b]) => `<details class="if-conv" data-k="${k}"><summary><span>${a}</span><i>⇄</i><span>${b}</span></summary><div class="if-cbody"></div></details>`).join('')}</div>`;
    if (s0 === undefined) return topo + abas('i') + `<div class="buscaMod if-busca">${ico('buscar')}<input id="ifQ" type="search" placeholder="Buscar medicamento" autocomplete="off"></div>
      <ul class="if-lst">${INF.map((x, i) => `<li data-t="${esc(norm(x.n))}"><a href="#/m/infusoes/${i}"><span>${esc(x.n)}<small>${x.u}</small></span><i>›</i></a></li>`).join('')}
      <li data-t="personalizada outro"><a href="#/m/infusoes/novo"><span>Infusão personalizada<small>qualquer medicamento e diluição</small></span><i>›</i></a></li></ul>
      <p class="aviso">Diluições usuais no Brasil. Confira o padrão da sua instituição e a apresentação disponível.</p>`;
    const novo = s0 === 'novo', x = novo ? {n: 'Infusão personalizada', u: 'mcg/kg/min', f: null, d: '', s: []} : INF[+s0];
    if (!x) return '<p>Não encontrado.</p>';
    const bi = novo ? -1 : infBula(x.n);
    const bula = bi >= 0 ? `<a class="if-bula" href="#/m/bulas/${bi}">Ver bula</a>` : novo ? '' : `<a class="if-bula" target="_blank" rel="noopener" href="${linkBulario(x.n)}">Ver bula</a>`;
    return `<div class="if-cab"><h1>${esc(x.n)}</h1><div class="if-acoes">${bula}${botaoFav('#/m/infusoes/' + s0, x.n + ' (infusão)')}</div></div>
      <div class="card if-card" id="ifPesoC"><div class="if-row"><label for="ifP">Peso</label><div class="if-pill if-pp"><input id="ifP" inputmode="decimal" placeholder="—" autocomplete="off" value="${esc(String(pesoGlobal.get() || '').replace('.', ','))}"><span class="if-un">kg</span></div></div></div>
      <div class="card if-card">
        ${novo ? `<div class="if-row"><label for="ifU">Unidade</label><select id="ifU" class="if-sel">${INF_UN.map(u => `<option>${u}</option>`).join('')}</select></div>` : ''}
        <div class="if-row"><label for="ifD">Dose</label>${infCampo('ifD', x.d === '' ? '' : infFmt(x.d, infDec(infPasso(x))), x.u)}</div>
        <p class="if-usual" id="ifUs">${x.f ? `Dose usual: ${fmt(x.f[0], 3)}–${fmt(x.f[1], 3)} ${x.u}` : 'Informe a dose e a solução'}</p>
        <div class="if-row"><label for="ifV">Vazão</label>${infCampo('ifV', '', '', `<button type="button" class="if-vz" id="ifVz">mL/h ⇄</button>`)}</div>
      </div>
      <div class="card if-card"><h3 class="if-h3">Solução</h3>
        <div class="if-sols">${x.s.map(([c, cu, t], i) => `<button type="button" class="if-sol${i ? '' : ' on'}" data-i="${i}"><b>${infConc(c, cu)}</b><small>${esc(t)}</small></button>`).join('')}
        <button type="button" class="if-sol${x.s.length ? '' : ' on'}" data-i="p"><b>Personalizada</b><small>Informe a quantidade total e o volume final</small></button></div>
        <div class="if-pers" id="ifPers" ${x.s.length ? 'hidden' : ''}><div class="if-cg"><label class="if-cf"><span>Quantidade total</span><input id="ifQ1" inputmode="decimal" placeholder="16"></label><label class="if-cf"><span>Unidade</span><select id="ifQu"><option>mg</option><option>mcg</option><option>g</option><option>UI</option></select></label><label class="if-cf"><span>Volume final (mL)</span><input id="ifQv" inputmode="decimal" placeholder="250"></label></div></div>
      </div>
      <div id="ifR"></div>
      ${x.obs ? `<div class="card if-obs"><p>${esc(x.obs)}</p></div>` : ''}
      <p class="aviso">Confira a apresentação disponível e o protocolo da sua instituição. Velocidade em bomba de infusão.</p>`;
  },
  depois(sub) {
    const s0 = sub[0];
    if (s0 === 'conv') { $$('.if-conv').forEach(d => d.addEventListener('toggle', () => { if (d.open) { $$('.if-conv').forEach(o => { if (o !== d) { o.open = false; $('.if-cbody', o).innerHTML = ''; } }); $('.if-cbody', d).innerHTML = infConvForm(d.dataset.k); infConvLigar(d.dataset.k); } })); return; }
    if (s0 === undefined) { $('#ifQ').oninput = e => { const q = norm(e.target.value).trim(); $$('.if-lst li').forEach(li => li.hidden = q && !li.dataset.t.includes(q)); }; return; }
    const novo = s0 === 'novo', x = novo ? {u: 'mcg/kg/min', f: null, s: []} : INF[+s0]; if (!x) return;
    let sol = x.s.length ? 0 : 'p', vz = 0, ult = 'd';
    const un = () => novo ? $('#ifU').value : x.u;
    const conc = () => { if (sol !== 'p') return x.s[sol]; const q = infNumP($('#ifQ1').value), v = infNumP($('#ifQv').value), u = $('#ifQu').value; return q > 0 && v > 0 ? [q / v, u] : [NaN, u]; };
    const passoD = () => novo ? (infNumP($('#ifD').value) > 0 ? Math.pow(10, Math.floor(Math.log10(infNumP($('#ifD').value)))) : 0.1) : infPasso(x);
    const unidades = () => { const u = un(); $('.if-row #ifD + .if-un').textContent = u; $('#ifPesoC').classList.toggle('if-dim', !infPartes(u).kg); };
    const calc = () => {
      const u = un(), p = infNumP($('#ifP').value), [c, cu] = conc();
      if (p > 0) pesoGlobal.set(p);
      const kg = infPartes(u).kg, K = infK(u, c, cu, p), vf = VZ[vz][2];
      const R = $('#ifR');
      if (kg && !(p > 0)) { R.innerHTML = `<div class="card if-res if-aviso">Informe o peso para calcular.</div>`; if (ult === 'd') $('#ifV').value = ''; else $('#ifD').value = ''; return; }
      if (!isFinite(K)) { R.innerHTML = `<div class="card if-res if-aviso">${isFinite(c) ? 'A unidade da solução não combina com a unidade da dose.' : 'Informe a solução.'}</div>`; return; }
      if (ult === 'd') { const d = infNumP($('#ifD').value); $('#ifV').value = d >= 0 ? infFmt(d * K * vf, vz === 1 ? 1 : 2) : ''; }
      else { const v = infNumP($('#ifV').value); $('#ifD').value = v >= 0 ? infFmt(v / vf / K, infDec(passoD()) + 1) : ''; }
      const d = infNumP($('#ifD').value), mlh = d * K;
      const fora = x.f && d > 0 && (d < x.f[0] * 0.999 || d > x.f[1] * 1.001);
      $('#ifUs').classList.toggle('fora', !!fora);
      const {m} = infPartes(u), porH = d * (kg ? p : 1) * (infPartes(u).min ? 60 : 1); // em m/h
      const tot = m === 'mcg' && porH >= 1000 ? fmt(porH / 1000, 2) + ' mg/h' : m === 'mUI' && porH >= 1000 ? fmt(porH / 1000, 2) + ' UI/h' : fmt(porH, porH < 10 ? 2 : 0) + ' ' + m + '/h';
      let tab = '';
      if (x.f) { const [a, b] = x.f, n = 5, ps = [...new Set(Array.from({length: n}, (_, i) => +(a + (b - a) * i / (n - 1)).toPrecision(2)))];
        tab = `<h3>Doses da faixa usual</h3><table class="if-tab"><tr><th>${u}</th><th>mL/h</th><th>gotas/min</th></tr>${ps.map(q => `<tr${Math.abs(q - d) < 1e-9 ? ' class="on"' : ''}><td>${fmt(q, 3)}</td><td>${fmt(q * K, 1)}</td><td>${fmt(q * K / 3, 0)}</td></tr>`).join('')}</table>`; }
      R.innerHTML = d > 0 && isFinite(mlh) ? `<div class="card if-res"><div class="if-big"><b>${fmt(mlh, mlh < 10 ? 2 : 1)}</b><span>mL/h</span></div>
        <div class="if-eq"><span>${fmt(mlh / 3, 1)} gotas/min</span><span>${fmt(mlh, 1)} microgotas/min</span><span>${tot}</span><span>${fmt(mlh * 24, 0)} mL em 24 h</span></div>
        <p class="if-conc">Concentração: <b>${infConc(c, cu)}</b> · 1 mL/h = ${fmt(1 / K, 4)} ${u}</p>
        ${fora ? `<p class="if-fora">⚠️ Dose fora da faixa usual (${fmt(x.f[0], 3)}–${fmt(x.f[1], 3)} ${u}).</p>` : ''}${tab}</div>` : `<div class="card if-res if-aviso">Informe a dose ou a vazão.</div>`;
    };
    $('#ifD').oninput = () => { ult = 'd'; calc(); }; $('#ifV').oninput = () => { ult = 'v'; calc(); };
    $('#ifP').oninput = calc; ['ifQ1', 'ifQv'].forEach(i => $('#' + i).oninput = calc); $('#ifQu').onchange = calc;
    if (novo) $('#ifU').onchange = () => { unidades(); calc(); };
    $$('.if-pm').forEach(b => b.onclick = () => {
      const id = b.dataset.c, el = $('#' + id), cur = infNumP(el.value) || 0, s = +b.dataset.s;
      const st = id === 'ifD' ? passoD() : (cur < 10 ? 0.1 : 1) * (vz === 1 ? 1 : 1);
      const nv = Math.max(0, Math.round((cur + s * st) / st) * st);
      el.value = infFmt(nv, id === 'ifD' ? infDec(st) : (st < 1 ? 1 : 0)); ult = id === 'ifD' ? 'd' : 'v'; calc();
    });
    $('#ifVz').onclick = () => { vz = (vz + 1) % VZ.length; $('#ifVz').textContent = VZ[vz][1] + ' ⇄'; ult = 'd'; calc(); };
    $$('.if-sol').forEach(b => b.onclick = () => { $$('.if-sol').forEach(o => o.classList.toggle('on', o === b)); sol = b.dataset.i === 'p' ? 'p' : +b.dataset.i; $('#ifPers').hidden = sol !== 'p'; ult = 'd'; calc(); });
    unidades(); calc();
  }
});

/* ===================== 9. Curvas de crescimento (OMS) ===================== */
const IND = {weight: 'Peso para idade', height: 'Comprimento/estatura para idade', bmi: 'IMC para idade', ofc: 'Perímetro cefálico para idade'};
function lms(ind, sexo, meses) {
  const t = DB.crescimento?.dados?.[ind]?.[sexo]; if (!t || !t.length) return null;
  if (meses < t[0][0] || meses > t[t.length - 1][0]) return null;
  let i = t.findIndex(r => r[0] >= meses); if (i < 0) return null;
  if (t[i][0] === meses || i === 0) return t[i].slice(1);
  const a = t[i - 1], b = t[i], f = (meses - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * f);
}
const valZ = ([L, M, S], z) => L === 0 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L);
function escoreZ(ind, X, par) {
  const [L, M, S] = par;
  let z = L === 0 ? Math.log(X / M) / S : (Math.pow(X / M, L) - 1) / (L * S);
  if ((ind === 'weight' || ind === 'bmi') && Math.abs(z) > 3) { // correção OMS
    if (z > 3) { const sd3 = valZ(par, 3), sd23 = sd3 - valZ(par, 2); z = 3 + (X - sd3) / sd23; }
    else { const sd3 = valZ(par, -3), sd23 = valZ(par, -2) - sd3; z = -3 + (X - sd3) / sd23; }
  }
  return z;
}
function percentil(z) { // CDF normal
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
  let p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return 100 * (z > 0 ? 1 - p : p);
}
function classif(ind, z, meses) {
  if (ind === 'weight') return z < -3 ? 'Muito baixo peso para a idade' : z < -2 ? 'Baixo peso para a idade' : z <= 2 ? 'Peso adequado para a idade' : 'Peso elevado para a idade';
  if (ind === 'height') return z < -3 ? 'Muito baixa estatura para a idade' : z < -2 ? 'Baixa estatura para a idade' : 'Estatura adequada para a idade';
  if (ind === 'ofc') return z < -2 ? 'Abaixo do esperado (investigar microcefalia se < -2/-3)' : z > 2 ? 'Acima do esperado' : 'Adequado';
  if (meses < 60) return z < -3 ? 'Magreza acentuada' : z < -2 ? 'Magreza' : z <= 1 ? 'Eutrofia' : z <= 2 ? 'Risco de sobrepeso' : z <= 3 ? 'Sobrepeso' : 'Obesidade';
  return z < -3 ? 'Magreza acentuada' : z < -2 ? 'Magreza' : z <= 1 ? 'Eutrofia' : z <= 2 ? 'Sobrepeso' : z <= 3 ? 'Obesidade' : 'Obesidade grave';
}
function graficoCurva(ind, sexo, meses, X) {
  const t = DB.crescimento.dados[ind][sexo];
  const W = 640, H = 380, ml = 44, mr = 12, mt = 14, mb = 34;
  const zs = [-3, -2, 0, 2, 3], cores = {'-3': '#e2453c', '-2': '#e8b318', '0': '#2fb36b', '2': '#e8b318', '3': '#e2453c'};
  const m0 = 0, m1 = t[t.length - 1][0];
  const vals = t.flatMap(r => [valZ(r.slice(1), -3), valZ(r.slice(1), 3)]);
  let y0 = Math.min(...vals), y1 = Math.max(...vals); if (X) { y0 = Math.min(y0, X); y1 = Math.max(y1, X); }
  const px = m => ml + (m - m0) / (m1 - m0) * (W - ml - mr), py = y => H - mb - (y - y0) / (y1 - y0) * (H - mt - mb);
  let s = `<svg class="curva" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(IND[ind])}">`;
  const passo = m1 > 100 ? 24 : 6;
  for (let m = 0; m <= m1; m += passo) s += `<line x1="${px(m)}" x2="${px(m)}" y1="${mt}" y2="${H - mb}" stroke="currentColor" opacity=".08"/><text x="${px(m)}" y="${H - mb + 16}" font-size="11" fill="currentColor" opacity=".6" text-anchor="middle">${m1 > 100 ? m / 12 + 'a' : m + 'm'}</text>`;
  const ny = 6; for (let i = 0; i <= ny; i++) { const y = y0 + (y1 - y0) * i / ny; s += `<line x1="${ml}" x2="${W - mr}" y1="${py(y)}" y2="${py(y)}" stroke="currentColor" opacity=".08"/><text x="${ml - 4}" y="${py(y) + 4}" font-size="11" fill="currentColor" opacity=".6" text-anchor="end">${fmt(y, 0)}</text>`; }
  zs.forEach(z => { s += `<polyline fill="none" stroke="${cores[z]}" stroke-width="${z === 0 ? 2.2 : 1.4}" points="${t.map(r => px(r[0]).toFixed(1) + ',' + py(valZ(r.slice(1), z)).toFixed(1)).join(' ')}"/>`; const r = t[t.length - 1]; s += `<text x="${W - mr - 2}" y="${py(valZ(r.slice(1), z)) - 3}" font-size="10" fill="${cores[z]}" text-anchor="end">${z > 0 ? '+' + z : z}</text>`; });
  if (X && meses <= m1) s += `<circle cx="${px(meses)}" cy="${py(X)}" r="6" fill="#5bb6ef" stroke="#fff" stroke-width="2"/>`;
  return s + '</svg>';
}
registrar({
  id: 'crescimento', nome: 'Curvas de Crescimento', icone: '🧒', cor: '#3d3f8f',
  render() {
    return `<h1>Curvas de crescimento (OMS)</h1><div class="card">
      <div class="lin">${sel('cSexo', 'Sexo', [['male', 'Masculino'], ['female', 'Feminino']])}${campo('cNasc', 'Data de nascimento', 'type="date" inputmode="none"')}</div>
      <div class="lin">${campo('cAnos', 'ou idade: anos')}${campo('cMeses', 'meses')}</div>
      <div class="lin">${campo('cPeso', 'Peso (kg)')}${campo('cAlt', 'Comprimento/estatura (cm)')}${campo('cPc', 'Perímetro cefálico (cm)')}</div>
      <div id="cRes"></div></div>
      ${sel('cGraf', 'Gráfico', Object.entries(IND))}<div id="cSvg" style="margin-top:10px;color:var(--tx)"></div>
      <p class="aviso">${esc(DB.crescimento.fonte || '')}. Classificação conforme Ministério da Saúde/SISVAN. Até 24 meses: comprimento deitado.</p>`;
  },
  depois() {
    const f = () => {
      let meses;
      const nasc = $('#cNasc').value;
      if (nasc) { const d = new Date(nasc + 'T00:00'), h = new Date(); meses = (h - d) / (365.25 / 12 * 864e5); }
      else { const a = v('cAnos') || 0, m = v('cMeses') || 0; meses = a * 12 + m; if (!v('cAnos') && !v('cMeses')) meses = NaN; }
      const sx = $('#cSexo').value, peso = v('cPeso'), alt = v('cAlt'), pc = v('cPc');
      const imc = peso > 0 && alt > 0 ? peso / Math.pow(alt / 100, 2) : NaN;
      const ind = $('#cGraf').value;
      const X = {weight: peso, height: alt, bmi: imc, ofc: pc};
      let html = '';
      if (isFinite(meses) && meses >= 0) {
        html = `<p class="mut">Idade: ${Math.floor(meses / 12)} ano(s) e ${fmt(meses % 12, 1)} mês(es)${isFinite(imc) ? ` · IMC ${fmt(imc, 1)} kg/m²` : ''}</p><table>`;
        for (const k of Object.keys(IND)) {
          if (!(X[k] > 0)) continue;
          const par = lms(k, sx, meses);
          if (!par) { html += `<tr><td>${IND[k]}</td><td class="mut">fora da faixa etária da OMS</td></tr>`; continue; }
          const z = escoreZ(k, X[k], par);
          html += `<tr><td>${IND[k]}</td><td><b>Z ${z >= 0 ? '+' : ''}${fmt(z, 2)}</b> · P${fmt(percentil(z), 1)}<br><small>${classif(k, z, meses)}</small></td></tr>`;
        }
        html += '</table>';
      } else html = '<p class="mut">Informe data de nascimento ou idade.</p>';
      $('#cRes').innerHTML = html;
      $('#cSvg').innerHTML = DB.crescimento?.dados?.[ind] ? graficoCurva(ind, sx, meses, X[ind] > 0 ? X[ind] : null) : '<p class="mut">Base de curvas indisponível.</p>';
    };
    ligar(['cSexo', 'cNasc', 'cAnos', 'cMeses', 'cPeso', 'cAlt', 'cPc', 'cGraf'], f);
  }
});

/* ===================== 10. Gasometria ===================== */
function interpretaGaso(g) {
  const {ph, pco2, hco3, na, cl, alb, cron} = g, out = [];
  if (![ph, pco2, hco3].every(isFinite)) return null;
  const hEsp = 24 * pco2 / hco3, hMed = Math.pow(10, 9 - ph);
  if (Math.abs(hEsp - hMed) / hMed > 0.15) out.push('⚠️ Valores internamente inconsistentes (Henderson-Hasselbalch) — conferir a amostra.');
  let prim = [];
  if (ph < 7.35) { out.push('<b>Acidemia</b> (pH ' + ph + ')'); if (hco3 < 22) prim.push('met_ac'); if (pco2 > 45) prim.push('resp_ac'); }
  else if (ph > 7.45) { out.push('<b>Alcalemia</b> (pH ' + ph + ')'); if (hco3 > 26) prim.push('met_alc'); if (pco2 < 35) prim.push('resp_alc'); }
  else {
    out.push('pH normal');
    if (hco3 < 22 && pco2 < 35) out.push('HCO3 e pCO2 baixos com pH normal: acidose metabólica + alcalose respiratória (distúrbio misto) — ou compensação completa crônica.');
    else if (hco3 > 26 && pco2 > 45) out.push('HCO3 e pCO2 altos com pH normal: alcalose metabólica + acidose respiratória (misto).');
    else if (hco3 >= 22 && hco3 <= 26 && pco2 >= 35 && pco2 <= 45) out.push('Gasometria sem distúrbio ácido-base primário evidente (avaliar ânion gap).');
  }
  if (prim.includes('met_ac') && prim.includes('resp_ac')) out.push('<b>Acidose mista</b> (metabólica + respiratória).');
  if (prim.includes('met_alc') && prim.includes('resp_alc')) out.push('<b>Alcalose mista</b> (metabólica + respiratória).');
  if (prim.length === 1) {
    const p = prim[0];
    if (p === 'met_ac') { const e = 1.5 * hco3 + 8; out.push(`<b>Acidose metabólica</b>. pCO2 esperada (Winter): ${fmt(e - 2, 0)}–${fmt(e + 2, 0)} mmHg.`); if (pco2 > e + 2) out.push('pCO2 acima do esperado → acidose respiratória associada.'); else if (pco2 < e - 2) out.push('pCO2 abaixo do esperado → alcalose respiratória associada.'); else out.push('Compensação respiratória adequada.'); }
    if (p === 'met_alc') { const e = 0.7 * hco3 + 21; out.push(`<b>Alcalose metabólica</b>. pCO2 esperada: ${fmt(e - 2, 0)}–${fmt(e + 2, 0)} mmHg.`); if (pco2 > e + 2) out.push('pCO2 acima do esperado → acidose respiratória associada.'); else if (pco2 < e - 2) out.push('pCO2 abaixo do esperado → alcalose respiratória associada.'); else out.push('Compensação respiratória adequada.'); }
    if (p === 'resp_ac') { const e = 24 + (cron ? 0.35 : 0.1) * (pco2 - 40); out.push(`<b>Acidose respiratória ${cron ? 'crônica' : 'aguda'}</b>. HCO3 esperado: ~${fmt(e, 1)} mEq/L.`); if (hco3 > e + 3) out.push('HCO3 acima do esperado → alcalose metabólica associada' + (cron ? '' : ' (ou processo crônico)') + '.'); else if (hco3 < e - 3) out.push('HCO3 abaixo do esperado → acidose metabólica associada.'); }
    if (p === 'resp_alc') { const e = 24 - (cron ? 0.4 : 0.2) * (40 - pco2); out.push(`<b>Alcalose respiratória ${cron ? 'crônica' : 'aguda'}</b>. HCO3 esperado: ~${fmt(e, 1)} mEq/L.`); if (hco3 > e + 3) out.push('HCO3 acima do esperado → alcalose metabólica associada.'); else if (hco3 < e - 3) out.push('HCO3 abaixo do esperado → acidose metabólica associada' + (cron ? '' : ' (ou processo crônico)') + '.'); }
  }
  if (isFinite(na) && isFinite(cl)) {
    let ag = na - cl - hco3; const agc = isFinite(alb) ? ag + 2.5 * (4 - alb) : ag;
    out.push(`Ânion gap: <b>${fmt(ag, 1)}</b>${isFinite(alb) ? ` (corrigido pela albumina: <b>${fmt(agc, 1)}</b>)` : ''} — normal 8–12.`);
    if (agc > 12) {
      const dr = (agc - 12) / Math.max(0.1, 24 - hco3);
      out.push(`<b>Acidose metabólica com AG aumentado</b> (pense: cetoacidose, lactato, uremia, intoxicações – metanol, etilenoglicol, salicilato). Delta/delta: ${fmt(dr, 2)} → ` +
        (hco3 >= 24 ? 'HCO3 normal/alto: alcalose metabólica associada.' : dr < 0.4 ? 'acidose hiperclorêmica (AG normal) predominante.' : dr < 0.8 ? 'acidose AG aumentado + AG normal associadas.' : dr <= 2 ? 'acidose de AG aumentado pura.' : 'alcalose metabólica associada (ou acidose respiratória crônica prévia).'));
    } else if (hco3 < 22) out.push('Acidose metabólica com <b>AG normal</b> (hiperclorêmica): diarreia, ATR, SF em excesso, ureterossigmoidostomia.');
  }
  return out;
}
/* Gasometria: formulário por seções, guia e histórico por paciente (salvo só neste aparelho) */
const GS_SEC = [
  [1, 'Parâmetros principais', false, '#e11d48', [['gPh', 'pH *', '7,40', 'Ref. 7,35–7,45'], ['gCo2', 'PaCO₂ *', '40', 'Ref. 35–45 mmHg'], ['gHco3', 'HCO₃⁻ *', '24', 'Ref. 22–26 mEq/L'], ['gBe', 'Base excess', '0', 'Ref. −3 a +3 mEq/L']]],
  [2, 'Oxigenação', true, '#0ea5e9', [['gPo2', 'PaO₂', '90', 'Ref. 80–100 mmHg'], ['gFio2', 'FiO₂ (%)', '21', 'Ar ambiente = 21%'], ['gSat', 'SatO₂ (%)', '97', 'Ref. ≥ 95%']]],
  [3, 'Eletrólitos', true, '#8b5cf6', [['gNa', 'Sódio (Na⁺)', '140', 'Ref. 135–145 mEq/L'], ['gCl', 'Cloro (Cl⁻)', '100', 'Ref. 98–107 mEq/L'], ['gK', 'Potássio (K⁺)', '4,0', 'Ref. 3,5–5,0 mEq/L']]],
  [4, 'Parâmetros adicionais', true, '#64748b', [['gLac', 'Lactato', '1,0', 'Ref. < 2 mmol/L'], ['gAlb', 'Albumina', '4,0', 'Ref. 3,5–5,0 g/dL']]]
];
const GS_CAMPOS = {ph: 'gPh', pco2: 'gCo2', hco3: 'gHco3', be: 'gBe', po2: 'gPo2', fio2: 'gFio2', sat: 'gSat', na: 'gNa', cl: 'gCl', k: 'gK', lac: 'gLac', alb: 'gAlb', idade: 'gIdade'};
const gsHist = () => cfg.get('gasoHist', []);
function gsLer() {
  const g = {pac: $('#gPac').value.trim(), nota: $('#gNota').value.trim(), cron: $('#gCron').checked};
  Object.entries(GS_CAMPOS).forEach(([k, id]) => { const x = v(id); if (isFinite(x)) g[k] = x; });
  return g;
}
const gsN = x => typeof x === 'number' && isFinite(x);
function gsInterpretar(g) {
  const base = interpretaGaso({ph: g.ph, pco2: g.pco2, hco3: g.hco3, na: gsN(g.na) ? g.na : NaN, cl: gsN(g.cl) ? g.cl : NaN, alb: gsN(g.alb) ? g.alb : NaN, cron: !!g.cron});
  if (!base) return null;
  const {ph, pco2, hco3} = g, ac = [], ox = [], ex = [];
  let tit;
  const mA = hco3 < 22, mB = hco3 > 26, rA = pco2 > 45, rB = pco2 < 35;
  if (ph < 7.35) tit = mA && rA ? 'Acidose mista' : mA ? 'Acidose metabólica' : rA ? `Acidose respiratória ${g.cron ? 'crônica' : 'aguda'}` : 'Acidemia';
  else if (ph > 7.45) tit = mB && rB ? 'Alcalose mista' : mB ? 'Alcalose metabólica' : rB ? `Alcalose respiratória ${g.cron ? 'crônica' : 'aguda'}` : 'Alcalemia';
  else tit = mA && rB ? 'Distúrbio misto (ac. metabólica + alc. respiratória)' : mB && rA ? 'Distúrbio misto (alc. metabólica + ac. respiratória)' : 'Sem distúrbio ácido-base primário';
  const ag = gsN(g.na) && gsN(g.cl) ? g.na - g.cl - hco3 + (gsN(g.alb) ? 2.5 * (4 - g.alb) : 0) : NaN;
  if (/metabólica/.test(tit) && /Acidose/.test(tit) && isFinite(ag)) tit += ag > 12 ? ' com ânion gap elevado' : ' com ânion gap normal';
  const niv = ph < 7.2 || ph > 7.55 ? 'grave' : ph < 7.35 || ph > 7.45 ? 'mod' : tit.startsWith('Sem') ? 'ok' : 'leve';
  if (gsN(g.be)) ac.push(`Base excess ${g.be > 0 ? '+' : ''}${fmt(g.be, 1)} mEq/L: ${g.be < -3 ? 'déficit de base → componente metabólico ácido' : g.be > 3 ? 'excesso de base → componente metabólico alcalino' : 'normal'}.`);
  if (gsN(g.po2)) {
    const f = gsN(g.fio2) ? (g.fio2 > 1 ? g.fio2 / 100 : g.fio2) : 0.21;
    ox.push(`PaO₂ ${fmt(g.po2, 0)} mmHg: ${g.po2 < 40 ? '<b>hipoxemia grave</b>' : g.po2 < 60 ? '<b>hipoxemia moderada</b> (insuficiência respiratória)' : g.po2 < 80 ? 'hipoxemia leve' : g.po2 > 120 ? 'hiperóxia — considerar reduzir a FiO₂' : 'normal'}.`);
    const pf = g.po2 / f;
    ox.push(`Relação PaO₂/FiO₂: <b>${fmt(pf, 0)}</b> ${pf <= 100 ? '→ hipoxemia grave (SDRA grave se critérios de Berlim)' : pf <= 200 ? '→ SDRA moderada se critérios de Berlim' : pf <= 300 ? '→ SDRA leve se critérios de Berlim' : '(normal > 400)'}.`);
    const pA = f * 713 - pco2 / 0.8, grad = pA - g.po2, esp = gsN(g.idade) ? g.idade / 4 + 4 : null;
    ox.push(`Gradiente alvéolo-arterial: <b>${fmt(grad, 0)} mmHg</b>${esp ? ` (esperado até ${fmt(esp, 0)} para a idade)` : ' (normal < 10–20)'}${grad > (esp || 20) ? ' → aumentado: distúrbio V/Q, shunt ou difusão' : g.po2 < 80 ? ' → normal: hipoventilação ou FiO₂ baixa' : ''}.`);
  }
  if (gsN(g.sat)) ox.push(`SatO₂ ${fmt(g.sat, 0)}%${g.sat < 90 ? ' — <b>abaixo de 90%</b>' : g.sat < 94 ? ' — limítrofe' : ''}.`);
  if (gsN(g.lac)) ex.push(`Lactato ${fmt(g.lac, 1)} mmol/L: ${g.lac >= 4 ? '<b>hiperlactatemia grave</b> (≥ 4: hipoperfusão, choque — reavaliar em 2 h)' : g.lac >= 2 ? '<b>hiperlactatemia</b> (sepse/hipoperfusão? repetir após ressuscitação)' : 'normal'}.`);
  if (gsN(g.k)) ex.push(`Potássio ${fmt(g.k, 1)} mEq/L${g.k < 3.5 ? ' — hipocalemia' : g.k > 5 ? ' — hipercalemia' : ''}${ph < 7.35 && g.k > 5 ? ' (a acidose desloca K para fora da célula)' : ph > 7.45 && g.k < 3.5 ? ' (a alcalose desloca K para dentro da célula)' : ''}.`);
  if (gsN(g.alb) && g.alb < 3.5) ex.push(`Hipoalbuminemia (${fmt(g.alb, 1)} g/dL): o ânion gap foi corrigido (+2,5 por g/dL abaixo de 4).`);
  return {tit, niv, ac: base, be: ac, ox, ex};
}
const GS_NV = {ok: ['Normal', 'var(--ok)'], leve: ['Compensado', 'var(--warn)'], mod: ['Alterado', '#f97316'], grave: ['Grave', 'var(--bad)']};
const gsData = t => new Date(t).toLocaleString('pt-BR', {day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit'});
const gsChips = e => [['pH', e.ph, 2], ['PaCO₂', e.pco2, 0], ['HCO₃', e.hco3, 1], ['PaO₂', e.po2, 0], ['Lac', e.lac, 1]].filter(c => gsN(c[1])).map(([t, x, d]) => `<span><i>${t}</i> ${t === 'pH' ? x.toFixed(2).replace('.', ',') : fmt(x, d)}</span>`).join('');
function gsFicha(e) {
  const r = gsInterpretar(e), n = GS_NV[e.niv || r.niv];
  const lista = (t, l) => l.length ? `<h3>${t}</h3><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
  const ant = e.pac ? gsHist().filter(x => x.pac === e.pac && x.id < e.id).sort((a, b) => b.id - a.id)[0] : null;
  const dif = ant ? [['pH', 'ph', 2], ['PaCO₂', 'pco2', 0], ['HCO₃', 'hco3', 1], ['PaO₂', 'po2', 0], ['Lactato', 'lac', 1]].filter(([, k]) => gsN(e[k]) && gsN(ant[k])).map(([t, k, d]) => { const dd = e[k] - ant[k]; return `<span>${t} ${fmt(ant[k], d)} → <b>${fmt(e[k], d)}</b> <em class="${dd > 0 ? 'up' : dd < 0 ? 'dn' : ''}">${dd > 0 ? '▲' : dd < 0 ? '▼' : '='}</em></span>`; }).join('') : '';
  return `<div class="card gs-res" style="--n:${n[1]}">
    <div class="gs-rcab"><span class="gs-niv">${n[0]}</span><small>${gsData(e.id)}</small></div>
    ${e.pac ? `<a class="gs-rpac" href="#/m/gaso/p/${encodeURIComponent(e.pac)}">${ico('historico')} ${esc(e.pac)}</a>` : ''}
    <h2>${r.tit}</h2><div class="gs-chips">${gsChips(e)}</div>
    ${ant ? `<div class="gs-dif"><b>Comparado à gasometria anterior (${gsData(ant.id)}):</b>${dif || '<span>Sem parâmetros em comum</span>'}</div>` : ''}
    ${lista('Equilíbrio ácido-base', [...r.ac, ...r.be])}${lista('Oxigenação', r.ox)}${lista('Outros achados', r.ex)}
    ${e.nota ? `<h3>Notas clínicas</h3><p class="gs-nota">${esc(e.nota)}</p>` : ''}
    <div class="gs-acoes"><a class="bt sec" href="#/m/gaso">Nova gasometria</a><button class="bt sec" id="gCopiar">Copiar</button><button class="bt sec gs-del" id="gDel">Excluir</button></div></div>
    <p class="aviso">Interpretação automática: correlacione com a clínica. O histórico fica salvo apenas neste aparelho.</p>`;
}
function gsTexto(e) {
  const r = gsInterpretar(e), limpa = s => s.replace(/<[^>]+>/g, '');
  return [`Gasometria ${gsData(e.id)}${e.pac ? ' — ' + e.pac : ''}`, [['pH', e.ph], ['PaCO2', e.pco2], ['HCO3', e.hco3], ['BE', e.be], ['PaO2', e.po2], ['FiO2', e.fio2], ['Na', e.na], ['Cl', e.cl], ['K', e.k], ['Lactato', e.lac], ['Albumina', e.alb]].filter(c => gsN(c[1])).map(c => c[0] + ' ' + fmt(c[1], 2)).join(' · '),
    'Conclusão: ' + r.tit, ...[...r.ac, ...r.be, ...r.ox, ...r.ex].map(x => '- ' + limpa(x)), e.nota ? 'Notas: ' + e.nota : ''].filter(Boolean).join('\n');
}
function gsListaHist() {
  const h = gsHist();
  if (!h.length) return `<div class="card gs-vazio">${ico('historico')}<b>Nenhuma gasometria salva ainda</b><span>Ao interpretar uma gasometria, ela é salva aqui automaticamente, agrupada por paciente.</span><a class="bt gs-bt" href="#/m/gaso">Interpretar gasometria</a></div>`;
  const g = {}; h.forEach(e => (g[e.pac || ''] = g[e.pac || ''] || []).push(e));
  const ps = Object.entries(g).sort((a, b) => b[1][0].id - a[1][0].id);
  return `<div class="buscaMod gs-busca">${ico('buscar')}<input id="gQ" type="search" placeholder="Buscar paciente" autocomplete="off"></div>
    <p class="gs-cont2">${ps.length} ${ps.length > 1 ? 'pacientes' : 'paciente'} · ${h.length} ${h.length > 1 ? 'gasometrias' : 'gasometria'}</p>
    <ul class="gs-pacs">${ps.map(([p, l]) => { const u = l[0], nv = GS_NV[u.niv] || GS_NV.ok;
      return `<li class="gs-pac" data-t="${esc(norm(p || 'sem identificacao'))}"><a href="#/m/gaso/p/${encodeURIComponent(p)}"><span class="gs-av" style="--n:${nv[1]}">${esc((p || '?').trim().slice(0, 2).toUpperCase())}</span><span class="gs-pt"><b>${esc(p || 'Sem identificação')}</b><small>${l.length} ${l.length > 1 ? 'gasometrias' : 'gasometria'} · última ${gsData(u.id)}</small><em>${esc(u.tit || '')}</em></span><i>›</i></a></li>`; }).join('')}</ul>
    <p class="aviso">O histórico fica salvo apenas neste aparelho.</p>`;
}
function gsGrafico(l, k, d) {
  const pts = l.filter(e => gsN(e[k])); if (pts.length < 2) return '';
  const W = 300, H = 70, ys = pts.map(e => e[k]), y0 = Math.min(...ys), y1 = Math.max(...ys), r = y1 - y0 || 1;
  const px = i => 12 + i * (W - 24) / (pts.length - 1), py = y => H - 14 - (y - y0) / r * (H - 28);
  return `<svg viewBox="0 0 ${W} ${H}" class="gs-graf"><polyline points="${pts.map((e, i) => px(i) + ',' + py(e[k])).join(' ')}"/>${pts.map((e, i) => `<circle cx="${px(i)}" cy="${py(e[k])}" r="3.5"/><text x="${px(i)}" y="${py(e[k]) - 7}">${fmt(e[k], d)}</text>`).join('')}</svg>`;
}
function gsPaciente(p) {
  const l = gsHist().filter(x => (x.pac || '') === p).sort((a, b) => a.id - b.id);
  if (!l.length) return `<div class="card gs-vazio"><b>Nenhuma gasometria para este paciente</b><a class="bt gs-bt" href="#/m/gaso/hist">Voltar ao histórico</a></div>`;
  const tend = [['pH', 'ph', 2], ['PaCO₂', 'pco2', 0], ['HCO₃⁻', 'hco3', 1], ['PaO₂', 'po2', 0], ['Lactato', 'lac', 1]].map(([t, k, d]) => { const s = gsGrafico(l, k, d); return s ? `<div class="gs-tend"><small>${t}</small>${s}</div>` : ''; }).join('');
  return `<div class="gs-phead"><span class="gs-av g">${esc((p || '?').slice(0, 2).toUpperCase())}</span><div><h2>${esc(p || 'Sem identificação')}</h2><small>${l.length} ${l.length > 1 ? 'gasometrias' : 'gasometria'}</small></div></div>
    ${tend ? `<div class="card gs-tends"><h3>Evolução</h3>${tend}</div>` : ''}
    <ul class="gs-tl">${l.slice().reverse().map(e => { const nv = GS_NV[e.niv] || GS_NV.ok; return `<li style="--n:${nv[1]}"><a href="#/m/gaso/h/${e.id}"><small>${gsData(e.id)}</small><b>${esc(e.tit || '')}</b><span class="gs-chips">${gsChips(e)}</span></a></li>`; }).join('')}</ul>
    <div class="gs-acoes"><a class="bt sec" href="#/m/gaso">Nova gasometria</a><button class="bt sec gs-del" id="gDelP">Excluir histórico do paciente</button></div>`;
}
function gsGuia() {
  const P = [
    ['Confira a amostra', 'Os valores são coerentes entre si? Pela equação de Henderson-Hasselbalch, [H⁺] = 24 × PaCO₂ / HCO₃⁻ (pH 7,40 ≈ 40 nmol/L). O app avisa se houver inconsistência.'],
    ['Olhe o pH', '< 7,35 = acidemia · > 7,45 = alcalemia · 7,35–7,45 = normal (ou distúrbio misto / compensado).'],
    ['Identifique o distúrbio primário', 'Acidemia com HCO₃⁻ baixo → acidose metabólica; com PaCO₂ alta → acidose respiratória. Alcalemia com HCO₃⁻ alto → alcalose metabólica; com PaCO₂ baixa → alcalose respiratória.'],
    ['Avalie a compensação', 'Acidose metabólica: PaCO₂ esperada = 1,5 × HCO₃⁻ + 8 ± 2 (Winter). Alcalose metabólica: PaCO₂ = 0,7 × HCO₃⁻ + 21 ± 2. Respiratória aguda: HCO₃⁻ varia 1 (acidose) ou 2 (alcalose) por 10 mmHg de PaCO₂; crônica: 3,5 ou 4–5 por 10 mmHg. Fora do esperado = distúrbio associado.'],
    ['Calcule o ânion gap', 'AG = Na⁺ − (Cl⁻ + HCO₃⁻), normal 8–12. Corrigir pela albumina: AG + 2,5 × (4 − albumina). AG elevado: cetoacidose, lactato, uremia, tóxicos (metanol, etilenoglicol, salicilatos). AG normal: diarreia, acidose tubular renal, excesso de SF 0,9%.'],
    ['Delta/delta (se AG elevado)', 'ΔAG / ΔHCO₃⁻ = (AG − 12) / (24 − HCO₃⁻). < 1: acidose de AG normal associada · 1–2: AG elevado pura · > 2: alcalose metabólica associada.'],
    ['Avalie a oxigenação', 'PaO₂ normal 80–100 mmHg. Relação PaO₂/FiO₂ ≤ 300, ≤ 200 e ≤ 100: SDRA leve, moderada e grave (Berlim). Gradiente A-a = FiO₂ × 713 − PaCO₂/0,8 − PaO₂; esperado ≈ idade/4 + 4.'],
    ['Lactato e contexto', 'Lactato ≥ 2 mmol/L sugere hipoperfusão; ≥ 4 indica gravidade (sepse/choque). Sempre interprete junto da história e do exame clínico.']
  ];
  return `<div class="gs-guia">${P.map(([t, x], i) => `<div class="card gs-passo"><span>${i + 1}</span><div><b>${t}</b><p>${x}</p></div></div>`).join('')}
    <div class="card"><h3 style="margin-top:0">Valores de referência (arterial)</h3><table class="gs-ref">${[['pH', '7,35–7,45'], ['PaCO₂', '35–45 mmHg'], ['HCO₃⁻', '22–26 mEq/L'], ['Base excess', '−3 a +3 mEq/L'], ['PaO₂', '80–100 mmHg'], ['SatO₂', '≥ 95%'], ['Lactato', '< 2 mmol/L'], ['Ânion gap', '8–12 mEq/L']].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></div>
    <p class="aviso">Fontes: Berend K et al. N Engl J Med 2014;371:1434-45; ARDS Definition Task Force. JAMA 2012;307:2526-33.</p></div>`;
}
registrar({
  id: 'gaso', nome: 'Gasometria Fácil', icone: '🩸', cor: '#f6ecec',
  subitens: [{t: 'Interpretar gasometria arterial', rota: '#/m/gaso'}, {t: 'Gasometria: guia de interpretação passo a passo', rota: '#/m/gaso/guia'}, {t: 'Gasometria: histórico de pacientes', rota: '#/m/gaso/hist'}],
  render(sub) {
    const aba = sub[0] === 'guia' ? 'g' : sub[0] === 'hist' || sub[0] === 'h' || sub[0] === 'p' ? 'h' : 'c';
    const abas = `<h1 class="gs-tit">Gasometria</h1><nav class="gs-abas">${[['c', '#/m/gaso', 'gota', 'Interpretar'], ['g', '#/m/gaso/guia', 'livro', 'Guia'], ['h', '#/m/gaso/hist', 'historico', 'Histórico']].map(([k, h, i, t]) => `<a href="${h}" class="${aba === k ? 'on' : ''}">${ico(i)}<span>${t}</span></a>`).join('')}</nav>`;
    if (aba === 'g') return abas + gsGuia();
    if (sub[0] === 'h') { const e = gsHist().find(x => x.id === +sub[1]); return abas + (e ? gsFicha(e) : '<div class="card gs-vazio"><b>Registro não encontrado</b><span>Ele pode ter sido excluído.</span></div>'); }
    if (sub[0] === 'p') return abas + gsPaciente(decodeURIComponent(sub[1] || ''));
    if (aba === 'h') return abas + gsListaHist();
    const ult = cfg.get('gasoPac', '');
    return abas + `<div class="card gs-form">
      <label class="gs-lbl" for="gPac">Paciente <i>opcional · para o histórico</i></label>
      <input id="gPac" list="gPacs" maxlength="60" placeholder="Nome, leito ou registro" autocomplete="off" value="${esc(ult)}">
      <datalist id="gPacs">${[...new Set(gsHist().map(x => x.pac).filter(Boolean))].map(p => `<option value="${esc(p)}">`).join('')}</datalist>
      ${GS_SEC.map(([n, t, op, cor, cs]) => `<section class="gs-sec" style="--s:${cor}"><h3><span>${n}</span>${t}${op ? ' <i>opcional</i>' : ''}</h3><div class="gs-g">${cs.map(([id, r, ph, ref]) => `<label class="gs-c"><span>${r}</span><input id="${id}" inputmode="decimal" placeholder="${ph}" autocomplete="off"><small>${ref}</small></label>`).join('')}</div>
        ${n === 1 ? '<label class="chk gs-chk"><input type="checkbox" id="gCron"> Distúrbio respiratório crônico (> 3–5 dias)</label>' : ''}${n === 2 ? '<label class="gs-c gs-id"><span>Idade (anos) — para o gradiente A-a</span><input id="gIdade" inputmode="numeric" placeholder="50" autocomplete="off"></label>' : ''}</section>`).join('')}
      <label class="gs-lbl" for="gNota">Notas clínicas <i>opcional</i></label>
      <textarea id="gNota" maxlength="250" rows="3" placeholder="Contexto, quadro clínico, suporte ventilatório…"></textarea><small class="gs-cont" id="gCont">0/250</small>
      <button class="bt gs-bt" id="gBt" disabled>${ico('calc')} Interpretar gasometria</button>
      <p class="gs-req">Obrigatórios: pH, PaCO₂ e HCO₃⁻</p></div><div id="gRes"></div>`;
  },
  depois(sub) {
    if (sub[0] === 'guia') return;
    if (sub[0] === 'h') {
      const e = gsHist().find(x => x.id === +sub[1]); if (!e) return;
      const b = $('#gDel'); if (b) confirmarToque(b, () => { cfg.set('gasoHist', gsHist().filter(x => x.id !== e.id)); toast('Registro excluído'); location.hash = e.pac ? '#/m/gaso/p/' + encodeURIComponent(e.pac) : '#/m/gaso/hist'; });
      const cp = $('#gCopiar'); if (cp) cp.onclick = () => { navigator.clipboard?.writeText(gsTexto(e)).then(() => toast('Copiado')).catch(() => toast('Não foi possível copiar')); };
      return;
    }
    if (sub[0] === 'p') { const b = $('#gDelP'); if (b) { const p = decodeURIComponent(sub[1] || ''); confirmarToque(b, () => { cfg.set('gasoHist', gsHist().filter(x => (x.pac || '') !== p)); toast('Histórico do paciente excluído'); location.hash = '#/m/gaso/hist'; }); } return; }
    if (sub[0] === 'hist') {
      const q = $('#gQ'); if (q) q.oninput = () => { const t = norm(q.value).trim(); $$('.gs-pac').forEach(li => li.hidden = t && !li.dataset.t.includes(t)); };
      return;
    }
    const ids = GS_SEC.flatMap(s => s[4].map(c => c[0]));
    const ok = () => ['gPh', 'gCo2', 'gHco3'].every(i => isFinite(v(i)));
    const ver = () => { $('#gBt').disabled = !ok(); };
    ids.forEach(i => $('#' + i).addEventListener('input', ver));
    $('#gNota').oninput = e => { $('#gCont').textContent = e.target.value.length + '/250'; };
    $('#gBt').onclick = () => {
      const g = gsLer(); const r = gsInterpretar(g); if (!r) return;
      const e = {id: Date.now(), ...g, tit: r.tit, niv: r.niv};
      const h = gsHist(); h.unshift(e); cfg.set('gasoHist', h.slice(0, 300)); cfg.set('gasoPac', g.pac);
      location.hash = '#/m/gaso/h/' + e.id;
    };
    ver();
  }
});

/* ===================== 11. Guia antimicrobiano ===================== */
registrar({
  id: 'atb', nome: 'Guia Antimicrobiano', icone: '🦠', cor: '#eef1ef',
  render(sub) {
    const A = DB.antimicrobianos, it = A.itens || [], pt = A.patogenos || [], dec = decodeURIComponent;
    const CORP = {'Bactérias': '#3fb27f', 'Fungos': '#22915a', 'Parasitas': '#4f9a72', 'Vírus': '#2f6b4f'};
    const ICOP = {'Bactérias': 'bacteria', 'Fungos': 'fungo', 'Parasitas': 'parasita', 'Vírus': 'virus'};
    const det = (titulo, tags, a, fav) => `<div class="card">${botaoFav(fav, titulo)}${tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}<h1>${esc(titulo)}</h1>
      <div class="ficha">${a.resumo ? `<section class="atb-res"><h3>Resumo clínico</h3><p>${esc(a.resumo)}</p></section>` : ''}<section><h3>1ª escolha</h3><p>${esc(a.primeira)}</p></section>${a.alternativa ? `<section><h3>Alternativas</h3><p>${esc(a.alternativa)}</p></section>` : ''}${a.obs ? `<section><h3>Observações</h3><p>${esc(a.obs)}</p></section>` : ''}</div></div>
      <p class="aviso">${esc(A.fonte)} Doses de adulto com função renal normal — ajuste e detalhes em Bulas.</p>`;
    if (sub[0] === 'pp') { const a = pt[+sub[1]]; if (!a) return '<p>Não encontrado.</p>';
      return det(a.nome, [a.tipo, a.grupo], a, '#/m/atb/pp/' + sub[1]); }
    if (sub[0] === 'p') { const t = dec(sub[1] || ''), g = {};
      pt.forEach((a, i) => { if (a.tipo === t) (g[a.grupo] = g[a.grupo] || []).push([a, i]); });
      return `<h1>${esc(t)}</h1>` + Object.entries(g).map(([k, l]) => `<h2>${esc(k)}</h2><ul class="lista card">${l.map(([a, i]) => `<li><a href="#/m/atb/pp/${i}">${esc(a.nome)}</a></li>`).join('')}</ul>`).join(''); }
    if (sub[0] === 's') { const gr = dec(sub[1] || '');
      return `<h1>${esc(gr)}</h1><ul class="lista card">${it.map((a, i) => [a, i]).filter(([a]) => a.grupo === gr).map(([a, i]) => `<li><a href="#/m/atb/${i}">${esc(a.sindrome)}</a></li>`).join('')}</ul>`; }
    if (sub[0] !== undefined && sub[0] !== 'sistemas') { const a = it[+sub[0]]; if (!a) return '<p>Não encontrado.</p>';
      return det(a.sindrome, [a.grupo], a, '#/m/atb/' + sub[0]); }
    const sis = sub[0] === 'sistemas';
    const ICOS = {'Respiratório': 'iot', 'Cardiovascular': 'cardio', 'Urinário': 'rim', 'Gastrointestinal': 'estomago', 'Abdominal': 'estomago', 'Pele e partes moles': 'curativo', 'Osteoarticular': 'osso', 'SNC': 'cerebro', 'Cabeça e pescoço': 'dente', 'Olhos': 'diagnapp', 'IST': 'utero', 'Obstetrícia': 'bebe', 'Pediatria e neonatal': 'bebe', 'Sepse': 'pcr', 'Hospitalar': 'sirene', 'Tropicais': 'parasita', 'Profilaxia': 'atb'};
    const ORD = Object.keys(ICOS);
    const grupos = [...new Set(it.map(a => a.grupo))].sort((x, y) => (ORD.indexOf(x) + 1 || 99) - (ORD.indexOf(y) + 1 || 99));
    const cards = sis ? grupos.map((g, k) => cartao('#/m/atb/s/' + encodeURIComponent(g), g, ['#3fb27f', '#22915a', '#4f9a72', '#2f6b4f'][k % 4], ICOS[g] || 'atb', it.filter(a => a.grupo === g).length + (it.filter(a => a.grupo === g).length > 1 ? ' síndromes' : ' síndrome')))
      : Object.keys(CORP).map(t => cartao('#/m/atb/p/' + encodeURIComponent(t), t, CORP[t], ICOP[t], pt.filter(a => a.tipo === t).length + ' agentes'));
    return `<h1>Guia antimicrobiano</h1><p class="mut" style="font-size:12.5px;margin:-4px 2px 8px">${pt.length} agentes · ${it.length} síndromes por sistema · com resumo clínico</p><div class="buscaMod">${ico('buscar')}<input id="qAtb" type="search" placeholder="Buscar patógenos ou síndromes"></div>
      <nav class="abasInt"><a href="#/m/atb" class="${sis ? '' : 'on'}">Patógenos</a><a href="#/m/atb/sistemas" class="${sis ? 'on' : ''}">Sistemas</a></nav>
      <div id="rAtb"></div><div class="cartoes" id="cAtb">${cards.join('')}</div>`;
  },
  depois(sub) {
    if (sub[0] !== undefined && sub[0] !== 'sistemas') return;
    $('#qAtb').oninput = e => {
      const q = norm(e.target.value), A = DB.antimicrobianos;
      $('#cAtb').hidden = !!q;
      if (!q) return ($('#rAtb').innerHTML = '');
      const l1 = (A.patogenos || []).map((a, i) => [a, i]).filter(([a]) => norm(a.nome + ' ' + a.grupo + ' ' + a.tipo + ' ' + a.primeira + ' ' + (a.resumo || '')).includes(q)).map(([a, i]) => `<li><a href="#/m/atb/pp/${i}">${esc(a.nome)}<br><small>${esc(a.tipo)} · ${esc(a.grupo)}</small></a></li>`);
      const l2 = (A.itens || []).map((a, i) => [a, i]).filter(([a]) => norm(a.sindrome + ' ' + a.grupo + ' ' + a.primeira + ' ' + (a.resumo || '')).includes(q)).map(([a, i]) => `<li><a href="#/m/atb/${i}">${esc(a.sindrome)}<br><small>${esc(a.grupo)}</small></a></li>`);
      $('#rAtb').innerHTML = (l1.length ? `<h2>Patógenos</h2><ul class="lista card">${l1.join('')}</ul>` : '') + (l2.length ? `<h2>Síndromes</h2><ul class="lista card">${l2.join('')}</ul>` : '') || '<p class="mut">Nada encontrado.</p>';
    };
  }
});

/* ===================== 12. Procedimentos ===================== */
const PR_REG = {'Via aérea': ['#0891b2', 'iot'], 'Tórax': ['#e11d48', 'cardio'], 'Vascular': ['#7c3aed', 'gota'], 'Abdome': ['#65a30d', 'estomago'],
  'Urogenital': ['#2563eb', 'rim'], 'Coluna e SNC': ['#9333ea', 'cerebro'], 'Pele e partes moles': ['#db2777', 'curativo'], 'Musculoesquelético': ['#475569', 'osso'],
  'Cabeça e pescoço': ['#0d9488', 'dente'], 'Obstetrícia e ginecologia': ['#c026d3', 'utero'], 'Pediatria e neonatal': ['#0284c7', 'bebe'], 'Analgesia e sedação': ['#4f46e5', 'doses']};
const prReg = r => PR_REG[r] || ['#4d5d73', 'proced'];
const prLista = a => a && a.length ? `<ul class="pr-ul">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
const prItem = (p, i, def) => { const [cor, ic] = prReg(p.regiao); return `<li data-t="${esc(norm(p.titulo + ' ' + (p.regiao || '') + ' ' + (p.definicao || '')))}"><a href="#/m/proced/${i}"><span class="pr-ic" style="--c:${cor}">${ico(ic)}</span><span class="pr-tx"><b>${esc(p.titulo)}</b><small>${esc(def ? (p.definicao || '').split(/[,.;]/)[0] : (p.regiao || 'Procedimento'))}</small></span><i>›</i></a></li>`; };
registrar({
  id: 'proced', nome: 'Procedimentos', icone: '🩺', cor: '#e8b818',
  render(sub) {
    const P = DB.procedimentos || {}, it = P.itens || [];
    const regs = (P.regioes || []).filter(r => it.some(p => p.regiao === r));
    if (sub[0] === 'r') {
      const r = decodeURIComponent(sub[1] || ''), [cor, ic] = prReg(r), l = it.map((p, i) => [p, i]).filter(([p]) => p.regiao === r);
      if (!l.length) return '<p>Região não encontrada.</p>';
      return `<div class="pr-rcab" style="--c:${cor}"><span class="pr-ic g">${ico(ic)}</span><div><small>Região</small><h1>${esc(r)}</h1><p>${l.length} procedimento${l.length > 1 ? 's' : ''}</p></div></div>
        <ul class="pr-lst">${l.map(([p, i]) => prItem(p, i, 1)).join('')}</ul>`;
    }
    if (sub[0] !== undefined) {
      const p = it[+sub[0]]; if (!p) return '<p>Não encontrado.</p>';
      const [cor, ic] = prReg(p.regiao);
      const ind = p.indicacoes || (p.indicacao ? [p.indicacao] : []), mat = p.materiais || (p.material ? [p.material] : []);
      const tec = p.tecnica || p.passos || [], comp = p.complicacoes ? (Array.isArray(p.complicacoes) ? p.complicacoes : [p.complicacoes]) : [];
      const bloco = (t, a, ic2, aberto) => a && a.length ? `<details class="pr-blk"${aberto ? ' open' : ''}><summary>${ico(ic2)}<b>${t}</b><span>${a.length}</span></summary>${prLista(a)}</details>` : '';
      const abas = [['geral', 'Visão geral'], ['mat', 'Material'], ['tec', 'Técnica'], ['pos', 'Pós e dicas']]
        .filter(([k]) => k !== 'pos' || (p.pos || []).length || (p.dicas || []).length);
      return `<div class="pr-cab" style="--c:${cor}"><a class="pr-reg" href="#/m/proced/r/${encodeURIComponent(p.regiao || '')}">${ico(ic)} ${esc(p.regiao || 'Procedimento')}</a>${botaoFav('#/m/proced/' + sub[0], p.titulo)}<h1>${esc(p.titulo)}</h1></div>
        <div class="pr-abas" role="tablist" style="--c:${cor}">${abas.map(([k, t], j) => `<button role="tab" data-a="${k}" aria-selected="${j ? 'false' : 'true'}">${t}</button>`).join('')}</div>
        <div class="pr-pn" data-p="geral" style="--c:${cor}">
          ${p.definicao ? `<div class="pr-def"><b>Definição</b><p>${esc(p.definicao)}</p></div>` : ''}
          ${bloco('Indicações', ind, 'checklists', true)}${bloco('Contraindicações', p.contraindicacoes, 'sirene')}${bloco('Complicações', comp, 'cardio')}
        </div>
        <div class="pr-pn" data-p="mat" hidden style="--c:${cor}">
          <h3 class="pr-h">Materiais</h3>${prLista(mat)}
          ${(p.anestesia || []).length ? `<div class="pr-dose"><b>${ico('doses')} Anestesia, analgesia e doses</b>${prLista(p.anestesia)}</div>` : ''}
        </div>
        <div class="pr-pn" data-p="tec" hidden style="--c:${cor}">
          <div class="pr-prog"><span id="prN">0 de ${tec.length} passos</span><button type="button" class="pr-lp" id="prLp">Limpar</button></div>
          <ol class="pr-ol">${tec.map(s => `<li><label><input type="checkbox"><span>${esc(s)}</span></label></li>`).join('')}</ol>
        </div>
        <div class="pr-pn" data-p="pos" hidden style="--c:${cor}">
          ${(p.pos || []).length ? `<h3 class="pr-h">Cuidados após o procedimento</h3>${prLista(p.pos)}` : ''}
          ${(p.dicas || []).map(d => `<div class="pr-dica"><b>Dica prática</b><p>${esc(d)}</p></div>`).join('')}
        </div>
        <p class="aviso">${esc(P.fonte || '')}</p>`;
    }
    const az = it.map((p, i) => [p, i]).sort((a, b) => a[0].titulo.localeCompare(b[0].titulo, 'pt'));
    let letra = '';
    const azHtml = az.map(([p, i]) => { const L = norm(p.titulo[0]).toUpperCase(); const h = L !== letra ? `</ul><h2 class="pr-l">${(letra = L)}</h2><ul class="pr-lst">` : ''; return h + prItem(p, i); }).join('');
    return `<h1>Procedimentos</h1><p class="cl-sub">${it.length} procedimentos em ${regs.length} regiões, com material, doses e técnica passo a passo</p>
      <div class="buscaMod">${ico('buscar')}<input id="prQ" type="search" placeholder="Buscar procedimento (ex.: dreno, luxação, bloqueio)" autocomplete="off"></div>
      <div class="pr-modo" role="tablist"><button data-m="reg" aria-selected="true">Por região</button><button data-m="az" aria-selected="false">A–Z</button></div>
      <div id="prReg" class="pr-grid">${regs.map(r => { const [cor, ic] = prReg(r), n = it.filter(p => p.regiao === r).length; return `<a href="#/m/proced/r/${encodeURIComponent(r)}" style="--c:${cor}"><span class="pr-ic">${ico(ic)}</span><b>${esc(r)}</b><small>${n} procedimento${n > 1 ? 's' : ''}</small></a>`; }).join('')}</div>
      <div id="prAz" hidden><ul class="pr-lst">${azHtml}</ul></div>
      <p class="cl-nada" id="prN0" hidden>Nenhum procedimento encontrado.</p>`;
  },
  depois(sub) {
    if (sub[0] === 'r') return;
    if (sub[0] !== undefined) {
      $$('.pr-abas button').forEach(b => b.onclick = () => {
        $$('.pr-abas button').forEach(o => o.setAttribute('aria-selected', o === b ? 'true' : 'false'));
        $$('.pr-pn').forEach(p => p.hidden = p.dataset.p !== b.dataset.a);
      });
      const cont = () => { const c = $$('.pr-ol input'); if ($('#prN')) $('#prN').textContent = `${c.filter(x => x.checked).length} de ${c.length} passos`; };
      $$('.pr-ol input').forEach(c => c.onchange = cont);
      if ($('#prLp')) $('#prLp').onclick = () => { $$('.pr-ol input').forEach(c => c.checked = false); cont(); };
      return;
    }
    let modo = 'reg';
    const aplicar = () => {
      const q = norm($('#prQ').value).trim(), az = modo === 'az' || q;
      $('#prReg').hidden = !!az; $('#prAz').hidden = !az;
      let n = 0;
      $$('#prAz .pr-lst').forEach(u => { let k = 0; $$('li', u).forEach(l => { l.hidden = !!q && !l.dataset.t.includes(q); if (!l.hidden) k++; }); u.hidden = !k; const h = u.previousElementSibling; if (h && h.classList.contains('pr-l')) h.hidden = !k || !!q; n += k; });
      $('#prN0').hidden = !!n;
    };
    $('#prQ').oninput = aplicar;
    $$('.pr-modo button').forEach(b => b.onclick = () => { modo = b.dataset.m; $$('.pr-modo button').forEach(o => o.setAttribute('aria-selected', o === b ? 'true' : 'false')); aplicar(); });
  }
});

/* ===================== 13. Notícias ===================== */
registrar({
  id: 'noticias', nome: 'Notícias', icone: '📰', cor: '#4aa3d0',
  render() {
    const fontes = [...new Set((DB.noticias.itens || []).map(n => n.fonte))];
    return `<h1>Notícias</h1><p class="mut" style="font-size:13px">${esc(DB.noticias.fonte || '')} · ${esc(textoUltimaAtualizacao())}</p>
      ${sel('nF', 'Fonte', [['', 'Todas'], ...fontes.map(f => [f, f])])}<ul class="lista card" id="nL"></ul>`;
  },
  depois() {
    const f = () => { const q = $('#nF').value; $('#nL').innerHTML = (DB.noticias.itens || []).filter(n => !q || n.fonte === q)
      .map(n => `<li><a href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.titulo)}<br><small>${esc(n.fonte)} · ${esc(dataBR(n.data))}</small></a></li>`).join('') || '<li class="it mut">Sem notícias. Toque em Atualizar.</li>'; };
    $('#nF').onchange = f; f();
  }
});

/* ===================== 14. Interações ===================== */
const IX_G = {contraindicada: ['#881337', 'Contraindicada', 0], grave: ['#dc2626', 'Grave', 1], moderada: ['#a16207', 'Moderada', 2], leve: ['#0f766e', 'Leve', 3]};
const IX_T = {QT: 'Prolonga o QT (risco conhecido)', qt: 'Pode prolongar o QT', SERO: 'Serotoninérgico', IMAO: 'Inibidor da MAO', IMAOF: 'Efeito IMAO (fraco)', ACO: 'Anticoagulante', VARF: 'Antagonista da vitamina K',
  APL: 'Antiagregante plaquetário', AINE: 'Anti-inflamatório não esteroide', SANG: 'Aumenta o risco de sangramento', CORT: 'Corticoide sistêmico', K: 'Eleva o potássio', SRAA: 'Bloqueia o sistema renina-angiotensina',
  DEPK: 'Reduz potássio/magnésio', DIG: 'Digitálico', TZ: 'Diurético tiazídico', LIT: 'Lítio', SNC: 'Depressor do SNC', OPI: 'Opioide', BZD: 'Benzodiazepínico', ACH: 'Anticolinérgico', DONE: 'Anticolinesterásico',
  PDE5: 'Inibidor da PDE-5', NIT: 'Nitrato / doador de óxido nítrico', ALFA: 'Alfabloqueador', BRADI: 'Reduz FC / condução AV', BB: 'Betabloqueador', BCCND: 'Bloqueador de cálcio não di-hidropiridínico',
  NEFRO: 'Nefrotóxico', OTO: 'Ototóxico', HIPOGLI: 'Hipoglicemiante', FQ: 'Fluoroquinolona', I3A4F: 'Inibidor potente do CYP3A4', I3A4M: 'Inibidor moderado do CYP3A4', S3A4: 'Metabolizado pelo CYP3A4',
  S3A4X: 'Substrato sensível do CYP3A4', IND: 'Indutor enzimático', I2C9: 'Inibidor do CYP2C9', I2D6: 'Inibidor do CYP2D6', P2D6: 'Ativado pelo CYP2D6', I1A2: 'Inibidor do CYP1A2', S1A2: 'Metabolizado pelo CYP1A2',
  PGPI: 'Inibidor da glicoproteína-P', PGPS: 'Substrato da glicoproteína-P', CAT: 'Cátion polivalente (quelação)', QUEL: 'Absorção reduzida por cátions', MTX: 'Antifolato', ALOP: 'Inibidor da xantina oxidase',
  TIOP: 'Tiopurina', MIELO: 'Mielotóxico', CONV: 'Reduz o limiar convulsivo', CARB: 'Carbapenêmico', VALP: 'Valproato', DOPA: 'Antidopaminérgico', DOPAAP: 'Antipsicótico (antidopaminérgico)', LEVO: 'Dopaminérgico', SIMP: 'Simpaticomimético'};
let IX = null;
function ixBase() {
  const d = DB.interacoes || {};
  if (IX && IX.d === d) return IX;
  let far = d.farmacos, regras = d.regras || [], pares = d.pares;
  if (!far) { // formato antigo (só pares)
    const n = [...new Set((d.itens || []).flatMap(i => [i.a, i.b]))];
    far = n.map(x => [x, 'Medicamento', [], []]); pares = (d.itens || []).map(i => [i.a, i.b, i.grav, i.efeito, i.conduta]);
  }
  const P = new Map(); (pares || []).forEach(p => P.set([p[0], p[1]].sort().join('|'), p));
  const F = new Map(far.map(f => [f[0], f]));
  return (IX = {d, far, regras, P, F});
}
function ixPar(a, b) {
  const {regras, P, F} = ixBase(), x = F.get(a), y = F.get(b); if (!x || !y || a === b) return null;
  const it = [], p = P.get([a, b].sort().join('|'));
  if (p) it.push({g: p[2], mec: 'Interação descrita para este par', ef: p[3], co: p[4], esp: 1});
  for (const r of regras) if ((x[2].includes(r[0]) && y[2].includes(r[1])) || (x[2].includes(r[1]) && y[2].includes(r[0]))) it.push({g: r[2], mec: r[3], ef: r[4], co: r[5]});
  if (!it.length) return null;
  it.sort((u, v) => IX_G[u.g][2] - IX_G[v.g][2] || (v.esp || 0) - (u.esp || 0));
  return {a, b, g: it[0].g, it};
}
const ixSel = g => `<span class="ix-g" style="--g:${IX_G[g][0]}">${IX_G[g][1]}</span>`;
function ixCard(r, foco) {
  const outro = foco ? (r.a === foco ? r.b : r.a) : null;
  return `<details class="ix-c" style="--g:${IX_G[r.g][0]}"${foco ? '' : ' open'}><summary><span class="ix-bar"></span><span class="ix-tt"><b>${foco ? esc(outro) : `${esc(r.a)} <i>+</i> ${esc(r.b)}`}</b><small>${esc(r.it[0].ef)}</small></span>${ixSel(r.g)}</summary>
    ${r.it.map(i => `<div class="ix-m"><div class="ix-mh">${ixSel(i.g)}<em>${esc(i.mec)}</em></div><p>${esc(i.ef)}</p><p class="ix-co"><b>Conduta:</b> ${esc(i.co)}</p></div>`).join('')}</details>`;
}
registrar({
  id: 'interacoes', nome: 'Interações', icone: '🧪', cor: '#1d6f9a',
  render() {
    const {far, d} = ixBase();
    const cls = {}; far.forEach(f => (cls[f[1]] = cls[f[1]] || []).push(f[0]));
    return `<div id="ixW"><h1>Interações medicamentosas</h1><p class="cl-sub">${far.length} fármacos · ${(d.total || 0).toLocaleString('pt-BR')} combinações com interação descrita</p>
      <div class="ix-busca"><div class="buscaMod">${ico('buscar')}<input id="iAdd" type="search" placeholder="Adicionar fármaco, sinônimo ou classe" autocomplete="off"></div><ul id="iSug" class="ix-sug" hidden></ul></div>
      <div id="iSel" class="ix-sel"></div>
      <div id="iRes"></div>
      <section id="iExp"><h2 class="ix-h">Explorar por classe</h2><div class="ix-cls">${Object.keys(cls).sort((a, b) => a.localeCompare(b, 'pt')).map(c => `<details><summary>${esc(c)} <span>${cls[c].length}</span></summary><div>${cls[c].sort((a, b) => a.localeCompare(b, 'pt')).map(n => `<button type="button" data-add="${esc(n)}">${esc(n)}</button>`).join('')}</div></details>`).join('')}</div></section>
      <p class="aviso">${esc(d.fonte || '')}</p></div>`;
  },
  depois(sub) {
    const {far, F} = ixBase();
    const idx = far.map(f => [f[0], norm([f[0], f[1], ...f[3]].join(' '))]);
    let sel = [];
    if (sub[0]) { const q = norm(decodeURIComponent(sub[0]).split(/[ (]/)[0]); const a = far.find(f => norm(f[0]).startsWith(q)) || far.find(f => f[3].some(s => norm(s).startsWith(q))); if (a) sel.push(a[0]); }
    const add = n => { if (F.has(n) && !sel.includes(n)) sel.push(n); $('#iAdd').value = ''; $('#iSug').hidden = true; desenha(); };
    const desenha = () => {
      $('#iSel').innerHTML = sel.map((n, i) => `<span class="ix-chip">${esc(n)}<button type="button" data-rm="${i}" aria-label="Remover ${esc(n)}">✕</button></span>`).join('') + (sel.length > 1 ? '<button type="button" class="ix-limpa" id="iLimpa">Limpar tudo</button>' : '');
      $('#iExp').hidden = !!sel.length;
      const R = $('#iRes');
      if (!sel.length) { R.innerHTML = '<div class="ix-vazio"><b>Como usar</b><p>Adicione um fármaco para ver o perfil e todas as interações conhecidas, ou adicione dois ou mais para checar a prescrição inteira.</p></div>'; return; }
      const cont = l => { const c = {}; l.forEach(r => c[r.g] = (c[r.g] || 0) + 1); return `<div class="ix-sum">${Object.keys(IX_G).map(g => `<div style="--g:${IX_G[g][0]}" class="${c[g] ? '' : 'z'}"><b>${c[g] || 0}</b><span>${IX_G[g][1]}</span></div>`).join('')}</div>`; };
      if (sel.length === 1) {
        const f = F.get(sel[0]), l = far.map(o => ixPar(f[0], o[0])).filter(Boolean).sort((u, v) => IX_G[u.g][2] - IX_G[v.g][2] || (u.a === f[0] ? u.b : u.a).localeCompare(v.a === f[0] ? v.b : v.a, 'pt'));
        R.innerHTML = `<div class="ix-perfil"><small>${esc(f[1])}</small><h2>${esc(f[0])}</h2>${f[3].length ? `<p class="mut">Também: ${esc(f[3].join(', '))}</p>` : ''}
          ${f[2].length ? `<div class="ix-tags">${f[2].map(t => `<span>${esc(IX_T[t] || t)}</span>`).join('')}</div>` : ''}</div>
          ${cont(l)}${l.length ? Object.keys(IX_G).filter(g => l.some(r => r.g === g)).map(g => `<h3 class="ix-gh" style="--g:${IX_G[g][0]}">${IX_G[g][1]} · ${l.filter(r => r.g === g).length}</h3>${l.filter(r => r.g === g).map(r => ixCard(r, f[0])).join('')}`).join('')
          : '<div class="ix-vazio">Nenhuma interação relevante na base. Isso não garante ausência de interação — consulte a bula.</div>'}`;
        return;
      }
      const l = []; for (let i = 0; i < sel.length; i++) for (let j = i + 1; j < sel.length; j++) { const r = ixPar(sel[i], sel[j]); if (r) l.push(r); }
      l.sort((u, v) => IX_G[u.g][2] - IX_G[v.g][2]);
      const np = sel.length * (sel.length - 1) / 2;
      R.innerHTML = `<p class="ix-resumo">${np} combinaç${np > 1 ? 'ões' : 'ão'} analisada${np > 1 ? 's' : ''} · ${l.length} com interação</p>${cont(l)}
        ${l.length ? l.map(r => ixCard(r)).join('') : '<div class="ix-vazio ok"><b>Nenhuma interação na base entre os selecionados.</b><p>Isso não garante ausência de interação — confira a bula.</p></div>'}`;
    };
    $('#iAdd').oninput = e => {
      const q = norm(e.target.value).trim(), U = $('#iSug');
      if (!q) { U.hidden = true; return; }
      const m = idx.filter(([n, t]) => t.includes(q) && !sel.includes(n)).sort((a, b) => (norm(a[0]).startsWith(q) ? 0 : 1) - (norm(b[0]).startsWith(q) ? 0 : 1) || a[0].localeCompare(b[0], 'pt')).slice(0, 12);
      U.innerHTML = m.length ? m.map(([n]) => `<li><button type="button" data-add="${esc(n)}"><b>${esc(n)}</b><small>${esc(F.get(n)[1])}</small></button></li>`).join('') : '<li class="mut ix-nd">Fármaco não encontrado na base.</li>';
      U.hidden = false;
    };
    $('#iAdd').onkeydown = e => { if (e.key === 'Enter') { const b = $('#iSug button'); if (b) { e.preventDefault(); add(b.dataset.add); } } };
    $('#ixW').onclick = e => {
      const a = e.target.closest('[data-add]'); if (a) { add(a.dataset.add); return; }
      const r = e.target.closest('[data-rm]'); if (r) { sel.splice(+r.dataset.rm, 1); desenha(); return; }
      if (e.target.id === 'iLimpa') { sel = []; desenha(); }
    };
    desenha();
  }
});

/* ===================== 15. Calculadoras ===================== */
const ESC = (itens, faixas) => ({itens, faixas}); // escores somatórios
const CALC = {
  imc: {cat: 'Geral', t: 'IMC', h: campo('a', 'Peso (kg)') + campo('b', 'Altura (cm)'), c: () => { const p = v('a'), h = v('b') / 100; if (!(p && h)) return; const i = p / (h * h); return `IMC <b>${fmt(i, 1)} kg/m²</b> — ${i < 18.5 ? 'baixo peso' : i < 25 ? 'eutrofia' : i < 30 ? 'sobrepeso' : i < 35 ? 'obesidade grau I' : i < 40 ? 'obesidade grau II' : 'obesidade grau III'}`; }},
  sc: {cat: 'Geral', t: 'Superfície corporal (Mosteller)', h: campo('a', 'Peso (kg)') + campo('b', 'Altura (cm)'), c: () => { const p = v('a'), h = v('b'); if (!(p && h)) return; return `SC: <b>${fmt(Math.sqrt(p * h / 3600), 2)} m²</b>`; }},
  cg: {cat: 'Nefrologia', t: 'Clearance de creatinina (Cockcroft-Gault)', h: campo('a', 'Idade (anos)') + campo('b', 'Peso (kg)') + campo('c', 'Creatinina (mg/dL)') + sel('d', 'Sexo', [['m', 'Masculino'], ['f', 'Feminino']]),
    c: () => { const i = v('a'), p = v('b'), cr = v('c'); if (!(i && p && cr)) return; const r = (140 - i) * p / (72 * cr) * ($('#d').value === 'f' ? 0.85 : 1); return `ClCr: <b>${fmt(r, 0)} mL/min</b>`; }},
  ckd: {cat: 'Nefrologia', t: 'TFG – CKD-EPI 2021', h: campo('a', 'Idade (anos)') + campo('c', 'Creatinina (mg/dL)') + sel('d', 'Sexo', [['m', 'Masculino'], ['f', 'Feminino']]),
    c: () => { const i = v('a'), cr = v('c'); if (!(i && cr)) return; const f = $('#d').value === 'f', k = f ? 0.7 : 0.9, al = f ? -0.241 : -0.302; const r = 142 * Math.pow(Math.min(cr / k, 1), al) * Math.pow(Math.max(cr / k, 1), -1.2) * Math.pow(0.9938, i) * (f ? 1.012 : 1); const e = r >= 90 ? 'G1' : r >= 60 ? 'G2' : r >= 45 ? 'G3a' : r >= 30 ? 'G3b' : r >= 15 ? 'G4' : 'G5'; return `TFG: <b>${fmt(r, 0)} mL/min/1,73m²</b> — estágio ${e}`; }},
  pam: {cat: 'Cardiologia', t: 'Pressão arterial média', h: campo('a', 'PAS (mmHg)') + campo('b', 'PAD (mmHg)'), c: () => { const s = v('a'), d = v('b'); if (!(s && d)) return; return `PAM: <b>${fmt((s + 2 * d) / 3, 0)} mmHg</b>`; }},
  qtc: {cat: 'Cardiologia', t: 'QT corrigido', h: campo('a', 'QT (ms)') + campo('b', 'Frequência cardíaca (bpm)'), c: () => { const q = v('a'), fc = v('b'); if (!(q && fc)) return; const rr = 60 / fc; const baz = q / Math.sqrt(rr), fri = q / Math.cbrt(rr), fra = q + 154 * (1 - rr); return `Bazett: <b>${fmt(baz, 0)} ms</b> · Fridericia: <b>${fmt(fri, 0)} ms</b> · Framingham: ${fmt(fra, 0)} ms<br><small class="mut">Prolongado: > 450 (homens) / > 460–470 (mulheres); > 500 ms alto risco.</small>`; }},
  pi: {cat: 'Emergência/UTI', t: 'Peso predito (ventilação protetora)', h: campo('b', 'Altura (cm)') + sel('d', 'Sexo', [['m', 'Masculino'], ['f', 'Feminino']]), c: () => { const h = v('b'); if (!h) return; const p = ($('#d').value === 'f' ? 45.5 : 50) + 0.91 * (h - 152.4); return `Peso predito: <b>${fmt(p, 1)} kg</b><br>Volume corrente 6 mL/kg: <b>${fmt(6 * p, 0)} mL</b> · 8 mL/kg: ${fmt(8 * p, 0)} mL`; }},
  ig: {cat: 'Obstetrícia', t: 'Idade gestacional e DPP', h: campo('a', 'Data da última menstruação', 'type="date" inputmode="none"'), c: () => { const s = $('#a').value; if (!s) return; const d = new Date(s + 'T00:00'), dias = Math.floor((Date.now() - d) / 864e5), dpp = new Date(d.getTime() + 280 * 864e5); return `IG: <b>${Math.floor(dias / 7)} semanas e ${dias % 7} dias</b><br>DPP: <b>${dpp.toLocaleDateString('pt-BR')}</b>`; }},
  meld: {cat: 'Gastroenterologia', t: 'MELD / MELD-Na', h: campo('a', 'Bilirrubina total (mg/dL)') + campo('b', 'INR') + campo('c', 'Creatinina (mg/dL)') + campo('e', 'Sódio (mEq/L)') + `<label class="chk"><input type="checkbox" id="f"> Diálise ≥ 2x na última semana</label>`,
    c: () => { let b = v('a'), i = v('b'), c = v('c'), n = v('e'); if (!(b && i && c)) return; b = Math.max(1, b); i = Math.max(1, i); c = Math.max(1, Math.min(4, $('#f').checked ? 4 : c)); let m = 3.78 * Math.log(b) + 11.2 * Math.log(i) + 9.57 * Math.log(c) + 6.43; m = Math.round(m * 10) / 10; let s = `MELD: <b>${fmt(m, 0)}</b>`; if (n) { n = Math.max(125, Math.min(137, n)); const mn = m > 11 ? m + 1.32 * (137 - n) - 0.033 * m * (137 - n) : m; s += ` · MELD-Na: <b>${fmt(mn, 0)}</b>`; } return s; }},
  glasgow: {cat: 'Neurologia', t: 'Escala de coma de Glasgow', h: sel('a', 'Abertura ocular', [[4, '4 – Espontânea'], [3, '3 – Ao som'], [2, '2 – À pressão'], [1, '1 – Ausente']]) + sel('b', 'Resposta verbal', [[5, '5 – Orientada'], [4, '4 – Confusa'], [3, '3 – Palavras'], [2, '2 – Sons'], [1, '1 – Ausente']]) + sel('c', 'Resposta motora', [[6, '6 – Obedece comandos'], [5, '5 – Localiza'], [4, '4 – Flexão normal'], [3, '3 – Flexão anormal'], [2, '2 – Extensão'], [1, '1 – Ausente']]) + sel('d', 'Reatividade pupilar', [[0, 'Ambas reagem'], [1, 'Uma não reage'], [2, 'Nenhuma reage']]),
    c: () => { const g = v('a') + v('b') + v('c'), p = g - v('d'); return `Glasgow: <b>${g}</b> · Glasgow-P: <b>${p}</b> — ${g <= 8 ? 'grave (considerar via aérea definitiva)' : g <= 12 ? 'moderado' : 'leve'}`; }},
  curb: {cat: 'Pneumologia/Vascular', t: 'CURB-65', e: ESC(['Confusão mental', 'Ureia > 50 mg/dL', 'FR ≥ 30 irpm', 'PAS < 90 ou PAD ≤ 60 mmHg', 'Idade ≥ 65 anos'], s => s <= 1 ? 'Baixo risco – tratamento ambulatorial' : s === 2 ? 'Risco intermediário – considerar internação' : 'Alto risco – internação (avaliar UTI se 4–5)')},
  qsofa: {cat: 'Emergência/UTI', t: 'qSOFA', e: ESC(['FR ≥ 22 irpm', 'Alteração do nível de consciência', 'PAS ≤ 100 mmHg'], s => s >= 2 ? 'Positivo: alto risco de desfecho desfavorável – investigar sepse/disfunção orgânica' : 'Negativo (não exclui sepse)')},
  cha: {cat: 'Cardiologia', t: 'CHA₂DS₂-VASc', e: ESC([['Insuficiência cardíaca', 1], ['Hipertensão', 1], ['Idade ≥ 75 anos', 2], ['Diabetes', 1], ['AVC/AIT/tromboembolismo prévio', 2], ['Doença vascular (IAM, DAP, placa aórtica)', 1], ['Idade 65–74 anos', 1], ['Sexo feminino', 1]], s => `Anticoagulação indicada se ≥ 2 (homens) ou ≥ 3 (mulheres); considerar se 1 (homem) / 2 (mulher).`)},
  hasbled: {cat: 'Cardiologia', t: 'HAS-BLED', e: ESC(['Hipertensão (PAS > 160)', 'Função renal alterada', 'Função hepática alterada', 'AVC prévio', 'Sangramento prévio ou predisposição', 'RNI lábil', 'Idade > 65 anos', 'Drogas (antiagregante/AINE)', 'Álcool (≥ 8 doses/semana)'], s => s >= 3 ? 'Alto risco de sangramento – corrigir fatores modificáveis, seguimento próximo' : 'Risco baixo a moderado')},
  wells: {cat: 'Pneumologia/Vascular', t: 'Wells para TEP', e: ESC([['Sinais clínicos de TVP', 3], ['TEP é o diagnóstico mais provável', 3], ['FC > 100 bpm', 1.5], ['Imobilização ≥ 3 dias ou cirurgia em 4 semanas', 1.5], ['TVP/TEP prévio', 1.5], ['Hemoptise', 1], ['Câncer ativo', 1]], s => (s > 4 ? 'TEP provável – angio-TC' : 'TEP improvável – solicitar D-dímero') + ` · Três níveis: ${s > 6 ? 'alta' : s >= 2 ? 'moderada' : 'baixa'} probabilidade`)},
  child: {cat: 'Gastroenterologia', t: 'Child-Pugh', h: sel('a', 'Bilirrubina', [[1, '< 2 mg/dL'], [2, '2–3 mg/dL'], [3, '> 3 mg/dL']]) + sel('b', 'Albumina', [[1, '> 3,5 g/dL'], [2, '2,8–3,5 g/dL'], [3, '< 2,8 g/dL']]) + sel('c', 'INR', [[1, '< 1,7'], [2, '1,7–2,3'], [3, '> 2,3']]) + sel('d', 'Ascite', [[1, 'Ausente'], [2, 'Leve'], [3, 'Moderada/grave']]) + sel('e', 'Encefalopatia', [[1, 'Ausente'], [2, 'Grau I–II'], [3, 'Grau III–IV']]),
    c: () => { const s = ['a', 'b', 'c', 'd', 'e'].reduce((t, k) => t + v(k), 0); return `Pontos: <b>${s}</b> — Classe <b>${s <= 6 ? 'A' : s <= 9 ? 'B' : 'C'}</b>`; }}
};
/* Descrições (para que serve · como interpretar) e referências das calculadoras */
const CALC_INFO = {
  imc: ['Classifica o estado nutricional do adulto. Não diferencia massa magra de gordura; em idosos, aceita-se eutrofia entre 22 e 27.', 'OMS, 2000.'],
  sc: ['Estima a superfície corporal para doses de quimioterápicos, índice cardíaco e ajustes de função renal.', 'Mosteller RD. N Engl J Med 1987.'],
  cg: ['Estima o clearance de creatinina para ajuste de dose de medicamentos. Superestima a função em obesos e sarcopênicos (usar peso ajustado).', 'Cockcroft DW, Gault MH. Nephron 1976.'],
  ckd: ['Estima a TFG para diagnóstico e estadiamento da doença renal crônica (KDIGO G1–G5), sem coeficiente racial.', 'Inker LA et al. N Engl J Med 2021.'],
  pam: ['Pressão de perfusão orgânica média. Alvo usual no choque séptico: ≥ 65 mmHg.', 'Surviving Sepsis Campaign 2021.'],
  qtc: ['Corrige o intervalo QT pela frequência cardíaca. QTc > 450 ms (homens) ou > 470 ms (mulheres) é prolongado; > 500 ms tem alto risco de torsades.', 'Bazett 1920; Fridericia 1920; Framingham 1992.'],
  pi: ['Calcula o peso predito pela altura para ventilação protetora (volume corrente 6 mL/kg do peso predito).', 'ARDSNet. N Engl J Med 2000.'],
  ig: ['Calcula a idade gestacional e a data provável do parto pela DUM (regra de Naegele). Confirmar com ultrassom do 1º trimestre.', 'Ministério da Saúde. Caderno de Atenção ao Pré-natal.'],
  meld: ['Estima a mortalidade em 3 meses na cirrose e prioriza a lista de transplante hepático.', 'Kamath PS. Hepatology 2001; Kim WR. N Engl J Med 2008.'],
  glasgow: ['Avalia o nível de consciência (3–15). Glasgow-P subtrai a reatividade pupilar (0–2) e melhora o valor prognóstico.', 'Teasdale G. Lancet 1974; Brennan PM. J Neurosurg 2018.'],
  curb: ['Estima a mortalidade da pneumonia comunitária e apoia a decisão do local de tratamento.', 'Lim WS et al. Thorax 2003.'],
  qsofa: ['Triagem à beira do leito para pacientes com infecção em risco de desfecho ruim. Não substitui o SOFA nem os critérios de sepse.', 'Singer M et al. JAMA 2016 (Sepsis-3).'],
  cha: ['Estima o risco de AVC na fibrilação atrial. Anticoagular se ≥ 2 (homens) ou ≥ 3 (mulheres); considerar com 1 (homens) ou 2 (mulheres).', 'Lip GY et al. Chest 2010; ESC 2024.'],
  hasbled: ['Estima o risco de sangramento na anticoagulação. Escore ≥ 3 indica corrigir fatores modificáveis, não contraindica anticoagulação.', 'Pisters R et al. Chest 2010.'],
  wells: ['Probabilidade clínica pré-teste de tromboembolismo pulmonar, para decidir entre D-dímero e angiotomografia.', 'Wells PS et al. Thromb Haemost 2000.'],
  child: ['Classifica a gravidade da cirrose (A, B, C) e estima sobrevida e risco cirúrgico.', 'Pugh RN et al. Br J Surg 1973.'],
  heart: ['Estratifica o risco de eventos cardíacos maiores em 6 semanas na dor torácica do pronto-socorro.', 'Six AJ et al. Neth Heart J 2008.'],
  timi: ['Risco de morte, IAM ou revascularização urgente em 14 dias na SCA sem supra de ST.', 'Antman EM et al. JAMA 2000.'],
  killip: ['Classifica a insuficiência cardíaca no IAM e estima a mortalidade hospitalar.', 'Killip T, Kimball JT. Am J Cardiol 1967.'],
  lee: ['Risco de complicações cardíacas maiores em cirurgia não cardíaca.', 'Lee TH et al. Circulation 1999.'],
  ldl: ['Estima o LDL-colesterol. Não válida com triglicerídeos > 400 mg/dL.', 'Friedewald WT. Clin Chem 1972.'],
  wellsTvp: ['Probabilidade clínica de trombose venosa profunda, para decidir entre D-dímero e ultrassom.', 'Wells PS et al. N Engl J Med 2003.'],
  perc: ['Em pacientes de baixa probabilidade clínica, se todos os critérios forem negativos, o TEP pode ser excluído sem D-dímero.', 'Kline JA et al. J Thromb Haemost 2004.'],
  padua: ['Risco de tromboembolismo venoso em pacientes clínicos internados; ≥ 4 indica profilaxia farmacológica.', 'Barbar S et al. J Thromb Haemost 2010.'],
  aa: ['Avalia a oxigenação: gradiente alvéolo-arterial (distúrbio V/Q, shunt) e relação PaO₂/FiO₂ (SDRA).', 'ARDS Definition Task Force. JAMA 2012.'],
  news2: ['Escore de alerta precoce para deterioração clínica em pacientes internados; ≥ 5 exige avaliação médica urgente.', 'Royal College of Physicians, 2017.'],
  sirs: ['Critérios de síndrome de resposta inflamatória sistêmica. Sensíveis, porém pouco específicos para sepse.', 'Bone RC et al. Chest 1992.'],
  sofa: ['Quantifica a disfunção orgânica. Aumento ≥ 2 pontos com infecção define sepse.', 'Vincent JL. Intensive Care Med 1996; Sepsis-3.'],
  parkland: ['Reposição volêmica nas primeiras 24 h do grande queimado: metade nas primeiras 8 h. Ajustar pela diurese (0,5–1 mL/kg/h).', 'Baxter CR. Ann N Y Acad Sci 1968; ATLS.'],
  nexus: ['Identifica pacientes com trauma que não precisam de imagem da coluna cervical.', 'Hoffman JR et al. N Engl J Med 2000.'],
  ottawa: ['Indica radiografia no trauma de tornozelo e pé.', 'Stiell IG et al. JAMA 1993.'],
  nihss: ['Quantifica o déficit neurológico do AVC; orienta trombólise/trombectomia e acompanha a evolução.', 'Brott T et al. Stroke 1989.'],
  abcd2: ['Risco de AVC após ataque isquêmico transitório.', 'Johnston SC et al. Lancet 2007.'],
  alvarado: ['Probabilidade clínica de apendicite aguda: ≤ 4 improvável, 5–6 possível (imagem), ≥ 7 provável.', 'Alvarado A. Ann Emerg Med 1986.'],
  gbs: ['Risco de necessidade de intervenção na hemorragia digestiva alta; 0–1 permite manejo ambulatorial.', 'Blatchford O et al. Lancet 2000.'],
  bisap: ['Prediz mortalidade na pancreatite aguda nas primeiras 24 h.', 'Wu BU et al. Gut 2008.'],
  centor: ['Probabilidade de faringite estreptocócica e conduta (teste ou tratamento).', 'McIsaac WJ et al. CMAJ 1998.'],
  fena: ['Diferencia IRA pré-renal (FENa < 1%) de necrose tubular aguda (> 2%). Em uso de diurético, preferir FEUreia (< 35% = pré-renal).', 'Espinel CH. JAMA 1976; Carvounis CP. Kidney Int 2002.'],
  schwartz: ['Estima a TFG em crianças pela estatura e creatinina (Schwartz "bedside", k = 0,413).', 'Schwartz GJ et al. J Am Soc Nephrol 2009.'],
  hvped: ['Calcula a manutenção hídrica (Holliday-Segar) e a reposição do déficit em crianças.', 'Holliday MA, Segar WE. Pediatrics 1957.'],
  apgar: ['Avalia a vitalidade do recém-nascido no 1º e 5º minutos; não deve guiar o início da reanimação.', 'Apgar V. 1953; SBP – Reanimação neonatal 2022.'],
  silverman: ['Avalia o desconforto respiratório do recém-nascido (0 = sem desconforto; ≥ 5 = grave).', 'Silverman WA, Andersen DH. Pediatrics 1956.'],
  westley: ['Gravidade do crupe viral: ≤ 2 leve, 3–5 moderado, 6–11 grave, ≥ 12 insuficiência respiratória iminente.', 'Westley CR et al. Am J Dis Child 1978.'],
  capurro: ['Estima a idade gestacional do recém-nascido por características somáticas.', 'Capurro H et al. J Pediatr 1978.'],
  bishop: ['Avalia a maturidade cervical para indução do parto; ≥ 8 = colo favorável; < 6 = preparo cervical.', 'Bishop EH. Obstet Gynecol 1964.'],
  phq9: ['Rastreia e gradua a depressão. Pontuação ≥ 10 sugere depressão maior.', 'Kroenke K et al. J Gen Intern Med 2001.'],
  gad7: ['Rastreia e gradua o transtorno de ansiedade generalizada; ≥ 10 sugere transtorno.', 'Spitzer RL et al. Arch Intern Med 2006.'],
  cage: ['Rastreio rápido de uso problemático de álcool; ≥ 2 respostas positivas é sugestivo.', 'Ewing JA. JAMA 1984.'],
  auditc: ['Rastreio de consumo de risco de álcool (≥ 4 homens, ≥ 3 mulheres).', 'Bush K et al. Arch Intern Med 1998.'],
  braden: ['Risco de lesão por pressão; quanto menor a pontuação, maior o risco.', 'Bergstrom N et al. Nurs Res 1987.'],
  morse: ['Risco de quedas em pacientes internados: 0–24 baixo, 25–44 moderado, ≥ 45 alto.', 'Morse JM. 1989.'],
  caCorr: ['Corrige o cálcio total quando a albumina está baixa. Em pacientes graves, prefira o cálcio ionizado.', 'Payne RB et al. BMJ 1973.'],
  osm: ['Calcula a osmolaridade sérica; o gap osmolar elevado sugere intoxicação por álcoois tóxicos.', 'Kraut JA. Clin J Am Soc Nephrol 2008.'],
  ag: ['Classifica a acidose metabólica (ânion gap normal ou elevado) e identifica distúrbios mistos (delta/delta).', 'Berend K et al. N Engl J Med 2014.'],
  naGli: ['Corrige o sódio na hiperglicemia (pseudo-hiponatremia translocacional).', 'Katz MA. 1973; Hillier TA. Am J Med 1999.'],
  ganzoni: ['Calcula a dose total de ferro parenteral na anemia ferropriva.', 'Ganzoni AM. Schweiz Med Wochenschr 1970.'],
  pesoIdeal: ['Peso ideal e ajustado para dose de medicamentos e cálculos nutricionais em obesos.', 'Devine BJ. 1974.'],
  kdigo: ['Diagnostica e estadia a lesão renal aguda pela creatinina e pela diurese.', 'KDIGO Clinical Practice Guideline for AKI, 2012.'],
  upc: ['Estima a proteinúria de 24 h em amostra isolada de urina.', 'KDIGO 2024; FEBRASGO (pré-eclâmpsia).'],
  luz: ['Diferencia derrame pleural exsudativo de transudativo.', 'Light RW et al. Ann Intern Med 1972.'],
  fib4: ['Rastreia fibrose hepática avançada em DHGNA/MASLD e hepatites virais.', 'Sterling RK et al. Hepatology 2006.'],
  apri: ['Índice simples de fibrose e cirrose, útil sobretudo na hepatite C.', 'Wai CT et al. Hepatology 2003.'],
  maddrey: ['Identifica hepatite alcoólica grave com indicação de corticoide.', 'Maddrey WC et al. Gastroenterology 1978.'],
  ranson: ['Prognóstico da pancreatite aguda, na admissão e em 48 h.', 'Ranson JH et al. Surg Gynecol Obstet 1974.'],
  rockall: ['Risco de ressangramento e morte na hemorragia digestiva alta após a endoscopia.', 'Rockall TA et al. Gut 1996.'],
  spesi: ['Prognóstico em 30 dias no TEP confirmado; identifica candidatos a alta precoce.', 'Jiménez D et al. Arch Intern Med 2010; ESC 2019.'],
  geneva: ['Probabilidade clínica pré-teste de TEP, com itens objetivos.', 'Klok FA et al. Arch Intern Med 2008.'],
  choque: ['Relação FC/PAS: marcador precoce de hipoperfusão e de necessidade de transfusão no trauma e na hemorragia.', 'Allgöwer M, Burri C. 1967; Mutschler M. Crit Care 2013.'],
  abc: ['Prediz necessidade de transfusão maciça no trauma, sem exames laboratoriais.', 'Nunez TC et al. J Trauma 2009.'],
  ccthead: ['Indica TC de crânio no traumatismo craniano leve em adultos.', 'Stiell IG et al. Lancet 2001.'],
  regra9: ['Estima a superfície corporal queimada (2º e 3º graus) em adultos. Em crianças, use a tabela de Lund-Browder.', 'Wallace AB. Lancet 1951; ATLS.'],
  mascc: ['Identifica pacientes com neutropenia febril de baixo risco, candidatos a tratamento oral/ambulatorial.', 'Klastersky J et al. J Clin Oncol 2000.'],
  aldrete: ['Critério de alta da sala de recuperação pós-anestésica (≥ 9).', 'Aldrete JA. J Clin Anesth 1995.'],
  asa: ['Classifica o estado físico pré-anestésico e o risco perioperatório.', 'American Society of Anesthesiologists, 2020.'],
  stopbang: ['Rastreio de apneia obstrutiva do sono, útil na avaliação pré-operatória.', 'Chung F et al. Anesthesiology 2008.'],
  hunthess: ['Gravidade clínica da hemorragia subaracnóidea e prognóstico.', 'Hunt WE, Hess RM. J Neurosurg 1968.'],
  fisher: ['Risco de vasoespasmo na hemorragia subaracnóidea pela TC.', 'Frontera JA et al. Neurosurgery 2006.'],
  ich: ['Prognóstico de mortalidade em 30 dias na hemorragia intracerebral espontânea.', 'Hemphill JC et al. Stroke 2001.'],
  rankin: ['Grau de incapacidade funcional após AVC; desfecho padrão de ensaios clínicos.', 'van Swieten JC et al. Stroke 1988.'],
  rass: ['Nível de agitação e sedação em pacientes de UTI; alvo usual 0 a −2.', 'Sessler CN et al. Am J Respir Crit Care Med 2002.'],
  meem: ['Rastreio de déficit cognitivo, com pontos de corte ajustados à escolaridade da população brasileira.', 'Folstein MF 1975; Brucki SM et al. Arq Neuropsiquiatr 2003.'],
  cfs: ['Avalia a fragilidade em idosos; prediz mortalidade e auxilia decisões de cuidado.', 'Rockwood K et al. CMAJ 2005.'],
  barthel: ['Mede a independência nas atividades básicas de vida diária (0–100).', 'Mahoney FI, Barthel DW. 1965.'],
  epworth: ['Quantifica a sonolência diurna; > 10 indica sonolência excessiva.', 'Johns MW. Sleep 1991.'],
  fager: ['Grau de dependência de nicotina, para planejar a cessação do tabagismo.', 'Heatherton TF et al. Br J Addict 1991; INCA.'],
  cds: ['Gradua a desidratação em crianças de 1 a 36 meses com gastroenterite.', 'Friedman JN et al. J Pediatr 2004.'],
  flacc: ['Avalia a dor em crianças pequenas ou não verbais (0–10).', 'Merkel SI et al. Pediatr Nurs 1997.'],
  pesoPed: ['Estimativas rápidas para emergência pediátrica quando o peso real não está disponível.', 'APLS; PALS/AHA 2020.'],
  igUsg: ['Calcula a idade gestacional atual e a DPP a partir de um ultrassom (preferir o do 1º trimestre).', 'ACOG Committee Opinion 700, 2017.'],
  cortic: ['Converte doses entre corticoides pela potência glicocorticoide.', 'Liu D et al. Allergy Asthma Clin Immunol 2013.'],
  opioide: ['Converte opioides em equivalente diário de morfina oral (MME) para rotação e avaliação de risco.', 'CDC Clinical Practice Guideline for Prescribing Opioids, 2022.'],
  insulina: ['Esquema inicial de insulina basal-bolus em adultos com DM2 hospitalizados ou com hiperglicemia importante.', 'ADA Standards of Care 2025; SBD 2024.']
};
const CALC_CAT = {'Geral': ['#0d9488', 'calc'], 'Laboratório': ['#7c3aed', 'exames'], 'Cardiologia': ['#e11d48', 'cardio'], 'Pneumologia/Vascular': ['#0284c7', 'iot'], 'Emergência/UTI': ['#dc2626', 'sirene'], 'Neurologia': ['#9333ea', 'cerebro'],
  'Gastroenterologia': ['#d97706', 'estomago'], 'Nefrologia': ['#2563eb', 'rim'], 'Infectologia': ['#16a34a', 'bacteria'], 'Pediatria': ['#0891b2', 'bebe'], 'Obstetrícia': ['#db2777', 'utero'], 'Geriatria': ['#64748b', 'maocoracao'],
  'Anestesia': ['#0f766e', 'bisturi'], 'Farmacologia': ['#4f46e5', 'bulas'], 'Saúde mental': ['#8b5cf6', 'cerebro'], 'Enfermagem': ['#059669', 'curativo']};
const clCat = c => CALC_CAT[c] || CALC_CAT.Geral;
registrar({
  id: 'calc', nome: 'Calculadoras', icone: '🧮', cor: '#23495c',
  get subitens() { return Object.entries(CALC).map(([k, x]) => ({t: x.t, rota: '#/m/calc/' + k})); },
  render(sub) {
    const x = CALC[sub[0]];
    if (!x) {
      const g = {}; Object.entries(CALC).forEach(([k, c]) => (g[c.cat || 'Geral'] = g[c.cat || 'Geral'] || []).push([k, c]));
      const cats = Object.keys(CALC_CAT).filter(c => g[c]).concat(Object.keys(g).filter(c => !CALC_CAT[c]));
      const rec = cfg.get('calcRec', []).filter(k => CALC[k]).slice(0, 6);
      const item = (k, c) => { const [cor, ic] = clCat(c.cat); return `<li data-t="${esc(norm(c.t + ' ' + c.cat + ' ' + (CALC_INFO[k]?.[0] || '')))}"><a href="#/m/calc/${k}"><span class="cl-i" style="--c:${cor}">${ico(ic)}</span><span class="cl-tx"><b>${esc(c.t)}</b><small>${esc((CALC_INFO[k]?.[0] || c.cat).split('. ')[0])}</small></span><i>›</i></a></li>`; };
      return `<h1>Calculadoras e escores</h1><p class="cl-sub">${Object.keys(CALC).length} ferramentas com interpretação e referência</p>
        <div class="buscaMod">${ico('buscar')}<input id="clQ" type="search" placeholder="Buscar (ex.: sepse, TEP, Glasgow, corticoide)" autocomplete="off"></div>
        <div class="cl-chips" id="clC"><button class="on" data-c="">Todas</button>${cats.map(c => `<button data-c="${esc(c)}" style="--c:${clCat(c)[0]}">${esc(c)}</button>`).join('')}</div>
        ${rec.length ? `<section class="cl-grp" id="clRec"><h2>Usadas recentemente</h2><ul class="cl-lst">${rec.map(k => item(k, CALC[k])).join('')}</ul></section>` : ''}
        <div id="clL">${cats.map(cat => `<section class="cl-grp" data-c="${esc(cat)}"><h2>${esc(cat)} <span>${g[cat].length}</span></h2><ul class="cl-lst">${g[cat].map(([k, c]) => item(k, c)).join('')}</ul></section>`).join('')}</div>
        <p class="cl-nada" id="clN" hidden>Nenhuma calculadora encontrada.</p>`;
    }
    const [cor, ic] = clCat(x.cat), inf = CALC_INFO[sub[0]];
    const corpo = x.s ? x.s.map(([rot, ops], i) => `<div class="cl-q"><b>${esc(rot)}</b><div class="cl-ops" data-i="${i}">${ops.map(([p, t], j) => `<button type="button" class="${j ? '' : 'on'}" data-p="${p}"><span>${esc(t)}</span><em>${p > 0 ? '+' : ''}${p}</em></button>`).join('')}</div></div>`).join('')
      : x.e ? `<div class="cl-tgs">${x.e.itens.map(it => { const [t, p] = Array.isArray(it) ? it : [it, 1]; return `<button type="button" class="cl-tg" data-p="${p}" aria-pressed="false"><i></i><span>${esc(t)}</span><em>${p > 0 ? '+' : ''}${String(p).replace('.', ',')}</em></button>`; }).join('')}</div>` : `<div class="cl-h">${x.h}</div>`;
    return `<div class="cl-cab" style="--c:${cor}"><span class="cl-i g">${ico(ic)}</span><div><small>${esc(x.cat || 'Geral')}</small><h1>${esc(x.t)}</h1></div>${botaoFav('#/m/calc/' + sub[0], x.t)}</div>
      ${inf ? `<p class="cl-desc">${esc(inf[0])}</p>` : ''}
      <div class="card cl-form" style="--c:${cor}">${corpo}</div>
      <div class="cl-res" id="r" style="--c:${cor}"><span class="cl-vazio">Preencha os campos para ver o resultado.</span></div>
      ${inf ? `<p class="cl-ref"><b>Referência:</b> ${esc(inf[1])}</p>` : ''}
      <p class="aviso">Ferramenta de apoio à decisão: interprete sempre no contexto clínico.</p>`;
  },
  depois(sub) {
    const x = CALC[sub[0]];
    if (!x) {
      let cat = '';
      const filtrar = () => { const q = norm($('#clQ').value).trim(); let n = 0; if ($('#clRec')) $('#clRec').hidden = !!(q || cat);
        $$('#clL .cl-grp').forEach(s => { let k = 0; const ok = !cat || s.dataset.c === cat; $$('li', s).forEach(l => { const h = !ok || (q && !l.dataset.t.includes(q)); l.hidden = h; if (!h) k++; }); s.hidden = !k; n += k; });
        $('#clN').hidden = !!n; };
      $('#clQ').oninput = filtrar;
      $('#clC').onclick = e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; $$('#clC button').forEach(o => o.classList.toggle('on', o === b)); filtrar(); };
      return;
    }
    cfg.set('calcRec', [sub[0], ...cfg.get('calcRec', []).filter(k => k !== sub[0])].slice(0, 8));
    const R = $('#r');
    const mostra = (pts, txt) => { R.innerHTML = `${pts !== null ? `<div class="cl-pts"><b>${pts}</b><span>pontos</span></div>` : ''}<div class="cl-int">${txt}</div>`; R.classList.add('ok'); };
    if (x.s) {
      const f = () => { const s = $$('.cl-ops').reduce((t, o) => t + +($('.on', o)?.dataset.p || 0), 0); mostra(s, x.f(s)); };
      $$('.cl-ops').forEach(o => o.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', o).forEach(z => z.classList.toggle('on', z === b)); f(); });
      f();
    } else if (x.e) {
      const f = () => { const s = $$('.cl-tg[aria-pressed="true"]').reduce((t, c) => t + +c.dataset.p, 0); mostra(fmt(s, 1), x.e.faixas(s)); };
      $$('.cl-tg').forEach(b => b.onclick = () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); f(); });
      f();
    } else ligar(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'g1', 'g2', 'g3', 'g4'], () => { const h = x.c(); if (h) mostra(null, h); else { R.classList.remove('ok'); R.innerHTML = '<span class="cl-vazio">Preencha os campos para ver o resultado.</span>'; } });
  }
});

/* ===================== Utilidades de datas e preços ===================== */
function dataBR(d) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (d || ''); }
const ICMS = [['8', 'PMC 18% (ex.: SP, MG)'], ['7', 'PMC 0% (isento)'], ['9', 'PMC 20% (ex.: RJ)']];
function precosDe(termo, max = 12) {
  const t = norm(termo); const out = []; const it = DB.anvisa_precos?.itens || [];
  for (let i = 0; i < it.length && out.length < max; i++) if (norm(it[i][1]).includes(t) || norm(it[i][0]).includes(t)) out.push(it[i]);
  return out;
}
const reais = v => v && /\d/.test(v) ? 'R$ ' + v : '—';
function linhaPreco(p, col = 8) {
  return `<li class="it">${esc(p[0])} <span class="tag">${esc(p[4] || '')}</span>${p[9] ? `<span class="tag">${esc(p[9])}</span>` : ''}${p[10] === 'Sim' ? '<span class="tag grav-moderada">uso hospitalar</span>' : ''}
    <br><small>${esc(p[2])} · ${esc(p[3])}</small><br>PMC: <b>${reais(p[col])}</b> <small class="mut">· PF sem impostos: ${reais(p[5])}</small></li>`;
}
function precosHtml(nome) {
  if (!(DB.anvisa_precos?.itens || []).length) return '';
  const termo = norm(String(nome).replace(/\(.*?\)/g, '').split(/[+,]/)[0].trim());
  const l = precosDe(termo, 8);
  if (!l.length) return '';
  return `<h2>Preços máximos (CMED)</h2><ul class="lista card">${l.map(p => linhaPreco(p)).join('')}</ul>
    <p><a href="#/m/precos/${encodeURIComponent(termo)}">Ver todas as apresentações e preços ›</a></p>`;
}

/* ===================== 16. Diretrizes de cardiologia ===================== */
registrar({
  id: 'cardio', nome: 'Diretrizes Cardiologia', icone: '❤️', cor: '#b3122e',
  render(sub) {
    const C = DB.cardiologia || {}, it = C.itens || [];
    if (sub[0] !== undefined) {
      const d = it[+sub[0]]; if (!d) return '<p>Não encontrado.</p>';
      const s = (C.sociedades || []).find(x => x.sigla === d.soc) || {};
      return `<div class="card">${botaoFav('#/m/cardio/' + sub[0], d.titulo)}<span class="tag">${esc(d.soc)}</span><span class="tag">${esc(s.regiao || '')}</span>${d.acesso_aberto ? '<span class="tag grav-leve">acesso aberto</span>' : ''}
        <h1>${esc(d.titulo)}</h1><p class="mut">${esc(d.revista)} · ${esc(dataBR(d.data))} · ${esc(s.nome || '')}</p>
        <p><a class="bt" style="display:inline-block;text-decoration:none" target="_blank" rel="noopener" href="https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(d.pmid)}/">Resumo no PubMed</a>
        ${d.doi ? `<a class="bt sec" style="display:inline-block;text-decoration:none" target="_blank" rel="noopener" href="https://doi.org/${esc(d.doi)}">Texto completo (editora)</a>` : ''}
        ${s.site ? `<a class="bt sec" style="display:inline-block;text-decoration:none;margin-top:8px" target="_blank" rel="noopener" href="${esc(s.site)}">Diretrizes no site da ${esc(d.soc)}</a>` : ''}</p></div>
        <p class="aviso">${esc(C.fonte || '')}</p>`;
    }
    const socs = C.sociedades || [];
    return `<h1>Diretrizes de cardiologia</h1><p class="mut" style="font-size:13px">${it.length} documentos de ${socs.length} sociedades · versão ${esc(C.versao || '-')}</p>
      ${sel('cdS', 'Sociedade', [['', 'Todas'], ...socs.map(s => [s.sigla, s.sigla + ' – ' + s.regiao])])}
      <input id="cdQ" type="search" placeholder="Buscar (ex.: heart failure, hipertensão, fibrilação)" style="margin-top:10px">
      <ul class="lista card" id="cdL"></ul>`;
  },
  depois(sub) {
    if (sub[0] !== undefined) return;
    const f = () => {
      const s = $('#cdS').value, q = norm($('#cdQ').value).split(/\s+/).filter(Boolean);
      const l = (DB.cardiologia.itens || []).map((d, i) => [d, i]).filter(([d]) => (!s || d.soc === s) && q.every(t => norm(d.titulo + ' ' + d.revista).includes(t)));
      $('#cdL').innerHTML = l.slice(0, 150).map(([d, i]) => `<li><a href="#/m/cardio/${i}">${esc(d.titulo)}<br><small>${esc(d.soc)} · ${esc(d.revista)} · ${esc(dataBR(d.data))}</small></a></li>`).join('') || '<li class="it mut">Nada encontrado.</li>';
    };
    $('#cdS').onchange = f; $('#cdQ').oninput = f; f();
  }
});

/* ===================== 17. Preços de medicamentos (CMED) ===================== */
registrar({
  id: 'precos', nome: 'Preços CMED', icone: '💲', cor: '#2f7d5b',
  render(sub) {
    const P = DB.anvisa_precos || {};
    return `<h1>Preços de medicamentos (CMED)</h1>
      <p class="mut" style="font-size:13px">${(P.itens || []).length.toLocaleString('pt-BR')} apresentações · versão ${esc(P.versao || '-')}${(P.itens || []).length ? '' : ' — toque em Atualizar no início para baixar'}</p>
      <div class="lin"><div><label for="prQ">Medicamento ou substância</label><input id="prQ" type="search" value="${esc(sub[0] || '')}" placeholder="ex.: losartana"></div>${sel('prI', 'Alíquota de ICMS', ICMS)}</div>
      <label class="chk"><input type="checkbox" id="prG"> Só genéricos</label>
      <ul class="lista card" id="prL"></ul><p class="aviso">${esc(P.fonte || 'ANVISA / CMED')}</p>`;
  },
  depois() {
    const f = () => {
      const q = norm($('#prQ').value).trim(), col = +$('#prI').value, gen = $('#prG').checked;
      if (q.length < 3) { $('#prL').innerHTML = '<li class="it mut">Digite ao menos 3 letras.</li>'; return; }
      const it = DB.anvisa_precos?.itens || [], out = [];
      for (let i = 0; i < it.length && out.length < 120; i++) { const p = it[i]; if ((norm(p[0]).includes(q) || norm(p[1]).includes(q)) && (!gen || /gen[eé]rico/i.test(p[4]))) out.push(p); }
      $('#prL').innerHTML = out.map(p => linhaPreco(p, col)).join('') || '<li class="it mut">Nada encontrado.</li>';
    };
    ['prQ', 'prI', 'prG'].forEach(i => { $('#' + i).oninput = f; $('#' + i).onchange = f; }); f();
  }
});
