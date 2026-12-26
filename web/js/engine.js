// Moteur de calcul béton armé — méthode BAEL 91 modifié 99 (simplifiée).
// Unités : forces en kN, longueurs en m ou cm (précisé), contraintes en MPa.
// Outil de PRÉ-DIMENSIONNEMENT : à faire vérifier par un ingénieur avant exécution.

const GS = 1.15; // coefficient de sécurité acier
const GB = 1.5; // coefficient de sécurité béton
const ES = 200000; // module acier (MPa)

export const r = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const num = (x, d = 0) => (Number.isFinite(+x) ? +x : d);

export function materials(fc28, fe) {
  const fbu = (0.85 * fc28) / GB;
  const ft28 = fc28 <= 60 ? 0.6 + 0.06 * fc28 : 0.275 * fc28 ** (2 / 3);
  const fsu = fe / GS;
  const al = 3.5 / (3.5 + 1000 * (fsu / ES));
  const mul = 0.8 * al * (1 - 0.4 * al);
  return { fbu, ft28, fsu, al, mul };
}

export const barArea = (dia) => (Math.PI * dia * dia) / 400; // cm²

/** Propose des combinaisons de barres (n × HAφ) couvrant As (cm²). */
export function barsFor(As, { minBars = 2, maxBars = 16, even = false, diams = [8, 10, 12, 14, 16, 20, 25, 32] } = {}) {
  if (!(As > 0)) return [];
  const out = [];
  for (const dia of diams) {
    let n = Math.max(minBars, Math.ceil(As / barArea(dia) - 1e-9));
    if (even && n % 2) n++;
    if (n > maxBars) continue;
    const area = n * barArea(dia);
    out.push({ n, dia, area: r(area), text: `${n} HA${dia}`, excess: area / As - 1 });
  }
  return out.sort((a, b) => a.excess + 0.04 * a.n - (b.excess + 0.04 * b.n)).slice(0, 4);
}

/** Propose des diamètres/espacements pour As par mètre de largeur (cm²/m). */
export function spacingFor(AsPerM, { diams = [6, 8, 10, 12, 14, 16, 20], smax = 25, smin = 7.5 } = {}) {
  if (!(AsPerM > 0)) return [];
  const out = [];
  for (const dia of diams) {
    let s = (barArea(dia) * 100) / AsPerM;
    s = s >= 15 ? Math.floor(s / 5) * 5 : Math.floor(s / 2.5) * 2.5;
    s = Math.min(s, smax);
    if (s < smin) continue;
    const prov = (barArea(dia) * 100) / s;
    out.push({ dia, s, area: r(prov), text: `HA${dia} e=${s} cm`, excess: prov / AsPerM - 1 });
  }
  return out.sort((a, b) => a.excess - b.excess).slice(0, 3);
}

/** Flexion simple ELU. Mu en kN·m, b et d en cm. Retourne As (cm²) et As' éventuel. */
export function flexion(Mu, b, d, fc28, fe, dp = 4) {
  const m = materials(fc28, fe);
  const bm = b / 100, dm = d / 100, Mn = Math.max(Mu, 0) / 1000;
  const mu = Mn / (bm * dm * dm * m.fbu);
  const res = { mu, mul: m.mul, fbu: m.fbu, ft28: m.ft28, fsu: m.fsu, double: false, As: 0, Asc: 0, z: dm * 100 };
  if (Mn === 0) { res.Asmin = (0.23 * b * d * m.ft28) / fe; return res; }
  if (mu <= m.mul) {
    const alpha = 1.25 * (1 - Math.sqrt(1 - 2 * mu));
    const z = dm * (1 - 0.4 * alpha);
    res.alpha = alpha; res.z = z * 100; res.As = (Mn / (z * m.fsu)) * 1e4;
  } else {
    const Mr = m.mul * bm * dm * dm * m.fbu;
    const dM = Mn - Mr;
    const zl = dm * (1 - 0.4 * m.al);
    res.double = true;
    res.Asc = (dM / ((dm - dp / 100) * m.fsu)) * 1e4;
    res.As = (Mr / (zl * m.fsu)) * 1e4 + res.Asc;
    res.z = zl * 100;
  }
  res.Asmin = (0.23 * b * d * m.ft28) / fe;
  return res;
}

