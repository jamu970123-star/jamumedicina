/* Ícones de linha (SVG) e paleta dos módulos */
const ICONES = {
  especialidades: '<path d="M5 3v5a6 6 0 0 0 12 0V3"/><path d="M11 14v1a5 5 0 0 0 10 0v-2"/><circle cx="21" cy="11" r="2" class="d"/>',
  flashcards: '<rect x="3" y="7" width="14" height="14" rx="2" class="d"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
  diagnapp: '<circle cx="10" cy="10" r="7" class="d"/><path d="m21 21-5.5-5.5"/><path d="M6 10h1.5l1.2-2.2 2 4.4 1.3-2.2H14"/>',
  bulas: '<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)" class="d"/><path d="m8.5 8.5 7 7"/>',
  doses: '<path d="M10 2h4"/><path d="M9 5h6l1 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8z" class="d"/><path d="M8 12h4M8 16h4"/>',
  hidro: '<path d="M12 2.5S6 9 6 13.5a6 6 0 0 0 12 0C18 9 12 2.5 12 2.5z" class="d"/><path d="M9 14h6M12 11v6"/>',
  iot: '<path d="M12 4v8M12 12l-3 2M12 12l3 2"/><path d="M8.5 7C6 7 3 11 3 17c0 2 1 3 3 3 2.5 0 3.5-2 3.5-4V9a2 2 0 0 0-1-2z" class="d"/><path d="M15.5 7C18 7 21 11 21 17c0 2-1 3-3 3-2.5 0-3.5-2-3.5-4V9a2 2 0 0 1 1-2z" class="d"/>',
  pcr: '<path d="M13 2 4 14h7l-1 8 9-12h-7z" class="d"/>',
  infusoes: '<path d="M8 2h8v4H8z"/><path d="M9 6h6v9a3 3 0 0 1-6 0z" class="d"/><path d="M12 18v4M9 10h3"/>',
  crescimento: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-6"/><path d="M15 8h5v5"/>',
  gaso: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 14 4-5"/><circle cx="12" cy="14" r="1.5" class="d"/>',
  atb: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" class="d"/><path d="m9 12 2 2 4-4"/>',
  proced: '<circle cx="6" cy="6" r="3" class="d"/><circle cx="6" cy="18" r="3" class="d"/><path d="M8.1 8.1 20 20M8.1 15.9 20 4"/>',
  noticias: '<rect x="3" y="4" width="18" height="16" rx="2" class="d"/><path d="M7 8h10M7 12h10M7 16h6"/>',
  interacoes: '<circle cx="9" cy="12" r="6" class="d"/><circle cx="15" cy="12" r="6" class="d"/>',
  calc: '<rect x="5" y="2" width="14" height="20" rx="2" class="d"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h.01M12 18.5h.01M16 18.5h.01"/>',
  prescricoes: '<rect x="5" y="4" width="14" height="18" rx="2" class="d"/><path d="M9 2h6v4H9zM9 12h6M9 16h4"/>',
  exames: '<path d="M9 2h6M10 2v6l-5 9.5A2 2 0 0 0 6.8 20.5h10.4a2 2 0 0 0 1.8-3L14 8V2"/><path class="d" d="M7.5 14h9l2 3.5a2 2 0 0 1-1.8 3H6.8a2 2 0 0 1-1.8-3z" stroke="none"/><path d="M7.5 14h9"/>',
  cid: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" class="d"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  cardio: '<path d="M12 20s-8-4.5-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.5 12 20 12 20z" class="d"/><path d="M3 12h4l1.5-2.5 3 5 1.5-2.5h8"/>',
  precos: '<circle cx="12" cy="12" r="9" class="d"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.6 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>',
  vacinas: '<path d="m18 2 4 4M19 5l-3 3"/><path d="M16 8 7 17l-2.5.5L5 15l9-9"/><path d="M13 5l6 6M9 11l2 2M11 9l2 2M4.5 17.5 2 20"/>',
  checklists: '<path d="m3.5 6 2 2 3-3M3.5 13l2 2 3-3M12 7h9M12 14h9M12 20h9M4 20h4"/>',
  notas: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" class="d"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  inicio: '<path d="M3 11 12 3l9 8"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  favoritos: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>',
  ajustes: '<path d="M4 6h9M19 6h1M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="16" cy="6" r="2.2"/><circle cx="9" cy="12" r="2.2"/><circle cx="17" cy="18" r="2.2"/>',
  claro: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  escuro: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  atualizar: '<path d="M20 11a8 8 0 0 0-14.5-4.5L3 9"/><path d="M3 4v5h5"/><path d="M4 13a8 8 0 0 0 14.5 4.5L21 15"/><path d="M21 20v-5h-5"/>'
};
// [fundo pastel, cor do ícone]
const CORES = {
  especialidades: ['#d5f5e3', '#1e8a5a'], flashcards: ['#e3e4fd', '#4f52c9'], diagnapp: ['#fdefc8', '#b7791f'], bulas: ['#fde0ec', '#c03d7b'],
  doses: ['#ffe4d2', '#d1661f'], hidro: ['#d6effc', '#1f7fb8'], iot: ['#d3f3ee', '#178f80'], pcr: ['#fddcdc', '#d23b3b'],
  infusoes: ['#dce8fe', '#3667d6'], crescimento: ['#ebe1fd', '#7444d0'], gaso: ['#fcdde3', '#c62a4c'], atb: ['#dcf6dc', '#2f8f3a'],
  proced: ['#e4e9f0', '#4d5d73'], noticias: ['#d9edf9', '#2278ad'], interacoes: ['#f2e1fb', '#9440c4'], calc: ['#d4f1ec', '#1f8072'],
  prescricoes: ['#dbe5fd', '#2f5bd0'], exames: ['#e9e0fc', '#6c3fcf'], cid: ['#e6eaef', '#52606f'], cardio: ['#fcdada', '#c62828'],
  precos: ['#d9f4df', '#25853f'], vacinas: ['#d2f2f7', '#1a8aa0'], checklists: ['#e1e2fb', '#4545c0'], notas: ['#fbf0c6', '#a77c0c']
};
const ico = n => ICONES[n] ? `<svg class="svgi" viewBox="0 0 24 24" aria-hidden="true">${ICONES[n]}</svg>` : '';
