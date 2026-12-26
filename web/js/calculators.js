// Définition des calculateurs : champs du formulaire, rapport (UI + PDF), dessin DXF, métré associé.
import * as E from './engine.js';
import { Dxf, drawSection, rowBars, perimeterBars } from './dxf.js';

export const f = (x, d = 2) => Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[\u202f\u00a0]/g, ' ');

const FC = { type: 'select', options: [[20, 'C20/25 — fc28 = 20 MPa'], [25, 'C25/30 — fc28 = 25 MPa'], [30, 'C30/37 — fc28 = 30 MPa'], [35, 'C35/45 — fc28 = 35 MPa']] };
const FE = { type: 'select', options: [[400, 'HA FeE400'], [500, 'HA FeE500']] };
const fcField = { k: 'fc28', label: 'Béton', def: 25, ...FC };
const feField = { k: 'fe', label: 'Acier', def: 500, ...FE };
const optsText = (arr) => arr.map((x) => x.text).join('  ·  ') || '—';
const NOTE_BAEL = 'Méthode BAEL 91 modifié 99, états limites ultimes, fissuration peu préjudiciable. Résultats de pré-dimensionnement : vérifier ELS, flèche, dispositions constructives et sismique/vent selon le projet.';

// ───────────── POUTRE ─────────────
const poutre = {
  id: 'poutre', title: 'Poutre', icon: '▬', desc: 'Flexion simple, tranchant, cadres',
  fields: [
    { k: 'b', label: 'Largeur b', unit: 'cm', def: 25 }, { k: 'h', label: 'Hauteur h', unit: 'cm', def: 50 },
    { k: 'L', label: 'Portée L', unit: 'm', def: 5, step: 0.1 },
    { k: 'G', label: 'Charge permanente G (hors poids propre)', unit: 'kN/m', def: 10, step: 0.1 },
    { k: 'Q', label: 'Charge d’exploitation Q', unit: 'kN/m', def: 5, step: 0.1 },
    { k: 'appui', label: 'Appuis', def: 'simple', type: 'select', options: [['simple', 'Poutre isostatique (appuis simples)'], ['continu', 'Travée de poutre continue']] },
    fcField, feField, { k: 'enrobage', label: 'Distance axe armatures / fibre', unit: 'cm', def: 4, step: 0.5 },
    { k: 'Mu', label: 'Moment ELU imposé (0 = calcul auto)', unit: 'kN·m', def: 0, adv: true }, { k: 'Vu', label: 'Effort tranchant imposé (0 = auto)', unit: 'kN', def: 0, adv: true },
  ],
  run: E.poutre,
  report(r, v) {
    const s = [
      { title: 'Charges et sollicitations', rows: [['Poids propre', f(r.pp), 'kN/m'], ['Charge ELU qu', f(r.qu), 'kN/m'], ['Charge ELS', f(r.qser), 'kN/m'], ['Moment ELU Mu (travée)', f(r.Mu), 'kN·m'], ['Effort tranchant Vu', f(r.Vu), 'kN']] },
      { title: 'Flexion simple — ELU', rows: [['Hauteur utile d', f(r.d, 1), 'cm'], ['Moment réduit μ', f(r.fl.mu, 3)], ['μ limite', f(r.fl.mul, 3)], ['Bras de levier z', f(r.fl.z, 1), 'cm'], ['As calculée', f(r.fl.As), 'cm²'], ['As minimale (non-fragilité)', f(r.fl.Asmin), 'cm²'], ...(r.fl.double ? [['As′ (comprimée)', f(r.fl.Asc), 'cm²']] : [])] },
      { title: 'Armatures proposées', rows: [['Nappe inférieure (travée)', optsText(r.bars)], ...(r.barsComp ? [['Armatures comprimées', optsText(r.barsComp)]] : [['Armatures supérieures (porte-cadres)', '2 HA10']]), ...(r.barsA ? [['Chapeaux sur appuis', optsText(r.barsA)], ['Moment sur appui Ma', f(r.Ma), 'kN·m']] : [])] },
      { title: 'Effort tranchant et cadres', rows: [['Contrainte τu', f(r.tau, 2), 'MPa'], ['τ limite', f(r.tauLim, 2), 'MPa'], ['Armatures transversales', r.stirrup.text], ['Espacement maximal', f(r.stirrup.stMax, 1), 'cm']] },
    ];
    return { kpis: [['As inférieure', f(r.As) + ' cm²', r.bars[0] ? r.bars[0].text : ''], ['Mu', f(r.Mu, 1) + ' kN·m', ''], ['Cadres', 'HA' + r.stirrup.dia, 'e = ' + r.stirrup.st + ' cm']], sections: s, warnings: r.warnings, notes: [NOTE_BAEL, 'Poutre continue : travée = 0,85·M0, appui = 0,5·M0 (valeurs forfaitaires). Cadres dimensionnés avec K = 1 et α = 90°.'] };
  },
  dxf(r, v) {
    const dx = new Dxf(), c = r.b ? (v.enrobage - 0.5) * 10 : 30, W = r.b * 10, H = r.h * 10, sd = r.stirrup.dia;
    const cover = Math.max(15, (v.enrobage * 10) - sd - (r.bars[0] ? r.bars[0].dia / 2 : 6));
    const bb = r.bars[0] || { n: 2, dia: 12 }, o = cover + sd + bb.dia / 2;
    const bars = rowBars(bb.n, o, W - o, o, bb.dia);
    const tb = r.barsComp ? r.barsComp[0] : { n: 2, dia: 10 };
    bars.push(...rowBars(tb.n, cover + sd + tb.dia / 2, W - cover - sd - tb.dia / 2, H - cover - sd - tb.dia / 2, tb.dia));
    drawSection(dx, 0, 0, W, H, cover, bars, sd);
    dx.dimH(0, W, 0, `${r.b}`, 60).dimV(0, H, W, `${r.h}`, 60);
    dx.text(0, -150, 24, `POUTRE ${r.b}x${r.h} cm - L = ${v.L} m`).text(0, -190, 18, `Inf: ${bb.n} HA${bb.dia} - Sup: ${tb.n} HA${tb.dia} - Cadres HA${sd} e=${r.stirrup.st} cm`);
    dx.text(0, -225, 16, `Beton fc28=${v.fc28} MPa - Acier FeE${v.fe} - Enrobage ${cover} mm`);
    return dx;
  },
  metre: (v, r) => E.metre('poutre', { b: r.b, h: r.h, L: v.L }, 1),
};

