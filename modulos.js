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

/* ===================== 6. Intubação ===================== */
const SRI = [
  ['Pré-tratamento', 'Fentanil 50 mcg/mL', 1, 3, 'mcg', 50, 'Opcional, 3 min antes. Evitar se hipotensão.'],
  ['Pré-tratamento', 'Lidocaína 2% (20 mg/mL)', 1.5, 1.5, 'mg', 20, 'Opcional (broncoespasmo/HIC).'],
  ['Indução', 'Cetamina 50 mg/mL', 1, 2, 'mg', 50, 'Boa escolha na instabilidade hemodinâmica e asma.'],
  ['Indução', 'Etomidato 2 mg/mL', 0.3, 0.3, 'mg', 2, 'Estável hemodinamicamente. Supressão adrenal transitória.'],
  ['Indução', 'Propofol 1% (10 mg/mL)', 1, 2, 'mg', 10, 'Hipotensão frequente; reduzir em idosos/choque.'],
  ['Indução', 'Midazolam 5 mg/mL', 0.1, 0.3, 'mg', 5, 'Início mais lento; hipotensão.'],
  ['Bloqueio neuromuscular', 'Succinilcolina 100 mg (10 mg/mL)', 1, 1.5, 'mg', 10, 'Contraindicada: hipercalemia, queimado/esmagamento > 24h, doença neuromuscular, hipertermia maligna.'],
  ['Bloqueio neuromuscular', 'Rocurônio 10 mg/mL', 1, 1.2, 'mg', 10, 'Reversão: sugamadex 16 mg/kg (imediata).'],
  ['Pós-intubação', 'Fentanil (manutenção) 50 mcg/mL', 1, 3, 'mcg/h', 0, 'Infusão contínua – ver Infusões.']
];
registrar({
  id: 'iot', nome: 'Intubação Orotraqueal', icone: '🫁', cor: '#e8923a',
  render() {
    return `<h1>Intubação orotraqueal</h1><div class="card"><div class="lin">${campo('iPeso', 'Peso (kg)', `value="${esc(pesoGlobal.get())}"`)}${campo('iIdade', 'Idade (anos) — opcional')}</div><div id="iRes"></div></div>
    <h2>Checklist (7 Ps)</h2><div class="card">${['Preparação: material testado, aspirador, BVM, capnógrafo, bougie, máscara laríngea, kit de cricotireoidostomia', 'Pré-oxigenação 3–5 min (O2 100%, considerar VNI/CNAF)', 'Pré-otimização: corrigir hipotensão (volume/vasopressor), posição olfativa, cabeceira 20–30°', 'Paralisia com indução (drogas abaixo)', 'Posicionamento e passagem do tubo', 'Prova: capnografia com onda sustentada, ausculta, expansibilidade', 'Pós-intubação: fixação, RX, sedoanalgesia, ventilação protetora (6 mL/kg de peso predito)'].map((t, i) => `<label class="chk"><input type="checkbox"> ${i + 1}. ${esc(t)}</label>`).join('')}</div>
    <p class="aviso">Doses de referência para sequência rápida. Ajustar para estado hemodinâmico, idade e comorbidades.</p>`;
  },
  depois() {
    ligar(['iPeso', 'iIdade'], () => {
      const p = v('iPeso'), id = v('iIdade');
      if (isFinite(p)) pesoGlobal.set(p);
      if (!(p > 0)) { $('#iRes').innerHTML = '<p class="mut">Informe o peso.</p>'; return; }
      let tubo = '';
      if (isFinite(id) && id < 14) {
        const sc = id < 1 ? (p < 3 ? 3 : 3.5) : id / 4 + 4, cc = id < 1 ? 3 : id / 4 + 3.5;
        tubo = `<div class="res">Tubo sem cuff: <b>${fmt(sc, 1)}</b> · com cuff: <b>${fmt(cc, 1)}</b> mm<br>Profundidade (rima labial): <b>${fmt(cc * 3, 1)} cm</b><br>Lâmina: ${id < 1 ? 'reta 0–1' : id < 2 ? 'reta 1' : id < 8 ? 'reta/curva 2' : 'curva 2–3'}</div>`;
      } else {
        tubo = `<div class="res">Adulto: tubo <b>7,0–7,5</b> (mulher) / <b>7,5–8,0</b> (homem) · profundidade ~21 cm (mulher) / 23 cm (homem) · lâmina curva 3–4</div>`;
      }
      let grupo = '';
      const linhas = SRI.map(([g, n, a, b, un, c, obs]) => {
        const h = g !== grupo ? `<tr><th colspan="2" style="color:var(--ac)">${g}</th></tr>` : ''; grupo = g;
        const da = a * p, db = b * p;
        const dose = un === 'mcg/h' ? `${fmt(da, 0)}–${fmt(db, 0)} mcg/h` : `<b>${fmt(da, 1)}${a !== b ? '–' + fmt(db, 1) : ''} ${un}</b>` + (c ? ` = <b>${fmt(da / c, 1)}${a !== b ? '–' + fmt(db / c, 1) : ''} mL</b>` : '');
        return h + `<tr><td>${esc(n)}<br><small class="mut">${a}${a !== b ? '–' + b : ''} ${un.replace('/h', '')}/kg${un === 'mcg/h' ? '/h' : ''} · ${esc(obs)}</small></td><td>${dose}</td></tr>`;
      }).join('');
      $('#iRes').innerHTML = tubo + `<table style="margin-top:10px">${linhas}</table>`;
    });
  }
});

