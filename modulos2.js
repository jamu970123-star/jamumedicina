/* JAMUMEDICINA – módulos adicionais: Diagnóstico diferencial, Prescrições, Exames, CID-10, Vacinas, Checklists, Anotações e escores extras */
'use strict';

const copiarTexto = (t, msg = 'Copiado') => { try { navigator.clipboard.writeText(t).then(() => toast('📋 ' + msg), () => toast('Não foi possível copiar')); } catch { toast('Não foi possível copiar'); } };

/* ===================== Diagnóstico diferencial: assistente em etapas (sem IA: base de regras ponderada) ===================== */
const DG_PASSOS = ['idade', 'sexo', 'raca', 'regiao', 'fatores', 'sintomas', 'resultado'];
const DG_RACAS = [['BR', 'Branco'], ['NG', 'Negro'], ['PD', 'Pardo'], ['AM', 'Amarelo'], ['IN', 'Indígena']];
const DG_REG = {nac: [['N', 'Norte'], ['CO', 'Centro-oeste'], ['NE', 'Nordeste'], ['S', 'Sul'], ['SE', 'Sudeste']],
  int: [['AFR', 'África subsaariana'], ['ASI', 'Sul e Sudeste Asiático'], ['LAT', 'América Latina e Caribe'], ['MED', 'Oriente Médio e Norte da África'], ['EUR', 'Europa e América do Norte']]};
const dgNovo = () => ({p: 0, n: 30, u: 'anos', neo: false, sexo: '', raca: '', modo: 'nac', reg: '', f: [], s: []});
let DG = (() => { try { return Object.assign(dgNovo(), JSON.parse(sessionStorage.getItem('dgEstado')) || {}); } catch { return dgNovo(); } })();
const dgSalvar = () => { try { sessionStorage.setItem('dgEstado', JSON.stringify(DG)); } catch {} };
const dgAnos = () => DG.neo ? 0.04 : DG.u === 'meses' ? DG.n / 12 : DG.n;
const dgIdadeTxt = () => DG.neo ? 'menos de 30 dias' : `${DG.n} ${DG.u === 'meses' ? (DG.n === 1 ? 'mês' : 'meses') : (DG.n === 1 ? 'ano' : 'anos')}`;
const dgOculto = (grupo) => DG.sexo === 'M' && /Ginecol/.test(grupo);

function dgCalcular() {
  const D = DB.diagnapp || {}, sel = DG.s, fs = new Set(DG.f), a = dgAnos();
  if (!sel.length) return [];
  return (D.condicoes || []).map(c => {
    if (c.sexo === 'F' && DG.sexo === 'M' && /^(N7|N8|N9[1-5]|O|C5[0-8]|D25|E28)/.test(c.cid)) return null;
    if (c.sexo === 'M' && DG.sexo === 'F' && /^(N4[0-6]|N5|C6[0-3])/.test(c.cid)) return null;
    const tot = Object.values(c.s).reduce((x, y) => x + y, 0);
    const ok = sel.filter(k => c.s[k]);
    if (!ok.length) return null;
    const hit = ok.reduce((x, k) => x + c.s[k], 0);
    const cob = hit / tot, prec = ok.length / sel.length;
    let m = 1;
    const [lo, hi] = c.idade || [0, 120];
    if (a < lo) m *= lo - a > 5 || lo < 1 ? 0.08 : 0.35; else if (a > hi) m *= a - hi > 15 ? 0.08 : 0.35;
    if (c.sexo && DG.sexo && c.sexo !== DG.sexo) m *= 0.75; else if (c.sexo && DG.sexo) m *= 1.15;
    const fz = DG.f.filter(k => c.f?.[k]);
    fz.forEach(k => m *= 1 + 0.22 * c.f[k]);
    if (DG.reg && c.r) m *= c.r[DG.reg] ?? c.r['*'] ?? 1;
    if (DG.raca && c.raca?.[DG.raca]) m *= c.raca[DG.raca];
    const base = cob * 0.55 + prec * 0.45;
    const sc = base * Math.pow(Math.min(m, 5), 0.55);
    const falta = Object.entries(c.s).filter(([k]) => !sel.includes(k)).sort((x, y) => y[1] - x[1]).map(([k]) => k);
    return {c, sc, ok, fz, falta};
  }).filter(Boolean).sort((x, y) => y.sc - x.sc).slice(0, 20);
}

function dgTela() {
  const D = DB.diagnapp || {}, S = D.sintomas || {}, F = D.fatores || {}, p = DG.p, passo = DG_PASSOS[p];
  const prog = `<div class="dg-prog"><div style="width:${Math.round(((p + 1) / DG_PASSOS.length) * 100)}%"></div></div>`;
  let corpo = '';
  if (passo === 'idade') {
    const nums = Array.from({length: 120}, (_, i) => 120 - i);
    corpo = `<h2 class="dg-tit">Selecione a idade</h2>
      <div class="dg-roda${DG.neo ? ' off' : ''}">
        <div class="dg-faixa"></div>
        <div class="dg-col"><button class="dg-seta" data-col="n" data-d="1" aria-label="Aumentar">${ico('chevcima') || '︿'}</button>
          <div class="dg-lista" id="dgN">${nums.map(v => `<div class="dg-it${v === DG.n ? ' on' : ''}" data-v="${v}">${v}</div>`).join('')}</div>
          <button class="dg-seta" data-col="n" data-d="-1" aria-label="Diminuir">${ico('chevbaixo') || '﹀'}</button></div>
        <div class="dg-col"><button class="dg-seta" data-col="u" data-d="1" aria-label="Meses">${ico('chevcima') || '︿'}</button>
          <div class="dg-lista" id="dgU">${['meses', 'anos'].map(v => `<div class="dg-it${v === DG.u ? ' on' : ''}" data-v="${v}">${v}</div>`).join('')}</div>
          <button class="dg-seta" data-col="u" data-d="-1" aria-label="Anos">${ico('chevbaixo') || '﹀'}</button></div>
      </div>
      <label class="chk dg-neo"><input type="checkbox" id="dgNeo"${DG.neo ? ' checked' : ''}> Menos de 30 dias de vida</label>`;
  } else if (passo === 'sexo') {
    corpo = `<h2 class="dg-tit">Selecione o sexo</h2><div class="dg-seg" id="dgSexo">${[['M', 'Masculino'], ['F', 'Feminino']].map(([k, t]) => `<button data-v="${k}" class="${DG.sexo === k ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  } else if (passo === 'raca') {
    corpo = `<h2 class="dg-tit">Selecione a raça ou etnia</h2><div class="dg-radios" id="dgRaca">${DG_RACAS.map(([k, t]) => `<button data-v="${k}" class="${DG.raca === k ? 'on' : ''}"><i></i><span>${t}</span></button>`).join('')}</div>`;
  } else if (passo === 'regiao') {
    corpo = `<h2 class="dg-tit">Região ou viagem recente</h2><div class="dg-seg" id="dgModo">${[['nac', 'Nacional'], ['int', 'Internacional']].map(([k, t]) => `<button data-v="${k}" class="${DG.modo === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="dg-radios" id="dgReg">${DG_REG[DG.modo].map(([k, t]) => `<button data-v="${k}" class="${DG.reg === k ? 'on' : ''}"><i></i><span>${t}</span></button>`).join('')}</div>`;
  } else if (passo === 'fatores' || passo === 'sintomas') {
    const ehS = passo === 'sintomas', lst = ehS ? DG.s : DG.f, M = ehS ? S : F;
    corpo = `<h2 class="dg-tit">${ehS ? 'Sintomas e sinais' : 'Fatores de risco'}</h2>
      ${lst.length ? `<ul class="dg-sel">${lst.map(k => `<li><span>${esc(M[k] || k)}</span><button data-x="${esc(k)}" aria-label="Remover">✕</button></li>`).join('')}</ul>`
        : `<div class="dg-vazio"><div class="dg-circ"><b>+</b></div><p>${ehS ? 'Nenhum sintoma adicionado' : 'Sem fatores de risco'}</p></div>`}
      <div class="dg-centro"><button class="dg-add" id="dgAdd">${ehS ? 'Adicionar sintomas' : 'Adicionar fatores'} <b>+</b></button></div>`;
  } else {
    const res = dgCalcular(), top = res.slice(0, 6);
    const cont = {}; top.forEach(r => r.falta.slice(0, 5).forEach(k => cont[k] = (cont[k] || 0) + 1));
    const sug = Object.entries(cont).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k]) => k);
    const doeIdx = t => (DB.protocolos?.itens || []).findIndex(p => p.titulo === t);
    const resumo = [dgIdadeTxt(), DG.sexo === 'M' ? 'masculino' : DG.sexo === 'F' ? 'feminino' : '', DG_RACAS.find(x => x[0] === DG.raca)?.[1].toLowerCase(), [...DG_REG.nac, ...DG_REG.int].find(x => x[0] === DG.reg)?.[1]].filter(Boolean);
    corpo = `<h2 class="dg-tit">Hipóteses diagnósticas</h2>
      <div class="dg-resumo">${resumo.map((t, i) => `<button data-ir="${[0, 1, 2, 3][i]}">${esc(t)}</button>`).join('')}<button data-ir="4">${DG.f.length} fator(es) de risco</button><button data-ir="5">${DG.s.length} sintoma(s)</button></div>
      ${sug.length ? `<div class="card"><b>Refine: algum destes está presente?</b><div class="dg-chips">${sug.map(k => `<button data-addS="${esc(k)}">+ ${esc(S[k])}</button>`).join('')}</div></div>` : ''}
      ${res.length ? res.map((r, i) => { const pc = Math.max(3, Math.min(99, Math.round(r.sc * 100))), niv = pc >= 60 ? ['Alta', 'var(--ok)'] : pc >= 35 ? ['Moderada', 'var(--warn)'] : ['Baixa', 'var(--tx2)'], di = r.c.doenca ? doeIdx(r.c.doenca) : -1;
        return `<details class="card dg-res"${i < 3 ? ' open' : ''}><summary><span class="dg-n">${i + 1}</span><span class="dg-nm"><b>${esc(r.c.nome)}</b><small>CID-10 ${esc(r.c.cid)} · <span style="color:${niv[1]}">${niv[0]} compatibilidade</span></small></span><span class="dg-pc">${pc}%</span></summary>
          <div class="barra" style="margin:8px 0"><div style="width:${pc}%;background:${niv[1]}"></div></div>
          <p><b>Achados compatíveis:</b> ${r.ok.map(k => esc(S[k])).join(', ')}</p>
          ${r.fz.length ? `<p><b>Fatores de risco:</b> ${r.fz.map(k => esc(F[k])).join(', ')}</p>` : ''}
          ${r.falta.length ? `<p><b>Pesquisar também:</b> ${r.falta.slice(0, 6).map(k => esc(S[k])).join(', ')}</p>` : ''}
          <p><b>⚠️ Sinais de alarme:</b> ${esc(r.c.alarme)}</p><p><b>🔬 Investigação:</b> ${esc(r.c.exames)}</p>
          ${di >= 0 ? `<a class="bt sec" href="#/m/doencas/d/${di}">Ver resumo completo da doença ›</a>` : ''}</details>`; }).join('') : '<div class="card mut">Nenhuma hipótese compatível. Revise os sintomas.</div>'}
      <p class="aviso">${esc(D.fonte || '')}</p>`;
  }
  const ult = passo === 'resultado', podeAv = passo === 'sexo' ? !!DG.sexo : passo === 'sintomas' ? DG.s.length > 0 : true;
  const nav = ult ? `<div class="dg-nav"><button class="dg-volta" id="dgVolta">‹ Voltar</button><button class="dg-av" id="dgNovo">Nova consulta ↺</button></div>`
    : `<div class="dg-nav">${p ? '<button class="dg-volta" id="dgVolta">‹ Voltar</button>' : '<span></span>'}<button class="dg-av" id="dgAv"${podeAv ? '' : ' disabled'}>${passo === 'sintomas' ? 'Ver diagnósticos' : 'Avançar'} <b>›</b></button></div>`;
  return `<div class="dg-topo"><h1>Diagnóstico diferencial</h1><button class="icone dg-reset" id="dgReset" title="Recomeçar" aria-label="Recomeçar">↺</button></div>${prog}
    <div class="${ult ? '' : 'dg-card'}">${corpo}</div>${nav}`;
}