// ───────────── POTEAU ─────────────
const poteau = {
  id: 'poteau', title: 'Poteau', icon: '▮', desc: 'Compression centrée, flambement',
  fields: [
    { k: 'a', label: 'Section a', unit: 'cm', def: 25 }, { k: 'b', label: 'Section b', unit: 'cm', def: 25 },
    { k: 'l0', label: 'Hauteur libre l0', unit: 'm', def: 3, step: 0.05 },
    { k: 'liaison', label: 'Liaisons aux extrémités', def: 'ea', type: 'select', options: Object.entries(E.LIAISONS).map(([k, x]) => [k, x[0]]) },
    { k: 'G', label: 'Charges permanentes cumulées G (hors poids propre)', unit: 'kN', def: 500 },
    { k: 'Q', label: 'Charges d’exploitation cumulées Q', unit: 'kN', def: 150 },
    fcField, feField, { k: 'Nu', label: 'Effort normal ELU imposé (0 = auto)', unit: 'kN', def: 0, adv: true },
  ],
  run: E.poteau,
  report(r) {
    const s = [
      { title: 'Charges', rows: [['Poids propre poteau', f(r.pp), 'kN'], ['Effort normal ELU Nu', f(r.Nu), 'kN'], ['Contrainte moyenne Nu/B', f(r.sigmaB), 'MPa']] },
      { title: 'Flambement', rows: [['Longueur de flambement lf', f(r.lf), 'm'], ['Élancement λ', f(r.lambda, 1)], ['Coefficient α', f(r.alpha, 3)], ['Section réduite Br', f(r.Br, 0), 'cm²']] },
      { title: 'Armatures longitudinales', rows: [['Section théorique A', f(Math.max(r.Ath, 0)), 'cm²'], ['Section minimale', f(r.Amin), 'cm²'], ['Section maximale (5 %)', f(r.Amax), 'cm²'], ['Section retenue', f(r.As), 'cm²'], ['Barres proposées', optsText(r.bars)], ['Armatures transversales', r.ties.text]] },
    ];
    return { kpis: [['As retenue', f(r.As) + ' cm²', r.bars[0] ? r.bars[0].text : ''], ['Nu', f(r.Nu, 0) + ' kN', ''], ['λ', f(r.lambda, 1), 'α = ' + f(r.alpha, 3)]], sections: s, warnings: r.warnings, notes: [NOTE_BAEL, 'Poteau en compression centrée, méthode forfaitaire BAEL B.8.4 (λ ≤ 70). Cadres : φt ≥ φl/3, espacement ≤ min(15φl ; 40 cm ; a+10 cm).'] };
  },
  dxf(r, v) {
    const dx = new Dxf(), W = r.a * 10, H = r.b * 10, bb = r.bars[0] || { n: 4, dia: 12 }, sd = r.ties.dia, cover = 30;
    drawSection(dx, 0, 0, W, H, cover, perimeterBars(bb.n, W, H, cover, sd, bb.dia), sd);
    dx.dimH(0, W, 0, `${r.a}`, 60).dimV(0, H, W, `${r.b}`, 60);
    dx.text(0, -150, 24, `POTEAU ${r.a}x${r.b} cm - H = ${v.l0} m`).text(0, -190, 18, `${bb.n} HA${bb.dia} - Cadres HA${sd} e<=${r.ties.st} cm`);
    dx.text(0, -225, 16, `Nu = ${f(r.Nu, 0)} kN - Beton fc28=${v.fc28} MPa - Acier FeE${v.fe}`);
    return dx;
  },
  metre: (v, r) => E.metre('poteau', { a: r.a, b: r.b, H: v.l0 }, 1),
};

