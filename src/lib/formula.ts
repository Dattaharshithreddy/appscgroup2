// A small spreadsheet formula evaluator for the CPT practice sheet: numbers, + - * /, brackets,
// cell references, ranges, and SUM, AVERAGE, MAX, MIN, COUNT, ROUND, IF.
export type Grid = (string | number)[][];
export function evalFormula(src: string, grid: Grid): number | string {
  let s = src.trim(); if (!s.startsWith('=')) throw new Error('A formula starts with =');
  s = s.slice(1).replace(/\s+/g, '').toUpperCase(); let i = 0;
  const cell = (ref: string): number | string => { const m = ref.match(/^([A-Z])(\d+)$/); if (!m) throw new Error('Bad cell reference ' + ref); const v = grid[Number(m[2]) - 1]?.[m[1].charCodeAt(0) - 65]; if (v === undefined) throw new Error('Cell ' + ref + ' is outside the sheet'); return v; };
  const range = (a: string, b: string): (number | string)[] => { const ma = a.match(/^([A-Z])(\d+)$/), mb = b.match(/^([A-Z])(\d+)$/); if (!ma || !mb) throw new Error('Bad range'); const out = []; for (let r = Math.min(+ma[2], +mb[2]); r <= Math.max(+ma[2], +mb[2]); r++) for (let c = Math.min(ma[1].charCodeAt(0), mb[1].charCodeAt(0)); c <= Math.max(ma[1].charCodeAt(0), mb[1].charCodeAt(0)); c++) out.push(cell(String.fromCharCode(c) + r)); return out; };
  const num = (v: number | string | (number | string)[]): number => { if (Array.isArray(v)) throw new Error('A range needs a function such as SUM'); if (typeof v === 'string') throw new Error('Text cannot be used in arithmetic'); return v; };
  type V = number | string | (number | string)[];
  function expr(): V { let v = cmp(); return v; }
  function cmp(): V { let v = add(); const m = s.slice(i).match(/^(>=|<=|<>|>|<|=)/); if (m) { i += m[1].length; const a = num(v), b = num(add()); const r = m[1] === '>' ? a > b : m[1] === '<' ? a < b : m[1] === '>=' ? a >= b : m[1] === '<=' ? a <= b : m[1] === '=' ? a === b : a !== b; return r ? 1 : 0; } return v; }
  function add(): V { let v = mul(); while (s[i] === '+' || s[i] === '-') { const op = s[i++]; const r = num(mul()); v = op === '+' ? num(v) + r : num(v) - r; } return v; }
  function mul(): V { let v = unary(); while (s[i] === '*' || s[i] === '/') { const op = s[i++]; const r = num(unary()); if (op === '/' && r === 0) throw new Error('#DIV/0!'); v = op === '*' ? num(v) * r : num(v) / r; } return v; }
  function unary(): V { if (s[i] === '-') { i++; return -num(unary()); } return atom(); }
  function atom(): V {
    if (s[i] === '(') { i++; const v = expr(); if (s[i++] !== ')') throw new Error('Missing )'); return v; }
    if (s[i] === '"') { const j = s.indexOf('"', i + 1); if (j < 0) throw new Error('Missing "'); const t = s.slice(i + 1, j); i = j + 1; return t; }
    let m = s.slice(i).match(/^\d+(\.\d+)?/); if (m) { i += m[0].length; return Number(m[0]); }
    m = s.slice(i).match(/^([A-Z]+)\(/);
    if (m) { i += m[0].length; const args: V[] = []; if (s[i] !== ')') { args.push(expr()); while (s[i] === ',') { i++; args.push(expr()); } } if (s[i++] !== ')') throw new Error('Missing )');
      const flat = args.flat().filter((x) => typeof x === 'number') as number[]; const f = m[1];
      if (f === 'SUM') return flat.reduce((a, b) => a + b, 0); if (f === 'AVERAGE') { if (!flat.length) throw new Error('#DIV/0!'); return flat.reduce((a, b) => a + b, 0) / flat.length; }
      if (f === 'MAX') return Math.max(...flat); if (f === 'MIN') return Math.min(...flat); if (f === 'COUNT') return flat.length;
      if (f === 'ROUND') { const p = 10 ** num(args[1] ?? 0); return Math.round(num(args[0]) * p) / p; }
      if (f === 'IF') { if (args.length < 3) throw new Error('IF needs three parts'); const c = args[0]; const v = (typeof c === 'number' ? c !== 0 : !!c) ? args[1] : args[2]; if (Array.isArray(v)) throw new Error('Bad IF'); return v; }
      throw new Error('Function ' + f + ' is not supported here'); }
    m = s.slice(i).match(/^([A-Z]\d+):([A-Z]\d+)/); if (m) { i += m[0].length; return range(m[1], m[2]); }
    m = s.slice(i).match(/^[A-Z]\d+/); if (m) { i += m[0].length; return cell(m[0]); }
    throw new Error('Cannot read the formula near "' + s.slice(i, i + 6) + '"');
  }
  const v = expr(); if (i < s.length) throw new Error('Unexpected "' + s.slice(i, i + 6) + '"'); if (Array.isArray(v)) throw new Error('A range needs a function such as SUM');
  return typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v;
}
