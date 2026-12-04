/* JAMUMEDICINA – núcleo: dados, atualização, navegação, busca, favoritos, ajustes */
'use strict';
const APP_VERSAO = '2.20.0';
const DATASETS = ['medicamentos','interacoes','antimicrobianos','protocolos','procedimentos','flashcards','noticias','crescimento','anvisa_registros','anvisa_precos','cardiologia','diagnapp','prescricoes','exames','cid10','vacinas','checklists','diretrizes','doses_ped','scores'];
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : NaN; };
const fmt = (n, d = 1) => isFinite(n) ? n.toLocaleString('pt-BR', {maximumFractionDigits: d, minimumFractionDigits: 0}) : '—';
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), ms); }

/* ---------- IndexedDB (armazenamento das bases atualizadas) ---------- */
const idb = {
  db: null,
  abrir() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((ok, erro) => {
      const r = indexedDB.open('jamumedicina', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('dados');
      r.onsuccess = () => ok(this.db = r.result);
      r.onerror = () => erro(r.error);
    });
  },
  async get(k) { const db = await this.abrir(); return new Promise((ok, e) => { const q = db.transaction('dados').objectStore('dados').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => e(q.error); }); },
  async set(k, v) { const db = await this.abrir(); return new Promise((ok, e) => { const t = db.transaction('dados', 'readwrite'); t.objectStore('dados').put(v, k); t.oncomplete = ok; t.onerror = () => e(t.error); }); },
  async limpar() { const db = await this.abrir(); return new Promise((ok, e) => { const t = db.transaction('dados', 'readwrite'); t.objectStore('dados').clear(); t.oncomplete = ok; t.onerror = () => e(t.error); }); }
};