// ───────────── SEMELLE ─────────────
const semelle = {
  id: 'semelle', title: 'Semelle isolée', icon: '◺', desc: 'Dimensions, hauteur, nappes d’acier',
  fields: [
    { k: 'a', label: 'Poteau a', unit: 'cm', def: 25 }, { k: 'b', label: 'Poteau b', unit: 'cm', def: 25 },
    { k: 'G', label: 'Charge permanente G en tête', unit: 'kN', def: 500 }, { k: 'Q', label: 'Charge d’exploitation Q en tête', unit: 'kN', def: 150 },
    { k: 'sol', label: 'Contrainte admissible du sol', unit: 'MPa', def: 0.2, step: 0.01 }, fcField, feField,
  ],
  run: E.semelle,
  report(r) {
    const s = [
      { title: 'Charges et sol', rows: [['Charge de service Ns', f(r.Ns), 'kN'], ['Charge ELU Nu', f(r.Nu), 'kN'], ['Contrainte du sol admissible', f(r.sol, 3), 'MPa'], ['Surface minimale', f(r.S), 'm²']] },
      { title: 'Géométrie retenue', rows: [['A × B', `${r.A} × ${r.B}`, 'cm'], ['Hauteur totale h', f(r.h, 0), 'cm'], ['Hauteur utile d', f(r.d, 0), 'cm'], ['Contrainte au sol (poids propre inclus)', f(r.sigma, 3), 'MPa']] },
      { title: 'Armatures (méthode des bielles)', rows: [['Nappe // A : section', f(r.AsA), 'cm²'], ['Nappe // A : proposition', optsText(r.spA)], ['Nappe // B : section', f(r.AsB), 'cm²'], ['Nappe // B : proposition', optsText(r.spB)]] },
    ];
    return { kpis: [['Semelle', `${r.A}×${r.B} cm`, 'h = ' + r.h + ' cm'], ['Contrainte sol', f(r.sigma, 3) + ' MPa', 'adm. ' + f(r.sol, 2)], ['Nappes', r.spA[0] ? r.spA[0].text : '—', r.spB[0] ? r.spB[0].text : '']], sections: s, warnings: r.warnings, notes: [NOTE_BAEL, 'Semelle centrée sous charge centrée : d ≥ (A−a)/4, As = Nu·(A−a)/(8·d·σs). Vérifier la profondeur d’ancrage, la nature du sol et le poinçonnement.'] };
  },
  dxf(r) {
    const dx = new Dxf(), A = r.A * 10, B = r.B * 10, a = r.a * 10, b = r.b * 10, hh = r.h * 10;
    dx.rect(0, 0, A, B).rect((A - a) / 2, (B - b) / 2, a, b);
    const sA = (r.spA[0] ? r.spA[0].s : 15) * 10, sB = (r.spB[0] ? r.spB[0].s : 15) * 10;
    const nB = Math.min(60, Math.floor((B - 100) / sA)), nA = Math.min(60, Math.floor((A - 100) / sB));
    for (let i = 0; i <= nB; i++) { const y = 50 + (i * (B - 100)) / Math.max(1, nB); dx.line(50, y, A - 50, y, 'ARMATURES'); }
    for (let i = 0; i <= nA; i++) { const x = 50 + (i * (A - 100)) / Math.max(1, nA); dx.line(x, 50, x, B - 50, 'ARMATURES'); }
    dx.dimH(0, A, 0, `${r.A}`, 80).dimV(0, B, A, `${r.B}`, 80);
    const oy = -hh - 700;
    dx.rect(0, oy, A, hh).rect((A - a) / 2, oy + hh, a, 400);
    dx.line(50, oy + 50, A - 50, oy + 50, 'ARMATURES').line(50, oy + 50, 50, oy + 50 + hh * 0.5, 'ARMATURES').line(A - 50, oy + 50, A - 50, oy + 50 + hh * 0.5, 'ARMATURES');
    dx.dimV(oy, oy + hh, A, `${r.h}`, 80);
    dx.text(0, oy - 260, 24, `SEMELLE ISOLEE ${r.A}x${r.B}x${r.h} cm - poteau ${r.a}x${r.b}`).text(0, oy - 300, 18, `// A : ${r.spA[0] ? r.spA[0].text : ''}   // B : ${r.spB[0] ? r.spB[0].text : ''}`);
    return dx;
  },
  metre: (v, r) => E.metre('semelle', { A: r.A, B: r.B, h: r.h }, 1),
};