function dgSeletor(tipo) {
  const D = DB.diagnapp || {}, M = tipo === 's' ? D.sintomas : D.fatores, G = tipo === 's' ? D.grupos_sintomas : D.grupos_fatores;
  const sel = new Set(DG[tipo]);
  const ov = document.createElement('div'); ov.className = 'dg-ov';
  ov.innerHTML = `<div class="dg-sheet"><div class="dg-sh-topo"><b>${tipo === 's' ? 'Adicionar sintomas e sinais' : 'Adicionar fatores de risco'}</b><button class="bt" id="dgOk">Concluir</button></div>
    <input type="search" id="dgQ" placeholder="Buscar ${tipo === 's' ? 'sintoma ou sinal' : 'fator de risco'}">
    <div class="dg-sh-lista">${Object.entries(G || {}).filter(([g]) => !dgOculto(g)).map(([g, ks]) => `<div class="dg-g"><h3>${esc(g)}</h3>${ks.map(k => `<label class="chk" data-t="${esc(norm(M[k] + ' ' + g))}"><input type="checkbox" value="${esc(k)}"${sel.has(k) ? ' checked' : ''}> ${esc(M[k])}</label>`).join('')}</div>`).join('')}</div></div>`;
  document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  const q = $('#dgQ', ov); setTimeout(() => q.focus(), 50);
  q.oninput = () => { const t = norm(q.value); $$('.dg-g', ov).forEach(g => { let v = 0; $$('label', g).forEach(l => { const h = t && !l.dataset.t.includes(t); l.hidden = h; if (!h) v++; }); g.hidden = !v; }); };
  ov.onchange = e => { if (e.target.type === 'checkbox') e.target.checked ? sel.add(e.target.value) : sel.delete(e.target.value); };
  const fechar = () => { DG[tipo] = [...sel]; dgSalvar(); ov.remove(); document.body.style.overflow = ''; dgRedesenhar(); };
  $('#dgOk', ov).onclick = fechar;
  ov.onclick = e => { if (e.target === ov) fechar(); };
}

function dgRedesenhar() { const c = $('#dgApp'); if (c) { c.innerHTML = dgTela(); dgLigar(); } }

function dgLigar() {
  const passo = DG_PASSOS[DG.p], ir = p => { DG.p = p; dgSalvar(); dgRedesenhar(); window.scrollTo(0, 0); };
  $('#dgReset').onclick = () => { DG = dgNovo(); dgSalvar(); dgRedesenhar(); toast('Consulta reiniciada'); };
  $('#dgVolta') && ($('#dgVolta').onclick = () => ir(DG.p - 1));
  $('#dgAv') && ($('#dgAv').onclick = () => ir(DG.p + 1));
  $('#dgNovo') && ($('#dgNovo').onclick = () => { DG = dgNovo(); dgSalvar(); dgRedesenhar(); });
  if (passo === 'idade') {
    const H = 46;
    const col = (id, chave, conv) => {
      const el = $('#' + id), its = $$('.dg-it', el);
      const idx = () => Math.max(0, Math.min(its.length - 1, Math.round(el.scrollTop / H)));
      const marcar = () => { const i = idx(); its.forEach((x, j) => x.classList.toggle('on', j === i)); DG[chave] = conv(its[i].dataset.v); dgSalvar(); };
      el.scrollTop = Math.max(0, its.findIndex(x => x.classList.contains('on'))) * H;
      let tm; el.onscroll = () => { clearTimeout(tm); tm = setTimeout(marcar, 90); };
      its.forEach((x, j) => x.onclick = () => el.scrollTo({top: j * H, behavior: 'smooth'}));
      return d => el.scrollTo({top: (idx() - d) * H, behavior: 'smooth'});
    };
    const mv = {n: col('dgN', 'n', Number), u: col('dgU', 'u', String)};
    $$('.dg-seta').forEach(b => b.onclick = () => mv[b.dataset.col](+b.dataset.d));
    $('#dgNeo').onchange = e => { DG.neo = e.target.checked; dgSalvar(); $('.dg-roda').classList.toggle('off', DG.neo); };
  }
  if (passo === 'sexo') $$('#dgSexo button').forEach(b => b.onclick = () => { DG.sexo = b.dataset.v; if (DG.sexo === 'M') { const G = DB.diagnapp?.grupos_sintomas || {}; const gin = new Set(Object.entries(G).filter(([g]) => dgOculto(g)).flatMap(([, k]) => k)); DG.s = DG.s.filter(k => !gin.has(k)); } dgSalvar(); dgRedesenhar(); });
  if (passo === 'raca') $$('#dgRaca button').forEach(b => b.onclick = () => { DG.raca = DG.raca === b.dataset.v ? '' : b.dataset.v; dgSalvar(); dgRedesenhar(); });
  if (passo === 'regiao') {
    $$('#dgModo button').forEach(b => b.onclick = () => { if (DG.modo !== b.dataset.v) { DG.modo = b.dataset.v; DG.reg = ''; } dgSalvar(); dgRedesenhar(); });
    $$('#dgReg button').forEach(b => b.onclick = () => { DG.reg = DG.reg === b.dataset.v ? '' : b.dataset.v; dgSalvar(); dgRedesenhar(); });
  }
  if (passo === 'fatores' || passo === 'sintomas') {
    const t = passo === 'sintomas' ? 's' : 'f';
    $('#dgAdd').onclick = () => dgSeletor(t);
    $$('.dg-circ').forEach(c => c.onclick = () => dgSeletor(t));
    $$('.dg-sel button').forEach(b => b.onclick = () => { DG[t] = DG[t].filter(k => k !== b.dataset.x); dgSalvar(); dgRedesenhar(); });
  }
  if (passo === 'resultado') {
    $$('.dg-resumo button').forEach(b => b.onclick = () => ir(+b.dataset.ir));
    $$('[data-adds]').forEach(b => b.onclick = () => { DG.s.push(b.dataset.adds); dgSalvar(); dgRedesenhar(); toast('Sintoma adicionado'); });
  }
}

registrar({
  id: 'diagnapp', nome: 'Diagnóstico diferencial', icone: '🧠', cor: '#1d5fd6',
  render() { return `<div id="dgApp">${dgTela()}</div>`; },
  depois() { dgLigar(); return () => { $$('.dg-ov').forEach(o => o.remove()); document.body.style.overflow = ''; }; }
});

/* ===================== Prescrições ===================== */
const RX_TIPO = { 'Simples': ['#64748b', 'Receita simples'], 'Antimicrobiano (2 vias)': ['#0f766e', 'Antimicrobiano · 2 vias'],
  'Controle especial (C1)': ['#b45309', 'Controle especial · 2 vias'], 'Notificação B (azul)': ['#1d4ed8', 'Notificação B'],
  'Notificação A (amarela)': ['#ca8a04', 'Notificação A'] };
