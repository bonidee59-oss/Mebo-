import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../web/js/engine.js';

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} attendu ${b} ±${tol}, obtenu ${a}`);

test('matériaux BAEL', () => {
  const m = E.materials(25, 400);
  close(m.fbu, 14.17, 0.01); close(m.ft28, 2.1, 1e-9); close(m.fsu, 347.8, 0.1);
  close(m.mul, 0.392, 0.002, 'μl FeE400');
  close(E.materials(25, 500).mul, 0.372, 0.002, 'μl FeE500');
});

test('flexion : exemple classique b=30 d=45 Mu=150 kN.m fc28=25 fe=400', () => {
  // μ=0.1745 → α=0.2415 → z=0.4066 m → As = 0.15/(0.4066×347.8) = 10.6 cm²
  const f = E.flexion(150, 30, 45, 25, 400);
  close(f.mu, 0.1745, 0.001); close(f.As, 10.6, 0.1); assert.equal(f.double, false);
});

test('flexion : section insuffisante → armatures comprimées', () => {
  const f = E.flexion(300, 25, 40, 25, 500);
  assert.equal(f.double, true); assert.ok(f.Asc > 0 && f.As > f.Asc);
});

test('poutre : cohérence des charges et du moment', () => {
  const p = E.poutre({ b: 25, h: 50, L: 5, G: 10, Q: 5, fc28: 25, fe: 500, appui: 'simple', enrobage: 4 });
  close(p.pp, 3.125, 1e-9); close(p.qu, 1.35 * 13.125 + 7.5, 1e-9);
  close(p.Mu, p.qu * 25 / 8, 1e-9); assert.ok(p.As > 0 && p.bars.length > 0);
  assert.ok(p.bars[0].area >= p.As - 1e-6);
  assert.ok(p.stirrup.st >= 5 && p.stirrup.st <= 40);
});

test('poteau : exemple 25x25, l0=3 m, Nu≈ 1 MN', () => {
  const p = E.poteau({ a: 25, b: 25, l0: 3, liaison: 'ea', G: 450, Q: 150, fc28: 25, fe: 500, Nu: 1000 });
  close(p.lf, 2.1, 1e-9); close(p.lambda, 2.1 / (0.25 / Math.sqrt(12)), 1e-6); // 29.1
  close(p.alpha, 0.85 / (1 + 0.2 * (p.lambda / 35) ** 2), 1e-9);
  assert.ok(p.As >= p.Amin); assert.ok(p.bars[0].n >= 4 && p.bars[0].n % 2 === 0);
});

test('poteau : très élancé → avertissement', () => {
  const p = E.poteau({ a: 15, b: 15, l0: 6, liaison: 'aa', G: 100, Q: 20, fc28: 25, fe: 500 });
  assert.ok(p.warnings.some((w) => w.includes('λ')));
});

test('semelle : surface ≥ Ns/σsol, h = d+5, contrainte respectée', () => {
  const s = E.semelle({ a: 25, b: 25, G: 500, Q: 150, sol: 0.2, fc28: 25, fe: 500 });
  assert.ok((s.A / 100) * (s.B / 100) >= 650 / 200 - 1e-9);
  close(s.h - s.d, 5, 1e-9); assert.ok(s.sigma <= 0.2 + 1e-9);
  assert.ok(s.A % 5 === 0 && s.B % 5 === 0); assert.ok(s.AsA > 0);
});

test('dalle : ρ=0,8 sur appuis simples (formule BAEL)', () => {
  const d = E.dalle({ lx: 4, ly: 5, h: 15, G: 1.5, Q: 2.5, appui: 'simple', fc28: 25, fe: 500 });
  const rho = 0.8, mux = 1 / (8 * (1 + 2.4 * rho ** 3)), muy = rho ** 2 * (1 - 0.95 * (1 - rho) ** 2);
  close(d.Mx0, mux * d.qu * 16, 1e-9); close(d.My0, muy * d.Mx0, 1e-9);
  assert.equal(d.portee, 2); assert.ok(d.Ax > 0 && d.Ay > 0); assert.ok(d.spX.length > 0);
});

test('dalle : portée unique si ρ < 0,4', () => {
  const d = E.dalle({ lx: 2, ly: 6, h: 12, G: 1.5, Q: 2.5, appui: 'simple', fc28: 25, fe: 500 });
  assert.equal(d.portee, 1); close(d.Mx0, d.qu * 4 / 8, 1e-9);
});

test('escalier : 3 m de hauteur, Blondel', () => {
  const e = E.escalier({ H: 3, g: 28, hm: 17, largeur: 1.2, palier: 1.2, rev: 1.2, Q: 2.5, fc28: 25, fe: 500 });
  assert.equal(e.n, 18); close(e.h, 300 / 18, 1e-9); close(e.blondel, 2 * (300 / 18) + 28, 1e-9);
  assert.equal(e.marches, 17); assert.ok(e.At > 0 && e.e >= 12);
});

test('métrés', () => {
  const m = E.metre('poteau', { a: 25, b: 25, H: 3 }, 10);
  close(m.vol, 0.0625 * 3 * 10, 1e-6); close(m.coff, 2 * 0.5 * 3 * 10, 1e-6); close(m.acier, m.vol * 150, 0.1);
  const t = E.boqTotals([{ qty: 2, pu: 100 }, { qty: 1, pu: 50 }], 18);
  close(t.sub, 250, 1e-9); close(t.total, 295, 1e-9);
});

test('formulation béton', () => {
  const f = E.formulation({ fck: 25, slump: 'S2', vol: 2 });
  assert.ok(f.per.ciment >= 300 && f.per.ciment < 450);
  const absVol = f.per.ciment / 3.1 + f.per.eau + 20 + f.per.sable / 2.65 + f.per.gravier / 2.65;
  close(absVol, 1000, 0.01, 'volume absolu'); close(f.tot.eau, f.per.eau * 2, 1e-9);
});

test('planning : dépendances et jours ouvrés', () => {
  const s = E.schedule([{ name: 'A', dur: 5, dep: '' , lag: 0 }, { name: 'B', dur: 3, dep: '1', lag: 0 }], '2026-12-21', 6);
  // lundi 21/12 + 5 jours ouvrés (lun-ven) → fin vendredi 25/12 ; B commence samedi 26/12
  assert.equal(s.rows[0].end.toISOString().slice(0, 10), '2026-12-25');
  assert.equal(s.rows[1].start.toISOString().slice(0, 10), '2026-12-26');
  assert.equal(s.rows[1].end.toISOString().slice(0, 10), '2026-12-29');
});

test('conversions', () => {
  close(E.convert(1, 'Pression', 'MPa', 'kgf/cm²'), 10.1972, 1e-3);
  close(E.convert(12, 'Longueur', 'in', 'cm'), 30.48, 1e-9);
});

test('agglos : mur 10 m × 2,7 m, parpaings 50×20×15', () => {
  const a = E.agglos({ L: 10, H: 2.7, ouv: 3, fmt: '50x20x15', joint: 1, pertes: 5, dosage: 300 });
  close(a.net, 24, 1e-9); close(a.parM2, 1 / (0.51 * 0.21), 1e-6);
  assert.equal(a.blocs, Math.ceil(24 * a.parM2 * 1.05));
  assert.ok(a.vMort > 0.2 && a.vMort < 0.4); close(a.m.ciment, a.vMort * 300, 1e-9);
});

test('mortier : enduit 20 m² à 2 cm', () => {
  const m = E.mortier({ S: 20, e: 2, dosage: 350, pertes: 10, usage: 'enduit' });
  close(m.vNet, 0.4, 1e-9); close(m.vol, 0.44, 1e-9); close(m.ciment, 154, 1e-9); close(m.sacs, 3.08, 1e-9);
  close(m.eau, 154 * 0.55, 1e-9);
});