// ───────────── DALLE ─────────────
const dalle = {
  id: 'dalle', title: 'Dalle pleine', icon: '▭', desc: 'Dalle sur appuis, portée 1 ou 2 sens',
  fields: [
    { k: 'lx', label: 'Portée lx (petit côté)', unit: 'm', def: 4, step: 0.1 }, { k: 'ly', label: 'Portée ly (grand côté)', unit: 'm', def: 5, step: 0.1 },
    { k: 'h', label: 'Épaisseur h (0 = auto)', unit: 'cm', def: 0 },
    { k: 'G', label: 'Charges permanentes (revêtement, cloisons)', unit: 'kN/m²', def: 1.5, step: 0.1 },
    { k: 'Q', label: 'Charge d’exploitation Q', unit: 'kN/m²', def: 2.5, step: 0.1 },
    { k: 'appui', label: 'Conditions d’appui', def: 'simple', type: 'select', options: [['simple', 'Appuis simples (travée isolée)'], ['continu', 'Dalle continue (travée de rive/intermédiaire)']] }, fcField, feField,
  ],
  run: E.dalle,
  report(r) {
    const s = [
      { title: 'Géométrie et charges', rows: [['ρ = lx / ly', f(r.rho, 3)], ['Fonctionnement', r.portee === 1 ? 'Portée dans un seul sens' : 'Portée dans deux sens'], ['Épaisseur retenue h', f(r.h, 0), 'cm'], ['Épaisseur de prédimensionnement', f(r.hmin, 0), 'cm'], ['Charge ELU qu', f(r.qu), 'kN/m²']] },
      { title: 'Moments (par mètre de largeur)', rows: [['Mx en travée', f(r.Mtx), 'kN·m/m'], ['My en travée', f(r.Mty), 'kN·m/m'], ...(r.continu ? [['M sur appuis', f(r.Mapp), 'kN·m/m']] : [])] },
      { title: 'Armatures par mètre', rows: [['Sens x (// lx) As', f(r.Ax), 'cm²/m'], ['Sens x : proposition', optsText(r.spX)], ['Sens y (// ly) As', f(r.Ay), 'cm²/m'], ['Sens y : proposition', optsText(r.spY)], ...(r.continu ? [['Chapeaux sur appuis', f(r.Aa), 'cm²/m'], ['Chapeaux : proposition', optsText(r.spA)]] : [])] },
      { title: 'Effort tranchant', rows: [['Vu', f(r.Vu), 'kN/m'], ['τu', f(r.tau, 3), 'MPa'], ['τ admissible sans armatures', f(r.tauAdm, 3), 'MPa']] },
    ];
    return { kpis: [['Épaisseur', f(r.h, 0) + ' cm', 'qu = ' + f(r.qu, 1) + ' kN/m²'], ['Sens x', r.spX[0] ? r.spX[0].text : '—', f(r.Ax) + ' cm²/m'], ['Sens y', r.spY[0] ? r.spY[0].text : '—', f(r.Ay) + ' cm²/m']], sections: s, warnings: r.warnings, notes: [NOTE_BAEL, 'Dalle sur appuis : μx = 1/[8(1+2,4ρ³)], μy = ρ²[1−0,95(1−ρ)²] (ν = 0, ELU). Dalle continue : 0,75·M0 en travée et 0,5·M0 sur appuis (coefficients forfaitaires).'] };
  },
  dxf(r, v) {
    const dx = new Dxf(), W = r.lx * 1000, H = r.ly * 1000;
    dx.rect(0, 0, W, H);
    const sx = (r.spX[0] ? r.spX[0].s : 15) * 10, sy = (r.spY[0] ? r.spY[0].s : 20) * 10;
    const nh = Math.min(80, Math.floor(H / sx)), nv = Math.min(80, Math.floor(W / sy));
    for (let j = 1; j <= nh; j++) dx.line(50, (j * H) / (nh + 1), W - 50, (j * H) / (nh + 1), 'ARMATURES'); // // lx (sens x), espacées selon ly
    for (let i = 1; i <= nv; i++) dx.line((i * W) / (nv + 1), 50, (i * W) / (nv + 1), H - 50, 'CADRES'); // // ly (sens y)
    dx.dimH(0, W, 0, `${r.lx} m`, 300).dimV(0, H, W, `${r.ly} m`, 300);
    dx.text(0, -700, 120, `DALLE PLEINE h = ${r.h} cm`).text(0, -900, 80, `Sens x (lx): ${r.spX[0] ? r.spX[0].text : ''} - Sens y (ly): ${r.spY[0] ? r.spY[0].text : ''}`);
    dx.text(0, -1050, 70, `qu = ${f(r.qu, 1)} kN/m2 - Beton fc28=${v.fc28} MPa - Acier FeE${v.fe}`);
    return dx;
  },
  metre: (v, r) => E.metre('dalle', { lx: r.lx, ly: r.ly, h: r.h }, 1),
};

