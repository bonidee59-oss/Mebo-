// Générateur PDF minimal (Helvetica, A4) sans dépendance — fonctionne hors ligne.

const CP1252 = { '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f, '′': 0x27, '⁻': 0x2d };
// Caractères tirés de la police Symbol (grec, comparaisons, flèche)
const SYMBOL = { 'α': 'a', 'β': 'b', 'γ': 'g', 'δ': 'd', 'ε': 'e', 'λ': 'l', 'μ': 'm', 'ν': 'n', 'ρ': 'r', 'σ': 's', 'τ': 't', 'φ': 'f', 'Φ': 'F', 'Σ': 'S', 'Δ': 'D', '≤': '\xa3', '≥': '\xb3', '≈': '\xbb', '→': '\xae', '∑': 'S' };

function pdfStr(s) {
  let out = '';
  for (const ch of String(s)) {
    let c = ch.codePointAt(0);
    if (CP1252[ch] !== undefined) c = CP1252[ch];
    else if (c > 255) c = 63; // ?
    const chr = String.fromCharCode(c);
    if (chr === '(' || chr === ')' || chr === '\\') out += '\\' + chr;
    else if (c < 32 || c > 126) out += '\\' + c.toString(8).padStart(3, '0');
    else out += chr;
  }
  return '(' + out + ')';
}
const symStr = (t) => '(' + [...t].map((c) => { const k = c.charCodeAt(0); return k > 126 ? '\\' + k.toString(8) : (c === '(' || c === ')' || c === '\\' ? '\\' + c : c); }).join('') + ')';

/** Découpe en segments {sym:boolean, t:string} */
function runs(str) {
  const out = [];
  for (const ch of String(str)) {
    const sym = SYMBOL[ch] !== undefined;
    const t = sym ? SYMBOL[ch] : ch;
    if (out.length && out[out.length - 1].sym === sym) out[out.length - 1].t += t; else out.push({ sym, t });
  }
  return out;
}

export function textWidth(str, size = 10, bold = false) {
  let w = 0;
  for (const ch of String(str)) {
    if (/[0-9]/.test(ch)) w += 0.556;
    else if (ch === ' ') w += 0.278;
    else if (/[.,:;'|!]/.test(ch)) w += 0.28;
    else if (/[iIjlt]/.test(ch)) w += 0.26;
    else if (/[mMW]/.test(ch)) w += 0.85;
    else if (/[A-Z]/.test(ch)) w += 0.68;
    else if (/[a-zé-ïà-ü]/.test(ch)) w += 0.53;
    else w += 0.56;
  }
  return w * size * (bold ? 1.06 : 1);
}

export function wrapText(str, maxW, size = 10, bold = false) {
  const lines = [];
  for (const para of String(str).split('\n')) {
    let cur = '';
    for (const word of para.split(/\s+/)) {
      const t = cur ? cur + ' ' + word : word;
      if (textWidth(t, size, bold) > maxW && cur) { lines.push(cur); cur = word; } else cur = t;
    }
    lines.push(cur);
  }
  return lines;
}

const col = (c) => c.map((x) => (x / 255).toFixed(3)).join(' ');

export class Pdf {
  constructor() { this.W = 595.28; this.H = 841.89; this.pages = []; this.addPage(); }
  addPage() { this.cur = []; this.pages.push(this.cur); return this.cur; }
  text(x, y, str, { size = 10, bold = false, align = 'left', color = [20, 24, 31] } = {}) {
    const w = textWidth(str, size, bold);
    const xx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    const body = runs(str).map((r) => (r.sym ? `/F3 ${size} Tf ${symStr(r.t)} Tj` : `/F${bold ? 2 : 1} ${size} Tf ${pdfStr(r.t)} Tj`)).join(' ');
    this.cur.push(`BT ${col(color)} rg ${xx.toFixed(2)} ${(this.H - y).toFixed(2)} Td ${body} ET`);
  }
  line(x1, y1, x2, y2, w = 0.5, color = [180, 186, 196]) {
    this.cur.push(`${w} w ${col(color)} RG ${x1.toFixed(2)} ${(this.H - y1).toFixed(2)} m ${x2.toFixed(2)} ${(this.H - y2).toFixed(2)} l S`);
  }
  rect(x, y, w, h, { fill = null, stroke = null } = {}) {
    let op = '';
    if (fill) op += `${col(fill)} rg `;
    if (stroke) op += `${col(stroke)} RG 0.5 w `;
    op += `${x.toFixed(2)} ${(this.H - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${fill && stroke ? 'B' : fill ? 'f' : 'S'}`;
    this.cur.push(op);
  }
  build() {
    const objs = [];
    const add = (s) => { objs.push(s); return objs.length; };
    add('<< /Type /Catalog /Pages 2 0 R >>');
    add(''); // pages (rempli plus tard)
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Symbol >>');
    const kids = [];
    for (const ops of this.pages) {
      const body = ops.join('\n');
      const pageNo = objs.length + 1;
      kids.push(`${pageNo} 0 R`);
      add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.W} ${this.H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${pageNo + 1} 0 R >>`);
      add(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
    }
    objs[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
    let out = '%PDF-1.4\n';
    const offs = [];
    objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
    out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    const u8 = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) u8[i] = out.charCodeAt(i) & 255;
    return u8;
  }
}

const ACCENT = [217, 79, 12];
const INK = [20, 24, 31];
const MUTED = [100, 108, 120];

function header(doc, title, subtitle) {
  doc.rect(0, 0, doc.W, 70, { fill: [24, 30, 42] });
  doc.rect(0, 70, doc.W, 4, { fill: ACCENT });
  doc.text(40, 36, 'STRUCTURA', { size: 11, bold: true, color: [255, 160, 100] });
  doc.text(40, 58, title, { size: 17, bold: true, color: [255, 255, 255] });
  if (subtitle) doc.text(doc.W - 40, 58, subtitle, { size: 9, align: 'right', color: [200, 206, 216] });
}
function footer(doc, n, total) {
  doc.line(40, doc.H - 38, doc.W - 40, doc.H - 38, 0.5);
  doc.text(40, doc.H - 24, 'Pré-dimensionnement à vérifier par un ingénieur — BAEL 91 modifié 99 (simplifié)', { size: 7.5, color: MUTED });
  doc.text(doc.W - 40, doc.H - 24, `Page ${n}/${total}`, { size: 7.5, align: 'right', color: MUTED });
}

/** Note de calcul : sections [{title, rows:[[label, value, unit]]}], warnings, notes. */
export function reportPdf({ title, subtitle, inputs, sections, warnings = [], notes = [] }) {
  const doc = new Pdf();
  const M = 40, W = doc.W - 2 * M;
  header(doc, title, subtitle);
  let y = 96;
  const ensure = (h) => { if (y + h > doc.H - 56) { doc.addPage(); header(doc, title, subtitle); y = 96; } };
  const block = (name, rows) => {
    ensure(34);
    doc.rect(M, y, W, 18, { fill: [238, 241, 246] });
    doc.text(M + 8, y + 12.5, name, { size: 10, bold: true });
    y += 28;
    rows.forEach(([a, b, c], i) => {
      ensure(16);
      if (i % 2) doc.rect(M, y - 11, W, 15, { fill: [249, 250, 252] });
      doc.text(M + 8, y, a, { size: 9.5 });
      doc.text(M + W * 0.72, y, String(b), { size: 9.5, bold: true, align: 'right' });
      if (c) doc.text(M + W * 0.72 + 6, y, c, { size: 9, color: MUTED });
      y += 15;
    });
    y += 8;
  };
  if (inputs && inputs.length) block('Données', inputs);
  sections.forEach((s) => block(s.title, s.rows));
  if (warnings.length) {
    ensure(30);
    doc.text(M, y, 'Points d’attention', { size: 10, bold: true, color: [180, 60, 10] });
    y += 15;
    warnings.forEach((w) => wrapText('• ' + w, W - 10, 9.5).forEach((l) => { ensure(14); doc.text(M + 6, y, l, { size: 9.5, color: [150, 50, 10] }); y += 13; }));
    y += 6;
  }
  if (notes.length) {
    ensure(30);
    doc.text(M, y, 'Hypothèses et méthode', { size: 10, bold: true });
    y += 15;
    notes.forEach((w) => wrapText('• ' + w, W - 10, 9).forEach((l) => { ensure(14); doc.text(M + 6, y, l, { size: 9, color: MUTED }); y += 12.5; }));
  }
  const n = doc.pages.length;
  doc.pages.forEach((p, i) => { doc.cur = p; footer(doc, i + 1, n); });
  return doc.build();
}

const fmt = (x, d = 2) => Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[\u202f\u00a0]/g, ' ');
export { fmt as fmtNum };

/** Devis quantitatif (BoQ) */
export function boqPdf({ project, lines, totals, currency, tva }) {
  const doc = new Pdf();
  const M = 40, W = doc.W - 2 * M;
  const title = 'Devis quantitatif estimatif';
  header(doc, title, project.name || '');
  let y = 96;
  const cols = [
    { k: 'n', w: 26, label: 'N°', align: 'left' },
    { k: 'label', w: 218, label: 'Désignation', align: 'left' },
    { k: 'unit', w: 40, label: 'U', align: 'left' },
    { k: 'qty', w: 66, label: 'Quantité', align: 'right' },
    { k: 'pu', w: 78, label: `P.U. (${currency})`, align: 'right' },
    { k: 'tot', w: 87, label: `Total (${currency})`, align: 'right' },
  ];
  const head = () => {
    doc.rect(M, y, W, 20, { fill: [24, 30, 42] });
    let x = M;
    cols.forEach((c) => {
      const tx = c.align === 'right' ? x + c.w - 6 : x + 6;
      doc.text(tx, y + 13.5, c.label, { size: 9, bold: true, align: c.align, color: [255, 255, 255] });
      x += c.w;
    });
    y += 20;
  };
  if (project.client || project.date) {
    doc.text(M, y, [project.client && 'Client : ' + project.client, project.date && 'Date : ' + project.date].filter(Boolean).join('   '), { size: 9.5, color: MUTED });
    y += 18;
  }
  head();
  lines.forEach((l, i) => {
    const wrapped = wrapText(l.label || '', cols[1].w - 12, 9.5);
    const h = Math.max(18, wrapped.length * 12 + 6);
    if (y + h > doc.H - 150) { doc.addPage(); header(doc, title, project.name || ''); y = 96; head(); }
    if (i % 2) doc.rect(M, y, W, h, { fill: [249, 250, 252] });
    const tot = (+l.qty || 0) * (+l.pu || 0);
    const vals = { n: String(i + 1), unit: l.unit || '', qty: fmt(+l.qty || 0, 2), pu: fmt(+l.pu || 0, 0), tot: fmt(tot, 0) };
    let x = M;
    cols.forEach((c) => {
      if (c.k === 'label') wrapped.forEach((t, j) => doc.text(x + 6, y + 12 + j * 12, t, { size: 9.5 }));
      else doc.text(c.align === 'right' ? x + c.w - 6 : x + 6, y + 12, vals[c.k], { size: 9.5, align: c.align, bold: c.k === 'tot' });
      x += c.w;
    });
    doc.line(M, y + h, M + W, y + h, 0.3, [225, 229, 236]);
    y += h;
  });
  if (y + 90 > doc.H - 56) { doc.addPage(); header(doc, title, project.name || ''); y = 96; }
  y += 14;
  const tx = M + W;
  const row = (a, b, bold) => {
    doc.text(tx - 150, y, a, { size: bold ? 11 : 10, bold });
    doc.text(tx, y, b, { size: bold ? 11 : 10, bold, align: 'right', color: bold ? ACCENT : INK });
    y += bold ? 20 : 16;
  };
  row('Total HT', `${fmt(totals.sub, 0)} ${currency}`);
  row(`TVA (${fmt(tva, 1)} %)`, `${fmt(totals.tva, 0)} ${currency}`);
  doc.line(tx - 150, y - 8, tx, y - 8, 0.8, INK);
  y += 4;
  row('Total TTC', `${fmt(totals.total, 0)} ${currency}`, true);
  const n = doc.pages.length;
  doc.pages.forEach((p, i) => { doc.cur = p; footer(doc, i + 1, n); });
  return doc.build();
}

/** Planning de chantier */
export function planningPdf({ title, rows, start, days }) {
  const doc = new Pdf();
  doc.W = 841.89; doc.H = 595.28; // paysage
  const M = 36, W = doc.W - 2 * M;
  const drawHead = () => {
    doc.rect(0, 0, doc.W, 60, { fill: [24, 30, 42] });
    doc.rect(0, 60, doc.W, 4, { fill: ACCENT });
    doc.text(M, 28, 'STRUCTURA', { size: 10, bold: true, color: [255, 160, 100] });
    doc.text(M, 48, title, { size: 16, bold: true, color: [255, 255, 255] });
  };
  drawHead();
  const labelW = 230, gx = M + labelW + 70, gw = W - labelW - 70;
  let y = 84;
  const d2 = (d) => d.toISOString().slice(8, 10) + '/' + d.toISOString().slice(5, 7);
  doc.text(M, y, 'Tâche', { size: 9, bold: true });
  doc.text(M + labelW, y, 'Durée', { size: 9, bold: true });
  doc.text(M + labelW + 34, y, 'Début', { size: 9, bold: true });
  doc.text(gx, y, `Diagramme — ${d2(start)} → ${d2(new Date(start.getTime() + (days - 1) * 864e5))}`, { size: 9, bold: true });
  y += 8;
  doc.line(M, y, M + W, y, 0.8, INK);
  y += 6;
  rows.forEach((r, i) => {
    if (y > doc.H - 50) { doc.addPage(); drawHead(); y = 84; }
    if (i % 2) doc.rect(M, y - 2, W, 18, { fill: [249, 250, 252] });
    doc.text(M + 2, y + 11, `${i + 1}. ${r.name}`.slice(0, 48), { size: 9 });
    doc.text(M + labelW, y + 11, `${r.dur} j`, { size: 9 });
    doc.text(M + labelW + 34, y + 11, d2(r.start), { size: 9 });
    const x0 = gx + (((r.start - start) / 864e5) / days) * gw;
    const w = Math.max(3, ((((r.end - r.start) / 864e5) + 1) / days) * gw);
    doc.rect(x0, y + 1, w, 11, { fill: ACCENT });
    y += 18;
  });
  const n = doc.pages.length;
  doc.pages.forEach((p, i) => { doc.cur = p; doc.line(M, doc.H - 30, doc.W - M, doc.H - 30, 0.5); doc.text(doc.W - M, doc.H - 16, `Page ${i + 1}/${n}`, { size: 7.5, align: 'right', color: MUTED }); });
  return doc.build();
}
