// Générateur DXF (format R12, ASCII) — compatible AutoCAD, BricsCAD, LibreCAD, DraftSight…
// Unités du dessin : millimètres.

const ascii = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[Φφ]/g, 'phi').replace(/[×]/g, 'x').replace(/[≤]/g, '<=').replace(/[≥]/g, '>=').replace(/[^\x20-\x7e]/g, '');
const n = (x) => (Math.round(x * 1000) / 1000).toString();

export const LAYERS = { CONTOUR: 7, ARMATURES: 1, CADRES: 3, COTES: 2, TEXTE: 4, AXES: 5 };

export class Dxf {
  constructor() { this.e = []; }
  line(x1, y1, x2, y2, layer = 'CONTOUR') {
    this.e.push(`0\nLINE\n8\n${layer}\n10\n${n(x1)}\n20\n${n(y1)}\n30\n0\n11\n${n(x2)}\n21\n${n(y2)}\n31\n0`);
    return this;
  }
  rect(x, y, w, h, layer = 'CONTOUR') {
    return this.line(x, y, x + w, y, layer).line(x + w, y, x + w, y + h, layer).line(x + w, y + h, x, y + h, layer).line(x, y + h, x, y, layer);
  }
  circle(cx, cy, r, layer = 'ARMATURES') {
    this.e.push(`0\nCIRCLE\n8\n${layer}\n10\n${n(cx)}\n20\n${n(cy)}\n30\n0\n40\n${n(r)}`);
    return this;
  }
  text(x, y, height, str, layer = 'TEXTE', rot = 0) {
    this.e.push(`0\nTEXT\n8\n${layer}\n10\n${n(x)}\n20\n${n(y)}\n30\n0\n40\n${n(height)}\n1\n${ascii(str)}${rot ? `\n50\n${n(rot)}` : ''}`);
    return this;
  }
  /** Cote horizontale simplifiée */
  dimH(x1, x2, y, label, off = 60) {
    const yy = y - off;
    this.line(x1, y, x1, yy - 10, 'COTES').line(x2, y, x2, yy - 10, 'COTES').line(x1, yy, x2, yy, 'COTES');
    this.line(x1, yy - 8, x1 + 8, yy + 8, 'COTES').line(x2, yy - 8, x2 + 8, yy + 8, 'COTES');
    return this.text((x1 + x2) / 2 - label.length * 7, yy + 12, 18, label, 'COTES');
  }
  dimV(y1, y2, x, label, off = 60) {
    const xx = x + off;
    this.line(x, y1, xx + 10, y1, 'COTES').line(x, y2, xx + 10, y2, 'COTES').line(xx, y1, xx, y2, 'COTES');
    this.line(xx - 8, y1 - 8, xx + 8, y1 + 8, 'COTES').line(xx - 8, y2 - 8, xx + 8, y2 + 8, 'COTES');
    return this.text(xx + 14, (y1 + y2) / 2, 18, label, 'COTES', 0);
  }
  toString() {
    const layers = Object.entries(LAYERS).map(([name, c]) => `0\nLAYER\n2\n${name}\n70\n0\n62\n${c}\n6\nCONTINUOUS`).join('\n');
    return [
      '0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n4\n0\nENDSEC',
      '0\nSECTION\n2\nTABLES',
      '0\nTABLE\n2\nLTYPE\n70\n1\n0\nLTYPE\n2\nCONTINUOUS\n70\n0\n3\nSolid line\n72\n65\n73\n0\n40\n0.0\n0\nENDTAB',
      `0\nTABLE\n2\nLAYER\n70\n${Object.keys(LAYERS).length}\n${layers}\n0\nENDTAB`,
      '0\nENDSEC',
      '0\nSECTION\n2\nENTITIES\n' + this.e.join('\n') + '\n0\nENDSEC',
      '0\nEOF',
    ].join('\n') + '\n';
  }
}

/** Section rectangulaire avec cadre et barres. W,H en mm. bars: [{x,y,dia}] (coord. relatives au coin bas-gauche, mm) */
export function drawSection(dx, ox, oy, W, H, cover, bars, stirrupDia = 8) {
  dx.rect(ox, oy, W, H, 'CONTOUR');
  const c = cover;
  dx.rect(ox + c - stirrupDia / 2, oy + c - stirrupDia / 2, W - 2 * c + stirrupDia, H - 2 * c + stirrupDia, 'CADRES');
  dx.rect(ox + c + stirrupDia / 2, oy + c + stirrupDia / 2, W - 2 * c - stirrupDia, H - 2 * c - stirrupDia, 'CADRES');
  bars.forEach((b) => dx.circle(ox + b.x, oy + b.y, b.dia / 2, 'ARMATURES'));
}

/** n barres alignées horizontalement entre x0 et x1 */
export function rowBars(n, x0, x1, y, dia) {
  if (n <= 0) return [];
  if (n === 1) return [{ x: (x0 + x1) / 2, y, dia }];
  return Array.from({ length: n }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / (n - 1), y, dia }));
}

/** Répartition périphérique de n barres (poteau) : 4 angles + faces */
export function perimeterBars(n, W, H, cover, stirrupDia, dia) {
  const o = cover + stirrupDia + dia / 2;
  const x0 = o, x1 = W - o, y0 = o, y1 = H - o;
  const bars = [{ x: x0, y: y0, dia }, { x: x1, y: y0, dia }, { x: x0, y: y1, dia }, { x: x1, y: y1, dia }];
  const extra = Math.max(0, n - 4) / 2; // paires
  const kx = Math.round((extra * W) / (W + H)), ky = extra - kx;
  for (let i = 1; i <= kx; i++) { const x = x0 + ((x1 - x0) * i) / (kx + 1); bars.push({ x, y: y0, dia }, { x, y: y1, dia }); }
  for (let i = 1; i <= ky; i++) { const y = y0 + ((y1 - y0) * i) / (ky + 1); bars.push({ x: x0, y, dia }, { x: x1, y, dia }); }
  return bars;
}