// ───────────── ESCALIER ─────────────
const escalier = {
  id: 'escalier', title: 'Escalier', icon: '⌗', desc: 'Géométrie (Blondel), paillasse, armatures',
  fields: [
    { k: 'H', label: 'Hauteur à franchir', unit: 'm', def: 3, step: 0.05 }, { k: 'hm', label: 'Contremarche souhaitée', unit: 'cm', def: 17, step: 0.5 },
    { k: 'g', label: 'Giron', unit: 'cm', def: 28, step: 0.5 }, { k: 'largeur', label: 'Largeur de l’escalier', unit: 'm', def: 1.2, step: 0.05 },
    { k: 'palier', label: 'Longueur de palier appuyé', unit: 'm', def: 1.2, step: 0.1 }, { k: 'rev', label: 'Revêtement', unit: 'kN/m²', def: 1.2, step: 0.1 },
    { k: 'Q', label: 'Charge d’exploitation', def: 2.5, type: 'select', options: [[2.5, 'Habitation — 2,5 kN/m²'], [4, 'Bureaux / public — 4 kN/m²'], [5, 'Établissement recevant du public — 5 kN/m²']] }, fcField, feField,
  ],
  run: E.escalier,
  report(r) {
    const s = [
      { title: 'Géométrie', rows: [['Nombre de contremarches', f(r.n, 0)], ['Contremarche h', f(r.h, 2), 'cm'], ['Giron g', f(r.g, 1), 'cm'], ['Blondel (2h + g)', f(r.blondel, 1), 'cm'], ['Inclinaison', f(r.alpha, 1), '°'], ['Longueur horizontale de volée', f(r.Lh), 'm'], ['Portée de calcul L', f(r.L), 'm'], ['Épaisseur de paillasse e', f(r.e, 0), 'cm']] },
      { title: 'Charges et moments (par mètre de largeur)', rows: [['Charge permanente G', f(r.G), 'kN/m²'], ['Charge ELU qu', f(r.qu), 'kN/m'], ['Moment en travée Mt (0,85·M0)', f(r.Mt), 'kN·m/m'], ['Moment sur appui Ma (0,4·M0)', f(r.Ma), 'kN·m/m']] },
      { title: 'Armatures par mètre', rows: [['Travée : As', f(r.At), 'cm²/m'], ['Travée : proposition', optsText(r.spT)], ['Appui : As', f(r.Aa), 'cm²/m'], ['Appui : proposition', optsText(r.spA)], ['Répartition : As', f(r.Ar), 'cm²/m'], ['Répartition : proposition', optsText(r.spR)]] },
    ];
    return { kpis: [['Marches', `${r.n} × ${f(r.h, 1)}/${f(r.g, 0)}`, 'Blondel ' + f(r.blondel, 0)], ['Paillasse', 'e = ' + r.e + ' cm', f(r.alpha, 0) + '°'], ['Travée', r.spT[0] ? r.spT[0].text : '—', f(r.At) + ' cm²/m']], sections: s, warnings: r.warnings, notes: [NOTE_BAEL, 'Paillasse portant dans un sens, schématisée par une poutre de 1 m de large. Mt = 0,85·M0 et Ma = 0,4·M0 (encastrement partiel).'] };
  },
  dxf(r, v) {
    const dx = new Dxf(), g = r.g * 10, h = r.h * 10, n = r.n, e = r.e * 10, al = (r.alpha * Math.PI) / 180, E_ = e / Math.cos(al);
    for (let i = 0; i < n; i++) { dx.line(i * g, i * h, i * g, (i + 1) * h); if (i < n - 1) dx.line(i * g, (i + 1) * h, (i + 1) * g, (i + 1) * h); }
    const xe = (n - 1) * g, ye = n * h, pal = v.palier * 1000;
    dx.line(xe, ye, xe + pal, ye).line(xe + pal, ye, xe + pal, ye - e).line(xe, ye - e, xe + pal, ye - e);
    dx.line(0, 0, 0, -E_ + 0).line(0, -E_, xe, (n - 1) * h - E_).line(xe, (n - 1) * h - E_, xe, ye - e);
    dx.line(0, 0, 0, -E_);
    dx.line(60, -E_ + 40, xe - 40, (n - 1) * h - E_ + 40, 'ARMATURES');
    dx.dimV(0, ye, xe + pal, `${f(v.H, 2)} m`, 120);
    dx.text(0, -E_ - 300, 70, `ESCALIER ${n} contremarches ${f(r.h, 1)} cm - giron ${f(r.g, 0)} cm - paillasse e = ${r.e} cm`).text(0, -E_ - 430, 55, `Travee: ${r.spT[0] ? r.spT[0].text : ''} - Appui: ${r.spA[0] ? r.spA[0].text : ''} - Repartition: ${r.spR[0] ? r.spR[0].text : ''}`);
    return dx;
  },
  metre(v, r) {
    const vol = r.largeur * (r.Linc * (r.e / 100) + (r.n * (r.h / 100) * (r.g / 100)) / 2 + v.palier * (r.e / 100));
    const coff = r.largeur * (r.Linc + v.palier) + 2 * r.Linc * (r.e / 100 + r.h / 200);
    return { type: 'escalier', label: 'Escalier', count: 1, vol: E.r(vol, 3), coff: E.r(coff, 2), acier: E.r(vol * 100, 1), ratio: 100 };
  },
};

