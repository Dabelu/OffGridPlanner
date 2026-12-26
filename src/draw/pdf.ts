// PDF vectorial mínimo: una página A3 apaisada por plano. Sin dependencias, funciona sin conexión.
import { Drawing, textWidth } from './sheet';

type Seg = ['M' | 'L', number, number] | ['C', number, number, number, number, number, number] | ['Z'];

/** Arco SVG a curvas de Bézier. */
function arc(x1: number, y1: number, rx: number, ry: number, large: number, sweep: number, x2: number, y2: number): Seg[] {
  if (rx === 0 || ry === 0 || (x1 === x2 && y1 === y2)) return [['L', x2, y2]];
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const l = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
  if (l > 1) {
    rx *= Math.sqrt(l);
    ry *= Math.sqrt(l);
  }
  const num = rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / (rx * rx * dy * dy + ry * ry * dx * dx)));
  const cxp = (k * rx * dy) / ry;
  const cyp = (-k * ry * dx) / rx;
  const cx = cxp + (x1 + x2) / 2;
  const cy = cyp + (y1 + y2) / 2;
  const a1 = Math.atan2((dy - cyp) / ry, (dx - cxp) / rx);
  let da = Math.atan2((-dy - cyp) / ry, (-dx - cxp) / rx) - a1;
  if (sweep && da < 0) da += 2 * Math.PI;
  if (!sweep && da > 0) da -= 2 * Math.PI;
  const n = Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 2)));
  const out: Seg[] = [];
  const d = da / n;
  const t = (4 / 3) * Math.tan(d / 4);
  for (let i = 0; i < n; i++) {
    const a = a1 + i * d;
    const b = a + d;
    out.push([
      'C',
      cx + rx * (Math.cos(a) - t * Math.sin(a)), cy + ry * (Math.sin(a) + t * Math.cos(a)),
      cx + rx * (Math.cos(b) + t * Math.sin(b)), cy + ry * (Math.sin(b) - t * Math.cos(b)),
      cx + rx * Math.cos(b), cy + ry * Math.sin(b),
    ]);
  }
  return out;
}

/** Órdenes que usan los planos: M L H V Q A a q t Z. */
export function parsePath(d: string): Seg[] {
  const tok = d.match(/[MLHVQAaqtZ]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  const out: Seg[] = [];
  let i = 0;
  let cmd = '';
  let [x, y, qx, qy] = [0, 0, 0, 0];
  const n = () => Number(tok[i++]);
  const quad = (ax: number, ay: number, ex: number, ey: number) => {
    out.push(['C', x + (2 / 3) * (ax - x), y + (2 / 3) * (ay - y), ex + (2 / 3) * (ax - ex), ey + (2 / 3) * (ay - ey), ex, ey]);
    [qx, qy, x, y] = [ax, ay, ex, ey];
  };
  while (i < tok.length) {
    if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'Z') out.push(['Z']);
    else if (cmd === 'M' || cmd === 'L') {
      [x, y] = [n(), n()];
      out.push([cmd, x, y]);
      if (cmd === 'M') cmd = 'L';
    } else if (cmd === 'H') out.push(['L', (x = n()), y]);
    else if (cmd === 'V') out.push(['L', x, (y = n())]);
    else if (cmd === 'Q') quad(n(), n(), n(), n());
    else if (cmd === 'q') quad(x + n(), y + n(), x + n(), y + n());
    else if (cmd === 't') quad(2 * x - qx, 2 * y - qy, x + n(), y + n());
    else if (cmd === 'A' || cmd === 'a') {
      const [rx, ry, , large, sweep] = [n(), n(), n(), n(), n()];
      const [ex, ey] = cmd === 'A' ? [n(), n()] : [x + n(), y + n()];
      out.push(...arc(x, y, rx, ry, large, sweep, ex, ey));
      [x, y] = [ex, ey];
    } else throw new Error(`path: ${cmd}`);
  }
  return out;
}

const WIN: Record<string, number> = { '−': 0x96, '–': 0x96, '—': 0x97, '…': 0x85, '€': 0x80, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95 };
function pdfText(s: string): string {
  let o = '';
  for (const ch of s.normalize('NFC')) {
    const c = WIN[ch] ?? ch.codePointAt(0)!;
    const b = c <= 0xff ? c : 0x3f;
    o += b < 0x20 || b > 0x7e || ch === '(' || ch === ')' || ch === '\\' ? `\\${b.toString(8).padStart(3, '0')}` : String.fromCharCode(b);
  }
  return o;
}

const f = (v: number) => String(Math.round(v * 100) / 100);
const rgb = (hex: string) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  return [1, 3, 5].map((k) => f(parseInt(h.slice(k, k + 2), 16) / 255)).join(' ');
};

function content(d: Drawing): string {
  const H = d.h;
  const o: string[] = ['1 j'];
  for (const p of d.items) {
    if (p.k === 'path') {
      if (!p.stroke && !p.fill) continue;
      if (p.fill) o.push(`${rgb(p.fill)} rg`);
      if (p.stroke) o.push(`${rgb(p.stroke)} RG ${f(p.w ?? 1)} w [${p.dash ?? ''}] 0 d`);
      for (const s of parsePath(p.d)) {
        if (s[0] === 'Z') o.push('h');
        else if (s[0] === 'C') o.push(`${f(s[1])} ${f(H - s[2])} ${f(s[3])} ${f(H - s[4])} ${f(s[5])} ${f(H - s[6])} c`);
        else o.push(`${f(s[1])} ${f(H - s[2])} ${s[0] === 'M' ? 'm' : 'l'}`);
      }
      o.push(p.fill && p.stroke ? 'B' : p.fill ? 'f' : 'S');
    } else if (p.s) {
      const w = textWidth(p.s, p.size, p.bold);
      const x = p.anchor === 'start' ? p.x : p.anchor === 'middle' ? p.x - w / 2 : p.x - w;
      o.push(`BT ${rgb(p.fill)} rg /${p.bold ? 'B' : 'R'} ${f(p.size)} Tf ${f(x)} ${f(H - p.y)} Td (${pdfText(p.s)}) Tj ET`);
    }
  }
  return o.join('\n');
}

export function toPdf(list: Drawing[], title: string): string {
  const obj: string[] = [];
  const add = (s: string) => obj.push(s);
  const kids = list.map((_, i) => `${5 + i * 2} 0 R`).join(' ');
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add(`<< /Type /Pages /Kids [${kids}] /Count ${list.length} >>`);
  for (const b of ['Helvetica', 'Helvetica-Bold']) add(`<< /Type /Font /Subtype /Type1 /BaseFont /${b} /Encoding /WinAnsiEncoding >>`);
  list.forEach((d, i) => {
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${d.w} ${d.h}] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`);
    const c = content(d);
    add(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
  });
  add(`<< /Title (${pdfText(title)}) /Producer (Off-Grid Planner) >>`);
  let out = '%PDF-1.4\n';
  const at: number[] = [];
  obj.forEach((s, i) => {
    at.push(out.length);
    out += `${i + 1} 0 obj\n${s}\nendobj\n`;
  });
  const x = out.length;
  out += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map((v) => `${String(v).padStart(10, '0')} 00000 n \n`).join('')}`;
  // Solo caracteres ASCII: cada carácter es un byte y las posiciones cuadran.
  return `${out}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info ${obj.length} 0 R >>\nstartxref\n${x}\n%%EOF\n`;
}