// ───────────────────────── POUTRE ─────────────────────────
export function poutre(p) {
  const b = num(p.b, 25), h = num(p.h, 50), L = num(p.L, 5), G = num(p.G, 10), Q = num(p.Q, 5);
  const fc28 = num(p.fc28, 25), fe = num(p.fe, 500), enr = num(p.enrobage, 4);
  const continu = p.appui === 'continu';
  const d = h - enr;
  const pp = 25 * (b / 100) * (h / 100);
  const qu = 1.35 * (G + pp) + 1.5 * Q;
  const qser = G + pp + Q;
  const M0 = (qu * L * L) / 8;
  const Mu = num(p.Mu, 0) > 0 ? num(p.Mu) : (continu ? 0.85 : 1) * M0;
  const Vu = num(p.Vu, 0) > 0 ? num(p.Vu) : (qu * L) / 2 * (continu ? 1.1 : 1);
  const fl = flexion(Mu, b, d, fc28, fe, enr);
  const Aprov = Math.max(fl.As, fl.Asmin);
  const warnings = [];
  const out = { b, h, d, L, pp, qu, qser, M0, Mu, Vu, fl, As: Aprov, Asc: fl.Asc };
  out.bars = barsFor(Aprov, { minBars: 2, maxBars: 8, diams: [10, 12, 14, 16, 20, 25, 32] });
  if (fl.double) { out.barsComp = barsFor(fl.Asc, { minBars: 2, maxBars: 8, diams: [10, 12, 14, 16, 20, 25] }); warnings.push('μ > μl : armatures comprimées nécessaires. Il est souvent plus économique d’augmenter la hauteur h.'); }
  if (fl.As < fl.Asmin) warnings.push('Section minimale (condition de non-fragilité) retenue.');
  if (Aprov > 0.04 * b * h) warnings.push('As > 4 % de la section : section trop faible, augmenter b ou h.');
  if (h < L * 100 / (continu ? 18 : 14)) warnings.push(`Hauteur faible par rapport à la portée (h ≥ L/${continu ? 18 : 14} ≈ ${Math.ceil(L * 100 / (continu ? 18 : 14))} cm conseillé) : vérifier la flèche.`);
  // appuis (poutre continue)
  if (continu) {
    out.Ma = 0.5 * M0;
    out.flA = flexion(out.Ma, b, d, fc28, fe, enr);
    out.AsA = Math.max(out.flA.As, out.flA.Asmin);
    out.barsA = barsFor(out.AsA, { minBars: 2, maxBars: 8, diams: [10, 12, 14, 16, 20, 25] });
  }
  // effort tranchant
  const tau = Vu / 1000 / ((b / 100) * (d / 100));
  const mat = materials(fc28, fe);
  const tauLim = Math.min((0.2 * fc28) / GB, 5);
  out.tau = tau; out.tauLim = tauLim;
  if (tau > tauLim) warnings.push('τu > τlim : l’effort tranchant est trop élevé, augmenter la section.');
  const phiL = out.bars[0] ? out.bars[0].dia : 12;
  const phiT = Math.min((h / 35) * 10, phiL, (b / 10) * 10); // mm
  const phiTstd = phiT >= 8 ? 8 : 6;
  const At = 2 * barArea(phiTstd);
  const ratio = Math.max(0, (GS * b * (tau - 0.3 * mat.ft28)) / (0.9 * fe));
  const stMax = Math.min(0.9 * d, 40, (At * fe) / (0.4 * b));
  let st = ratio > 0 ? Math.min(At / ratio, stMax) : stMax;
  st = Math.max(5, Math.floor(st));
  out.stirrup = { dia: phiTstd, st, stMax: r(stMax, 1), text: `cadres HA${phiTstd}, e = ${st} cm` };
  out.warnings = warnings;
  return out;
}

// ───────────────────────── POTEAU ─────────────────────────
export const LIAISONS = { 'ea': ['Encastré – articulé (0,7)', 0.7], 'aa': ['Articulé – articulé (1,0)', 1], 'ee': ['Encastré – encastré (0,5)', 0.5], 'el': ['Encastré – libre (2,0)', 2] };