// ───────────── AGGLOS ─────────────
const DOS = { type: 'select', options: [[250, '250 kg/m³ — maçonnerie courante'], [300, '300 kg/m³ — maçonnerie / hourdage'], [350, '350 kg/m³ — enduit, chape'], [400, '400 kg/m³ — enduit étanche']] };
const agglos = {
  id: 'agglos', group: 'maconnerie', title: 'Agglos', icon: '▦', desc: 'Parpaings, mortier de joints, ciment',
  fields: [
    { k: 'L', label: 'Longueur du mur', unit: 'm', def: 10, step: 0.1 }, { k: 'H', label: 'Hauteur du mur', unit: 'm', def: 2.7, step: 0.05 },
    { k: 'ouv', label: 'Ouvertures à déduire (portes, fenêtres)', unit: 'm²', def: 0, step: 0.1 },
    { k: 'fmt', label: 'Type de parpaing', def: '50x20x15', type: 'select', options: E.BLOCS },
    { k: 'joint', label: 'Épaisseur des joints', unit: 'cm', def: 1, step: 0.5 }, { k: 'pertes', label: 'Pertes et casse', unit: '%', def: 5 },
    { k: 'dosage', label: 'Dosage du mortier de joint', def: 300, ...DOS },
  ],
  run: E.agglos,
  report(r) {
    const s = [
      { title: 'Surfaces', rows: [['Surface brute', f(r.brut), 'm²'], ['Surface nette (ouvertures déduites)', f(r.net), 'm²']] },
      { title: 'Parpaings', rows: [['Parpaings par m²', f(r.parM2, 2), 'u/m²'], ['Quantité nette', f(r.blocsNets, 0), 'u'], ['Quantité à commander (pertes incluses)', f(r.blocs, 0), 'u'], ['Palettes (approx.)', f(r.palettes, 1)]] },
      { title: 'Mortier de joints', rows: [['Volume de mortier', f(r.vMort, 3), 'm³'], ['Ciment', f(r.m.ciment, 0), 'kg'], ['Sacs de ciment de 50 kg', f(Math.ceil(r.m.sacs), 0), 'sacs'], ['Sable', f(r.m.sable, 2), 'm³'], ['Eau', f(r.m.eau, 0), 'L']] },
    ];
    return { kpis: [['Parpaings', f(r.blocs, 0) + ' u', f(r.parM2, 1) + ' /m²'], ['Mortier', f(r.vMort, 2) + ' m³', f(r.m.sable, 2) + ' m³ de sable'], ['Ciment', f(Math.ceil(r.m.sacs), 0) + ' sacs', f(r.m.ciment, 0) + ' kg']], sections: s, warnings: r.warnings, notes: ['Nombre de blocs = surface nette ÷ surface d’un bloc joint compris. Volume de mortier = surface × épaisseur du bloc × part occupée par les joints. Sable : 1,05 m³ par m³ de mortier, eau : E/C = 0,55.', 'Les quantités réelles dépendent du chantier (pertes, humidité du sable, épaisseur réelle des joints).'] };
  },
  boqLines: (v, r) => [
    { label: `Parpaings ${v.fmt.replace(/x/g, '×')} cm`, unit: 'u', qty: r.blocs }, { label: 'Mortier de joints', unit: 'm³', qty: E.r(r.vMort, 3) },
    { label: 'Ciment (sacs de 50 kg)', unit: 'sac', qty: Math.ceil(r.m.sacs) }, { label: 'Sable pour mortier', unit: 'm³', qty: E.r(r.m.sable, 2) },
  ],
};