/* ===================== 7. Assistente de reanimação ===================== */
registrar({
  id: 'pcr', nome: 'Assistente de Reanimação', icone: '⏱️', cor: '#d63b2f',
  render() {
    return `<h1>Assistente de reanimação</h1>
    <div class="card"><div class="relogio" id="tTotal">00:00</div><div class="ciclo" id="tCiclo">Ciclo 2:00</div><div class="mut" style="text-align:center" id="tAdr">Adrenalina: —</div></div>
    <div class="botoesPcr">
      <button class="bt ok" id="bIni">▶ Iniciar RCP</button><button class="bt sec" id="bMet">🔊 Metrônomo 110</button>
      <button class="bt" id="bAdr">💉 Adrenalina</button><button class="bt mau" id="bChq">⚡ Choque</button>
      <button class="bt sec" id="bAmi">Amiodarona</button><button class="bt sec" id="bRit">🔍 Checar ritmo</button>
      <button class="bt sec" id="bVa">Via aérea avançada</button><button class="bt ok" id="bRce">❤️ RCE</button>
    </div>
    <div class="card" id="pRitmos" hidden><b>Ritmo encontrado:</b><div class="lin" style="margin-top:8px">${['FV', 'TV sem pulso', 'AESP', 'Assistolia', 'Ritmo organizado'].map(r => `<button class="bt sec" data-ritmo="${r}">${r}</button>`).join('')}</div></div>
    <div class="card"><h3 style="margin-top:0">Registro</h3><ol id="pLog" style="padding-left:20px;font-size:14px"></ol>
      <div class="lin"><button class="bt sec" id="bCopiar">Copiar registro</button><button class="bt sec" id="bZerar">Zerar</button></div></div>
    <div class="card"><h3 style="margin-top:0">Lembretes</h3>
      <p><b>Compressões:</b> 100–120/min, 5–6 cm (adulto), retorno total, trocar a cada 2 min, pausas < 10 s. 30:2 sem via aérea avançada (criança 15:2 com 2 socorristas); com via aérea avançada: 1 ventilação a cada 6 s.</p>
      <p><b>Chocáveis (FV/TVsp):</b> choque bifásico 120–200 J (criança 2 → 4 J/kg) → RCP 2 min → adrenalina após 2º choque → amiodarona 300 mg após 3º choque (depois 150 mg).</p>
      <p><b>Não chocáveis (AESP/assistolia):</b> adrenalina 1 mg o quanto antes, a cada 3–5 min.</p>
      <p><b>5H:</b> hipovolemia, hipóxia, H+ (acidose), hipo/hipercalemia, hipotermia.<br><b>5T:</b> tensão no tórax, tamponamento, toxinas, TEP, trombose coronária.</p>
      <p><b>Pós-RCE:</b> SatO2 92–98%, PAS ≥ 90 / PAM ≥ 65, ECG 12 derivações, controle de temperatura, glicemia.</p></div>`;
  },
  depois() {
    const S = cfg.get('pcrEstado', null) || {ini: 0, ciclo: 0, adr: 0, nAdr: 0, nChq: 0, nAmi: 0, log: []};
    const salvar = () => cfg.set('pcrEstado', S);
    const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
    let ac = null, met = null;
    const beep = (f = 880, d = 0.06) => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = 0.25; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch {} };
    const reg = t => { S.log.push({t: Date.now(), m: t}); salvar(); desenhaLog(); };
    const desenhaLog = () => { $('#pLog').innerHTML = S.log.map(l => `<li><b>${S.ini ? mmss(l.t - S.ini) : '--:--'}</b> (${new Date(l.t).toLocaleTimeString('pt-BR')}) ${esc(l.m)}</li>`).join(''); };
    let avisado = false;
    const tick = () => {
      const now = Date.now();
      $('#tTotal').textContent = S.ini ? mmss(now - S.ini) : '00:00';
      if (S.ciclo) {
        const rest = 120000 - (now - S.ciclo);
        const el = $('#tCiclo'); el.textContent = rest > 0 ? 'Ciclo ' + mmss(rest) : 'CHECAR RITMO / TROCAR COMPRESSOR';
        el.classList.toggle('alerta', rest <= 10000);
        if (rest <= 0 && !avisado) { avisado = true; beep(600, 0.5); navigator.vibrate?.([300, 100, 300]); }
      }
      if (S.adr) {
        const d = now - S.adr; const el = $('#tAdr');
        el.textContent = `Adrenalina (${S.nAdr}x): última há ${mmss(d)}` + (d >= 180000 ? ' — PODE REPETIR' : '');
        el.style.color = d >= 180000 ? 'var(--warn)' : '';
      }
    };
    const iv = setInterval(tick, 250);
    $('#bIni').onclick = () => { if (!S.ini) { S.ini = Date.now(); reg('Início da RCP'); } S.ciclo = Date.now(); avisado = false; salvar(); };
    $('#bAdr').onclick = () => { S.adr = Date.now(); S.nAdr++; reg(`Adrenalina 1 mg (dose ${S.nAdr})`); };
    $('#bChq').onclick = () => { S.nChq++; reg(`Choque nº ${S.nChq}`); S.ciclo = Date.now(); avisado = false; salvar(); };
    $('#bAmi').onclick = () => { S.nAmi++; reg(`Amiodarona ${S.nAmi === 1 ? '300' : '150'} mg`); };
    $('#bRit').onclick = () => { $('#pRitmos').hidden = !$('#pRitmos').hidden; };
    $('#pRitmos').onclick = e => { const r = e.target.dataset.ritmo; if (!r) return; reg('Ritmo: ' + r + (/FV|TV/.test(r) ? ' (chocável)' : '')); $('#pRitmos').hidden = true; S.ciclo = Date.now(); avisado = false; salvar(); };
    $('#bVa').onclick = () => reg('Via aérea avançada');
    $('#bRce').onclick = () => { reg('Retorno da circulação espontânea'); S.ciclo = 0; salvar(); $('#tCiclo').textContent = 'RCE'; };
    $('#bMet').onclick = e => { if (met) { clearInterval(met); met = null; e.target.textContent = '🔊 Metrônomo 110'; } else { met = setInterval(() => beep(1000, 0.03), 60000 / 110); e.target.textContent = '🔇 Parar metrônomo'; } };
    $('#bCopiar').onclick = () => { const t = S.log.map(l => `${mmss(l.t - S.ini)} ${new Date(l.t).toLocaleTimeString('pt-BR')} ${l.m}`).join('\n'); navigator.clipboard?.writeText(t).then(() => toast('Registro copiado'), () => toast('Não foi possível copiar')); };
    confirmarToque($('#bZerar'), () => { { Object.assign(S, {ini: 0, ciclo: 0, adr: 0, nAdr: 0, nChq: 0, nAmi: 0, log: []}); salvar(); desenhaLog(); $('#tAdr').textContent = 'Adrenalina: —'; $('#tCiclo').textContent = 'Ciclo 2:00'; } });
    desenhaLog(); tick();
    let wl = null; navigator.wakeLock?.request('screen').then(w => wl = w).catch(() => {});
    return () => { clearInterval(iv); if (met) clearInterval(met); wl?.release?.(); };
  }
});