export function poteau(p) {
  const a = num(p.a, 25), b = num(p.b, 25), l0 = num(p.l0, 3), G = num(p.G, 500), Q = num(p.Q, 150);
  const fc28 = num(p.fc28, 25), fe = num(p.fe, 500), k = (LIAISONS[p.liaison] || LIAISONS.ea)[1];
  const warnings = [];
  const pp = 25 * (a / 100) * (b / 100) * l0;
  const Nu = num(p.Nu, 0) > 0 ? num(p.Nu) : 1.35 * (G + pp) + 1.5 * Q;
  const lf = k * l0;
  const imin = Math.min(a, b) / 100 / Math.sqrt(12);
  const lambda = lf / imin;
  let alpha;
  if (lambda <= 50) alpha = 0.85 / (1 + 0.2 * (lambda / 35) ** 2);
  else alpha = 0.6 * (50 / lambda) ** 2;
  if (lambda > 70) warnings.push('Élancement λ > 70 : la méthode forfaitaire n’est plus applicable, augmenter la section.');
  else if (lambda > 50) warnings.push('Élancement entre 50 et 70 : section peu économique.');
  const Br = (a - 2) * (b - 2); // cm²
  const B = a * b;
  const Ath = ((Nu / 1000 / alpha - (Br / 1e4 * fc28) / (0.9 * GB)) * GS / fe) * 1e4;
  const u = (2 * (a + b)) / 100;
  const Amin = Math.max(4 * u, (0.2 * B) / 100);
  const Amax = (5 * B) / 100;
  const As = Math.max(Math.max(Ath, 0), Amin);
  if (As > Amax) warnings.push('As > 5 % de B : augmenter la section du poteau.');
  if (Ath < 0) warnings.push('Le béton seul suffit : armatures minimales retenues.');
  const bars = barsFor(As, { minBars: 4, even: true, maxBars: 20, diams: [12, 14, 16, 20, 25, 32] });
  const phiL = bars[0] ? bars[0].dia : 12;
  const phiT = Math.max(6, Math.ceil(phiL / 3 / 2) * 2);
  const stMax = Math.min(15 * (bars.length ? Math.min(...bars.map((x) => x.dia)) / 10 : 1.2), 40, Math.min(a, b) + 10);
  return { a, b, l0, lf, k, pp, Nu, lambda, alpha, Br, Ath, Amin, Amax, As, bars,
    ties: { dia: phiT, st: Math.floor(stMax), text: `cadres HA${phiT}, e ≤ ${Math.floor(stMax)} cm` }, warnings,
    sigmaB: (Nu / 1000) / (B / 1e4) };
}

// ───────────────────────── SEMELLE ISOLÉE ─────────────────────────
export function semelle(p) {
  const a = num(p.a, 25), b = num(p.b, 25), G = num(p.G, 500), Q = num(p.Q, 150);
  const sol = num(p.sol, 0.2), fc28 = num(p.fc28, 25), fe = num(p.fe, 500);
  const Ns = G + Q, Nu = 1.35 * G + 1.5 * Q;
  const warnings = [];
  const solKpa = sol * 1000;
  const S = Ns / solKpa; // m²
  let A = Math.sqrt((S * a) / b) * 100; // cm, parallèle à a
  let B = (A * b) / a;
  const up5 = (x) => Math.ceil(x / 5 - 1e-9) * 5;
  A = up5(A); B = up5(B);
  let d, h, sigma, it = 0;
  do {
    d = Math.max((A - a) / 4, (B - b) / 4, 15);
    h = up5(d + 5);
    d = h - 5;
    const ppSemelle = 25 * (A / 100) * (B / 100) * (h / 100);
    sigma = (Ns + ppSemelle) / ((A / 100) * (B / 100)); // kPa
    if (sigma > solKpa) { A += 5; B = up5((A * b) / a); }
  } while (sigma > solKpa && ++it < 200);
  const fsu = fe / GS;
  const AsA = ((Nu / 1000) * ((A - a) / 100)) / (8 * (d / 100) * fsu) * 1e4; // barres // à A
  const AsB = ((Nu / 1000) * ((B - b) / 100)) / (8 * (d / 100) * fsu) * 1e4;
  const AminA = 0.23 * B * d * materials(fc28, fe).ft28 / fe;
  const AminB = 0.23 * A * d * materials(fc28, fe).ft28 / fe;
  const AsAp = Math.max(AsA, AminA * 0.5), AsBp = Math.max(AsB, AminB * 0.5);
  if (sigma > solKpa) warnings.push('La contrainte du sol reste dépassée : revoir la charge ou la capacité portante.');
  if (h > 60) warnings.push('Semelle très épaisse : envisager une semelle excentrée ou filante.');
  return { a, b, Ns, Nu, sol, A, B, h, d, sigma: sigma / 1000, S,
    AsA: AsAp, AsB: AsBp,
    spA: spacingFor(AsAp / (B / 100), { smax: 20, diams: [10, 12, 14, 16, 20] }), spB: spacingFor(AsBp / (A / 100), { smax: 20, diams: [10, 12, 14, 16, 20] }),
    warnings };
}