// ───────────── MORTIER ─────────────
const mortier = {
  id: 'mortier', group: 'maconnerie', title: 'Mortier', icon: '◬', desc: 'Enduit, chape, hourdage : ciment et sable',
  fields: [
    { k: 'usage', label: 'Usage', def: 'enduit', type: 'select', options: Object.entries(E.USAGES).map(([k, x]) => [k, `${x[0]} (≈ ${x[1]} cm)`]) },
    { k: 'S', label: 'Surface à traiter', unit: 'm²', def: 20, step: 0.5 }, { k: 'e', label: 'Épaisseur moyenne', unit: 'cm', def: 2, step: 0.5 },
    { k: 'dosage', label: 'Dosage en ciment', def: 350, ...DOS }, { k: 'pertes', label: 'Pertes', unit: '%', def: 10 },
  ],
  run: E.mortier,
  report(r) {
    const s = [
      { title: 'Volumes', rows: [['Volume net', f(r.vNet, 3), 'm³'], ['Volume avec pertes', f(r.vol, 3), 'm³']] },
      { title: 'Matériaux', rows: [['Ciment', f(r.ciment, 0), 'kg'], ['Sacs de ciment de 50 kg', f(Math.ceil(r.sacs), 0), 'sacs'], ['Sable', f(r.sable, 2), 'm³'], ['Sable (masse sèche)', f(r.sableKg, 0), 'kg'], ['Eau de gâchage', f(r.eau, 0), 'L']] },
    ];
    return { kpis: [['Mortier', f(r.vol, 2) + ' m³', f(r.S, 0) + ' m² × ' + f(r.e, 1) + ' cm'], ['Ciment', f(Math.ceil(r.sacs), 0) + ' sacs', f(r.ciment, 0) + ' kg'], ['Sable', f(r.sable, 2) + ' m³', f(r.eau, 0) + ' L d’eau']], sections: s, warnings: r.warnings, notes: ['Volume = surface × épaisseur × (1 + pertes). Sable : 1,05 m³ par m³ de mortier, eau : E/C = 0,55. Valeurs indicatives à ajuster selon l’humidité du sable et l’ouvrabilité souhaitée.'] };
  },
  boqLines: (v, r) => [
    { label: `Mortier (${E.USAGES[v.usage][0].toLowerCase()})`, unit: 'm³', qty: E.r(r.vol, 3) },
    { label: 'Ciment (sacs de 50 kg)', unit: 'sac', qty: Math.ceil(r.sacs) }, { label: 'Sable', unit: 'm³', qty: E.r(r.sable, 2) },
  ],
};
[poutre, poteau, semelle, dalle, escalier].forEach((c) => { c.group = 'structure'; });

export const CALCULATORS = [poutre, poteau, semelle, dalle, escalier, agglos, mortier];
export const byId = (id) => CALCULATORS.find((c) => c.id === id);
