// ALU de ARCH-32: operaciones de la tabla 4-17 (ALUOp[3:0]) del TP 8.

export const OPERACIONES = [
  { sel: 0b0000, nombre: 'ADD', rtl: 'A + B' },
  { sel: 0b0001, nombre: 'SUB', rtl: 'A − B' },
  { sel: 0b0010, nombre: 'AND', rtl: 'A AND B' },
  { sel: 0b0011, nombre: 'OR', rtl: 'A OR B' },
  { sel: 0b0100, nombre: 'XOR', rtl: 'A XOR B' },
  { sel: 0b0101, nombre: 'NOT', rtl: '~A' },
  { sel: 0b0110, nombre: 'PASS_A', rtl: 'A' },
  { sel: 0b0111, nombre: 'SHL', rtl: 'A << B[4:0]' },
  { sel: 0b1000, nombre: 'SHR', rtl: 'A >> B[4:0] (lógico)' },
  { sel: 0b1001, nombre: 'SAR', rtl: 'A >> B[4:0] (aritmético)' },
];

export const bitsSel = (sel) => sel.toString(2).padStart(4, '0');
export const operacion = (sel) => OPERACIONES.find((o) => o.sel === sel);

// Devuelve el resultado F (32 bits sin signo) y las banderas N, Z, C, V.
// C sigue la convención de los saltos del TP 5: en una resta, C = 1 si no hubo
// préstamo (A ≥ B sin signo); por eso BGEU salta con C = 1 y BLTU con C = 0.
export function operar(sel, a, b) {
  const x = a >>> 0;
  const y = b >>> 0;
  let f;
  let c = 0;
  let v = 0;
  switch (sel) {
    case 0b0000:
      f = (x + y) >>> 0;
      c = x + y > 0xffffffff ? 1 : 0;
      v = ((~(x ^ y) & (x ^ f)) >>> 31) & 1;
      break;
    case 0b0001:
      f = (x - y) >>> 0;
      c = x >= y ? 1 : 0;
      v = (((x ^ y) & (x ^ f)) >>> 31) & 1;
      break;
    case 0b0010: f = (x & y) >>> 0; break;
    case 0b0011: f = (x | y) >>> 0; break;
    case 0b0100: f = (x ^ y) >>> 0; break;
    case 0b0101: f = ~x >>> 0; break;
    case 0b0110: f = x; break;
    case 0b0111: f = (x << (y & 31)) >>> 0; break;
    case 0b1000: f = x >>> (y & 31); break;
    case 0b1001: f = ((x | 0) >> (y & 31)) >>> 0; break;
    default: throw new Error(`Operación de ALU desconocida: ${sel}`);
  }
  return { f, n: f >>> 31, z: f === 0 ? 1 : 0, c, v };
}
