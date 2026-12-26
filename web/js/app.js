import * as E from './engine.js';
import { CALCULATORS, byId, f } from './calculators.js';
import { reportPdf, boqPdf, planningPdf } from './pdf.js';
import { saveFile, slug } from './files.js';
import { ART, TONES } from './art.js';

// ───────── utilitaires ─────────
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pn = (s) => { const x = parseFloat(String(s).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(x) ? x : 0; };
const dec = (x) => String(x).replace('.', ',');
const store = {
  get(k, d) { try { const x = localStorage.getItem('structura:' + k); return x ? JSON.parse(x) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('structura:' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};
const debounce = (fn, ms = 120) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const today = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 9);

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}
async function out(name, data, mime) {
  const st = await saveFile(name, data, mime);
  if (st !== 'cancelled') toast(st === 'downloaded' ? `Fichier créé : ${name}` : 'Fichier prêt');
}

const ICONS = {
  home: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2"/>',
  boq: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  site: '<path d="M4 18h16M6 18v-3a6 6 0 0 1 12 0v3M12 9V6M10 6h4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M12 17h.01"/>',
  pdf: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
  dxf: '<path d="M4 20 20 4M4 4h6v6H4zM14 14h6v6h-6z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  more: '<circle cx="5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="19" cy="12" r="1.7" fill="currentColor"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
  spark: '<path d="M11 3l1.9 5.6L18.5 10.5 12.9 12.4 11 18l-1.9-5.6L3.5 10.5l5.6-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  csv: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16"/>',
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;

// ───────── navigation ─────────
const SIDE = [
  ['#/', 'Accueil', 'home'], ['#/calc/poutre', 'Poutre', null, '▬'], ['#/calc/poteau', 'Poteau', null, '▮'], ['#/calc/semelle', 'Semelle', null, '◺'],
  ['#/calc/dalle', 'Dalle', null, '▭'], ['#/calc/escalier', 'Escalier', null, '⌗'], ['#/calc/agglos', 'Agglos', null, '▦'], ['#/calc/mortier', 'Mortier', null, '◬'], ['#/metres', 'Métrés & devis', 'boq'],
  ['#/chantier/beton', 'Formulation béton', null, '◍'], ['#/chantier/planning', 'Planning', null, '▤'], ['#/chantier/unites', 'Convertisseur', null, '⇄'],
  ['#/rapports', 'Rapports', 'pdf'], ['#/aide', 'Aide & méthode', 'help'],
];
const TABS = [['#/', 'Accueil', 'home', 'accueil'], ['#/calc', 'Calculs', 'calc', 'calc'], ['#/rapports', 'Rapports', 'pdf', 'rapports'], ['#/plus', 'Plus d’options', 'more', 'plus']];
const tabOf = (root) => ({ calc: 'calc', rapports: 'rapports', plus: 'plus', aide: 'plus' }[root] || 'accueil');
const profile = () => store.get('profile', { name: '' });

function buildNav(route) {
  const [root] = route;
  $('#side').innerHTML = `<div class="brand"><img class="logoimg" src="icons/icon-192.png" alt=""><div><b>MêBO</b><small>Surfaces · Volumes · Matériaux</small></div></div>` +
    SIDE.map(([href, label, ic, glyph]) => `<a href="${href}" class="${('#/' + route.join('/')) === href || (href === '#/' && !root) ? 'on' : ''}">${ic ? icon(ic) : `<span class="glyph">${glyph}</span>`}<span>${label}</span></a>`).join('');
  $('#tabs').innerHTML = TABS.map(([href, label, ic, key]) => `<a href="${href}" class="${tabOf(root) === key ? 'on' : ''}">${icon(ic)}<span>${label}</span></a>`).join('');
  const ini = ((profile().name || 'S').trim()[0] || 'S').toUpperCase();
  const seen = store.get('notifSeen', false);
  $('#top').innerHTML = `<span class="apptitle"><img class="logoimg" src="icons/icon-192.png" alt="">MêBO</span><div class="topbtns"><button class="roundbtn" id="bell" aria-label="Notifications">${icon('bell')}${seen ? '' : '<i class="dot"></i>'}</button><button class="avatar" id="avatar" aria-label="Profil">${esc(ini)}</button></div>`;
  $('#bell').onclick = notifSheet; $('#avatar').onclick = profileSheet;
}

// ───────── thème (auto / clair / sombre) ─────────
const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const pref = store.get('theme', 'auto');
  const dark = pref === 'dark' || (pref === 'auto' && mq && mq.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#14171f' : '#f4f2ee';
}
if (mq && mq.addEventListener) mq.addEventListener('change', applyTheme);
const THEMES = [['auto', 'Automatique', 'Suit le réglage de votre appareil'], ['light', 'Clair', 'Fond crème, idéal en plein jour'], ['dark', 'Sombre', 'Repose les yeux, économise la batterie']];
function themeSheet() {
  const cur = store.get('theme', 'auto');
  openSheet(`<h3>Apparence</h3><div class="rows">${THEMES.map(([k, l, d]) => `<button class="srow opt ${k === cur ? 'sel' : ''}" data-th="${k}"><div><b>${l}</b><small>${d}</small></div><span class="radio"></span></button>`).join('')}</div>`);
  $$('[data-th]').forEach((b) => { b.onclick = () => { store.set('theme', b.dataset.th); applyTheme(); closeSheet(); if (location.hash.startsWith('#/plus')) plusView(); }; });
}
const themeName = () => ({ auto: 'Automatique', light: 'Clair', dark: 'Sombre' }[store.get('theme', 'auto')]);

// ───────── fenêtres (sheets) ─────────
function openSheet(html) {
  const sh = $('#sheet');
  sh.innerHTML = `<div class="sheetbox" role="dialog"><i class="grab"></i>${html}</div>`;
  sh.hidden = false;
  sh.onclick = (e) => { if (e.target === sh) closeSheet(); };
  $$('[data-close]', sh).forEach((b) => { b.onclick = closeSheet; });
}
function closeSheet() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; }
function notifSheet() {
  store.set('notifSeen', true); $('#bell .dot')?.remove();
  openSheet(`<h3>Notifications</h3><div class="rows">
    <div class="nrow"><span class="nic">👋</span><div><b>Bienvenue dans MêBO</b><small>Tous vos calculs fonctionnent hors ligne et restent sur votre appareil.</small></div></div>
    <div class="nrow"><span class="nic">📐</span><div><b>Astuce : métrés automatiques</b><small>Après un calcul, touchez « Ajouter au métré » pour remplir votre devis.</small></div></div>
    <div class="nrow"><span class="nic">📄</span><div><b>Exports PDF et DXF</b><small>Chaque calcul produit une note de calcul PDF et un plan DXF.</small></div></div></div>
    <button class="primary wide" data-close>Fermer</button>`);
}
function profileSheet() {
  openSheet(`<h3>Votre profil</h3><label class="fld"><span>Votre prénom</span><input id="pf-name" value="${esc(profile().name)}" placeholder="Ex. Sané" autocomplete="given-name"></label>
    <button class="primary wide" id="pf-save">Enregistrer</button>`);
  $('#pf-save').onclick = () => { store.set('profile', { name: $('#pf-name').value.trim() }); closeSheet(); render(); };
}
function fabSheet() {
  const row = (href, key, label, sub) => `<a class="srow" href="${href}" data-close>${tileMini(key)}<div><b>${label}</b><small>${sub}</small></div>${icon('chev', 'chev')}</a>`;
  openSheet(`<h3>Raccourcis</h3><div class="rows">
    ${row('#/metres', 'devis', 'Métré rapide', 'Volumes, coffrage et acier d’un élément')}
    ${row('#/chantier/beton', 'beton', 'Dosage du béton', 'Ciment, sable, gravier, eau')}
    ${row('#/chantier/unites', 'unites', 'Convertisseur', 'kN, MPa, m², kgf…')}
    ${row('#/chantier/planning', 'planning', 'Planning', 'Diagramme de Gantt')}</div>`);
  $$('#sheet [data-close]').forEach((a) => a.addEventListener('click', closeSheet));
}
const tone = (key) => { const [a, b, dark] = TONES[key] || ['#eee', '#fff', false]; return { a, b, dark }; };
const tileMini = (key) => { const t = tone(key); return `<span class="tmini" style="--a:${t.a};--b:${t.b}">${ART[key] || ''}</span>`; };

const view = () => $('#view');
let carTimer = null;

function render() {
  clearInterval(carTimer);
  const route = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
  buildNav(route);
  const [root, sub] = route;
  if ($('#sheet') && !$('#sheet').hidden) closeSheet();
  window.scrollTo(0, 0);
  if (!root) return home();
  if (root === 'calc') return sub && byId(sub) ? calcView(sub) : calcList();
  if (root === 'metres') return metresView();
  if (root === 'chantier') return chantierView(sub || 'beton');
  if (root === 'rapports') return rapportsView();
  if (root === 'plus') return plusView();
  if (root === 'aide') return aideView();
  return home();
}

// ───────── accueil ─────────
function tile(href, key, label) {
  const t = tone(key);
  return `<a class="tile2 ${t.dark ? 'dark' : ''}" style="--a:${t.a};--b:${t.b}" href="${href}"><span class="art">${ART[key]}</span><b>${label}</b></a>`;
}
const BANNERS = [
  { a: '#3560a8', b: '#5d85c6', ic: 'calc', title: 'Bâtiment', sub: 'Dimensionnez votre ouvrage', href: '#/calc', tag: 'NOUVEAU' },
  { a: '#cf8d2b', b: '#e5b061', ic: 'boq', title: 'Devis & métrés', sub: 'Quantités, prix et export PDF', href: '#/metres', tag: 'NOUVEAU' },
  { a: '#4a45d4', b: '#7370ef', ic: 'site', title: 'Planning de chantier', sub: 'Diagramme de Gantt en 1 minute', href: '#/chantier/planning' },
  { a: '#e0704a', b: '#f2a587', ic: 'pdf', title: 'Notes de calcul', sub: 'PDF et plans DXF à partager', href: '#/rapports' },
];
function home() {
  const nm = profile().name;
  view().innerHTML = `
  <h1 class="hello">Bonjour${nm ? ', ' + esc(nm) : ''} !</h1>
  <div class="carousel" id="car">${BANNERS.map((b) => `<a class="banner" style="--a:${b.a};--b:${b.b}" href="${b.href}"><span class="btile">${icon(b.ic)}</span>${b.tag ? `<span class="pill">${b.tag}</span>` : ''}<span class="bt"><b>${b.title}</b><small>${b.sub}</small></span><span class="go">${icon('arrow')}</span></a>`).join('')}</div>
  <div class="dots" id="dots">${BANNERS.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
  <h2>Outils rapides</h2>
  <div class="tgrid">
    ${tile('#/calc/escalier', 'escalier', 'Calcul d’Escalier')}${tile('#/metres', 'devis', 'Devis & Métrés')}
    ${tile('#/chantier/beton', 'beton', 'Dosage Béton')}${tile('#/calc/poteau', 'poteau', 'Calcul Poteau')}
    ${tile('#/calc/poutre', 'poutre', 'Calcul Poutre')}${tile('#/calc/semelle', 'semelle', 'Calcul Semelle')}
    ${tile('#/calc/dalle', 'dalle', 'Calcul Dalle')}${tile('#/calc/agglos', 'agglos', 'Calcul Agglos')}
    ${tile('#/calc/mortier', 'mortier', 'Calcul Mortier')}${tile('#/chantier/planning', 'planning', 'Planning chantier')}
    ${tile('#/chantier/unites', 'unites', 'Convertisseur d’unités')}
  </div>
  <p class="foot">Outil de pré-dimensionnement : tous les résultats doivent être vérifiés par un ingénieur qualifié avant exécution.</p>`;
  const car = $('#car'), dots = $$('#dots i');
  const idx = () => { const w = car.firstElementChild.getBoundingClientRect().width + 14; return Math.max(0, Math.min(BANNERS.length - 1, Math.round(car.scrollLeft / w))); };
  car.addEventListener('scroll', debounce(() => dots.forEach((d, i) => d.classList.toggle('on', i === idx())), 40));
  carTimer = setInterval(() => {
    if (location.hash && location.hash !== '#/') return;
    const w = car.firstElementChild.getBoundingClientRect().width + 14, next = (idx() + 1) % BANNERS.length;
    car.scrollTo({ left: next * w, behavior: 'smooth' });
  }, 5000);
}

function calcList() {
  const grp = (g) => CALCULATORS.filter((c) => c.group === g).map((c) => tile('#/calc/' + c.id, c.id, 'Calcul ' + c.title.replace('Semelle isolée', 'Semelle').replace('Dalle pleine', 'Dalle'))).join('');
  view().innerHTML = `<h1 class="ptitle">Calculs</h1><p class="sub">Béton armé (BAEL) et maçonnerie.</p>
  <h2>Structure</h2><div class="tgrid">${grp('structure')}</div>
  <h2>Maçonnerie</h2><div class="tgrid">${grp('maconnerie')}</div>
  <h2>Autres outils</h2><div class="tgrid">${tile('#/chantier/beton', 'beton', 'Dosage Béton')}${tile('#/chantier/unites', 'unites', 'Convertisseur d’unités')}</div>`;
}

// ───────── rapports ─────────
function pdfOfCalc(c, v, rep) {
  const inputs = c.fields.map((fd) => [fd.label, displayValue(fd, v[fd.k]), fd.unit || '']);
  return out(`${slug(c.title)}-note-de-calcul.pdf`, reportPdf({ title: 'Note de calcul — ' + c.title, subtitle: new Date().toLocaleDateString('fr-FR'), inputs, ...rep }), 'application/pdf');
}
function rapportsView() {
  const cards = [];
  CALCULATORS.forEach((c) => {
    const saved = store.get('calc:' + c.id, null);
    if (!saved || !Object.keys(saved).length) return;
    const v = Object.fromEntries(c.fields.map((fd) => [fd.k, saved[fd.k] ?? fd.def]));
    try {
      const r = c.run(v), rep = c.report(r, v);
      cards.push({ key: c.id, title: 'Note de calcul — ' + c.title, sub: rep.kpis.map((k) => `${k[0]} : ${k[1]}`).join(' · '), href: '#/calc/' + c.id, pdf: () => pdfOfCalc(c, v, rep) });
    } catch { /* données invalides ignorées */ }
  });
  const b = boq();
  if (b.lines.length) { const t = E.boqTotals(b.lines, b.tva); cards.push({ key: 'devis', title: 'Devis quantitatif' + (b.project.name ? ' — ' + b.project.name : ''), sub: `${b.lines.length} ligne(s) · TTC ${f(t.total, 0)} ${b.currency}`, href: '#/metres', pdf: () => out('devis.pdf', boqPdf({ project: b.project, lines: b.lines, totals: t, currency: b.currency, tva: b.tva }), 'application/pdf') }); }
  const pl = store.get('plan', null);
  if (pl && pl.tasks.length) { const sch = E.schedule(pl.tasks, pl.start, pl.perWeek); cards.push({ key: 'planning', title: 'Planning — ' + pl.name, sub: `${pl.tasks.length} tâches · ${sch.days} jours`, href: '#/chantier/planning', pdf: () => out(`${slug(pl.name)}-planning.pdf`, planningPdf({ title: 'Planning — ' + pl.name, ...sch }), 'application/pdf') }); }
  view().innerHTML = `<h1 class="ptitle">Rapports</h1><p class="sub">Vos derniers calculs, devis et plannings, prêts à exporter.</p>` +
    (cards.length ? `<div class="rlist">${cards.map((c, i) => `<div class="rcard">${tileMini(c.key)}<div class="rinfo"><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></div><div class="rbtns"><a class="btn" href="${c.href}">Ouvrir</a><button class="primary" data-r="${i}">${icon('pdf')} PDF</button></div></div>`).join('')}</div>`
      : `<div class="card empty2"><span class="art">${ART.rapports}</span><b>Aucun rapport pour l’instant</b><small>Lancez un calcul, un devis ou un planning : il apparaîtra ici.</small><a class="btn primary" href="#/calc">Commencer un calcul</a></div>`);
  $$('[data-r]').forEach((bt) => { bt.onclick = () => cards[+bt.dataset.r].pdf(); });
}

// ───────── plus d'options ─────────
function plusView() {
  const row = (href, key, label, sub) => `<a class="srow card" href="${href}">${tileMini(key)}<div><b>${label}</b><small>${sub}</small></div>${icon('chev', 'chev')}</a>`;
  view().innerHTML = `<h1 class="ptitle">Plus d’options</h1>
  <div class="rows">
    ${row('#/metres', 'devis', 'Métrés & devis', 'Construire et exporter un devis (PDF, CSV)')}
    ${row('#/chantier/beton', 'beton', 'Formulation du béton', 'Dosage et quantités de matériaux')}
    ${row('#/chantier/planning', 'planning', 'Planning de chantier', 'Diagramme de Gantt et jours ouvrés')}
    ${row('#/chantier/unites', 'unites', 'Convertisseur d’unités', 'Longueur, force, pression, moment…')}
    <a class="srow card" href="#/aide"><span class="tmini plain">${icon('help')}</span><div><b>Aide & méthode</b><small>Normes, hypothèses et limites</small></div>${icon('chev', 'chev')}</a>
    <button class="srow card" id="pl-theme"><span class="tmini plain">${icon('moon')}</span><div><b>Apparence</b><small>${themeName()}</small></div>${icon('chev', 'chev')}</button>
    <button class="srow card" id="pl-prof"><span class="tmini plain">${icon('user')}</span><div><b>Mon profil</b><small>${profile().name ? esc(profile().name) : 'Ajouter mon prénom'}</small></div>${icon('chev', 'chev')}</button>
    <button class="srow card danger" id="pl-reset"><span class="tmini plain">${icon('trash')}</span><div><b>Effacer mes données</b><small>Supprime calculs, devis et planning de cet appareil</small></div></button>
  </div><p class="foot">MêBO 1.0 · fonctionne hors ligne</p>`;
  $('#pl-theme').onclick = themeSheet;
  $('#pl-prof').onclick = profileSheet;
  $('#pl-reset').onclick = () => { if (confirm('Effacer tous vos calculs, devis et plannings enregistrés sur cet appareil ?')) { try { Object.keys(localStorage).filter((k) => k.startsWith('structura:')).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ } toast('Données effacées'); render(); } };
}

// ───────── formulaire générique ─────────
function fieldHtml(fd, val, prefix) {
  const id = `${prefix}-${fd.k}`;
  if (fd.type === 'select') {
    return `<label class="fld" for="${id}"><span>${fd.label}</span><select id="${id}" data-k="${fd.k}">${fd.options.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  }
  return `<label class="fld" for="${id}"><span>${fd.label}</span><div class="inp"><input id="${id}" data-k="${fd.k}" inputmode="decimal" autocomplete="off" value="${esc(dec(val))}">${fd.unit ? `<em>${fd.unit}</em>` : ''}</div></label>`;
}
function readForm(fields, root) {
  const v = {};
  fields.forEach((fd) => {
    const el = $(`[data-k="${fd.k}"]`, root);
    if (!el) { v[fd.k] = fd.def; return; }
    v[fd.k] = fd.type === 'select' ? (typeof fd.options[0][0] === 'number' ? Number(el.value) : el.value) : pn(el.value);
  });
  return v;
}
const displayValue = (fd, v) => (fd.type === 'select' ? (fd.options.find(([o]) => String(o) === String(v)) || ['', v])[1] : dec(v));

// ───────── calculateur ─────────
function calcView(id) {
  const c = byId(id);
  const saved = store.get('calc:' + id, {});
  const vals = Object.fromEntries(c.fields.map((fd) => [fd.k, saved[fd.k] ?? fd.def]));
  const main = c.fields.filter((x) => !x.adv), adv = c.fields.filter((x) => x.adv);
  view().innerHTML = `
  <div class="pagehead"><a class="back" href="#/calc">‹ Calculs</a><h1>${tileMini(c.id)}${c.title}</h1><p class="sub">${c.desc}</p></div>
  <div id="kpis"></div>
  <div class="split">
    <form class="card form" id="form" onsubmit="return false">
      ${main.map((fd) => fieldHtml(fd, vals[fd.k], 'f')).join('')}
      ${adv.length ? `<details><summary>Options avancées</summary>${adv.map((fd) => fieldHtml(fd, vals[fd.k], 'f')).join('')}</details>` : ''}
      <button type="button" class="ghost" id="reset">Valeurs par défaut</button>
    </form>
    <div id="res" class="res"></div>
  </div>`;
  let last = null;
  const update = () => {
    const v = readForm(c.fields, view());
    store.set('calc:' + id, v);
    const res = $('#res');
    try {
      const r = c.run(v), rep = c.report(r, v);
      last = { v, r, rep };
      $('#kpis').innerHTML = `<div class="kpis sticky">${rep.kpis.map(([a, b, s]) => `<div class="kpi"><small>${a}</small><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>`;
      res.innerHTML = `
      ${rep.warnings.length ? `<div class="warn">${rep.warnings.map((w) => `<p>⚠ ${esc(w)}</p>`).join('')}</div>` : ''}
      ${rep.sections.map((s) => `<div class="card sec"><h3>${s.title}</h3><table>${s.rows.map(([a, b, u]) => `<tr><td>${a}</td><td class="v">${esc(b)}</td><td class="u">${u || ''}</td></tr>`).join('')}</table></div>`).join('')}
      <div class="actions">
        <button class="primary" id="b-pdf">${icon('pdf')} Note de calcul PDF</button>
        ${c.dxf ? `<button id="b-dxf">${icon('dxf')} Plan DXF</button>` : ''}
        <div class="addm">${c.boqLines ? '' : '<input id="cnt" inputmode="numeric" value="1" aria-label="Nombre d’éléments">'}<button id="b-met">${icon('plus')} Ajouter au ${c.boqLines ? 'devis' : 'métré'}</button></div>
      </div>
      <details class="notes"><summary>Hypothèses et méthode</summary>${rep.notes.map((n) => `<p>${esc(n)}</p>`).join('')}</details>`;
      $('#b-pdf').onclick = () => {
        pdfOfCalc(c, v, rep);
      };
      if (c.dxf) $('#b-dxf').onclick = () => out(`${slug(c.title)}.dxf`, c.dxf(r, v).toString(), 'application/dxf');
      $('#b-met').onclick = () => {
        if (c.boqLines) {
          const b = boq(); c.boqLines(v, r).forEach((l) => b.lines.push({ id: uid(), pu: 0, ...l })); store.set('boq', b);
          toast(`Ajouté au devis (${c.boqLines(v, r).length} lignes)`); return;
        }
        const m = c.metre(v, r), n = Math.max(1, Math.round(pn($('#cnt').value) || 1));
        addMetreToBoq({ ...m, vol: E.r(m.vol * n, 3), coff: E.r(m.coff * n, 2), acier: E.r(m.acier * n, 1), count: n });
        toast('Ajouté au devis (3 lignes)');
      };
    } catch (e) {
      $('#kpis').innerHTML = '';
      res.innerHTML = `<div class="warn"><p>Données invalides : ${esc(e.message)}</p></div>`;
    }
  };
  const form = $('#form');
  form.addEventListener('input', debounce(update));
  form.addEventListener('change', update);
  $('#reset').onclick = () => { store.set('calc:' + id, {}); calcView(id); };
  update();
}

// ───────── métrés & devis ─────────
const defaultBoq = () => ({ project: { name: '', client: '', date: today() }, currency: 'FCFA', tva: 18, lines: [] });
const boq = () => store.get('boq', defaultBoq());
function addMetreToBoq(m) {
  const b = boq();
  const nm = `${m.label}${m.count > 1 ? ` (×${m.count})` : ''}`;
  b.lines.push({ id: uid(), label: `Béton — ${nm}`, unit: 'm³', qty: m.vol, pu: 0 },
    { id: uid(), label: `Coffrage — ${nm}`, unit: 'm²', qty: m.coff, pu: 0 },
    { id: uid(), label: `Acier HA — ${nm} (≈ ${m.ratio} kg/m³)`, unit: 'kg', qty: m.acier, pu: 0 });
  store.set('boq', b);
}

function metresView() {
  const b = boq();
  const el = ELEMENT_KEYS;
  view().innerHTML = `
  <div class="pagehead"><h1>Métrés & devis quantitatif</h1><p class="sub">Calculez les quantités d’un élément, puis construisez votre devis (BoQ).</p></div>
  <div class="card form quick"><h3>Métré rapide</h3>
    <label class="fld"><span>Type d’élément</span><select id="q-type">${el.map((k) => `<option value="${k}">${E.ELEMENTS[k].label}</option>`).join('')}</select></label>
    <div id="q-dims"></div>
    <label class="fld"><span>Nombre d’éléments identiques</span><div class="inp"><input id="q-n" inputmode="numeric" value="1"></div></label>
    <label class="fld"><span>Ratio d’acier</span><div class="inp"><input id="q-ratio" inputmode="decimal"><em>kg/m³</em></div></label>
    <div class="kpis" id="q-res"></div>
    <button class="primary" id="q-add">${icon('plus')} Ajouter au devis</button>
  </div>
  <div class="card" id="boq-card"></div>`;
  const dims = () => {
    const t = $('#q-type').value, spec = E.ELEMENTS[t];
    $('#q-dims').innerHTML = spec.dims.map(([k, l, d]) => `<label class="fld"><span>${l}</span><div class="inp"><input data-d="${k}" inputmode="decimal" value="${dec(d)}"></div></label>`).join('');
    $('#q-ratio').value = spec.ratio;
    calcQuick();
  };
  const readQ = () => {
    const t = $('#q-type').value, d = {};
    $$('[data-d]').forEach((i) => { d[i.dataset.d] = pn(i.value); });
    return E.metre(t, d, Math.max(1, Math.round(pn($('#q-n').value) || 1)), pn($('#q-ratio').value) || undefined);
  };
  const calcQuick = () => {
    const m = readQ();
    $('#q-res').innerHTML = [['Béton', f(m.vol, 3) + ' m³'], ['Coffrage', f(m.coff) + ' m²'], ['Acier', f(m.acier, 0) + ' kg']].map(([a, c]) => `<div class="kpi"><small>${a}</small><b>${c}</b></div>`).join('');
  };
  $('#q-type').onchange = dims;
  $('#q-dims').addEventListener('input', debounce(calcQuick));
  $('#q-n').oninput = calcQuick; $('#q-ratio').oninput = calcQuick;
  $('#q-add').onclick = () => { addMetreToBoq(readQ()); drawBoq(); toast('Ajouté au devis'); };
  dims();
  drawBoq();
}
const ELEMENT_KEYS = Object.keys(E.ELEMENTS);

function drawBoq() {
  const b = boq();
  const t = E.boqTotals(b.lines, b.tva);
  const card = $('#boq-card');
  card.innerHTML = `
  <div class="rowhead"><h3>Devis quantitatif</h3><div class="btns"><button id="x-csv">${icon('csv')} CSV</button><button class="primary" id="x-pdf">${icon('pdf')} PDF</button></div></div>
  <div class="meta">
    <label class="fld"><span>Projet</span><input id="p-name" value="${esc(b.project.name)}" placeholder="Ex. Villa R+1"></label>
    <label class="fld"><span>Client</span><input id="p-client" value="${esc(b.project.client)}"></label>
    <label class="fld"><span>Devise</span><input id="p-cur" value="${esc(b.currency)}"></label>
    <label class="fld"><span>TVA (%)</span><input id="p-tva" inputmode="decimal" value="${dec(b.tva)}"></label>
  </div>
  <div class="lines">
    ${b.lines.length ? '' : '<p class="empty">Aucune ligne. Ajoutez un métré ci-dessus ou créez une ligne libre.</p>'}
    ${b.lines.map((l) => `<div class="line" data-id="${l.id}">
      <input class="l-label" data-f="label" value="${esc(l.label)}" aria-label="Désignation">
      <input class="l-unit" data-f="unit" value="${esc(l.unit)}" aria-label="Unité">
      <input class="l-qty" data-f="qty" inputmode="decimal" value="${dec(l.qty)}" aria-label="Quantité">
      <input class="l-pu" data-f="pu" inputmode="decimal" value="${dec(l.pu)}" aria-label="Prix unitaire" placeholder="P.U.">
      <b class="l-tot">${f(l.qty * l.pu, 0)}</b>
      <button class="icon-btn" data-del="${l.id}" aria-label="Supprimer">${icon('trash')}</button></div>`).join('')}
  </div>
  <button class="ghost" id="add-line">${icon('plus')} Ligne libre</button>
  <div class="totals"><div><span>Total HT</span><b id="t-ht">${f(t.sub, 0)} ${esc(b.currency)}</b></div><div><span>TVA</span><b id="t-tva">${f(t.tva, 0)} ${esc(b.currency)}</b></div><div class="big"><span>Total TTC</span><b id="t-ttc">${f(t.total, 0)} ${esc(b.currency)}</b></div></div>`;
  const save = () => store.set('boq', b);
  const recompute = () => {
    const tt = E.boqTotals(b.lines, b.tva);
    $('#t-ht').textContent = `${f(tt.sub, 0)} ${b.currency}`; $('#t-tva').textContent = `${f(tt.tva, 0)} ${b.currency}`; $('#t-ttc').textContent = `${f(tt.total, 0)} ${b.currency}`;
    $$('.line', card).forEach((row) => { const l = b.lines.find((x) => x.id === row.dataset.id); if (l) $('.l-tot', row).textContent = f(l.qty * l.pu, 0); });
  };
  card.addEventListener('input', (e) => {
    const t = e.target, row = t.closest('.line');
    if (row) { const l = b.lines.find((x) => x.id === row.dataset.id); const k = t.dataset.f; l[k] = (k === 'qty' || k === 'pu') ? pn(t.value) : t.value; }
    else if (t.id === 'p-name') b.project.name = t.value;
    else if (t.id === 'p-client') b.project.client = t.value;
    else if (t.id === 'p-cur') b.currency = t.value || 'FCFA';
    else if (t.id === 'p-tva') b.tva = pn(t.value);
    save(); recompute();
  });
  card.addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (del) { b.lines = b.lines.filter((x) => x.id !== del.dataset.del); save(); drawBoq(); }
  });
  $('#add-line').onclick = () => { b.lines.push({ id: uid(), label: '', unit: 'u', qty: 1, pu: 0 }); save(); drawBoq(); };
  $('#x-pdf').onclick = () => out(`${b.project.name ? slug(b.project.name) + '-devis' : 'devis'}.pdf`, boqPdf({ project: b.project, lines: b.lines, totals: E.boqTotals(b.lines, b.tva), currency: b.currency, tva: b.tva }), 'application/pdf');
  $('#x-csv').onclick = () => {
    const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
    const rows = [['N°', 'Désignation', 'Unité', 'Quantité', `Prix unitaire (${b.currency})`, `Total (${b.currency})`], ...b.lines.map((l, i) => [i + 1, l.label, l.unit, l.qty, l.pu, l.qty * l.pu])];
    out(`${b.project.name ? slug(b.project.name) + '-devis' : 'devis'}.csv`, '\ufeff' + rows.map((r) => r.map((c) => (typeof c === 'number' ? String(c).replace('.', ',') : q(c))).join(';')).join('\r\n'), 'text/csv');
  };
}

// ───────── chantier ─────────
function chantierView(tab) {
  const tabs = [['beton', 'Béton'], ['planning', 'Planning'], ['unites', 'Unités']];
  view().innerHTML = `<div class="pagehead"><h1>Outils de chantier</h1></div><div class="seg">${tabs.map(([k, l]) => `<a href="#/chantier/${k}" class="${k === tab ? 'on' : ''}">${l}</a>`).join('')}</div><div id="tab"></div>`;
  if (tab === 'planning') planningTab(); else if (tab === 'unites') unitsTab(); else betonTab();
}

function betonTab() {
  const s = store.get('beton', { fck: 25, slump: 'S2', vol: 1 });
  $('#tab').innerHTML = `<div class="split"><div class="card form">
    <label class="fld"><span>Résistance caractéristique visée</span><select id="b-fck">${[16, 20, 25, 30, 35].map((x) => `<option value="${x}" ${x === +s.fck ? 'selected' : ''}>C${x}/${{ 16: 20, 20: 25, 25: 30, 30: 37, 35: 45 }[x]} — fc28 = ${x} MPa</option>`).join('')}</select></label>
    <label class="fld"><span>Consistance (affaissement)</span><select id="b-slump">${Object.entries(E.SLUMP).map(([k, [, l]]) => `<option value="${k}" ${k === s.slump ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="fld"><span>Volume à produire</span><div class="inp"><input id="b-vol" inputmode="decimal" value="${dec(s.vol)}"><em>m³</em></div></label>
  </div><div id="b-res" class="res"></div></div>`;
  const upd = () => {
    const v = { fck: +$('#b-fck').value, slump: $('#b-slump').value, vol: pn($('#b-vol').value) || 1 };
    store.set('beton', v);
    const m = E.formulation(v);
    $('#b-res').innerHTML = `
    <div class="kpis"><div class="kpi"><small>Ciment</small><b>${f(m.per.ciment, 0)} kg/m³</b><span>CPJ 42,5</span></div><div class="kpi"><small>Eau</small><b>${f(m.per.eau, 0)} L/m³</b><span>E/C = ${f(m.ec, 2)}</span></div><div class="kpi"><small>fcm visée</small><b>${f(m.fcm, 0)} MPa</b><span>fc28 + 8</span></div></div>
    ${m.warnings.length ? `<div class="warn">${m.warnings.map((w) => `<p>⚠ ${esc(w)}</p>`).join('')}</div>` : ''}
    <div class="card sec"><h3>Pour 1 m³ de béton</h3><table>
      <tr><td>Ciment</td><td class="v">${f(m.per.ciment, 0)}</td><td class="u">kg</td></tr><tr><td>Sable 0/5</td><td class="v">${f(m.per.sable, 0)}</td><td class="u">kg</td></tr>
      <tr><td>Gravillons 5/20</td><td class="v">${f(m.per.gravier, 0)}</td><td class="u">kg</td></tr><tr><td>Eau de gâchage</td><td class="v">${f(m.per.eau, 0)}</td><td class="u">L</td></tr></table></div>
    <div class="card sec"><h3>Pour ${f(m.vol, 2)} m³</h3><table>
      <tr><td>Ciment</td><td class="v">${f(m.tot.ciment, 0)}</td><td class="u">kg = ${f(m.sacs, 1)} sacs de 50 kg</td></tr>
      <tr><td>Sable</td><td class="v">${f(m.sableM3, 2)}</td><td class="u">m³ (${f(m.tot.sable, 0)} kg)</td></tr>
      <tr><td>Gravillons</td><td class="v">${f(m.gravierM3, 2)}</td><td class="u">m³ (${f(m.tot.gravier, 0)} kg)</td></tr>
      <tr><td>Eau</td><td class="v">${f(m.tot.eau, 0)}</td><td class="u">L</td></tr></table></div>
    <details class="notes" open><summary>Méthode</summary><p>Formule de Bolomey : fcm = G·σ′c·(C/E − 0,5) avec G = 0,45 et σ′c = 48 MPa. Volume absolu = 1 m³ (ciment 3,1 ; granulats 2,65 ; air 2 %), sable 40 % / gravillons 60 %. Masses de granulats secs : corriger selon l’humidité du sable et valider par des essais (affaissement, éprouvettes).</p></details>`;
  };
  $('#tab').addEventListener('input', debounce(upd)); $('#tab').addEventListener('change', upd);
  upd();
}

function planningTab() {
  const s = store.get('plan', { start: today(), perWeek: 6, name: 'Chantier', tasks: [
    { id: uid(), name: 'Installation de chantier', dur: 3, dep: '', lag: 0 }, { id: uid(), name: 'Terrassement', dur: 6, dep: '1', lag: 0 },
    { id: uid(), name: 'Fondations', dur: 10, dep: '2', lag: 0 }, { id: uid(), name: 'Élévation RDC', dur: 18, dep: '3', lag: 0 }] });
  const save = () => store.set('plan', s);
  const draw = () => {
    const sch = E.schedule(s.tasks, s.start, s.perWeek);
    const d2 = (d) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', timeZone: 'UTC' });
    $('#tab').innerHTML = `
    <div class="card form"><div class="meta">
      <label class="fld"><span>Nom du chantier</span><input id="pl-name" value="${esc(s.name)}"></label>
      <label class="fld"><span>Début</span><input type="date" id="pl-start" value="${esc(s.start)}"></label>
      <label class="fld"><span>Jours travaillés / semaine</span><select id="pl-pw">${[5, 6, 7].map((x) => `<option ${x === +s.perWeek ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
      <div class="tasks">${s.tasks.map((t, i) => `<div class="task" data-id="${t.id}"><span class="n">${i + 1}</span>
        <input data-t="name" value="${esc(t.name)}" aria-label="Tâche">
        <input data-t="dur" class="s" inputmode="numeric" value="${t.dur}" aria-label="Durée en jours"><small class="sj">j</small>
        <select data-t="dep" aria-label="Dépend de"><option value="">Début</option>${s.tasks.slice(0, i).map((_, j) => `<option value="${j + 1}" ${String(t.dep) === String(j + 1) ? 'selected' : ''}>Après ${j + 1}</option>`).join('')}</select>
        <input data-t="lag" class="s" inputmode="numeric" value="${t.lag}" aria-label="Délai en jours" title="Délai (jours)"><small class="sl">+j</small>
        <button class="icon-btn" data-del="${t.id}" aria-label="Supprimer">${icon('trash')}</button></div>`).join('')}</div>
      <div class="btns"><button class="ghost" id="pl-add">${icon('plus')} Tâche</button><button class="primary" id="pl-pdf">${icon('pdf')} PDF</button></div></div>
    <div class="card"><h3>Diagramme de Gantt</h3><p class="sub">${d2(sch.start)} → ${d2(sch.end)} · ${sch.days} jours calendaires</p>
      <div class="gantt">${sch.rows.map((r, i) => { const l = ((r.start - sch.start) / 864e5) / sch.days * 100, w = Math.max(1.2, (((r.end - r.start) / 864e5) + 1) / sch.days * 100);
        return `<div class="grow"><span class="gl">${i + 1}. ${esc(r.name)}</span><div class="gtrack"><div class="gbar" style="left:${l}%;width:${w}%"><span>${r.dur} j</span></div></div></div>`; }).join('')}</div></div>`;
    const bind = () => {
      $('#pl-name').oninput = (e) => { s.name = e.target.value; save(); };
      $('#pl-start').onchange = (e) => { s.start = e.target.value || today(); save(); draw(); };
      $('#pl-pw').onchange = (e) => { s.perWeek = +e.target.value; save(); draw(); };
      $('#pl-add').onclick = () => { s.tasks.push({ id: uid(), name: 'Nouvelle tâche', dur: 5, dep: String(s.tasks.length || ''), lag: 0 }); save(); draw(); };
      $('#pl-pdf').onclick = () => out(`${slug(s.name)}-planning.pdf`, planningPdf({ title: 'Planning — ' + s.name, ...sch }), 'application/pdf');
      $$('.task').forEach((row) => {
        const t = s.tasks.find((x) => x.id === row.dataset.id);
        $$('[data-t]', row).forEach((inp) => {
          const k = inp.dataset.t;
          inp.addEventListener(k === 'dep' ? 'change' : 'change', () => { t[k] = (k === 'dur' || k === 'lag') ? Math.max(k === 'dur' ? 1 : 0, Math.round(pn(inp.value))) : inp.value; save(); draw(); });
        });
        $('[data-del]', row).onclick = () => { const idx = s.tasks.findIndex((x) => x.id === t.id); s.tasks.splice(idx, 1);
          s.tasks.forEach((q, i) => { const d = parseInt(q.dep, 10); if (d === idx + 1) q.dep = ''; else if (d > idx + 1) q.dep = String(d - 1); if (parseInt(q.dep, 10) > i) q.dep = ''; });
          save(); draw(); };
      });
    };
    bind();
  };
  draw();
}

function unitsTab() {
  const s = store.get('units', { cat: 'Longueur', from: 'm', to: 'cm', v: 1 });
  $('#tab').innerHTML = `<div class="card form">
    <label class="fld"><span>Grandeur</span><select id="u-cat">${Object.keys(E.UNITS).map((c) => `<option ${c === s.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <div class="conv"><div><label class="fld"><span>Valeur</span><input id="u-v" inputmode="decimal" value="${dec(s.v)}"></label><select id="u-from" aria-label="De"></select></div>
    <div class="eq">=</div><div><label class="fld"><span>Résultat</span><input id="u-r" readonly></label><select id="u-to" aria-label="Vers"></select></div></div>
    <button class="ghost" id="u-swap">⇄ Inverser</button><div id="u-all" class="chips"></div></div>`;
  const fill = () => {
    const names = Object.keys(E.UNITS[$('#u-cat').value]);
    const opt = (sel) => names.map((n) => `<option ${n === sel ? 'selected' : ''}>${n}</option>`).join('');
    if (!names.includes(s.from)) s.from = names[0]; if (!names.includes(s.to)) s.to = names[1];
    $('#u-from').innerHTML = opt(s.from); $('#u-to').innerHTML = opt(s.to);
  };
  const calc = () => {
    s.cat = $('#u-cat').value; s.from = $('#u-from').value; s.to = $('#u-to').value; s.v = pn($('#u-v').value); store.set('units', s);
    const g = (x) => Number(x.toPrecision(8)).toLocaleString('fr-FR', { maximumFractionDigits: 8 }).replace(/[\u202f\u00a0]/g, ' ');
    $('#u-r').value = g(E.convert(s.v, s.cat, s.from, s.to));
    $('#u-all').innerHTML = Object.keys(E.UNITS[s.cat]).map((u) => `<span class="chip">${g(E.convert(s.v, s.cat, s.from, u))} ${u}</span>`).join('');
  };
  $('#u-cat').onchange = () => { fill(); calc(); };
  ['#u-v', '#u-from', '#u-to'].forEach((q) => { $(q).oninput = calc; $(q).onchange = calc; });
  $('#u-swap').onclick = () => { const a = $('#u-from').value; $('#u-from').value = $('#u-to').value; $('#u-to').value = a; calc(); };
  fill(); calc();
}

// ───────── aide ─────────
function aideView() {
  view().innerHTML = `<div class="pagehead"><h1>Aide & méthode</h1></div>
  <div class="card prose">
    <h3>À quoi sert MêBO ?</h3><p>MêBO est un outil de <b>pré-dimensionnement</b> de béton armé pour ingénieurs, techniciens, étudiants et conducteurs de travaux. Il fonctionne <b>entièrement hors ligne</b> : vos données restent sur votre appareil.</p>
    <h3>Normes et hypothèses</h3><ul>
      <li>Béton armé selon le <b>BAEL 91 modifié 99</b>, états limites ultimes, fissuration peu préjudiciable.</li>
      <li>Combinaison ELU : 1,35 G + 1,5 Q. Béton : γb = 1,5 ; acier : γs = 1,15.</li>
      <li>Poutre : flexion simple, double armature si μ &gt; μl, tranchant avec K = 1, α = 90°.</li>
      <li>Poteau : compression centrée, méthode forfaitaire (λ ≤ 70).</li>
      <li>Semelle isolée : méthode des bielles, contrainte du sol uniforme.</li>
      <li>Dalle : coefficients μx, μy du BAEL (ν = 0) ; dalle continue : 0,75 / 0,5 M0 forfaitaires.</li>
      <li>Escalier : paillasse portant dans un sens, Blondel 2h + g ∈ [59 ; 66] cm.</li>
    </ul>
    <h3>Limites importantes</h3><p>Les résultats ne remplacent pas une étude d’ingénieur : ELS (fissuration, flèche), sismique, vent, poinçonnement, ancrages, descente de charges et reconnaissance du sol doivent être vérifiés. Les ratios d’acier du métré rapide sont indicatifs.</p>
    <h3>Exports</h3><ul><li><b>PDF</b> : note de calcul, devis, planning.</li><li><b>DXF</b> (millimètres) : coupes et plans, ouverts par AutoCAD, BricsCAD, LibreCAD, DraftSight…</li><li><b>CSV</b> : devis pour Excel / LibreOffice.</li></ul>
    <h3>Version</h3><p>MêBO 1.0 — code libre, à héberger sur GitHub (voir le fichier README).</p>
  </div>`;
}

// ───────── démarrage ─────────
applyTheme();
window.addEventListener('hashchange', render);
$('#fab').onclick = fabSheet;
render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor?.isNativePlatform?.()) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