/* ---------- Configurações ---------- */
const cfg = {
  get(k, d) { try { const v = localStorage.getItem('jm_' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { localStorage.setItem('jm_' + k, JSON.stringify(v)); }
};
const URL_PADRAO = location.hostname === 'appassets.androidplatform.net' ? 'https://jamu970123-star.github.io/jamumedicina/data/' : 'data/';
const urlDados = () => { let u = cfg.get('urlDados', '') || URL_PADRAO; return u.endsWith('/') ? u : u + '/'; };

/* ---------- Carregamento das bases ---------- */
const DB = {};
async function carregarBases() {
  // Usa a cópia baixada (IndexedDB) só se for tão nova quanto a que veio com o app e não estiver vazia
  let manLocal = {};
  try { const r = await fetch('data/manifest.json'); if (r.ok) manLocal = (await r.json()).arquivos || {}; } catch {}
  const vazio = d => !d || ((d.itens || []).length === 0 && !d.dados && !d.sociedades);
  const hashes = cfg.get('hashes', {});
  await Promise.all(DATASETS.map(async nome => {
    let d = null;
    try { d = await idb.get(nome); } catch {}
    const emb = manLocal[nome];
    if (vazio(d) || (emb && String(emb.versao || '') > String(d.versao || ''))) {
      try { const r = await fetch('data/' + nome + '.json'); if (r.ok) { const e = await r.json(); if (!vazio(e) || vazio(d)) { d = e; if (emb) hashes[nome] = emb.sha1; try { await idb.set(nome, e); } catch {} } } } catch {}
    }
    DB[nome] = d || {versao: '0', itens: []};
  }));
  cfg.set('hashes', hashes);
}

/* ---------- Botão ATUALIZAR ---------- */
let atualizando = false;
async function atualizarDados(cb, silencioso = false) {
  if (atualizando) return;
  atualizando = true;
  const base = urlDados();
  const log = m => cb && cb(m);
  try {
    if (!navigator.onLine) throw new Error('Sem conexão com a internet.');
    log('Consultando ' + base + 'manifest.json…');
    const r = await fetch(base + 'manifest.json?t=' + Date.now(), {cache: 'no-store'});
    if (!r.ok) throw new Error('Servidor de dados respondeu ' + r.status);
    const man = await r.json();
    const locais = cfg.get('hashes', {});
    let baixados = 0;
    const lista = Object.entries(man.arquivos || {}).filter(([n]) => DATASETS.includes(n));
    for (const [nome, info] of lista) {
      const atual = locais[nome];
      if (atual && atual === info.sha1) continue;
      log('Baixando ' + nome + ' (' + Math.round((info.tamanho || 0) / 1024) + ' KB)…');
      const rr = await fetch(base + info.arquivo + '?v=' + info.sha1, {cache: 'no-store'});
      if (!rr.ok) { log('Falha em ' + nome); continue; }
      const json = await rr.json();
      DB[nome] = json;
      await idb.set(nome, json);
      locais[nome] = info.sha1;
      baixados++;
    }
    cfg.set('hashes', locais);
    cfg.set('ultimaAtualizacao', new Date().toISOString());
    cfg.set('manifestData', man.gerado_em || '');
    log(baixados ? baixados + ' base(s) atualizada(s).' : 'Tudo já estava atualizado.');
    if (!silencioso || baixados) toast(baixados ? baixados + ' base(s) atualizada(s)' : 'Dados já atualizados');
    return baixados;
  } catch (e) {
    log('Erro: ' + e.message);
    if (!silencioso) toast('Não foi possível atualizar: ' + e.message, 4000);
  } finally { atualizando = false; }
}
function textoUltimaAtualizacao() {
  const u = cfg.get('ultimaAtualizacao', null);
  if (!u) return 'Base incluída no app (v' + (DB.medicamentos?.versao || '-') + ')';
  return 'Atualizado em ' + new Date(u).toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'});
}

/* ---------- Confirmação sem diálogos do navegador (toque duplo) ---------- */
function confirmarToque(btn, fn) {
  btn.addEventListener('click', () => {
    if (btn.dataset.armado) { delete btn.dataset.armado; btn.textContent = btn.dataset.txt; fn(); return; }
    btn.dataset.txt = btn.textContent; btn.dataset.armado = 1; btn.textContent = 'Toque de novo para confirmar';
    setTimeout(() => { if (btn.dataset.armado) { delete btn.dataset.armado; btn.textContent = btn.dataset.txt; } }, 3000);
  });
}

/* ---------- Favoritos ---------- */
const fav = {
  lista() { return cfg.get('favoritos', []); },
  tem(rota) { return this.lista().some(f => f.rota === rota); },
  alternar(rota, titulo) {
    let l = this.lista();
    if (l.some(f => f.rota === rota)) l = l.filter(f => f.rota !== rota); else l.unshift({rota, titulo});
    cfg.set('favoritos', l); return this.tem(rota);
  }
};
function botaoFav(rota, titulo) {
  return `<button class="estrela" data-fav="${esc(rota)}" data-titulo="${esc(titulo)}" aria-label="Favoritar">${ico('favoritos')}</button>`.replace('class="estrela"', `class="estrela${fav.tem(rota) ? ' on' : ''}"`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fav]');
  if (b) { b.classList.toggle('on', fav.alternar(b.dataset.fav, b.dataset.titulo)); }
});

/* ---------- Módulos (preenchidos em modulos.js) ---------- */
const MODULOS = [];
function registrar(m) { MODULOS.push(m); }

/* ---------- Telas principais ---------- */
function telaInicio() {
  return `
  <div class="grade">
    ${MODULOS.map(m => `<a class="tile" href="#/m/${m.id}"><i style="${Array.isArray(m.cor) ? `--b:${m.cor[0]};--c:${m.cor[1]}` : `--c:${m.cor}`}">${ico(m.id) || m.icone}</i>${esc(m.nome)}</a>`).join('')}
  </div>
  <p class="aviso">Ferramenta de apoio para profissionais de saúde. Confira sempre doses e condutas na bula oficial e nos protocolos da sua instituição.</p>`;
}
function posInicio() {}

function indiceBusca() {
  const r = [];
  MODULOS.forEach(m => r.push({t: m.nome, s: 'Ferramenta', rota: '#/m/' + m.id}));
  (DB.medicamentos.itens || []).forEach((x, i) => r.push({t: x.nome, s: 'Bula · ' + x.classe, rota: '#/m/bulas/' + i, extra: x.classe}));
  (DB.protocolos.itens || []).forEach((x, i) => r.push(x.esp ? {t: x.titulo, s: 'Doença · ' + x.esp, rota: '#/m/doencas/d/' + i, extra: x.cid} : {t: x.titulo, s: x.bloco + ' · ' + x.sistema, rota: '#/m/especialidades/' + i}));
  (DB.antimicrobianos.itens || []).forEach((x, i) => r.push({t: x.sindrome, s: 'Antimicrobiano · ' + x.grupo, rota: '#/m/atb/' + i}));
  (DB.antimicrobianos.patogenos || []).forEach((x, i) => r.push({t: x.nome, s: 'Patógeno · ' + x.tipo, rota: '#/m/atb/pp/' + i}));
  (DB.procedimentos.itens || []).forEach((x, i) => r.push({t: x.titulo, s: 'Procedimento', rota: '#/m/proced/' + i}));
  (DB.prescricoes?.itens || []).forEach((x, i) => r.push({t: x.titulo, s: 'Prescrição · ' + x.grupo, rota: '#/m/prescricoes/' + i, extra: (x.cid || '') + ' prescricao receita'}));
  (DB.scores?.itens || []).forEach(x => r.push({t: x.t, s: 'Score · ' + x.esp, rota: '#/m/scores/' + x.id, extra: x.sub + ' escore score'}));
  (DB.exames?.itens || []).forEach((x, i) => r.push({t: x.n, s: 'Exame · ' + x.s, rota: '#/m/exames/' + i, extra: (x.sin || '') + ' exame'}));
  (DB.cardiologia.itens || []).forEach((x, i) => r.push({t: x.titulo, s: 'Diretriz · ' + x.soc + ' · ' + x.data.slice(0, 4), rota: '#/m/cardio/' + i}));
  MODULOS.forEach(m => (m.subitens || []).forEach(s => r.push({t: s.t, s: m.nome, rota: s.rota})));
  return r;
}
function buscar(q) {
  const n = norm(q).trim();
  if (n.length < 2) return [];
  const termos = n.split(/\s+/);
  const res = indiceBusca().filter(x => { const h = norm(x.t + ' ' + (x.extra || '')); return termos.every(t => h.includes(t)); });
  const reg = DB.anvisa_registros.itens || [];
  let c = 0;
  for (let i = 0; i < reg.length && c < 30; i++) {
    const h = norm(reg[i][0] + ' ' + reg[i][1]);
    if (termos.every(t => h.includes(t))) { res.push({t: reg[i][0], s: 'Registro ANVISA · ' + reg[i][1], rota: '#/m/bulas/r' + i}); c++; }
  }
  return res.slice(0, 80);
}
function telaBuscar(q = '') {
  return `<h1>Buscar</h1><input id="qBusca" type="search" placeholder="Medicamento, protocolo, calculadora…" value="${esc(q)}" autofocus>
  <ul class="lista card" id="resBusca"></ul>`;
}
function posBuscar() {
  const i = $('#qBusca'), ul = $('#resBusca');
  const f = () => {
    const r = buscar(i.value);
    ul.innerHTML = r.length ? r.map(x => `<li><a href="${x.rota}">${esc(x.t)}<br><small>${esc(x.s)}</small></a></li>`).join('')
      : `<li class="it mut">${i.value.length < 2 ? 'Digite ao menos 2 letras.' : 'Nada encontrado.'}</li>`;
  };
  i.oninput = f; f(); i.focus();
}
function telaFavoritos() {
  const l = fav.lista();
  return `<h1>Meus itens</h1>` + (l.length ? `<ul class="lista card">${l.map(f => `<li><a href="${esc(f.rota)}">${esc(f.titulo)}</a></li>`).join('')}</ul>`
    : `<div class="card mut">Nenhum favorito ainda. Toque na estrela em qualquer bula, protocolo ou ferramenta para salvá-lo aqui.</div>`);
}
function telaAjustes() {
  const vers = DATASETS.map(n => `<tr><td>${esc(n)}</td><td>${esc(DB[n]?.versao || '—')}</td><td>${(DB[n]?.itens?.length ?? Object.keys(DB[n]?.dados || {}).length)}</td></tr>`).join('');
  return `<h1>Ajustes</h1>
  <div class="card">
    <h2 style="margin-top:0">Atualização de dados</h2>
    <p class="mut" id="txtAtual2">${esc(textoUltimaAtualizacao())}</p>
    <button class="bt" id="btAtualizar">${ico('atualizar')} Atualizar dados agora</button>
    <pre id="logAtual" class="mut" style="white-space:pre-wrap;font-size:13px"></pre>
    <label for="urlDados">Servidor de dados (pasta que contém manifest.json)</label>
    <input id="urlDados" placeholder="data/" value="${esc(cfg.get('urlDados', ''))}">
    <p class="mut" style="font-size:13px">Deixe em branco para usar a pasta <code>data/</code> do próprio site. O script <code>scripts/atualizar_dados.py</code> baixa os dados oficiais (ANVISA, Ministério da Saúde) e publica nessa pasta.</p>
    <label class="chk"><input type="checkbox" id="autoAtual" ${cfg.get('autoAtual', true) ? 'checked' : ''}> Verificar atualizações automaticamente ao abrir (1x por dia, com internet)</label>
  </div>
  <div class="card"><h2 style="margin-top:0">Fontes conectadas</h2>
    <ul style="padding-left:20px;margin:0">
      <li><b>ANVISA – Dados Abertos</b>: medicamentos com registro ativo</li>
      <li><b>ANVISA / CMED</b>: preços máximos de medicamentos (PF e PMC)</li>
      <li><b>ANVISA – Bulário Eletrônico</b>: bula oficial (link direto)</li>
      <li><b>Ministério da Saúde</b>: notícias oficiais (gov.br)</li>
      <li><b>OMS</b>: curvas de crescimento</li>
      <li><b>Cardiologia</b> (via PubMed): ${esc((DB.cardiologia.sociedades || []).map(s => s.sigla).join(', ') || 'SBC, AHA/ACC, ESC…')}</li>
    </ul>
    <p class="mut" style="font-size:13px">As fontes são consultadas automaticamente pelo atualizador do servidor; o aplicativo baixa as novidades pelo botão Atualizar ou sozinho, 1x por dia.</p></div>
  <div class="card"><h2 style="margin-top:0">Bases instaladas</h2><table><tr><th>Base</th><th>Versão</th><th>Itens</th></tr>${vers}</table>
    <button class="bt sec" id="btLimpar" style="margin-top:12px">Restaurar dados originais</button></div>
  <div class="card"><h2 style="margin-top:0">Aparência</h2>
    <div class="segm" id="segTema">${Object.entries(TEMAS).map(([k, t]) => `<button data-tema="${k}" class="${temaAtual() === k ? 'on' : ''}">${ico(k)}${t}</button>`).join('')}</div>
    <p class="mut" style="font-size:13px;margin-bottom:0">Automático segue o tema claro/escuro do sistema do celular.</p></div>
  <div class="card"><h2 style="margin-top:0">Sobre</h2>
    <p>JAMUMEDICINA v${APP_VERSAO}. Fontes: ANVISA (Dados Abertos e Bulário Eletrônico), Ministério da Saúde, OMS (curvas de crescimento) e diretrizes clínicas citadas em cada seção.</p>
    <p class="aviso">Conteúdo de apoio à decisão para profissionais de saúde. Não substitui o julgamento clínico, a bula oficial nem os protocolos institucionais.</p></div>`;
}
function posAjustes() {
  $('#btAtualizar').onclick = async ev => {
    const pre = $('#logAtual'); pre.textContent = ''; ev.target.disabled = true;
    await atualizarDados(m => pre.textContent += m + '\n');
    ev.target.disabled = false; $('#txtAtual2').textContent = textoUltimaAtualizacao();
  };
  $('#urlDados').onchange = e => { cfg.set('urlDados', e.target.value.trim()); toast('Servidor salvo'); };
  $('#autoAtual').onchange = e => cfg.set('autoAtual', e.target.checked);
  $$('#segTema button').forEach(b => b.onclick = () => { cfg.set('tema', b.dataset.tema); aplicarTema(); $$('#segTema button').forEach(x => x.classList.toggle('on', x === b)); });
  confirmarToque($('#btLimpar'), async () => {
    await idb.limpar(); cfg.set('hashes', {}); cfg.set('ultimaAtualizacao', null);
    await carregarBases(); rotear(); toast('Dados originais restaurados');
  });
}

/* ---------- Roteamento ---------- */
let limparTela = null;
function rotear() {
  if (limparTela) { try { limparTela(); } catch {} limparTela = null; }
  const h = location.hash.replace(/^#\/?/, '');
  const partes = h.split('/');
  const app = $('#app'); app.classList.remove('mod');
  let aba = 'inicio';
  if (!h) { app.innerHTML = telaInicio(); posInicio(); }
  else if (partes[0] === 'buscar') { aba = 'buscar'; app.innerHTML = telaBuscar(decodeURIComponent(partes[1] || '')); posBuscar(); }
  else if (partes[0] === 'favoritos') { aba = 'favoritos'; app.innerHTML = telaFavoritos(); }
  else if (partes[0] === 'ajustes') { aba = 'ajustes'; app.innerHTML = telaAjustes(); posAjustes(); }
  else if (partes[0] === 'm') {
    const m = MODULOS.find(x => x.id === partes[1]);
    if (!m) { location.hash = '#/'; return; }
    const sub = partes.slice(2).map(decodeURIComponent);
    if (m.id === 'doencas') aba = 'doencas';
    const cm = (typeof CORES !== 'undefined' && CORES[m.id]) ? CORES[m.id][1] : '';
    app.classList.toggle('mod', !!cm);
    if (cm) { const n = parseInt(cm.slice(1), 16), cl = v => Math.round(v + (255 - v) * 0.38); app.style.setProperty('--mod', cm); app.style.setProperty('--mod-d', `rgb(${cl(n >> 16)},${cl((n >> 8) & 255)},${cl(n & 255)})`); }
    app.innerHTML = `<a class="voltar" href="${sub.length ? '#/m/' + m.id : '#/'}">‹ Voltar</a>` + m.render(sub);
    if (m.depois) limparTela = m.depois(sub) || null;
  }
  $$('.abas a').forEach(a => a.classList.toggle('ativa', a.dataset.aba === aba));
  window.scrollTo(0, 0);
}

/* ---------- Tema ---------- */
const TEMAS = {auto: 'Automático', claro: 'Claro', escuro: 'Escuro'};
const mqEscuro = window.matchMedia('(prefers-color-scheme: dark)');
const temaAtual = () => TEMAS[cfg.get('tema')] ? cfg.get('tema') : 'auto';
function aplicarTema() {
  const t = temaAtual(), claro = t === 'claro' || (t === 'auto' && !mqEscuro.matches);
  document.body.classList.toggle('claro', claro);
  $('#btTema').innerHTML = ico(t); $('#btTema').title = 'Tema: ' + TEMAS[t];
  $('meta[name=theme-color]').content = document.documentElement.style.background = claro ? '#f6f7f9' : '#0e1116';
}
if (mqEscuro.addEventListener) mqEscuro.addEventListener('change', () => { if (temaAtual() === 'auto') aplicarTema(); });

/* ---------- Markdown simples (protocolos) ---------- */
function md(txt) {
  const linhas = String(txt).split('\n'); let html = '', lista = null;
  const fecha = () => { if (lista) { html += `</${lista}>`; lista = null; } };
  for (const l of linhas) {
    let m;
    if (/^## /.test(l)) { fecha(); html += `<h3>${esc(l.slice(3))}</h3>`; }
    else if ((m = l.match(/^- (.*)/))) { if (lista !== 'ul') { fecha(); html += '<ul>'; lista = 'ul'; } html += `<li>${esc(m[1])}</li>`; }
    else if ((m = l.match(/^\d+\. (.*)/))) { if (lista !== 'ol') { fecha(); html += '<ol>'; lista = 'ol'; } html += `<li>${esc(m[1])}</li>`; }
    else if (l.trim()) { fecha(); html += `<p>${esc(l)}</p>`; }
  }
  fecha(); return `<div class="md">${html}</div>`;
}

/* ---------- Início ---------- */
async function iniciar() {
  const ab = $('#abertura'); if (ab) setTimeout(() => { ab.classList.add('fim'); setTimeout(() => ab.remove(), 500); }, 2900);
  aplicarTema();
  $$('.abas span[data-i]').forEach(s => s.innerHTML = ico(s.dataset.i));
  MODULOS.forEach(m => { if (CORES[m.id]) m.cor = CORES[m.id]; });
  $('#btTema').onclick = () => { const o = Object.keys(TEMAS), t = o[(o.indexOf(temaAtual()) + 1) % 3]; cfg.set('tema', t); aplicarTema(); toast('Tema: ' + TEMAS[t]); if (location.hash === '#/ajustes') rotear(); };
  $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') location.hash = '#/buscar/' + encodeURIComponent(e.target.value); });
  $('#q').addEventListener('focus', () => { if (!location.hash.startsWith('#/buscar')) location.hash = '#/buscar'; setTimeout(() => $('#qBusca')?.focus(), 50); });
  const ORDEM = ['especialidades','diagnapp','bulas','doses','hidro','infusoes','crescimento','gaso','atb','proced','noticias','interacoes','calc','scores','prescricoes','exames','cid','cardio','precos','vacinas','checklists','notas'];
  const iFc = MODULOS.findIndex(m => m.id === 'flashcards'); if (iFc >= 0) MODULOS.splice(iFc, 1);
  MODULOS.sort((a, b) => (ORDEM.indexOf(a.id) + 1 || 99) - (ORDEM.indexOf(b.id) + 1 || 99));
  await carregarBases();
  window.addEventListener('hashchange', rotear);
  rotear();
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !/androidplatform/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
  // verificação automática diária
  const ult = cfg.get('ultimaVerificacao', 0);
  if (cfg.get('autoAtual', true) && navigator.onLine && Date.now() - ult > 864e5) {
    cfg.set('ultimaVerificacao', Date.now());
    const n = await atualizarDados(null, true);
    if (n) rotear();
  }
}
document.addEventListener('DOMContentLoaded', iniciar);