const RX_ICO = { UPA: '🚑', UBS: '🏥', PED: '🧸', MULHER: '🤰', MENTAL: '🧠', PROG: '🛡️' };
let rxPeso = '', rxUlt = -1;
const rxBase = () => DB.prescricoes || { itens: [], cenarios: {}, receituario: [] };
const rxCen = c => rxBase().cenarios?.[c] || [c, '#3a6fd8'];
const rxFmt = (v, d) => typeof v === 'number' ? (isFinite(v) ? Number(v.toFixed(d)).toLocaleString('pt-BR', { maximumFractionDigits: d }) : null) : String(v);
/* Avalia {{expr ; casas ; texto sem peso}} com o peso p. Só aceita números, p, operadores, min/max/Math.round e textos entre aspas. */
function rxCalc(expr, p) {
  const sem = expr.replace(/'[^'\\]*'/g, '0');
  if (!/^(?:[\d\s.p+\-*/()<>=?:,]|min|max|Math\.(?:round|min|max|floor|ceil))*$/.test(sem)) return null;
  try { return Function('p', 'min', 'max', `"use strict";return (${expr})`)(p, Math.min, Math.max); } catch { return null; }
}
function rxTxt(t, html) {
  const p = parseFloat(String(rxPeso).replace(',', '.'));
  const ok = p > 0 && p < 250;
  return t.split(/(\{\{.*?\}\})/).map(s => {
    const m = s.match(/^\{\{(.*)\}\}$/);
    if (!m) return html ? esc(s) : s;
    const [e, d, f] = (a => [a[0], a[1], a.slice(2).join(';')])(m[1].split(';'));
    const v = ok ? rxFmt(rxCalc(e, p), +d || 0) : null;
    if (v === null || v === undefined || v === 'NaN' || v === 'undefined') return html ? `<i class="rx-f">${esc(f.trim())}</i>` : f.trim();
    return html ? `<b class="rx-d">${esc(v)}</b>` : v;
  }).join('');
}
const rxRecL = r => Array.isArray(r) ? r : [r];
function rxReceita(p) {
  const med = cfg.get('rxMed', {}), pac = ($('#rxPac')?.value || '').trim();
  const L = [];
  L.push('RECEITUÁRIO' + (p.tipo !== 'Simples' ? ' — ' + RX_TIPO[p.tipo]?.[1] : ''));
  if (pac) L.push('Paciente: ' + pac);
  if (p.ped && rxPeso) L.push('Peso: ' + String(rxPeso).replace('.', ',') + ' kg');
  L.push('');
  (p.rec || []).forEach((r, k) => { const [a, b, c] = rxRecL(r); L.push(`${k + 1}. ${rxTxt(a)}${c ? ' ——— ' + rxTxt(c) : ''}`); if (b) L.push('   ' + rxTxt(b)); });
  if (p.ori?.length) { L.push('', 'Orientações:'); p.ori.forEach(o => L.push('• ' + rxTxt(o))); }
  if (p.alarme?.length) { L.push('', 'Procure atendimento imediato se:'); p.alarme.forEach(o => L.push('• ' + rxTxt(o))); }
  L.push('', new Date().toLocaleDateString('pt-BR'));
  if (med.n || med.c) L.push([med.n, med.c && 'CRM ' + med.c].filter(Boolean).join(' — '));
  return L.join('\n');
}
function rxUnidade(p) { return [p.titulo, '', ...(p.uni || []).map((u, k) => `${k + 1}. ${rxTxt(u)}`)].join('\n'); }
function rxLi(p, i) {
  const [cor] = RX_TIPO[p.tipo] || ['#64748b'];
  return `<li data-t="${esc(norm(p.titulo + ' ' + p.grupo + ' ' + (p.cid || '') + ' ' + (p.rec || []).map(r => rxRecL(r)[0]).join(' ')))}" data-c="${p.cen}">
    <a href="#/m/prescricoes/${i}" style="--c:${rxCen(p.cen)[1]};--t:${cor}"><span class="rx-tp" title="${esc(p.tipo)}"></span>
    <span class="rx-lt"><b>${esc(p.titulo)}</b><small>${esc(p.grupo)}${p.cid ? ' · ' + esc(p.cid) : ''}${p.ped ? ' · ⚖️ por peso' : ''}</small></span><i>›</i></a></li>`;
}
registrar({
  id: 'prescricoes', nome: 'Prescrições', icone: '📝', cor: '#3a6fd8',
  render(sub) {
    const B = rxBase(), it = B.itens || [];
    if (sub[0] === 'receituario') {
      return `<h1>Guia do receituário</h1>
        <p class="mut">Qual receita usar, validade e o que não pode faltar — Portaria SVS/MS 344/1998, RDC 471/2021 e normas da Anvisa.</p>
        ${(B.receituario || []).map(r => `<section class="rx-guia" style="--c:${r.cor}"><h2>${esc(r.t)}</h2><p><b>Para:</b> ${esc(r.q)}</p><p><b>Validade:</b> ${esc(r.v)}</p><ul>${r.d.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('')}
        <section class="rx-guia" style="--c:#3a6fd8"><h2>Em toda receita</h2><ul><li>Letra legível ou impressa, sem rasuras; nome do paciente.</li><li>Medicamento pela denominação genérica (DCB), concentração, forma farmacêutica, via, dose, frequência, duração e quantidade total.</li><li>Data, assinatura e identificação do prescritor (nome, CRM e UF, endereço).</li><li>No SUS, prescrever pela DCB é obrigatório (Lei 9.787/1999).</li></ul></section>`;
    }
    if (sub[0] !== undefined && sub[0] !== 'c') {
      const i = +sub[0], p = it[i]; if (!p) return '<p>Prescrição não encontrada.</p>';
      if (i !== rxUlt) { rxPeso = ''; rxUlt = i; }
      const [cn, cc] = rxCen(p.cen), [tc, tl] = RX_TIPO[p.tipo] || ['#64748b', p.tipo];
      const med = cfg.get('rxMed', {});
      return `<div class="rx-cab" style="--c:${cc}">${botaoFav('#/m/prescricoes/' + i, p.titulo)}
          <a class="rx-cn" href="#/m/prescricoes/c/${p.cen}">${RX_ICO[p.cen] || ''} ${esc(cn)}</a>
          <h1>${esc(p.titulo)}</h1>
          <div class="rx-bd">${p.cid ? `<button class="rx-cid" data-cp="${esc(p.cid)}">CID ${esc(p.cid)}</button>` : ''}<a class="rx-tb" style="--t:${tc}" href="#/m/prescricoes/receituario">${esc(tl)}</a><span class="rx-g">${esc(p.grupo)}</span></div></div>
        <div id="rxV">
        ${p.ped ? `<div class="rx-peso"><label for="rxPeso">⚖️ Peso do paciente</label><div><input id="rxPeso" type="number" inputmode="decimal" min="1" max="250" step="0.1" placeholder="kg" value="${esc(rxPeso)}"><span>kg</span></div><small>As doses marcadas são calculadas pelo peso; confira o máximo por dose.</small></div>` : ''}
        ${p.uni?.length ? `<section class="rx-sec"><h2><span>1</span>Na unidade</h2><ol class="rx-ord" id="rxUni">${p.uni.map(u => `<li>${rxTxt(u, 1)}</li>`).join('')}</ol>
          <button class="bt sec rx-mini" data-a="uni">Copiar prescrição da unidade</button></section>` : ''}
        ${p.rec?.length ? `<section class="rx-sec"><h2><span>${p.uni?.length ? 2 : 1}</span>Receita para casa</h2>
          <div class="rx-papel" style="--t:${tc}"><div class="rx-ph"><b>Receituário</b><em>${esc(tl)}</em></div>
            <input id="rxPac" placeholder="Nome do paciente (opcional)" autocomplete="off">
            <ol class="rx-rec" id="rxRec">${p.rec.map(r => { const [a, b, c] = rxRecL(r); return `<li><div class="rx-m"><b>${rxTxt(a, 1)}</b>${c ? `<span>${rxTxt(c, 1)}</span>` : ''}</div>${b ? `<p>${rxTxt(b, 1)}</p>` : ''}</li>`; }).join('')}</ol>
            <div class="rx-ass"><span>${new Date().toLocaleDateString('pt-BR')}</span><span id="rxAss">${esc([med.n, med.c && 'CRM ' + med.c].filter(Boolean).join(' — ')) || '<button class="rx-lk" data-a="med">Adicionar nome e CRM</button>'}</span></div>
          </div>
          <div class="rx-acts"><button class="bt" data-a="copiar">Copiar</button><button class="bt sec" data-a="partilhar">Compartilhar</button>${location.hostname === 'appassets.androidplatform.net' ? '' : '<button class="bt sec" data-a="imprimir">Imprimir</button>'}</div>
          <details class="rx-cfg" id="rxCfg"><summary>Dados do prescritor</summary><input id="rxMn" placeholder="Nome do médico" value="${esc(med.n || '')}"><input id="rxMc" placeholder="CRM/UF" value="${esc(med.c || '')}"><button class="bt sec rx-mini" data-a="salvar">Salvar</button></details></section>` : ''}
        ${p.ori?.length ? `<section class="rx-sec rx-ori"><h2>Orientações ao paciente</h2><ul>${p.ori.map(o => `<li>${rxTxt(o, 1)}</li>`).join('')}</ul></section>` : ''}
        ${p.alarme?.length ? `<section class="rx-sec rx-al"><h2>Sinais de alarme — retornar</h2><ul>${p.alarme.map(o => `<li>${rxTxt(o, 1)}</li>`).join('')}</ul></section>` : ''}
        ${p.obs?.length ? `<section class="rx-sec rx-obs"><h2>Notas para o médico</h2><ul>${p.obs.map(o => `<li>${rxTxt(o, 1)}</li>`).join('')}</ul></section>` : ''}
        </div>
        <p class="rx-ref"><b>Referência:</b> ${esc(p.ref)}</p><p class="aviso">${esc(B.fonte || '')}</p>`;
    }
    const cen = sub[0] === 'c' && B.cenarios?.[sub[1]] ? sub[1] : '';
    const lista = it.map((p, i) => [p, i]).filter(([p]) => !cen || p.cen === cen);
    const g = {}; lista.forEach(([p, i]) => (g[p.grupo] = g[p.grupo] || []).push([p, i]));
    const rec = cfg.get('rxRec', []).filter(i => it[i]).slice(0, 4);
    const cont = c => it.filter(p => p.cen === c).length;
    return `<div class="rx-top"><h1>Prescrições</h1><span>${it.length} modelos</span></div>
      <div class="rx-busca"><input id="rxQ" type="search" placeholder="Doença, medicamento ou CID" autocomplete="off"></div>
      <nav class="rx-cens"><a href="#/m/prescricoes" class="${cen ? '' : 'on'}" style="--c:#3a6fd8">Todos <small>${it.length}</small></a>${Object.entries(B.cenarios || {}).map(([k, [n, c]]) => `<a href="#/m/prescricoes/c/${k}" class="${cen === k ? 'on' : ''}" style="--c:${c}">${RX_ICO[k] || ''} ${esc(n.split(' / ')[0].replace(' e pronto-socorro', '').replace('Programas do Ministério da Saúde', 'Programas MS'))} <small>${cont(k)}</small></a>`).join('')}</nav>
      <a class="rx-guiab" href="#/m/prescricoes/receituario"><span>📄</span><span><b>Guia do receituário</b><small>Receita simples, antimicrobiano, controle especial, notificações A e B</small></span><i>›</i></a>
      ${cen ? `<h2 class="rx-ct" style="--c:${rxCen(cen)[1]}">${RX_ICO[cen] || ''} ${esc(rxCen(cen)[0])}</h2>` : ''}
      ${!cen && rec.length ? `<div class="rx-rc"><small>Recentes</small>${rec.map(i => `<a href="#/m/prescricoes/${i}">${esc(it[i].titulo)}</a>`).join('')}</div>` : ''}
      <div class="rx-leg"><span style="--t:#64748b">Simples</span><span style="--t:#0f766e">Antimicrobiano</span><span style="--t:#b45309">Controle especial</span><span style="--t:#1d4ed8">Notificação B</span></div>
      <div id="rxL">${Object.entries(g).sort(([a], [b]) => a.localeCompare(b, 'pt')).map(([k, l]) => `<section class="rx-gr"><h3>${esc(k)}</h3><ul class="rx-lst">${l.map(([p, i]) => rxLi(p, i)).join('')}</ul></section>`).join('')}</div>
      <p class="rx-nada" id="rxN" hidden>Nenhum modelo encontrado.</p>`;
  },
  depois(sub) {
    const it = rxBase().itens || [];
    if (sub[0] === 'receituario') return;
    if (sub[0] !== undefined && sub[0] !== 'c') {
      const i = +sub[0], p = it[i]; if (!p) return;
      cfg.set('rxRec', [i, ...cfg.get('rxRec', []).filter(x => x !== i)].slice(0, 8));
      const atual = () => {
        $$('#rxUni li').forEach((li, k) => li.innerHTML = rxTxt(p.uni[k], 1));
        $$('#rxRec li').forEach((li, k) => { const [a, b, c] = rxRecL(p.rec[k]); li.innerHTML = `<div class="rx-m"><b>${rxTxt(a, 1)}</b>${c ? `<span>${rxTxt(c, 1)}</span>` : ''}</div>${b ? `<p>${rxTxt(b, 1)}</p>` : ''}`; });
        [['.rx-ori li', p.ori], ['.rx-al li', p.alarme], ['.rx-obs li', p.obs]].forEach(([s, l]) => $$(s).forEach((li, k) => li.innerHTML = rxTxt(l[k], 1)));
      };
      const ps = $('#rxPeso'); if (ps) ps.oninput = () => { rxPeso = ps.value; atual(); };
      $('#app').querySelector('.rx-cab').onclick = e => { const c = e.target.closest('[data-cp]'); if (c) copiarTexto(c.dataset.cp, 'CID copiado'); };
      $('#rxV').onclick = async e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a;
        if (a === 'uni') copiarTexto(rxUnidade(p), 'Prescrição da unidade copiada');
        else if (a === 'copiar') copiarTexto(rxReceita(p), 'Receita copiada');
        else if (a === 'partilhar') { const t = rxReceita(p); if (navigator.share) { try { await navigator.share({ title: p.titulo, text: t }); } catch {} } else copiarTexto(t, 'Receita copiada'); }
        else if (a === 'imprimir') { document.body.classList.add('rx-imp'); window.print(); setTimeout(() => document.body.classList.remove('rx-imp'), 500); }
        else if (a === 'med') { $('#rxCfg').open = true; $('#rxMn').focus(); }
        else if (a === 'salvar') {
          const m = { n: $('#rxMn').value.trim(), c: $('#rxMc').value.trim() }; cfg.set('rxMed', m);
          $('#rxAss').textContent = [m.n, m.c && 'CRM ' + m.c].filter(Boolean).join(' — ') || '—'; $('#rxCfg').open = false; toast('Dados do prescritor salvos');
        }
      };
      return;
    }
    const q = $('#rxQ');
    q.oninput = () => {
      const t = norm(q.value).trim().split(/\s+/).filter(Boolean); let n = 0;
      $$('#rxL li').forEach(li => { const v = t.every(x => li.dataset.t.includes(x)); li.hidden = !v; n += v; });
      $$('#rxL .rx-gr').forEach(s => s.hidden = !$$('li', s).some(li => !li.hidden));
      $('#rxN').hidden = n > 0;
    };
  }
});

/* ===================== Exames laboratoriais ===================== */
const EX_MAT = { 'Sangue': ['#9d174d', '🩸', 'Bioquímica, hormônios, sorologias e mais'], 'Urina': ['#a16207', '🧪', 'Urina tipo 1, cultura e urina de 24 h'],
  'Fezes': ['#7c4a1e', '🧫', 'Parasitológico, sangue oculto, calprotectina'], 'Líquidos corporais': ['#1d4ed8', '💧', 'Líquor, pleural, ascítico, sinovial, amniótico'],
  'Secreções e outros': ['#7e22ce', '🔬', 'Escarro, secreção vaginal, sêmen, suor'] };
const EX_SIS = { 'Hematologia': '🔴', 'Coagulação': '🧷', 'Ferro e vitaminas': '🧲', 'Rins': '🫘', 'Eletrólitos e minerais': '⚡', 'Gasometria e ácido-base': '💨',
  'Fígado e vias biliares': '🟫', 'Pâncreas': '🧬', 'Coração': '🫀', 'Músculo': '💪', 'Glicose e diabetes': '🍬', 'Lípides': '🧈', 'Tireoide': '🦋',
  'Hipófise e suprarrenal': '🎯', 'Hormônios sexuais e gestação': '⚥', 'Inflamação': '🔥', 'Imunologia e autoanticorpos': '🛡️', 'Infecções e sorologias': '🦠',
  'Marcadores tumorais': '🎗️', 'Níveis de fármacos e toxicologia': '💊', 'Ossos e metabolismo mineral': '🦴', 'Exame de urina': '🧪', 'Exame de fezes': '🧫',
  'Líquor': '🧠', 'Líquido pleural': '🫁', 'Líquido ascítico': '🌊', 'Líquido sinovial': '🦵', 'Líquido amniótico': '🤰', 'Secreções': '🔬' };
const exB = () => DB.exames?.matrizes ? DB.exames : { itens: [], matrizes: [], sistemas: {}, paineis: [] };
const exLi = (e, i) => `<li data-t="${esc(norm(e.n + ' ' + (e.sin || '') + ' ' + e.s))}"><a href="#/m/exames/${i}" style="--c:${(EX_MAT[e.m] || ['#555'])[0]}">
  <span class="ex-lt"><b>${esc(e.n)}</b><small>${esc(e.r[0][0])}: ${esc(e.r[0][1])}</small></span><i>›</i></a></li>`;
registrar({
  id: 'exames', nome: 'Exames Laboratoriais', icone: '🔬', cor: '#7a4bc4',
  render(sub) {
    const B = exB(), it = B.itens || [];
    if (sub[0] === 'p') {
      if (sub[1] !== undefined) {
        const p = B.paineis[+sub[1]]; if (!p) return '<p>Painel não encontrado.</p>';
        return `<div class="ex-cab" style="--c:#4338ca"><span class="ex-bc"><a href="#/m/exames/p">Painéis rápidos</a></span>${botaoFav('#/m/exames/p/' + sub[1], 'Painel: ' + p.t)}<h1>${p.ic} ${esc(p.t)}</h1><p class="mut">${p.e.length} exames · toque em um exame para ver causas e interpretação</p></div>
          <div class="ex-pn">${p.e.map(k => { const e = it[k]; return `<a class="ex-pi" href="#/m/exames/${k}"><b>${esc(e.n)}</b><table>${e.r.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table></a>`; }).join('')}</div>
          <button class="bt sec ex-cp" id="exCp">Copiar valores do painel</button>`;
      }
      return `<h1>Painéis rápidos</h1><p class="mut">Grupos de exames pedidos juntos, com os valores de referência lado a lado.</p>
        <div class="ex-pl">${B.paineis.map((p, k) => `<a href="#/m/exames/p/${k}"><span>${p.ic}</span><b>${esc(p.t)}</b><small>${p.e.length}</small></a>`).join('')}</div>`;
    }
    if (sub[0] === 'g') {
      const m = B.matrizes[+sub[1]]; if (!m) return '<p>Categoria não encontrada.</p>';
      const [cor, ic] = EX_MAT[m] || ['#555', ''], sis = B.sistemas[m] || [];
      if (sub[2] !== undefined || sis.length === 1) {
        const s = sis[sub[2] !== undefined ? +sub[2] : 0]; if (!s) return '<p>Categoria não encontrada.</p>';
        const l = it.map((e, i) => [e, i]).filter(([e]) => e.m === m && e.s === s);
        return `<div class="ex-cab" style="--c:${cor}"><span class="ex-bc"><a href="#/m/exames/g/${sub[1]}">${ic} ${esc(m)}</a></span><h1>${EX_SIS[s] || ''} ${esc(s)}</h1><p class="mut">${l.length} exames</p></div>
          <ul class="ex-lst">${l.map(([e, i]) => exLi(e, i)).join('')}</ul>`;
      }
      return `<div class="ex-cab" style="--c:${cor}"><h1>${ic} ${esc(m)}</h1><p class="mut">${it.filter(e => e.m === m).length} exames em ${sis.length} grupos</p></div>
        <div class="ex-sis" style="--c:${cor}">${sis.map((s, k) => `<a href="#/m/exames/g/${sub[1]}/${k}"><span>${EX_SIS[s] || '•'}</span><b>${esc(s)}</b><small>${it.filter(e => e.m === m && e.s === s).length}</small></a>`).join('')}</div>`;
    }
    if (sub[0] !== undefined) {
      const i = +sub[0], e = it[i]; if (!e) return '<p>Exame não encontrado.</p>';
      const [cor, ic] = EX_MAT[e.m] || ['#555', ''], mi = B.matrizes.indexOf(e.m), si = (B.sistemas[e.m] || []).indexOf(e.s);
      const pain = B.paineis.map((p, k) => [p, k]).filter(([p]) => p.e.includes(i));
      return `<div class="ex-cab" style="--c:${cor}"><span class="ex-bc"><a href="#/m/exames/g/${mi}">${ic} ${esc(e.m)}</a> › <a href="#/m/exames/g/${mi}/${si}">${esc(e.s)}</a></span>${botaoFav('#/m/exames/' + i, e.n)}
          <h1>${esc(e.n)}</h1>${e.sin ? `<p class="ex-sin">${esc(e.sin)}</p>` : ''}</div>
        <section class="ex-ref" style="--c:${cor}"><h2>Valores de referência</h2><table>${e.r.map(([a, b]) => `<tr><th>${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</table></section>
        ${e.alta || e.baixa ? `<div class="ex-cs">${e.alta ? `<section class="ex-up"><h3>▲ Aumentado em</h3><ul>${e.alta.split(/,\s(?![^()]*\))/).map(x => `<li>${esc(x[0].toUpperCase() + x.slice(1))}</li>`).join('')}</ul></section>` : ''}${e.baixa ? `<section class="ex-dn"><h3>▼ Diminuído em</h3><ul>${e.baixa.split(/,\s(?![^()]*\))/).map(x => `<li>${esc(x[0].toUpperCase() + x.slice(1))}</li>`).join('')}</ul></section>` : ''}</div>` : ''}
        ${e.int ? `<section class="ex-bx"><h3>💡 Interpretação</h3><p>${esc(e.int)}</p></section>` : ''}
        ${e.prep ? `<section class="ex-bx ex-pr"><h3>📋 Preparo e coleta</h3><p>${esc(e.prep)}</p></section>` : ''}
        ${pain.length ? `<div class="ex-in"><small>Faz parte de</small>${pain.map(([p, k]) => `<a href="#/m/exames/p/${k}">${p.ic} ${esc(p.t)}</a>`).join('')}</div>` : ''}
        <button class="bt sec ex-cp" id="exCp">Copiar valores de referência</button>
        <p class="aviso">${esc(B.fonte || '')}</p>`;
    }
    return `<div class="rx-top"><h1>Exames</h1><span>${it.length} exames</span></div>
      <input id="exQ" class="ex-q" type="search" placeholder="Exame, sigla ou sinônimo (ex.: TGO, ferritina, LCR)" autocomplete="off">
      <div id="exH">
        <a class="ex-pa" href="#/m/exames/p"><span>⚡</span><span><b>Painéis rápidos</b><small>${B.paineis.length} grupos: hemograma, função renal, eletrólitos, gasometria…</small></span><i>›</i></a>
        <div class="ex-mats">${B.matrizes.map((m, k) => { const [c, ic, d] = EX_MAT[m] || ['#555', '', '']; return `<a href="#/m/exames/g/${k}" style="--c:${c}"><span class="ex-tubo">${ic}</span><b>${esc(m)}</b><small>${esc(d)}</small><em>${it.filter(e => e.m === m).length}</em></a>`; }).join('')}</div>
      </div>
      <ul class="ex-lst" id="exL" hidden></ul><p class="rx-nada" id="exN" hidden>Nenhum exame encontrado.</p>
      <p class="aviso">${esc(B.fonte || '')}</p>`;
  },
  depois(sub) {
    const B = exB(), it = B.itens || [];
    const cp = $('#exCp');
    if (cp && sub[0] === 'p') { const p = B.paineis[+sub[1]]; cp.onclick = () => copiarTexto(p.t + '\n' + p.e.map(k => it[k].n + ': ' + it[k].r.map(r => r.join(' ')).join('; ')).join('\n'), 'Painel copiado'); }
    else if (cp) { const e = it[+sub[0]]; cp.onclick = () => copiarTexto(e.n + '\n' + e.r.map(r => r.join(': ')).join('\n'), 'Valores copiados'); }
    const q = $('#exQ'); if (!q) return;
    q.oninput = () => {
      const t = norm(q.value).trim().split(/\s+/).filter(Boolean);
      $('#exH').hidden = !!t.length; $('#exL').hidden = !t.length;
      if (!t.length) { $('#exN').hidden = true; return; }
      const l = it.map((e, i) => [e, i]).filter(([e]) => { const h = norm(e.n + ' ' + (e.sin || '') + ' ' + e.s + ' ' + e.m); return t.every(x => h.includes(x)); })
        .sort(([a], [b]) => norm(b.n).startsWith(t[0]) - norm(a.n).startsWith(t[0]));
      $('#exL').innerHTML = l.slice(0, 80).map(([e, i]) => exLi(e, i)).join(''); $('#exN').hidden = l.length > 0;
    };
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

/* ===================== Calculadoras (ampliação) ===================== */
const SN = q => [q, [[0, 'Não'], [1, 'Sim']]];
Object.assign(CALC, {
  // Laboratório / metabólico
  caCorr: {cat: 'Laboratório', t: 'Cálcio corrigido pela albumina', h: campo('a', 'Cálcio total (mg/dL)') + campo('b', 'Albumina (g/dL)'), c: () => { const ca = v('a'), al = v('b'); if (!(ca && al)) return; const r = ca + 0.8 * (4 - al); return `Cálcio corrigido: <b>${fmt(r, 1)} mg/dL</b> — ${r < 8.5 ? 'hipocalcemia' : r > 10.5 ? 'hipercalcemia' : 'normal (8,5–10,5)'}`; }},
  osm: {cat: 'Laboratório', t: 'Osmolaridade sérica e gap osmolar', h: campo('a', 'Sódio (mEq/L)') + campo('b', 'Glicose (mg/dL)') + campo('c', 'Ureia (mg/dL)') + campo('e', 'Osmolalidade medida (opcional)'),
    c: () => { const n = v('a'), g = v('b'), u = v('c'), m = v('e'); if (!(n && g && u)) return; const o = 2 * n + g / 18 + u / 6; let s = `Osmolaridade calculada: <b>${fmt(o, 0)} mOsm/L</b> (normal 275–295)`; if (m > 0) { const gap = m - o; s += `<br>Gap osmolar: <b>${fmt(gap, 0)}</b> — ${gap > 10 ? 'aumentado: considerar metanol, etilenoglicol, isopropanol, manitol, cetoacidose' : 'normal (< 10)'}`; } return s; }},
  ag: {cat: 'Laboratório', t: 'Ânion gap e delta/delta', h: campo('a', 'Sódio (mEq/L)') + campo('b', 'Cloro (mEq/L)') + campo('c', 'Bicarbonato (mEq/L)') + campo('e', 'Albumina (g/dL, opcional)'),
    c: () => { const n = v('a'), cl = v('b'), h = v('c'), al = v('e'); if (!(n && cl && h)) return; const g = n - cl - h, gc = al > 0 ? g + 2.5 * (4 - al) : g; let s = `Ânion gap: <b>${fmt(g, 1)}</b>${al > 0 ? ` · corrigido: <b>${fmt(gc, 1)}</b>` : ''} (normal 8–12)`; if (gc > 12 && h < 24) { const dd = (gc - 12) / (24 - h); s += `<br>Delta/delta: <b>${fmt(dd, 2)}</b> — ${dd < 1 ? 'acidose de AG normal associada' : dd <= 2 ? 'acidose de AG elevado pura' : 'alcalose metabólica associada'}`; } return s; }},
  naGli: {cat: 'Laboratório', t: 'Sódio corrigido pela glicemia', h: campo('a', 'Sódio (mEq/L)') + campo('b', 'Glicose (mg/dL)'), c: () => { const n = v('a'), g = v('b'); if (!(n && g)) return; const d = Math.max(0, g - 100) / 100; return `Katz (1,6): <b>${fmt(n + 1.6 * d, 1)} mEq/L</b><br>Hillier (2,4): <b>${fmt(n + 2.4 * d, 1)} mEq/L</b>`; }},
  ganzoni: {cat: 'Laboratório', t: 'Déficit de ferro (Ganzoni)', h: campo('a', 'Peso (kg)') + campo('b', 'Hemoglobina atual (g/dL)') + campo('c', 'Hemoglobina alvo (g/dL)', 'value="15"'),
    c: () => { const p = v('a'), hb = v('b'), al = v('c'); if (!(p && hb && al)) return; const res = p < 35 ? 15 * p : 500; const d = p * (al - hb) * 2.4 + res; return `Déficit total de ferro: <b>${fmt(Math.max(0, d), 0)} mg</b> (inclui ${fmt(res, 0)} mg de reserva)<br><small class="mut">Sacarato de hidróxido férrico: máx. 200 mg por dose (≤ 3x/semana). Carboximaltose férrica: máx. 1.000 mg (20 mg/kg) por dose, 1x/semana.</small>`; }},
  pesoIdeal: {cat: 'Geral', t: 'Peso ideal e peso ajustado', h: campo('a', 'Peso real (kg)') + campo('b', 'Altura (cm)') + sel('d', 'Sexo', [['m', 'Masculino'], ['f', 'Feminino']]),
    c: () => { const p = v('a'), h = v('b'); if (!(p && h)) return; const pi = ($('#d').value === 'f' ? 45.5 : 50) + 0.91 * (h - 152.4), aj = pi + 0.4 * (p - pi); return `Peso ideal (Devine): <b>${fmt(pi, 1)} kg</b><br>Peso ajustado: <b>${fmt(aj, 1)} kg</b> (usar em obesos: ${p > 1.2 * pi ? 'sim — peso real > 120% do ideal' : 'não necessário'})<br>Peso real / ideal: <b>${fmt(p / pi * 100, 0)}%</b>`; }},
  kdigo: {cat: 'Nefrologia', t: 'Lesão renal aguda (KDIGO)', h: campo('a', 'Creatinina basal (mg/dL)') + campo('b', 'Creatinina atual (mg/dL)') + sel('c', 'Diurese', [['0', 'Normal (≥ 0,5 mL/kg/h)'], ['1', '< 0,5 mL/kg/h por 6–12 h'], ['2', '< 0,5 mL/kg/h por ≥ 12 h'], ['3', '< 0,3 mL/kg/h por ≥ 24 h ou anúria ≥ 12 h']]) + `<label class="chk"><input type="checkbox" id="f"> Em terapia renal substitutiva</label>`,
    c: () => { const b = v('a'), a = v('b'), d = +$('#c').value; if (!(b && a)) return; const r = a / b; let e = r >= 3 || a >= 4 || $('#f').checked ? 3 : r >= 2 ? 2 : r >= 1.5 || a - b >= 0.3 ? 1 : 0; e = Math.max(e, d); return e ? `<b>KDIGO estágio ${e}</b> (creatinina ${fmt(r, 1)}× a basal)<br>${['', 'Corrigir volemia, suspender nefrotóxicos, ajustar doses.', 'Considerar avaliação nefrológica; monitorar diurese e eletrólitos.', 'Avaliar indicação de diálise (hipercalemia, acidose, congestão, uremia refratárias).'][e]}` : 'Sem critério de LRA pelo KDIGO.'; }},
  upc: {cat: 'Nefrologia', t: 'Relação proteína/creatinina urinária', h: campo('a', 'Proteína urinária (mg/dL)') + campo('b', 'Creatinina urinária (mg/dL)'), c: () => { const p = v('a'), c = v('b'); if (!(p && c)) return; const r = p / c; return `Relação: <b>${fmt(r, 2)}</b> ≈ <b>${fmt(r, 2)} g/24 h</b> — ${r < 0.15 ? 'normal' : r < 0.3 ? 'proteinúria leve (na gestação ≥ 0,3 = pré-eclâmpsia)' : r < 3.5 ? 'proteinúria significativa' : 'faixa nefrótica (≥ 3,5 g)'}`; }},
  luz: {cat: 'Pneumologia/Vascular', t: 'Critérios de Light (derrame pleural)', h: campo('a', 'Proteína pleural (g/dL)') + campo('b', 'Proteína sérica (g/dL)') + campo('c', 'DHL pleural (U/L)') + campo('e', 'DHL sérico (U/L)') + campo('f', 'Limite superior do DHL sérico (U/L)', 'value="250"'),
    c: () => { const pp = v('a'), ps = v('b'), lp = v('c'), ls = v('e'), lsn = v('f'); if (!(pp && ps && lp && ls)) return; const c1 = pp / ps > 0.5, c2 = lp / ls > 0.6, c3 = lsn > 0 && lp > lsn * 2 / 3; return `Proteína P/S: <b>${fmt(pp / ps, 2)}</b> ${c1 ? '✔' : ''} · DHL P/S: <b>${fmt(lp / ls, 2)}</b> ${c2 ? '✔' : ''} · DHL > 2/3 LSN: ${c3 ? '<b>sim ✔</b>' : 'não'}<br><b>${c1 || c2 || c3 ? 'EXSUDATO' : 'TRANSUDATO'}</b>${c1 || c2 || c3 ? ' (infecção, neoplasia, TB, TEP…)' : ' (IC, cirrose, síndrome nefrótica…)'}`; }},
  // Gastro
  fib4: {cat: 'Gastroenterologia', t: 'FIB-4 (fibrose hepática)', h: campo('a', 'Idade (anos)') + campo('b', 'AST/TGO (U/L)') + campo('c', 'ALT/TGP (U/L)') + campo('e', 'Plaquetas (×10³/mm³)'),
    c: () => { const i = v('a'), ast = v('b'), alt = v('c'), pl = v('e'); if (!(i && ast && alt && pl)) return; const f = i * ast / (pl * Math.sqrt(alt)), lo = i >= 65 ? 2 : 1.3; return `FIB-4: <b>${fmt(f, 2)}</b> — ${f < lo ? 'baixo risco de fibrose avançada' : f > 2.67 ? 'alto risco de fibrose avançada (encaminhar, elastografia)' : 'indeterminado: fazer elastografia'}`; }},
  apri: {cat: 'Gastroenterologia', t: 'APRI', h: campo('a', 'AST/TGO (U/L)') + campo('b', 'Limite superior do AST (U/L)', 'value="40"') + campo('c', 'Plaquetas (×10³/mm³)'),
    c: () => { const a = v('a'), l = v('b'), p = v('c'); if (!(a && l && p)) return; const r = a / l / p * 100; return `APRI: <b>${fmt(r, 2)}</b> — ${r > 2 ? 'sugere cirrose' : r > 1.5 ? 'sugere fibrose significativa (≥ F2)' : r < 0.5 ? 'fibrose significativa improvável' : 'indeterminado'}`; }},
  maddrey: {cat: 'Gastroenterologia', t: 'Maddrey (hepatite alcoólica)', h: campo('a', 'Tempo de protrombina do paciente (s)') + campo('b', 'TP controle (s)', 'value="12"') + campo('c', 'Bilirrubina total (mg/dL)'),
    c: () => { const t = v('a'), c = v('b'), b = v('c'); if (!(t && c && b)) return; const m = 4.6 * (t - c) + b; return `Função discriminante: <b>${fmt(m, 1)}</b> — ${m >= 32 ? 'grave: considerar prednisolona 40 mg/dia por 28 dias (avaliar Lille no 7º dia)' : 'não grave'}`; }},
  ranson: {cat: 'Gastroenterologia', t: 'Ranson (pancreatite)', e: ESC(['Admissão: idade > 55 anos', 'Admissão: leucócitos > 16.000', 'Admissão: glicemia > 200 mg/dL', 'Admissão: DHL > 350 U/L', 'Admissão: AST > 250 U/L', '48 h: queda do hematócrito > 10%', '48 h: aumento da ureia > 10 mg/dL', '48 h: cálcio < 8 mg/dL', '48 h: PaO₂ < 60 mmHg', '48 h: déficit de base > 4 mEq/L', '48 h: sequestro de líquidos > 6 L'],
    s => s <= 2 ? 'Pancreatite leve (mortalidade < 1%)' : s <= 4 ? 'Grave (mortalidade ~15%)' : s <= 6 ? 'Grave (mortalidade ~40%)' : 'Muito grave (mortalidade ~100%)')},
  rockall: {cat: 'Gastroenterologia', t: 'Rockall (HDA)', s: [['Idade', [[0, '< 60 anos'], [1, '60–79 anos'], [2, '≥ 80 anos']]], ['Choque', [[0, 'Sem choque (FC < 100, PAS ≥ 100)'], [1, 'Taquicardia (FC ≥ 100, PAS ≥ 100)'], [2, 'Hipotensão (PAS < 100)']]], ['Comorbidades', [[0, 'Nenhuma maior'], [2, 'IC, doença coronariana, outra maior'], [3, 'Insuficiência renal/hepática, câncer disseminado']]], ['Diagnóstico endoscópico', [[0, 'Mallory-Weiss ou sem lesão'], [1, 'Outros diagnósticos'], [2, 'Neoplasia do TGI alto']]], ['Estigmas de sangramento', [[0, 'Nenhum ou mancha escura'], [2, 'Sangue, coágulo aderido, vaso visível ou sangramento ativo']]]],
    f: s => s <= 2 ? 'Baixo risco de ressangramento e morte — considerar alta precoce' : s <= 4 ? 'Risco intermediário' : s >= 8 ? 'Alto risco (mortalidade ~40%)' : 'Risco elevado'},
  // Pneumo / vascular / emergência
  spesi: {cat: 'Pneumologia/Vascular', t: 'sPESI (TEP)', e: ESC(['Idade > 80 anos', 'Câncer', 'Doença cardiopulmonar crônica (IC ou DPOC)', 'FC ≥ 110 bpm', 'PAS < 100 mmHg', 'SatO₂ < 90%'], s => s === 0 ? 'Baixo risco (mortalidade em 30 dias ~1%) — avaliar tratamento ambulatorial' : 'Risco não baixo (mortalidade ~10,9%) — internar; estratificar com troponina e VD')},
  geneva: {cat: 'Pneumologia/Vascular', t: 'Genebra revisado simplificado (TEP)', e: ESC(['Idade > 65 anos', 'TVP ou TEP prévio', 'Cirurgia ou fratura no último mês', 'Câncer ativo', 'Dor unilateral em membro inferior', 'Hemoptise', 'FC 75–94 bpm (marque só uma FC)', ['FC ≥ 95 bpm', 2], 'Dor à palpação venosa profunda e edema unilateral'], s => s <= 1 ? 'Probabilidade baixa (~8%) — D-dímero' : s <= 4 ? 'Probabilidade intermediária (~29%) — D-dímero' : 'Probabilidade alta (~74%) — angiotomografia')},
  choque: {cat: 'Emergência/UTI', t: 'Índice de choque', h: campo('a', 'Frequência cardíaca (bpm)') + campo('b', 'PAS (mmHg)') + campo('c', 'PAD (mmHg, opcional)'), c: () => { const f = v('a'), s = v('b'), d = v('c'); if (!(f && s)) return; const i = f / s; let r = `Índice de choque: <b>${fmt(i, 2)}</b> — ${i < 0.7 ? 'normal (0,5–0,7)' : i < 1 ? 'limítrofe' : i < 1.4 ? 'elevado: hipoperfusão provável' : 'muito elevado: considerar transfusão maciça'}`; if (d > 0) { const pam = (s + 2 * d) / 3; r += `<br>Índice de choque modificado (FC/PAM): <b>${fmt(f / pam, 2)}</b> ${f / pam > 1.3 ? '(elevado)' : ''}`; } return r; }},
  abc: {cat: 'Emergência/UTI', t: 'ABC (transfusão maciça no trauma)', e: ESC(['Trauma penetrante', 'PAS ≤ 90 mmHg na chegada', 'FC ≥ 120 bpm na chegada', 'FAST positivo'], s => s >= 2 ? 'Positivo: ativar protocolo de transfusão maciça (CH:PFC:plaquetas 1:1:1) e ácido tranexâmico 1 g em até 3 h' : 'Negativo: transfusão maciça pouco provável')},
  ccthead: {cat: 'Emergência/UTI', t: 'Canadian CT Head Rule (TCE leve)', e: ESC(['Glasgow < 15 duas horas após o trauma', 'Suspeita de fratura de crânio aberta ou com afundamento', 'Sinal de fratura de base (hemotímpano, olhos de guaxinim, Battle, fístula liquórica)', '≥ 2 episódios de vômito', 'Idade ≥ 65 anos', 'Amnésia retrógrada ≥ 30 minutos', 'Mecanismo perigoso (atropelamento, ejeção, queda > 1 m ou 5 degraus)'], s => s === 0 ? 'TC de crânio não necessária (aplica-se a Glasgow 13–15 com perda de consciência, amnésia ou desorientação, > 16 anos, sem anticoagulante)' : 'TC de crânio indicada')},
  regra9: {cat: 'Emergência/UTI', t: 'Regra dos nove (queimados, adulto)', e: ESC([['Cabeça e pescoço', 9], ['Membro superior direito', 9], ['Membro superior esquerdo', 9], ['Tronco anterior', 18], ['Tronco posterior', 18], ['Membro inferior direito', 18], ['Membro inferior esquerdo', 18], ['Períneo / genitais', 1]], s => `Superfície corporal queimada ≈ <b>${s}%</b> (marque as regiões com queimadura de 2º/3º grau). ${s >= 20 ? 'Grande queimado: reposição pela fórmula de Parkland e centro de queimados.' : s >= 10 ? 'Queimadura moderada: avaliar internação.' : ''} Palma da mão do paciente ≈ 1%.`)},
  mascc: {cat: 'Emergência/UTI', t: 'MASCC (neutropenia febril)', s: [['Carga de sintomas', [[5, 'Nenhum ou leves'], [3, 'Moderados'], [0, 'Graves']]], SN2('Sem hipotensão (PAS > 90)', 5), SN2('Sem DPOC ativa', 4), SN2('Tumor sólido ou hematológico sem infecção fúngica prévia', 4), SN2('Sem desidratação com necessidade de hidratação IV', 3), SN2('Paciente ambulatorial no início da febre', 3), SN2('Idade < 60 anos', 2)],
    f: s => s >= 21 ? 'Baixo risco (≥ 21): considerar antibiótico oral (amoxicilina-clavulanato + ciprofloxacino) e tratamento ambulatorial' : 'Alto risco (< 21): internar e iniciar antibiótico IV antipseudomonas em até 1 h'},
  aldrete: {cat: 'Anestesia', t: 'Aldrete e Kroulik (alta da SRPA)', s: [['Atividade', [[2, 'Move os 4 membros'], [1, 'Move 2 membros'], [0, 'Não move']]], ['Respiração', [[2, 'Respira e tosse profundamente'], [1, 'Dispneia ou respiração limitada'], [0, 'Apneia']]], ['Circulação (PA em relação ao pré)', [[2, '± 20%'], [1, '± 20–49%'], [0, '± ≥ 50%']]], ['Consciência', [[2, 'Acordado'], [1, 'Desperta ao chamado'], [0, 'Não responde']]], ['Saturação de O₂', [[2, '> 92% em ar ambiente'], [1, 'Precisa de O₂ para > 90%'], [0, '< 90% mesmo com O₂']]]],
    f: s => s >= 9 ? 'Critério de alta da sala de recuperação atingido' : 'Manter em observação na SRPA'},
  asa: {cat: 'Anestesia', t: 'Classificação ASA', s: [['Estado físico', [[1, 'ASA I – saudável'], [2, 'ASA II – doença sistêmica leve (HAS/DM controlados, tabagista, obesidade IMC 30–40, gestante)'], [3, 'ASA III – doença sistêmica grave (DM/HAS mal controlados, DPOC, IMC ≥ 40, marca-passo, diálise, IAM/AVC > 3 meses)'], [4, 'ASA IV – doença grave com ameaça constante à vida (IAM/AVC < 3 meses, isquemia ativa, sepse, FE muito reduzida)'], [5, 'ASA V – moribundo, sem expectativa de sobreviver sem a cirurgia'], [6, 'ASA VI – morte encefálica (doador de órgãos)']]]],
    f: s => `ASA ${['', 'I', 'II', 'III', 'IV', 'V', 'VI'][s]}. Acrescentar "E" se cirurgia de emergência. ${s >= 3 ? 'Risco perioperatório aumentado: otimizar comorbidades.' : ''}`},
  stopbang: {cat: 'Anestesia', t: 'STOP-Bang (apneia do sono)', e: ESC(['Ronco alto', 'Cansaço/sonolência diurna', 'Apneia observada durante o sono', 'Pressão alta (tratada ou não)', 'IMC > 35 kg/m²', 'Idade > 50 anos', 'Circunferência cervical > 40 cm', 'Sexo masculino'], s => s <= 2 ? 'Baixo risco de AOS moderada/grave' : s <= 4 ? 'Risco intermediário' : 'Alto risco de AOS moderada/grave (polissonografia; cuidado com sedação e via aérea)')},
  // Neurologia
  hunthess: {cat: 'Neurologia', t: 'Hunt-Hess (HSA)', s: [['Grau clínico', [[1, 'I – assintomático ou cefaleia leve, rigidez de nuca leve'], [2, 'II – cefaleia moderada/grave, rigidez de nuca, só paralisia de par craniano'], [3, 'III – sonolência, confusão ou déficit focal leve'], [4, 'IV – torpor, hemiparesia moderada/grave, rigidez de descerebração inicial'], [5, 'V – coma profundo, descerebração, aspecto moribundo']]]],
    f: s => `Grau ${s}. Mortalidade aproximada: ${['', '~1%', '~5%', '~19%', '~42%', '~77%'][s]}. Somar 1 grau se doença sistêmica grave ou vasoespasmo na angiografia.`},
  fisher: {cat: 'Neurologia', t: 'Fisher modificada (HSA)', s: [['Achado na TC', [[0, '0 – sem HSA nem hemoventrículo'], [1, '1 – HSA fina, sem hemoventrículo'], [2, '2 – HSA fina, com hemoventrículo'], [3, '3 – HSA espessa, sem hemoventrículo'], [4, '4 – HSA espessa, com hemoventrículo']]]],
    f: s => `Grau ${s}. Risco de vasoespasmo sintomático: ${['~0%', '~24%', '~33%', '~33%', '~40%'][s]}. Nimodipino 60 mg VO 4/4h por 21 dias em toda HSA aneurismática.`},
  ich: {cat: 'Neurologia', t: 'ICH Score (hemorragia intracerebral)', s: [['Glasgow', [[0, '13–15'], [1, '5–12'], [2, '3–4']]], ['Volume do hematoma', [[0, '< 30 mL'], [1, '≥ 30 mL (ABC/2)']]], SN('Inundação ventricular'), SN('Origem infratentorial'), ['Idade', [[0, '< 80 anos'], [1, '≥ 80 anos']]]],
    f: s => `Mortalidade em 30 dias: ${['~0%', '~13%', '~26%', '~72%', '~97%', '~100%', '~100%'][s]}`},
  rankin: {cat: 'Neurologia', t: 'Escala de Rankin modificada', s: [['Funcionalidade', [[0, '0 – sem sintomas'], [1, '1 – sintomas sem incapacidade significativa'], [2, '2 – incapacidade leve: independente, mas não faz tudo o que fazia'], [3, '3 – incapacidade moderada: precisa de ajuda, anda sem ajuda'], [4, '4 – moderadamente grave: não anda nem se cuida sem ajuda'], [5, '5 – grave: acamado, incontinente, cuidados constantes'], [6, '6 – óbito']]]],
    f: s => s <= 2 ? 'Independência funcional (desfecho favorável)' : s <= 5 ? 'Dependência funcional' : 'Óbito'},
  rass: {cat: 'Emergência/UTI', t: 'RASS (agitação e sedação)', s: [['Nível', [[4, '+4 Combativo, violento'], [3, '+3 Muito agitado, puxa tubos/cateteres'], [2, '+2 Agitado, movimentos sem propósito, briga com o ventilador'], [1, '+1 Inquieto, ansioso'], [0, '0 Alerta e calmo'], [-1, '−1 Sonolento: desperta > 10 s à voz'], [-2, '−2 Sedação leve: desperta < 10 s à voz'], [-3, '−3 Sedação moderada: movimento à voz sem contato visual'], [-4, '−4 Sedação profunda: só ao estímulo físico'], [-5, '−5 Não desperta']]]],
    f: s => s > 0 ? 'Agitação: investigar dor, delirium, abstinência, hipoxemia' : s === 0 ? 'Alvo ideal para a maioria dos pacientes' : s >= -2 ? 'Sedação leve (alvo usual em UTI: 0 a −2)' : 'Sedação profunda: reavaliar necessidade (despertar diário)'},
  // Geriatria
  meem: {cat: 'Geriatria', t: 'Mini-Exame do Estado Mental (MEEM)', h: campo('a', 'Pontuação obtida (0–30)') + sel('b', 'Escolaridade', [['20', 'Analfabeto'], ['25', '1–4 anos'], ['26.5', '5–8 anos'], ['28', '9–11 anos'], ['29', '≥ 12 anos']]),
    c: () => { const s = v('a'), c = +$('#b').value; if (!isFinite(s)) return; return `Pontuação: <b>${s}</b> · ponto de corte para a escolaridade: ${String(c).replace('.', ',')}<br><b>${s < c ? 'Abaixo do esperado: investigar declínio cognitivo' : 'Dentro do esperado para a escolaridade'}</b>`; }},
  cfs: {cat: 'Geriatria', t: 'Escala Clínica de Fragilidade (CFS)', s: [['Nível', [[1, '1 – muito ativo'], [2, '2 – ativo, sem doença ativa'], [3, '3 – bem controlado, doenças tratadas'], [4, '4 – vulnerável: sintomas limitam atividades'], [5, '5 – fragilidade leve: ajuda em AIVD'], [6, '6 – moderada: ajuda em atividades externas e banho'], [7, '7 – grave: dependente para cuidados pessoais'], [8, '8 – muito grave: totalmente dependente, fim de vida próximo'], [9, '9 – doente terminal (expectativa < 6 meses)']]]],
    f: s => s <= 3 ? 'Não frágil' : s === 4 ? 'Pré-frágil / vulnerável' : 'Frágil — considerar na decisão terapêutica e no prognóstico'},
  barthel: {cat: 'Geriatria', t: 'Índice de Barthel (AVD)', s: [['Alimentação', [[10, 'Independente'], [5, 'Precisa de ajuda'], [0, 'Dependente']]], ['Banho', [[5, 'Independente'], [0, 'Dependente']]], ['Higiene pessoal', [[5, 'Independente'], [0, 'Dependente']]], ['Vestir-se', [[10, 'Independente'], [5, 'Precisa de ajuda'], [0, 'Dependente']]], ['Intestino', [[10, 'Continente'], [5, 'Acidente ocasional'], [0, 'Incontinente']]], ['Bexiga', [[10, 'Continente'], [5, 'Acidente ocasional'], [0, 'Incontinente/sonda']]], ['Uso do vaso sanitário', [[10, 'Independente'], [5, 'Precisa de ajuda'], [0, 'Dependente']]], ['Transferência cama–cadeira', [[15, 'Independente'], [10, 'Pouca ajuda'], [5, 'Muita ajuda'], [0, 'Incapaz']]], ['Mobilidade', [[15, 'Anda > 50 m'], [10, 'Anda com ajuda'], [5, 'Cadeira de rodas independente'], [0, 'Imóvel']]], ['Escadas', [[10, 'Independente'], [5, 'Precisa de ajuda'], [0, 'Incapaz']]]],
    f: s => s === 100 ? 'Independente' : s >= 60 ? 'Dependência leve' : s >= 40 ? 'Dependência moderada' : s >= 20 ? 'Dependência grave' : 'Dependência total'},
  epworth: {cat: 'Geriatria', t: 'Escala de sonolência de Epworth', s: ['Sentado e lendo', 'Assistindo TV', 'Sentado, inativo, em local público', 'Passageiro de carro por 1 hora sem parar', 'Deitado à tarde para descansar', 'Sentado conversando com alguém', 'Sentado após almoço sem álcool', 'No carro, parado no trânsito por alguns minutos'].map(q => [q, [[0, 'Nunca cochilaria'], [1, 'Pequena chance'], [2, 'Chance moderada'], [3, 'Grande chance']]]),
    f: s => s <= 10 ? 'Normal' : s <= 15 ? 'Sonolência excessiva leve a moderada' : 'Sonolência excessiva grave — investigar apneia do sono, narcolepsia'},
  // Saúde mental
  fager: {cat: 'Saúde mental', t: 'Fagerström (dependência de nicotina)', s: [['Quanto tempo após acordar fuma o 1º cigarro?', [[3, '≤ 5 min'], [2, '6–30 min'], [1, '31–60 min'], [0, '> 60 min']]], SN('Acha difícil não fumar em locais proibidos?'), ['Qual cigarro mais detestaria deixar?', [[1, 'O primeiro da manhã'], [0, 'Outros']]], ['Quantos cigarros por dia?', [[0, '≤ 10'], [1, '11–20'], [2, '21–30'], [3, '≥ 31']]], SN('Fuma mais nas primeiras horas do dia?'), SN('Fuma mesmo doente, acamado?')],
    f: s => (s <= 2 ? 'Dependência muito baixa' : s <= 4 ? 'Baixa' : s === 5 ? 'Média' : s <= 7 ? 'Elevada' : 'Muito elevada') + (s >= 5 ? ' — considerar terapia de reposição de nicotina e/ou bupropiona/vareniclina' : '')},
  // Pediatria
  cds: {cat: 'Pediatria', t: 'Escala clínica de desidratação (CDS)', s: [['Aparência geral', [[0, 'Normal'], [1, 'Sedento, inquieto ou letárgico, irritável ao toque'], [2, 'Sonolento, flácido, frio, sudoreico, comatoso']]], ['Olhos', [[0, 'Normais'], [1, 'Levemente encovados'], [2, 'Muito encovados']]], ['Mucosas (língua)', [[0, 'Úmidas'], [1, 'Pegajosas'], [2, 'Secas']]], ['Lágrimas', [[0, 'Presentes'], [1, 'Diminuídas'], [2, 'Ausentes']]]],
    f: s => s === 0 ? 'Sem desidratação: plano A (SRO após cada evacuação)' : s <= 4 ? 'Desidratação leve: plano B (SRO 50–100 mL/kg em 4 h)' : 'Desidratação moderada a grave: considerar plano C (hidratação IV)'},
  flacc: {cat: 'Pediatria', t: 'FLACC (dor em crianças não verbais)', s: [['Face', [[0, 'Sem expressão ou sorriso'], [1, 'Careta ocasional, desinteressado'], [2, 'Tremor de queixo frequente, mandíbula cerrada']]], ['Pernas', [[0, 'Relaxadas'], [1, 'Inquietas, tensas'], [2, 'Chutando ou encolhidas']]], ['Atividade', [[0, 'Quieta, posição normal'], [1, 'Contorcendo-se, tensa'], [2, 'Arqueada, rígida, movimentos bruscos']]], ['Choro', [[0, 'Sem choro'], [1, 'Gemidos, queixas ocasionais'], [2, 'Choro contínuo, gritos']]], ['Consolabilidade', [[0, 'Satisfeita, relaxada'], [1, 'Tranquiliza com toque ou conversa'], [2, 'Difícil de consolar']]]],
    f: s => s === 0 ? 'Relaxada e confortável' : s <= 3 ? 'Dor leve' : s <= 6 ? 'Dor moderada' : 'Dor intensa'},
  pesoPed: {cat: 'Pediatria', t: 'Estimativas pediátricas (peso, PA, tubo)', h: campo('a', 'Idade (anos — use 0,5 para 6 meses)'),
    c: () => { const i = v('a'); if (!(i >= 0)) return; const m = i * 12, p = i < 1 ? 0.5 * m + 4 : i <= 5 ? 2 * i + 8 : i <= 12 ? 3 * i + 7 : NaN; if (!isFinite(p)) return 'Para > 12 anos, usar o peso real.'; let s = `Peso estimado (APLS): <b>${fmt(p, 1)} kg</b><br>PAS mínima aceitável: <b>${i < 1 ? 60 : fmt(70 + 2 * Math.min(i, 10), 0)} mmHg</b>`; if (i >= 1) s += `<br>Tubo traqueal: <b>${fmt(i / 4 + 3.5, 1)} com cuff</b> / ${fmt(i / 4 + 4, 1)} sem cuff · fixação ≈ <b>${fmt(i / 2 + 12, 0)} cm</b> na rima labial`; return s + `<br>Bolus de cristaloide: <b>${fmt(10 * p, 0)}–${fmt(20 * p, 0)} mL</b> (10–20 mL/kg)`; }},
  // Obstetrícia
  igUsg: {cat: 'Obstetrícia', t: 'Idade gestacional pelo ultrassom', h: campo('a', 'Data do ultrassom', 'type="date" inputmode="none"') + campo('b', 'IG no ultrassom — semanas') + campo('c', 'IG no ultrassom — dias', 'value="0"'),
    c: () => { const s = $('#a').value, w = v('b'), d = v('c') || 0; if (!s || !(w >= 0)) return; const base = new Date(s + 'T00:00'), ig0 = w * 7 + d, hoje = Math.floor((Date.now() - base) / 864e5) + ig0, dpp = new Date(base.getTime() + (280 - ig0) * 864e5); return `IG hoje: <b>${Math.floor(hoje / 7)} semanas e ${hoje % 7} dias</b><br>DPP: <b>${dpp.toLocaleDateString('pt-BR')}</b>`; }},
  // Farmacologia
  cortic: {cat: 'Farmacologia', t: 'Equivalência de corticoides', h: sel('b', 'Corticoide em uso', [['20', 'Hidrocortisona'], ['25', 'Cortisona'], ['5', 'Prednisona'], ['5.1', 'Prednisolona'], ['4', 'Metilprednisolona'], ['0.75', 'Dexametasona'], ['0.6', 'Betametasona'], ['4.1', 'Deflazacorte (6 mg ≈ 5 mg de prednisona)']]) + campo('a', 'Dose diária (mg)'),
    c: () => { const d = v('a'); let e = parseFloat($('#b').value); if (!(d > 0)) return; if (e === 4.1) e = 6; if (e === 5.1) e = 5; const pred = d / e * 5; const L = [['Hidrocortisona', 20], ['Prednisona', 5], ['Prednisolona', 5], ['Metilprednisolona', 4], ['Dexametasona', 0.75], ['Betametasona', 0.6], ['Deflazacorte', 6]]; return `Equivale a <b>${fmt(pred, 1)} mg de prednisona</b><br>${L.map(([n, x]) => `${n}: <b>${fmt(pred / 5 * x, x < 1 ? 2 : 1)} mg</b>`).join('<br>')}<br><small class="mut">Equivalência anti-inflamatória (glicocorticoide). Hidrocortisona tem efeito mineralocorticoide relevante; dexametasona, nenhum.</small>`; }},
  opioide: {cat: 'Farmacologia', t: 'Conversão de opioides (equivalente de morfina)', h: sel('b', 'Opioide em uso', [['1', 'Morfina VO (mg/dia)'], ['3', 'Morfina IV/SC (mg/dia)'], ['1.5', 'Oxicodona VO (mg/dia)'], ['0.2', 'Tramadol VO (mg/dia)'], ['0.15', 'Codeína VO (mg/dia)'], ['5', 'Hidromorfona VO (mg/dia)'], ['2.4', 'Fentanil transdérmico (mcg/h)']]) + campo('a', 'Dose total em 24 h'),
    c: () => { const d = v('a'), f = parseFloat($('#b').value); if (!(d > 0)) return; const mme = d * f, red = mme * 0.6; return `Equivalente de morfina oral: <b>${fmt(mme, 0)} mg/dia</b><br>Ao trocar de opioide, reduzir 25–50% (tolerância cruzada incompleta): <b>≈ ${fmt(red, 0)} mg/dia de morfina VO</b><br>Morfina IV/SC: ${fmt(red / 3, 0)} mg/dia · Oxicodona VO: ${fmt(red / 1.5, 0)} mg/dia · Fentanil adesivo: ≈ ${fmt(mme / 2.4, 0)} mcg/h (sem redução, já é conservador)<br><small class="mut">${mme >= 90 ? '⚠️ ≥ 90 mg/dia: alto risco de depressão respiratória e overdose. ' : ''}Metadona: conversão não linear — consultar especialista. Prescrever resgate de 10–15% da dose diária.</small>`; }},
  insulina: {cat: 'Farmacologia', t: 'Insulinização inicial (basal-bolus)', h: campo('a', 'Peso (kg)') + sel('b', 'Perfil do paciente', [['0.3', 'Idoso, DRC, baixo peso, risco de hipoglicemia (0,3 U/kg)'], ['0.4', 'Padrão (0,4 U/kg)'], ['0.5', 'Hiperglicemia importante, obeso, corticoide (0,5 U/kg)']]),
    c: () => { const p = v('a'), f = parseFloat($('#b').value); if (!(p > 0)) return; const t = p * f; return `Dose total diária: <b>${fmt(t, 0)} U</b><br>Basal (50%): <b>${fmt(t / 2, 0)} U</b> de NPH (2/3 manhã + 1/3 noite: ${fmt(t / 3, 0)} + ${fmt(t / 6, 0)} U) ou glargina 1x/dia<br>Prandial (50%): <b>${fmt(t / 6, 0)} U</b> de regular/rápida antes de cada refeição<br>Correção: ~1 U para cada ${fmt(1800 / t, 0)} mg/dL acima do alvo (regra do 1800, análogo rápido)`; }}
});
function SN2(q, p) { return [q, [[p, 'Sim'], [0, 'Não']]]; }

/* ===================== Scores ===================== */
const SC_NIV = [['#15803d', 'Baixo'], ['#a16207', 'Atenção'], ['#ea580c', 'Moderado'], ['#dc2626', 'Alto']];
const SC_SEC = [['def', '📖', 'Definição'], ['quando', '⏱️', 'Quando usar'], ['porque', '🎯', 'Por que usar'], ['interp', '📊', 'Como interpretar'], ['lim', '⚠️', 'Limitações e armadilhas'], ['prox', '➡️', 'Próximos passos']];
const scResp = {};
const scB = () => DB.scores?.itens ? DB.scores : { itens: [], especialidades: {} };
const scCor = e => scB().especialidades?.[e] || '#475569';
const scNum = v => Number.isInteger(v) ? String(v) : String(v).replace('.', ',');
function scCalc(s) {
  const r = scResp[s.id] || {}; let tot = 0, falta = 0;
  s.q.forEach((q, k) => { if (q.o) { if (r[k] === undefined) falta++; else tot += q.o[r[k]][0]; } else if (r[k]) tot += q.c; });
  const f = falta ? null : s.f.find(x => x[0] <= tot && tot <= x[1]);
  return { tot, falta, f, nq: s.q.filter(q => q.o).length };
}
const SC_SIG = { glasgow: 'GCS', glasgowped: 'GCSp', rankin: 'mRS', lee: 'RCRI', epworth: 'ESS', wellstep: 'TEP', wellstvp: 'TVP', cfs: 'CFS', cds: 'CDS', pas: 'PAS', edinburgo: 'EPDS', epds: 'EPDS' };
const scSig = s => { if (SC_SIG[s.id]) return SC_SIG[s.id]; const w = s.t.replace(/[—(].*$/, '').split(/\s+/).filter(x => x && !/^(escala|escore|score|índice|indice|teste|classificação|de|do|da|e|o|a)$/i.test(x)); const r = (w[0] || s.t).replace(/[^A-Za-zÀ-ú0-9₂²]/g, '').slice(0, 3); return r[0].toUpperCase() + r.slice(1); };
function scLi(s) {
  return `<li data-t="${esc(norm(s.t + ' ' + s.sub + ' ' + s.esp + ' ' + s.def + ' ' + s.quando))}"><a href="#/m/scores/${s.id}" style="--c:${scCor(s.esp)}"><span class="sc-in">${esc(scSig(s))}</span>
    <span class="sc-lt"><b>${esc(s.t)}</b><small>${esc(s.sub)}</small></span><i>›</i></a></li>`;
}
registrar({
  id: 'scores', nome: 'Scores', icone: '🎚️', cor: '#0b6aa2',
  render(sub) {
    const B = scB(), it = B.itens;
    if (sub[0]) {
      const s = it.find(x => x.id === sub[0]); if (!s) return '<p>Score não encontrado.</p>';
      const c = scCor(s.esp), r = scResp[s.id] || {}, fix = cfg.get('scFix', []).includes(s.id);
      const span = Math.max(1e-9, s.max - s.min);
      return `<div class="sc-cab" style="--c:${c}">${botaoFav('#/m/scores/' + s.id, s.t)}<button class="sc-pin${fix ? ' on' : ''}" id="scPin" aria-label="Fixar no topo" title="Fixar no topo">📌</button>
          <span class="sc-esp">${esc(s.esp)}</span><h1>${esc(s.t)}</h1><p>${esc(s.sub)}</p></div>
        <div class="sc-seg" role="tablist" style="--c:${c}"><button data-v="calc" aria-selected="true">Calcular</button><button data-v="guia" aria-selected="false">Guia clínico</button><button data-v="ref" aria-selected="false">Fontes</button></div>
        <div class="sc-v" id="scVcalc">
          ${s.q.map((q, k) => q.o ? `<fieldset class="sc-q" data-k="${k}"><legend>${esc(q.t)}</legend>${q.o.map(([p, t], j) => `<button type="button" class="sc-o" data-k="${k}" data-j="${j}" aria-pressed="${r[k] === j}"><span>${esc(t)}</span><em>${p > 0 ? '+' : ''}${scNum(p)}</em></button>`).join('')}</fieldset>`
            : `<button type="button" class="sc-c" data-k="${k}" aria-pressed="${!!r[k]}"><span class="sc-sw"></span><span>${esc(q.t)}</span><em>${q.c > 0 ? '+' : ''}${scNum(q.c)}</em></button>`).join('')}
          <div class="sc-escala">${s.f.map(f => `<span style="flex:${Math.max(0.6, (f[1] - f[0] + (Number.isInteger(f[0]) ? 1 : 0.5)))};background:${SC_NIV[f[3]][0]}" title="${esc(f[2])}"><b>${scNum(f[0])}${f[1] !== f[0] ? '–' + scNum(f[1]) : ''}</b></span>`).join('')}<i id="scMk" hidden></i></div>
          <div class="sc-acts"><button class="bt sec" id="scLimpa">Limpar</button><button class="bt" id="scCopia">Copiar resultado</button></div>
        </div>
        <div class="sc-v" id="scVguia" hidden>
          ${SC_SEC.map(([k, ic, t]) => `<section class="sc-card"><h3><span>${ic}</span>${t}</h3><p>${esc(s[k])}</p>${k === 'interp' ? `<table class="sc-tab">${s.f.map(f => `<tr><td><b style="background:${SC_NIV[f[3]][0]}">${scNum(f[0])}${f[1] !== f[0] ? '–' + scNum(f[1]) : ''}</b></td><td><b>${esc(f[2])}</b><br>${esc(f[4])}</td></tr>`).join('')}</table>` : ''}</section>`).join('')}
        </div>
        <div class="sc-v" id="scVref" hidden><ol class="sc-refs">${s.ref.map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="aviso">${esc(B.fonte || '')}</p></div>
        <div class="sc-res" id="scRes" style="--c:${c}"></div>`;
    }
    const fix = cfg.get('scFix', []).map(id => it.find(x => x.id === id)).filter(Boolean);
    const g = {}; it.forEach(s => (g[s.esp] = g[s.esp] || []).push(s));
    return `<div class="rx-top"><h1>Scores</h1><span>${it.length} escores</span></div>
      <input id="scQ" class="ex-q" type="search" placeholder="Nome, doença ou especialidade (ex.: sepse, AVC)" autocomplete="off">
      <nav class="sc-esps" id="scE"><button class="on" data-e="">Todos</button>${Object.keys(B.especialidades).filter(e => g[e]).map(e => `<button data-e="${esc(e)}" style="--c:${scCor(e)}">${esc(e)}</button>`).join('')}</nav>
      ${fix.length ? `<section class="sc-gr" id="scFx"><h3>📌 Fixados</h3><ul class="sc-lst">${fix.map(scLi).join('')}</ul></section>` : `<p class="sc-dica">Dica: toque em 📌 dentro de um score para fixá-lo no topo.</p>`}
      <div id="scL">${Object.keys(B.especialidades).filter(e => g[e]).map(e => `<section class="sc-gr" data-e="${esc(e)}"><h3 style="color:${scCor(e)}">${esc(e)}</h3><ul class="sc-lst">${g[e].sort((a, b) => a.t.localeCompare(b.t, 'pt')).map(scLi).join('')}</ul></section>`).join('')}</div>
      <p class="rx-nada" id="scN" hidden>Nenhum score encontrado.</p>`;
  },
  depois(sub) {
    const it = scB().itens;
    if (sub[0]) {
      const s = it.find(x => x.id === sub[0]); if (!s) return;
      const r = scResp[s.id] = scResp[s.id] || {};
      const res = () => {
        const { tot, falta, f, nq } = scCalc(s), el = $('#scRes'), mk = $('#scMk');
        if (falta) { el.className = 'sc-res'; el.innerHTML = `<div class="sc-pend"><b>${nq - falta}/${nq}</b><span>Responda todos os itens com opções para ver o resultado</span></div>`; mk.hidden = true; return; }
        const [cor, nv] = SC_NIV[f[3]];
        el.className = 'sc-res ok'; el.style.setProperty('--n', cor);
        el.innerHTML = `<div class="sc-num"><b>${scNum(tot)}</b><small>pontos</small></div><div class="sc-txt"><span>${esc(nv)}</span><b>${esc(f[2])}</b><p>${esc(f[4])}</p></div>`;
        mk.hidden = false; mk.style.left = `${Math.min(100, Math.max(0, (tot - s.min) / Math.max(1e-9, s.max - s.min) * 100))}%`;
      };
      $('#scVcalc').onclick = e => {
        const o = e.target.closest('.sc-o'), c = e.target.closest('.sc-c');
        if (o) { const k = +o.dataset.k, j = +o.dataset.j; r[k] = j; $$(`.sc-o[data-k="${k}"]`).forEach(b => b.setAttribute('aria-pressed', b === o)); res(); }
        else if (c) { const k = +c.dataset.k; r[k] = !r[k]; c.setAttribute('aria-pressed', !!r[k]); res(); }
      };
      $('#scLimpa').onclick = () => { Object.keys(r).forEach(k => delete r[k]); $$('.sc-o,.sc-c').forEach(b => b.setAttribute('aria-pressed', 'false')); res(); window.scrollTo(0, 0); };
      $('#scCopia').onclick = () => {
        const { tot, falta, f } = scCalc(s); if (falta) return toast('Responda todos os itens primeiro');
        const itens = s.q.map((q, k) => q.o ? `• ${q.t}: ${q.o[r[k]][1]} (${scNum(q.o[r[k]][0])})` : r[k] ? `• ${q.t} (${q.c > 0 ? '+' : ''}${scNum(q.c)})` : '').filter(Boolean);
        copiarTexto(`${s.t}: ${scNum(tot)} pontos — ${f[2]}\n${f[4]}\n\n${itens.join('\n')}`, 'Resultado copiado');
      };
      $('#scPin').onclick = () => { let l = cfg.get('scFix', []); const on = !l.includes(s.id); l = on ? [s.id, ...l] : l.filter(x => x !== s.id); cfg.set('scFix', l); $('#scPin').classList.toggle('on', on); toast(on ? 'Fixado no topo da lista' : 'Removido dos fixados'); };
      $$('.sc-seg button').forEach(b => b.onclick = () => { $$('.sc-seg button').forEach(x => x.setAttribute('aria-selected', x === b)); ['calc', 'guia', 'ref'].forEach(v => $('#scV' + v).hidden = v !== b.dataset.v); $('#scRes').hidden = b.dataset.v !== 'calc'; });
      res(); return;
    }
    let esp = '';
    const f = () => {
      const t = norm($('#scQ').value).trim().split(/\s+/).filter(Boolean); let n = 0;
      $$('#scL li').forEach(li => { const v = t.every(x => li.dataset.t.includes(x)) && (!esp || li.closest('.sc-gr').dataset.e === esp); li.hidden = !v; n += v; });
      $$('#scL .sc-gr').forEach(g => g.hidden = !$$('li', g).some(li => !li.hidden));
      const fx = $('#scFx'); if (fx) fx.hidden = !!(t.length || esp);
      $('#scN').hidden = n > 0;
    };
    $('#scQ').oninput = f;
    $('#scE').onclick = e => { const b = e.target.closest('button'); if (!b) return; esp = b.dataset.e; $$('#scE button').forEach(x => x.classList.toggle('on', x === b)); f(); };
  }
});