// ───────────────────────── DALLE PLEINE ─────────────────────────
export function dalle(p) {
  const lx = Math.min(num(p.lx, 4), num(p.ly, 5)), ly = Math.max(num(p.lx, 4), num(p.ly, 5));
  const rho = lx / ly;
  const fc28 = num(p.fc28, 25), fe = num(p.fe, 500);
  const Gc = num(p.G, 1.5), Q = num(p.Q, 2.5);
  const continu = p.appui === 'continu';
  const warnings = [];
  let h = num(p.h, 0);
  const hmin = Math.ceil((lx * 100) / (rho < 0.4 ? 25 : 35 - (continu ? 5 : 0)) / 1) ;
  if (!(h > 0)) h = Math.max(12, Math.ceil(hmin / 1));
  const d = h - 3;
  const pp = 25 * (h / 100);
  const gTot = Gc + pp;
  const qu = 1.35 * gTot + 1.5 * Q;
  const qser = gTot + Q;
  const portee = rho < 0.4 ? 1 : 2;
  let mux, muy;
  if (portee === 1) { mux = 1 / 8; muy = 0; }
  else { mux = 1 / (8 * (1 + 2.4 * rho ** 3)); muy = Math.max(rho * rho * (1 - 0.95 * (1 - rho) ** 2), 0.25); }
  const Mx0 = mux * qu * lx * lx, My0 = muy * Mx0;
  const ct = continu ? 0.75 : 1, ca = continu ? 0.5 : 0;
  const Mtx = ct * Mx0, Mty = ct * My0, Mapp = ca * Mx0;
  const rho0 = fe >= 500 ? 0.0006 : 0.0008;
  const AyMin = rho0 * 100 * h; // cm²/m
  const AxMin = portee === 1 ? AyMin : (rho0 * (3 - rho) / 2) * 100 * h;
  const fx = flexion(Mtx, 100, d, fc28, fe, 3);
  const fy = flexion(Mty, 100, d - 1, fc28, fe, 3);
  const Ax = Math.max(fx.As, AxMin), Ay = Math.max(portee === 1 ? Math.max(fx.As / 4, AyMin) : fy.As, AyMin);
  let fa = null, Aa = 0;
  if (continu) { fa = flexion(Mapp, 100, d, fc28, fe, 3); Aa = Math.max(fa.As, AxMin); }
  const Vu = portee === 1 ? (qu * lx) / 2 : (qu * lx * ly) / (2 * ly + lx);
  const tau = Vu / 1000 / (1 * (d / 100));
  const tauAdm = (0.07 * fc28) / GB;
  if (tau > tauAdm) warnings.push('Effort tranchant trop élevé sans armatures d’effort tranchant : augmenter l’épaisseur.');
  if (fx.double || fy.double) warnings.push('Flexion trop forte : augmenter l’épaisseur de la dalle.');
  if (h < hmin) warnings.push(`Épaisseur inférieure à l’épaisseur de prédimensionnement (≈ ${hmin} cm) : vérifier la flèche.`);
  return { lx, ly, rho, portee, h, hmin, d, pp, qu, qser, Mx0, My0, Mtx, Mty, Mapp, Vu, tau, tauAdm,
    Ax, Ay, Aa, AxMin, AyMin,
    spX: spacingFor(Ax, { smax: Math.min(3 * h, 33) }), spY: spacingFor(Ay, { smax: Math.min(4 * h, 45) }),
    spA: Aa ? spacingFor(Aa, { smax: Math.min(3 * h, 33) }) : [], warnings, continu };
}