/* ===================== 8. Infusões ===================== */
// qtd em mg (ou UI), vol em mL, unidade de dose
const INF = [
  {n: 'Noradrenalina', q: 16, qu: 'mg', vol: 250, un: 'mcg/kg/min', fx: '0,01–1 (até 3)', dil: '4 amp 4 mg/4 mL + 234 mL SG 5%'},
  {n: 'Adrenalina', q: 6, qu: 'mg', vol: 100, un: 'mcg/kg/min', fx: '0,01–1', dil: '6 amp 1 mg/mL + 94 mL SG 5%'},
  {n: 'Dobutamina', q: 250, qu: 'mg', vol: 250, un: 'mcg/kg/min', fx: '2,5–20', dil: '1 amp 250 mg/20 mL + 230 mL SG 5%'},
  {n: 'Dopamina', q: 250, qu: 'mg', vol: 250, un: 'mcg/kg/min', fx: '5–20', dil: '5 amp 50 mg/10 mL + 200 mL SG 5%'},
  {n: 'Vasopressina', q: 20, qu: 'UI', vol: 100, un: 'UI/min', fx: '0,01–0,04 (fixa 0,03)', dil: '1 amp 20 UI/mL + 99 mL SF'},
  {n: 'Nitroglicerina', q: 50, qu: 'mg', vol: 250, un: 'mcg/min', fx: '5–200', dil: '1 amp 50 mg/10 mL + 240 mL SG 5% (frasco de vidro)'},
  {n: 'Nitroprussiato', q: 50, qu: 'mg', vol: 250, un: 'mcg/kg/min', fx: '0,3–10', dil: '1 amp 50 mg + 248 mL SG 5% (proteger da luz)'},
  {n: 'Amiodarona (manutenção)', q: 900, qu: 'mg', vol: 500, un: 'mg/min', fx: '1 mg/min por 6h → 0,5 mg/min por 18h', dil: '6 amp 150 mg/3 mL + 482 mL SG 5%'},
  {n: 'Midazolam', q: 150, qu: 'mg', vol: 150, un: 'mg/kg/h', fx: '0,02–0,2', dil: '3 amp 50 mg/10 mL + 120 mL SF'},
  {n: 'Fentanil', q: 2.5, qu: 'mg', vol: 100, un: 'mcg/kg/h', fx: '0,7–3 (até 10)', dil: '50 mL (2500 mcg) + 50 mL SF'},
  {n: 'Propofol 1%', q: 1000, qu: 'mg', vol: 100, un: 'mg/kg/h', fx: '0,3–4', dil: 'Puro, 10 mg/mL'},
  {n: 'Cetamina', q: 500, qu: 'mg', vol: 100, un: 'mg/kg/h', fx: '0,1–1 (analgesia/sedação)', dil: '1 frasco 500 mg/10 mL + 90 mL SF'},
  {n: 'Dexmedetomidina', q: 0.2, qu: 'mg', vol: 50, un: 'mcg/kg/h', fx: '0,2–1,4', dil: '1 amp 200 mcg/2 mL + 48 mL SF'},
  {n: 'Insulina regular', q: 100, qu: 'UI', vol: 100, un: 'UI/kg/h', fx: '0,05–0,1 (CAD)', dil: '100 UI + 100 mL SF (desprezar 20 mL no equipo)'},
  {n: 'Rocurônio', q: 500, qu: 'mg', vol: 100, un: 'mcg/kg/min', fx: '8–12', dil: '5 frascos 50 mg/5 mL + 75 mL SF'},
  {n: 'Personalizado', q: 100, qu: 'mg', vol: 100, un: 'mcg/kg/min', fx: '—', dil: 'Informe a quantidade e o volume'}
];
const UNS = ['mcg/kg/min', 'mcg/kg/h', 'mg/kg/h', 'mcg/min', 'mg/min', 'mg/h', 'UI/min', 'UI/h', 'UI/kg/h'];
function fatorInf(un, qu) {
  // retorna {massa por mL na unidade da dose ÷ unidade do preparo, usaPeso, porMin}
  const [mass, ...rest] = un.split('/');
  const usaPeso = rest.includes('kg'), porMin = rest.includes('min');
  const conv = qu === 'UI' ? 1 : (mass === 'mcg' ? 1000 : 1);
  return {conv, usaPeso, porMin, mass};
}
registrar({
  id: 'infusoes', nome: 'Infusões e Drippings', icone: '💧', cor: '#58b878',
  render() {
    return `<h1>Infusões contínuas</h1><div class="card">
      ${sel('fD', 'Medicamento', INF.map((x, i) => [i, x.n]))}
      <p class="mut" id="fDil" style="font-size:13px"></p>
      <div class="lin">${campo('fQ', 'Quantidade no preparo')}${sel('fQu', 'Unidade', ['mg', 'UI'])}${campo('fV', 'Volume total (mL)')}</div>
      <div class="lin">${campo('fP', 'Peso (kg)', `value="${esc(pesoGlobal.get())}"`)}${sel('fUn', 'Unidade da dose', UNS)}</div>
      <div class="lin">${campo('fDose', 'Dose →')}${campo('fMl', '← Vazão (mL/h)')}</div>
      <div class="res" id="fRes"></div></div>
      <p class="aviso">Diluições usuais no Brasil — confira o padrão da sua instituição e a apresentação disponível.</p>`;
  },
  depois() {
    const carrega = () => { const x = INF[+$('#fD').value]; $('#fQ').value = x.q; $('#fQu').value = x.qu; $('#fV').value = x.vol; $('#fUn').value = x.un; $('#fDil').textContent = 'Preparo: ' + x.dil + ' · Faixa: ' + x.fx + ' ' + x.un; calc('dose'); };
    let ultimo = 'dose';
    const calc = origem => {
      ultimo = origem || ultimo;
      const q = v('fQ'), vol = v('fV'), p = v('fP'), un = $('#fUn').value, qu = $('#fQu').value;
      if (isFinite(p)) pesoGlobal.set(p);
      const {conv, usaPeso, porMin, mass} = fatorInf(un, qu);
      if (!(q > 0 && vol > 0)) return;
      if (usaPeso && !(p > 0)) { $('#fRes').innerHTML = 'Informe o peso.'; return; }
      if ((qu === 'UI') !== (mass === 'UI')) { $('#fRes').innerHTML = 'Unidade do preparo incompatível com a unidade da dose.'; return; }
      const conc = q * conv / vol; // unidade-da-dose por mL
      const k = (usaPeso ? p : 1) * (porMin ? 60 : 1); // dose -> unidade/h
      if (ultimo === 'dose') { const d = v('fDose'); $('#fMl').value = isFinite(d) ? +(d * k / conc).toFixed(2) : ''; }
      else { const m = v('fMl'); $('#fDose').value = isFinite(m) ? +(m * conc / k).toFixed(4) : ''; }
      $('#fRes').innerHTML = `Concentração: <b>${fmt(conc, 3)} ${mass}/mL</b><br>${fmt(v('fDose'), 4)} ${un} = <b>${fmt(v('fMl'), 2)} mL/h</b>` +
        `<br><small class="mut">1 mL/h = ${fmt(conc / k, 4)} ${un}</small>`;
    };
    $('#fD').onchange = carrega;
    ['fQ', 'fQu', 'fV', 'fP', 'fUn'].forEach(i => $('#' + i).addEventListener('input', () => calc()));
    $('#fQu').onchange = () => calc(); $('#fUn').onchange = () => calc();
    $('#fDose').oninput = () => calc('dose'); $('#fMl').oninput = () => calc('ml');
    carrega();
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
registrar({
  id: 'gaso', nome: 'Gasometria Fácil', icone: '🩸', cor: '#f6ecec',
  render() {
    return `<h1>Gasometria arterial</h1><div class="card">
      <div class="lin">${campo('gPh', 'pH')}${campo('gCo2', 'pCO2 (mmHg)')}${campo('gHco3', 'HCO3 (mEq/L)')}</div>
      <div class="lin">${campo('gNa', 'Na (mEq/L)')}${campo('gCl', 'Cl (mEq/L)')}${campo('gAlb', 'Albumina (g/dL)')}</div>
      <label class="chk"><input type="checkbox" id="gCron"> Distúrbio respiratório crônico (> 3–5 dias)</label>
      <div class="res" id="gRes">Preencha pH, pCO2 e HCO3.</div></div>
      <p class="aviso">Valores de referência: pH 7,35–7,45 · pCO2 35–45 · HCO3 22–26. Interpretação automática deve ser correlacionada com a clínica.</p>`;
  },
  depois() {
    ligar(['gPh', 'gCo2', 'gHco3', 'gNa', 'gCl', 'gAlb', 'gCron'], () => {
      const r = interpretaGaso({ph: v('gPh'), pco2: v('gCo2'), hco3: v('gHco3'), na: v('gNa'), cl: v('gCl'), alb: v('gAlb'), cron: $('#gCron').checked});
      $('#gRes').innerHTML = r ? r.map(x => `<p style="margin:6px 0">${x}</p>`).join('') : 'Preencha pH, pCO2 e HCO3.';
    });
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
      <div class="ficha"><section><h3>1ª escolha</h3><p>${esc(a.primeira)}</p></section><section><h3>Alternativas</h3><p>${esc(a.alternativa)}</p></section>${a.obs ? `<section><h3>Observações</h3><p>${esc(a.obs)}</p></section>` : ''}</div></div>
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
    const ICOS = {'Respiratório': 'iot', 'Urinário': 'rim', 'Abdominal': 'estomago', 'Pele e partes moles': 'curativo', 'SNC': 'cerebro', 'Sepse': 'pcr', 'IST': 'utero', 'Tropicais': 'parasita', 'Profilaxia': 'atb'};
    const grupos = [...new Set(it.map(a => a.grupo))];
    const cards = sis ? grupos.map((g, k) => cartao('#/m/atb/s/' + encodeURIComponent(g), g, ['#3fb27f', '#22915a', '#4f9a72', '#2f6b4f'][k % 4], ICOS[g] || 'atb', it.filter(a => a.grupo === g).length + ' síndromes'))
      : Object.keys(CORP).map(t => cartao('#/m/atb/p/' + encodeURIComponent(t), t, CORP[t], ICOP[t], pt.filter(a => a.tipo === t).length + ' agentes'));
    return `<h1>Guia antimicrobiano</h1><div class="buscaMod">${ico('buscar')}<input id="qAtb" type="search" placeholder="Buscar patógenos ou síndromes"></div>
      <nav class="abasInt"><a href="#/m/atb" class="${sis ? '' : 'on'}">Patógenos</a><a href="#/m/atb/sistemas" class="${sis ? 'on' : ''}">Sistemas</a></nav>
      <div id="rAtb"></div><div class="cartoes" id="cAtb">${cards.join('')}</div>`;
  },
  depois(sub) {
    if (sub[0] !== undefined && sub[0] !== 'sistemas') return;
    $('#qAtb').oninput = e => {
      const q = norm(e.target.value), A = DB.antimicrobianos;
      $('#cAtb').hidden = !!q;
      if (!q) return ($('#rAtb').innerHTML = '');
      const l1 = (A.patogenos || []).map((a, i) => [a, i]).filter(([a]) => norm(a.nome + ' ' + a.grupo + ' ' + a.tipo + ' ' + a.primeira).includes(q)).map(([a, i]) => `<li><a href="#/m/atb/pp/${i}">${esc(a.nome)}<br><small>${esc(a.tipo)} · ${esc(a.grupo)}</small></a></li>`);
      const l2 = (A.itens || []).map((a, i) => [a, i]).filter(([a]) => norm(a.sindrome + ' ' + a.grupo + ' ' + a.primeira).includes(q)).map(([a, i]) => `<li><a href="#/m/atb/${i}">${esc(a.sindrome)}<br><small>${esc(a.grupo)}</small></a></li>`);
      $('#rAtb').innerHTML = (l1.length ? `<h2>Patógenos</h2><ul class="lista card">${l1.join('')}</ul>` : '') + (l2.length ? `<h2>Síndromes</h2><ul class="lista card">${l2.join('')}</ul>` : '') || '<p class="mut">Nada encontrado.</p>';
    };
  }
});

/* ===================== 12. Procedimentos ===================== */
registrar({
  id: 'proced', nome: 'Procedimentos', icone: '🩺', cor: '#e8b818',
  render(sub) {
    const it = DB.procedimentos.itens || [];
    if (sub[0] !== undefined) {
      const p = it[+sub[0]]; if (!p) return '<p>Não encontrado.</p>';
      return `<div class="card">${botaoFav('#/m/proced/' + sub[0], p.titulo)}<h1>${esc(p.titulo)}</h1><h3>Indicações</h3><p>${esc(p.indicacao)}</p><h3>Material</h3><p>${esc(p.material)}</p>
        <h3>Passo a passo</h3>${p.passos.map((s, i) => `<label class="chk"><input type="checkbox"> ${i + 1}. ${esc(s)}</label>`).join('')}<h3>Complicações</h3><p>${esc(p.complicacoes)}</p></div><p class="aviso">${esc(DB.procedimentos.fonte)}</p>`;
    }
    return `<h1>Procedimentos</h1><ul class="lista card">${it.map((p, i) => `<li><a href="#/m/proced/${i}">${esc(p.titulo)}</a></li>`).join('')}</ul>`;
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
registrar({
  id: 'interacoes', nome: 'Interações', icone: '🧪', cor: '#1d6f9a',
  render(sub) {
    const nomes = [...new Set((DB.interacoes.itens || []).flatMap(i => [i.a, i.b]))].sort((a, b) => a.localeCompare(b, 'pt'));
    return `<h1>Interações medicamentosas</h1><div class="card"><label for="iAdd">Adicionar medicamento</label>
      <input id="iAdd" list="iNomes" placeholder="Digite e escolha"><datalist id="iNomes">${nomes.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div id="iSel" style="margin-top:10px"></div></div><div id="iRes"></div><p class="aviso">${esc(DB.interacoes.fonte)}</p>`;
  },
  depois(sub) {
    const nomes = new Set((DB.interacoes.itens || []).flatMap(i => [i.a, i.b]));
    let escolhidos = [];
    if (sub[0]) { const base = norm(sub[0].split(/[ (]/)[0]); const achado = [...nomes].find(n => norm(n).startsWith(base)); if (achado) escolhidos.push(achado); }
    const desenha = () => {
      $('#iSel').innerHTML = escolhidos.map((n, i) => `<span class="tag" style="font-size:14px">${esc(n)} <a href="#" data-rm="${i}">✕</a></span>`).join('') || '<span class="mut">Nenhum selecionado.</span>';
      const ordem = {grave: 0, moderada: 1, leve: 2};
      let res;
      if (escolhidos.length === 1) res = DB.interacoes.itens.filter(i => i.a === escolhidos[0] || i.b === escolhidos[0]);
      else res = DB.interacoes.itens.filter(i => escolhidos.includes(i.a) && escolhidos.includes(i.b));
      res.sort((a, b) => ordem[a.grav] - ordem[b.grav]);
      $('#iRes').innerHTML = !escolhidos.length ? '' : res.length ? res.map(i => `<div class="card"><span class="tag grav-${i.grav}">${i.grav}</span> <b>${esc(i.a)} + ${esc(i.b)}</b><p>${esc(i.efeito)}</p><p class="mut">Conduta: ${esc(i.conduta)}</p></div>`).join('')
        : `<div class="card mut">Nenhuma interação ${escolhidos.length > 1 ? 'entre os selecionados ' : ''}na base. Isso não garante ausência de interação — consulte a bula.</div>`;
    };
    $('#iAdd').onchange = e => { const x = [...nomes].find(n => norm(n) === norm(e.target.value)); if (x && !escolhidos.includes(x)) escolhidos.push(x); e.target.value = ''; desenha(); };
    $('#iSel').onclick = e => { const r = e.target.dataset.rm; if (r !== undefined) { e.preventDefault(); escolhidos.splice(+r, 1); desenha(); } };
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
registrar({
  id: 'calc', nome: 'Calculadoras', icone: '🧮', cor: '#23495c',
  get subitens() { return Object.entries(CALC).map(([k, x]) => ({t: x.t, rota: '#/m/calc/' + k})); },
  render(sub) {
    const x = CALC[sub[0]];
    if (!x) {
      const g = {}; Object.entries(CALC).forEach(([k, c]) => (g[c.cat || 'Geral'] = g[c.cat || 'Geral'] || []).push([k, c]));
      return `<h1>Calculadoras e escores</h1><p class="mut" style="font-size:13px">${Object.keys(CALC).length} ferramentas</p><input id="clQ" type="search" placeholder="Filtrar (ex.: HEART, sepse, Apgar)">
        <div id="clL">${Object.entries(g).map(([cat, l]) => `<h2>${esc(cat)}</h2><ul class="lista card">${l.map(([k, c]) => `<li data-t="${esc(norm(c.t + ' ' + cat))}"><a href="#/m/calc/${k}">${esc(c.t)}</a></li>`).join('')}</ul>`).join('')}</div>`;
    }
    const corpo = x.s ? x.s.map(([rot, ops], i) => sel('s' + i, esc(rot), ops.map(([p, t]) => [p, `${t} (${p > 0 ? '+' : ''}${p})`]))).join('')
      : x.e ? x.e.itens.map((it, i) => { const [t, p] = Array.isArray(it) ? it : [it, 1]; return `<label class="chk"><input type="checkbox" data-p="${p}"> ${esc(t)} <span class="mut">(${p > 0 ? '+' : ''}${String(p).replace('.', ',')})</span></label>`; }).join('') : x.h;
    return `<div class="card">${botaoFav('#/m/calc/' + sub[0], x.t)}<h1>${esc(x.t)}</h1>${corpo}<div class="res" id="r">Preencha os campos.</div></div>`;
  },
  depois(sub) {
    const x = CALC[sub[0]];
    if (!x) { $('#clQ').oninput = e => { const q = norm(e.target.value); $$('#clL li').forEach(l => l.hidden = q && !l.dataset.t.includes(q)); $$('#clL ul').forEach(u => { u.hidden = !$$('li', u).some(l => !l.hidden); u.previousElementSibling.hidden = u.hidden; }); }; return; }
    if (x.s) { const f = () => { const s = x.s.reduce((t, _, i) => t + +$('#s' + i).value, 0); $('#r').innerHTML = `Pontuação: <b>${s}</b><br>${x.f(s)}`; }; x.s.forEach((_, i) => $('#s' + i).onchange = f); f(); }
    else if (x.e) { const f = () => { const s = $$('[data-p]').filter(c => c.checked).reduce((t, c) => t + +c.dataset.p, 0); $('#r').innerHTML = `Pontuação: <b>${fmt(s, 1)}</b><br>${x.e.faixas(s)}`; }; $$('[data-p]').forEach(c => c.onchange = f); f(); }
    else ligar(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'g1', 'g2', 'g3', 'g4'], () => { $('#r').innerHTML = x.c() || 'Preencha os campos.'; });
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