// ───────────────────────── ESCALIER ─────────────────────────
export function escalier(p) {
  const H = num(p.H, 3), g = num(p.g, 28), largeur = num(p.largeur, 1.2), palier = num(p.palier, 1.2);
  const hTarget = num(p.hm, 17), rev = num(p.rev, 1.2), Q = num(p.Q, 2.5);
  const fc28 = num(p.fc28, 25), fe = num(p.fe, 500);
  const warnings = [];
  const n = Math.max(2, Math.round((H * 100) / hTarget));
  const h = (H * 100) / n;
  const blondel = 2 * h + g;
  if (blondel < 59 || blondel > 66) warnings.push(`Formule de Blondel hors plage (2h+g = ${r(blondel, 1)} cm, attendu 59–66 cm) : ajuster le giron.`);
  if (h > 18) warnings.push('Contremarche > 18 cm : confort et sécurité insuffisants.');
  const marches = n - 1;
  const Lh = (marches * g) / 100;
  const alpha = Math.atan(h / g);
  const Linc = Lh / Math.cos(alpha);
  const L = Lh + palier;
  const e = Math.max(12, Math.ceil((L * 100) / 25));
  const d = e - 3;
  const G = (25 * (e / 100)) / Math.cos(alpha) + (25 * (h / 100)) / 2 + rev;
  const qu = 1.35 * G + 1.5 * Q;
  const M0 = (qu * L * L) / 8;
  const Mt = 0.85 * M0, Ma = 0.4 * M0;
  const ft = flexion(Mt, 100, d, fc28, fe, 3);
  const fa = flexion(Ma, 100, d, fc28, fe, 3);
  const rho0 = fe >= 500 ? 0.0006 : 0.0008;
  const Amin = rho0 * 100 * e;
  const At = Math.max(ft.As, Amin), Aa = Math.max(fa.As, Amin);
  if (ft.double) warnings.push('Flexion trop forte : augmenter l’épaisseur de la paillasse.');
  return { H, n, h, g, marches, Lh, Linc, L, alpha: (alpha * 180) / Math.PI, blondel, e, d, G, qu, M0, Mt, Ma,
    At, Aa, Ar: At / 4, largeur,
    spT: spacingFor(At, { smax: Math.min(3 * e, 33) }), spA: spacingFor(Aa, { smax: Math.min(3 * e, 33) }),
    spR: spacingFor(At / 4, { smax: 35, diams: [6, 8, 10] }), warnings };
}

// ───────────────────────── MÉTRÉS ─────────────────────────
export const ELEMENTS = {
  poteau: { label: 'Poteau', ratio: 150, dims: [['a', 'Section a (cm)', 25], ['b', 'Section b (cm)', 25], ['H', 'Hauteur (m)', 3]] },
  poutre: { label: 'Poutre', ratio: 120, dims: [['b', 'Largeur b (cm)', 25], ['h', 'Hauteur h (cm)', 50], ['L', 'Longueur (m)', 5]] },
  semelle: { label: 'Semelle isolée', ratio: 70, dims: [['A', 'Longueur A (cm)', 120], ['B', 'Largeur B (cm)', 120], ['h', 'Épaisseur (cm)', 40]] },
  dalle: { label: 'Dalle pleine', ratio: 90, dims: [['lx', 'Portée lx (m)', 4], ['ly', 'Portée ly (m)', 5], ['h', 'Épaisseur (cm)', 15]] },
  voile: { label: 'Voile / mur béton', ratio: 70, dims: [['e', 'Épaisseur (cm)', 20], ['L', 'Longueur (m)', 4], ['H', 'Hauteur (m)', 3]] },
};

export function metre(type, d, count = 1, ratio) {
  const el = ELEMENTS[type];
  const v = (k) => num(d[k]);
  let vol = 0, coff = 0;
  if (type === 'poteau') { vol = (v('a') / 100) * (v('b') / 100) * v('H'); coff = (2 * (v('a') + v('b')) / 100) * v('H'); }
  else if (type === 'poutre') { vol = (v('b') / 100) * (v('h') / 100) * v('L'); coff = ((v('b') + 2 * v('h')) / 100) * v('L'); }
  else if (type === 'semelle') { vol = (v('A') / 100) * (v('B') / 100) * (v('h') / 100); coff = (2 * (v('A') + v('B')) / 100) * (v('h') / 100); }
  else if (type === 'dalle') { vol = v('lx') * v('ly') * (v('h') / 100); coff = v('lx') * v('ly'); }
  else if (type === 'voile') { vol = (v('e') / 100) * v('L') * v('H'); coff = 2 * v('L') * v('H'); }
  const rt = num(ratio, el.ratio);
  const q = Math.max(1, num(count, 1));
  return { type, label: el.label, count: q, vol: r(vol * q, 3), coff: r(coff * q, 2), acier: r(vol * q * rt, 1), ratio: rt };
}

export function boqTotals(lines, tva = 0) {
  const sub = lines.reduce((s, l) => s + num(l.qty) * num(l.pu), 0);
  const t = sub * (num(tva) / 100);
  return { sub, tva: t, total: sub + t };
}

// ───────────────────────── MAÇONNERIE : AGGLOS ET MORTIER ─────────────────────────
export const BLOCS = [['50x20x20', 'Parpaing creux 50×20×20 cm'], ['50x20x15', 'Parpaing creux 50×20×15 cm'], ['50x20x10', 'Parpaing creux 50×20×10 cm'], ['40x20x20', 'Parpaing 40×20×20 cm'], ['40x20x15', 'Parpaing 40×20×15 cm'], ['60x20x20', 'Parpaing 60×20×20 cm']];
const SABLE_PAR_M3 = 1.05; // m³ de sable sec par m³ de mortier
const EAU_SUR_CIMENT = 0.55;

export function mortierQuantites(vol, dosage) {
  const ciment = vol * dosage;
  return { vol, ciment, sacs: ciment / 50, sable: vol * SABLE_PAR_M3, sableKg: vol * SABLE_PAR_M3 * 1500, eau: ciment * EAU_SUR_CIMENT };
}

export function agglos(p) {
  const L = num(p.L, 10), H = num(p.H, 2.7), ouv = num(p.ouv, 0), j = num(p.joint, 1), pertes = num(p.pertes, 5), dos = num(p.dosage, 300);
  const [bl, bh, be] = String(p.fmt || '50x20x15').split('x').map(Number);
  const warnings = [];
  const brut = L * H, net = Math.max(0, brut - ouv);
  if (ouv > brut) warnings.push('Les ouvertures dépassent la surface du mur.');
  const parM2 = 1 / (((bl + j) / 100) * ((bh + j) / 100));
  const blocsNets = net * parM2;
  const blocs = Math.ceil(blocsNets * (1 + pertes / 100));
  const frac = 1 - (bl * bh) / ((bl + j) * (bh + j));
  const vMort = net * (be / 100) * frac * (1 + pertes / 100);
  const m = mortierQuantites(vMort, dos);
  const palettes = blocs / (be >= 20 ? 60 : be >= 15 ? 80 : 100);
  if (j > 1.5) warnings.push('Joint > 1,5 cm : prévoir plus de mortier et vérifier la résistance du mur.');
  return { L, H, brut, net, parM2, blocsNets, blocs, pertes, vMort, m, palettes, bl, bh, be, j, dos, warnings };
}

export const USAGES = { maconnerie: ['Maçonnerie / hourdage', 1.5], enduit: ['Enduit de façade ou intérieur', 2], chape: ['Chape de ravoirage', 5], carrelage: ['Bain de mortier (pose de carrelage)', 3] };
export function mortier(p) {
  const S = num(p.S, 20), e = num(p.e, 2), dos = num(p.dosage, 350), pertes = num(p.pertes, 10);
  const warnings = [];
  const vNet = (S * e) / 100, vol = vNet * (1 + pertes / 100);
  const m = mortierQuantites(vol, dos);
  if (e > 6) warnings.push('Épaisseur > 6 cm : envisager un béton de forme plutôt qu’un mortier.');
  if (dos < 300 && p.usage === 'chape') warnings.push('Une chape est généralement dosée à 300–400 kg/m³ de ciment.');
  return { S, e, usage: p.usage, dos, pertes, vNet, ...m, warnings };
}

// ───────────────────────── FORMULATION DU BÉTON (Bolomey) ─────────────────────────
export const SLUMP = { S1: [175, 'S1 – ferme (10–40 mm)'], S2: [185, 'S2 – plastique (50–90 mm)'], S3: [195, 'S3 – très plastique (100–150 mm)'], S4: [205, 'S4 – fluide (160–210 mm)'] };

export function formulation(p) {
  const fck = num(p.fck, 25), vol = num(p.vol, 1);
  const E = SLUMP[p.slump] ? SLUMP[p.slump][0] : 185;
  const G = 0.45, sc = 48; // coefficient granulaire, résistance réelle du ciment (MPa)
  const fcm = fck + 8;
  const ce = fcm / (G * sc) + 0.5;
  let C = E * ce;
  const warnings = [];
  if (C < 300) { C = 300; warnings.push('Dosage minimal de 300 kg/m³ retenu pour du béton armé.'); }
  if (C > 450) warnings.push('Dosage > 450 kg/m³ : risque de retrait élevé, envisager un adjuvant réducteur d’eau.');
  const Vc = C / 3.1, air = 20;
  const Vg = 1000 - Vc - E - air;
  const sable = 0.4 * Vg * 2.65, gravier = 0.6 * Vg * 2.65;
  const per = { ciment: C, sable, gravier, eau: E };
  const tot = Object.fromEntries(Object.entries(per).map(([k, x]) => [k, x * vol]));
  return { fck, fcm, ce, ec: E / C, per, tot, vol,
    sacs: tot.ciment / 50, sableM3: tot.sable / 1500, gravierM3: tot.gravier / 1450,
    brouettes: { ciment: (50 / 1400) * 1000 / 65, sable: (sable / 1500) * 1000 / 65 },
    warnings };
}

// ───────────────────────── PLANNING ─────────────────────────
export function addWorkdays(date, n, perWeek = 6) {
  const d = new Date(date.getTime());
  const isWork = (x) => { const w = x.getUTCDay(); return perWeek >= 7 || (perWeek === 6 ? w !== 0 : w !== 0 && w !== 6); };
  while (!isWork(d)) d.setUTCDate(d.getUTCDate() + 1);
  let left = Math.max(1, n) - 1;
  while (left > 0) { d.setUTCDate(d.getUTCDate() + 1); if (isWork(d)) left--; }
  return d;
}

/** tasks: [{name, dur, dep ('' ou index 1-based), lag}] → dates début/fin en UTC. */
export function schedule(tasks, startISO, perWeek = 6) {
  const start0 = new Date(startISO + 'T00:00:00Z');
  const res = [];
  tasks.forEach((t, i) => {
    let s = new Date(start0.getTime());
    const di = parseInt(t.dep, 10);
    if (di >= 1 && di <= i) {
      s = new Date(res[di - 1].end.getTime());
      s.setUTCDate(s.getUTCDate() + 1 + num(t.lag, 0));
    } else if (num(t.lag, 0) > 0) s.setUTCDate(s.getUTCDate() + num(t.lag));
    const dur = Math.max(1, Math.round(num(t.dur, 1)));
    const first = addWorkdays(s, 1, perWeek);
    res.push({ ...t, dur, start: first, end: addWorkdays(first, dur, perWeek) });
  });
  const min = res.length ? new Date(Math.min(...res.map((x) => +x.start))) : start0;
  const max = res.length ? new Date(Math.max(...res.map((x) => +x.end))) : start0;
  return { rows: res, start: min, end: max, days: Math.round((max - min) / 864e5) + 1 };
}

// ───────────────────────── CONVERTISSEUR ─────────────────────────
export const UNITS = {
  Longueur: { m: 1, mm: 0.001, cm: 0.01, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144 },
  Surface: { 'm²': 1, 'cm²': 1e-4, 'mm²': 1e-6, ha: 1e4, 'km²': 1e6, 'ft²': 0.09290304, 'in²': 6.4516e-4 },
  Volume: { 'm³': 1, L: 1e-3, 'cm³': 1e-6, 'ft³': 0.0283168466, gal: 0.003785411784, 'yd³': 0.764554858 },
  Masse: { kg: 1, g: 1e-3, t: 1000, lb: 0.45359237, oz: 0.028349523 },
  Force: { N: 1, kN: 1000, MN: 1e6, kgf: 9.80665, tf: 9806.65, lbf: 4.4482216 },
  Pression: { Pa: 1, kPa: 1e3, MPa: 1e6, bar: 1e5, 'kgf/cm²': 98066.5, psi: 6894.757 },
  Moment: { 'N·m': 1, 'kN·m': 1000, 'MN·m': 1e6, 'kgf·m': 9.80665, 'tf·m': 9806.65 },
};
export function convert(value, cat, from, to) {
  const t = UNITS[cat];
  return (value * t[from]) / t[to];
}
