// La computadora IAS del TP 4: ensamblador y simulador del ciclo de búsqueda y ejecución.
// Palabras de 40 bits; cada palabra de instrucción lleva dos instrucciones de 20 bits
// (código de operación de 8 bits y dirección de 12). Los códigos son los de Stallings.

export const INSTRUCCIONES = [
  { codop: 0b00001010, forma: 'LOAD MQ', grupo: 'Transferencia', rtl: 'AC ← MQ' },
  { codop: 0b00001001, forma: 'LOAD MQ,M(X)', grupo: 'Transferencia', rtl: 'MQ ← M(X)' },
  { codop: 0b00100001, forma: 'STOR M(X)', grupo: 'Transferencia', rtl: 'M(X) ← AC' },
  { codop: 0b00000001, forma: 'LOAD M(X)', grupo: 'Transferencia', rtl: 'AC ← M(X)' },
  { codop: 0b00000010, forma: 'LOAD -M(X)', grupo: 'Transferencia', rtl: 'AC ← −M(X)' },
  { codop: 0b00000011, forma: 'LOAD |M(X)|', grupo: 'Transferencia', rtl: 'AC ← |M(X)|' },
  { codop: 0b00000100, forma: 'LOAD -|M(X)|', grupo: 'Transferencia', rtl: 'AC ← −|M(X)|' },
  { codop: 0b00001101, forma: 'JUMP M(X,0:19)', grupo: 'Salto incondicional', rtl: 'Seguir con la instrucción izquierda de M(X)' },
  { codop: 0b00001110, forma: 'JUMP M(X,20:39)', grupo: 'Salto incondicional', rtl: 'Seguir con la instrucción derecha de M(X)' },
  { codop: 0b00001111, forma: 'JUMP+M(X,0:19)', grupo: 'Salto condicional', rtl: 'Si AC ≥ 0, seguir con la izquierda de M(X)' },
  { codop: 0b00010000, forma: 'JUMP+M(X,20:39)', grupo: 'Salto condicional', rtl: 'Si AC ≥ 0, seguir con la derecha de M(X)' },
  { codop: 0b00000101, forma: 'ADD M(X)', grupo: 'Aritmética', rtl: 'AC ← AC + M(X)' },
  { codop: 0b00000111, forma: 'ADD |M(X)|', grupo: 'Aritmética', rtl: 'AC ← AC + |M(X)|' },
  { codop: 0b00000110, forma: 'SUB M(X)', grupo: 'Aritmética', rtl: 'AC ← AC − M(X)' },
  { codop: 0b00001000, forma: 'SUB |M(X)|', grupo: 'Aritmética', rtl: 'AC ← AC − |M(X)|' },
  { codop: 0b00001011, forma: 'MUL M(X)', grupo: 'Aritmética', rtl: 'AC, MQ ← MQ × M(X)' },
  { codop: 0b00001100, forma: 'DIV M(X)', grupo: 'Aritmética', rtl: 'MQ ← AC ÷ M(X), AC ← resto' },
  { codop: 0b00010100, forma: 'LSH', grupo: 'Aritmética', rtl: 'AC ← AC × 2' },
  { codop: 0b00010101, forma: 'RSH', grupo: 'Aritmética', rtl: 'AC ← AC ÷ 2' },
  { codop: 0b00010010, forma: 'STOR M(X,8:19)', grupo: 'Modificación de direcciones', rtl: 'Campo de dirección izquierdo de M(X) ← 12 bits derechos de AC' },
  { codop: 0b00010011, forma: 'STOR M(X,28:39)', grupo: 'Modificación de direcciones', rtl: 'Campo de dirección derecho de M(X) ← 12 bits derechos de AC' },
];

const normalizar = (t) => t.toUpperCase().replace(/\s+/g, '').replace(/−/g, '-');
const PATRONES = INSTRUCCIONES.map((ins) => ({ ins, re: new RegExp(`^${normalizar(ins.forma).replace(/[|()+]/g, '\\$&').replace('X', '(\\d+)')}$`) }));

export const bin = (n, ancho) => n.toString(2).padStart(ancho, '0');
export const hex = (n, ancho) => n.toString(16).toUpperCase().padStart(ancho, '0');

// Cada línea: una instrucción, o un dato "dirección: valor". Los comentarios van después de % o ;.
export function ensamblar(texto) {
  const instrucciones = [];
  const datos = new Map();
  const lineas = texto.split('\n');
  for (let k = 0; k < lineas.length; k++) {
    const linea = lineas[k].replace(/[%;].*$/, '').trim();
    if (!linea) continue;
    const dato = linea.match(/^(\d+)\s*:\s*(-?\d+)$/);
    if (dato) {
      const dir = Number(dato[1]);
      if (dir > 999) return { ok: false, error: `Línea ${k + 1}: la memoria de la IAS va de 0 a 999.` };
      datos.set(dir, Number(dato[2]));
      continue;
    }
    const hallado = PATRONES.map(({ ins, re }) => ({ ins, m: normalizar(linea).match(re) })).find((x) => x.m);
    if (!hallado) return { ok: false, error: `Línea ${k + 1}: no conozco “${linea}”.` };
    const dir = hallado.m[1] !== undefined ? Number(hallado.m[1]) : 0;
    if (dir > 999) return { ok: false, error: `Línea ${k + 1}: la dirección ${dir} no existe (la memoria va de 0 a 999).` };
    instrucciones.push({ texto: hallado.ins.forma.replace('X', String(dir)), ...hallado.ins, dir, bits: bin(hallado.ins.codop, 8) + bin(dir, 12) });
  }
  if (!instrucciones.length) return { ok: false, error: 'Escribí al menos una instrucción.' };
  const palabras = [];
  for (let i = 0; i < instrucciones.length; i += 2) palabras.push({ izq: instrucciones[i], der: instrucciones[i + 1] ?? null });
  for (const dir of datos.keys()) if (dir < palabras.length) return { ok: false, error: `El dato en ${dir} pisa al programa, que ocupa las palabras 0 a ${palabras.length - 1}.` };
  return { ok: true, instrucciones, palabras, datos };
}

const mitad = (ins) => (ins ? (ins.codop << 12) | ins.dir : 0);
export const palabraHex = (p) => `${hex(mitad(p.izq), 5)} ${hex(mitad(p.der), 5)}`;

// Simula el ciclo micro paso a paso, como el diagrama de flujo de Stallings.
export function simular({ palabras, datos }, { maxPasos = 160 } = {}) {
  const mem = new Map();
  palabras.forEach((p, i) => mem.set(i, { tipo: 'instr', ...p }));
  datos.forEach((v, d) => mem.set(d, { tipo: 'dato', valor: v }));
  const R = { PC: 0, MAR: null, MBR: null, IBR: null, IR: null, AC: 0, MQ: 0 };
  const pasos = [];
  let derechaPendiente = false;
  const leer = (d) => mem.get(d) ?? { tipo: 'dato', valor: 0 };
  const foto = (fase, titulo, texto, cambian, memCambiada = null) => {
    pasos.push({ fase, titulo, texto, regs: { ...R }, cambian: new Set(cambian), mem: new Map([...mem].map(([d, v]) => [d, { ...v }])), memCambiada });
  };
  const valorDe = (c) => (c && c.tipo === 'dato' ? c.valor : 0);

  foto('inicio', 'El programa está en memoria', `PC = 0: la primera palabra de instrucciones está en la dirección 0.`, ['PC']);
  for (let vuelta = 0; pasos.length < maxPasos; vuelta++) {
    let ins;
    if (derechaPendiente) {
      ins = R.IBR;
      R.IR = ins.codop; R.MAR = ins.dir; R.PC += 1; R.IBR = null; derechaPendiente = false;
      foto('búsqueda', 'La instrucción derecha ya está en el IBR', `No hace falta ir a memoria: IR ← IBR(0:7) = ${bin(ins.codop, 8)}, MAR ← IBR(8:19) = ${ins.dir}, y PC ← PC + 1 = ${R.PC}.`, ['IR', 'MAR', 'PC', 'IBR']);
    } else {
      const celda = mem.get(R.PC);
      if (!celda || celda.tipo !== 'instr') { foto('fin', 'Fin del programa', `En la dirección ${R.PC} no hay más instrucciones.`, []); break; }
      R.MAR = R.PC;
      foto('búsqueda', 'MAR ← PC', `La dirección de la próxima palabra de instrucciones, ${R.PC}, va al MAR.`, ['MAR']);
      R.MBR = { ...celda };
      foto('búsqueda', 'MBR ← M(MAR)', `La memoria entrega la palabra ${R.PC}, con dos instrucciones: ${celda.izq.texto}${celda.der ? ` y ${celda.der.texto}` : ''}.`, ['MBR']);
      ins = celda.izq;
      R.IR = ins.codop; R.MAR = ins.dir;
      if (celda.der) { R.IBR = celda.der; derechaPendiente = true; } else R.PC += 1;
      foto('búsqueda', 'IR ← MBR(0:7), MAR ← MBR(8:19)', celda.der
        ? `La instrucción izquierda pasa a IR (código) y MAR (dirección); la derecha, ${celda.der.texto}, queda esperando en el IBR.`
        : `La palabra tiene una sola instrucción: va a IR y MAR, y el PC pasa a ${R.PC}.`, celda.der ? ['IR', 'MAR', 'IBR'] : ['IR', 'MAR', 'PC']);
    }
    const x = ins.dir;
    switch (ins.forma) {
      case 'LOAD M(X)': case 'LOAD -M(X)': case 'LOAD |M(X)|': case 'LOAD -|M(X)|': {
        R.MBR = valorDe(leer(x));
        foto('ejecución', 'MBR ← M(MAR)', `Se lee el dato de la dirección ${x}: ${R.MBR}.`, ['MBR']);
        const v = R.MBR;
        R.AC = ins.forma === 'LOAD M(X)' ? v : ins.forma === 'LOAD -M(X)' ? -v : ins.forma === 'LOAD |M(X)|' ? Math.abs(v) : -Math.abs(v);
        foto('ejecución', `${ins.texto}: AC ← ${ins.rtl.split('← ')[1].replace('M(X)', 'MBR')}`, `El acumulador queda en ${R.AC}.`, ['AC']);
        break;
      }
      case 'LOAD MQ,M(X)':
        R.MBR = valorDe(leer(x)); foto('ejecución', 'MBR ← M(MAR)', `Se lee el dato de ${x}: ${R.MBR}.`, ['MBR']);
        R.MQ = R.MBR; foto('ejecución', 'MQ ← MBR', `MQ queda en ${R.MQ}.`, ['MQ']); break;
      case 'LOAD MQ':
        R.AC = R.MQ; foto('ejecución', 'AC ← MQ', `El acumulador toma el valor de MQ: ${R.AC}.`, ['AC']); break;
      case 'STOR M(X)':
        R.MBR = R.AC; foto('ejecución', 'MBR ← AC', `El valor del acumulador, ${R.AC}, va al MBR.`, ['MBR']);
        mem.set(x, { tipo: 'dato', valor: R.MBR }); foto('ejecución', 'M(MAR) ← MBR', `Se escribe ${R.MBR} en la dirección ${x}.`, [], x); break;
      case 'ADD M(X)': case 'SUB M(X)': case 'ADD |M(X)|': case 'SUB |M(X)|': {
        R.MBR = valorDe(leer(x)); foto('ejecución', 'MBR ← M(MAR)', `Se lee el dato de ${x}: ${R.MBR}.`, ['MBR']);
        const v = ins.forma.includes('|') ? Math.abs(R.MBR) : R.MBR;
        const antes = R.AC;
        R.AC = ins.forma.startsWith('ADD') ? antes + v : antes - v;
        foto('ejecución', `${ins.texto}: la ALU opera`, `AC ← ${antes} ${ins.forma.startsWith('ADD') ? '+' : '−'} ${v} = ${R.AC}.`, ['AC']); break;
      }
      case 'MUL M(X)': {
        R.MBR = valorDe(leer(x)); foto('ejecución', 'MBR ← M(MAR)', `Se lee el dato de ${x}: ${R.MBR}.`, ['MBR']);
        const p = BigInt(R.MQ) * BigInt(R.MBR);
        const m = 1n << 39n;
        R.AC = Number(p / m); R.MQ = Number(p % m);
        foto('ejecución', 'MUL: AC, MQ ← MQ × MBR', `El producto puede ocupar 80 bits: los 40 más significativos quedan en AC (${R.AC}) y los menos significativos en MQ (${R.MQ}).`, ['AC', 'MQ']); break;
      }
      case 'DIV M(X)': {
        R.MBR = valorDe(leer(x)); foto('ejecución', 'MBR ← M(MAR)', `Se lee el divisor de ${x}: ${R.MBR}.`, ['MBR']);
        if (R.MBR === 0) { foto('fin', 'División por cero', 'La IAS no puede dividir por cero: el programa se detiene.', []); return pasos; }
        const q = Math.trunc(R.AC / R.MBR); const resto = R.AC - q * R.MBR;
        R.MQ = q; R.AC = resto;
        foto('ejecución', 'DIV: MQ ← AC ÷ MBR, AC ← resto', `El cociente (${q}) queda en MQ y el resto (${resto}) en AC.`, ['AC', 'MQ']); break;
      }
      case 'LSH': { const a = R.AC; R.AC = a * 2; foto('ejecución', 'LSH: AC ← AC × 2', `Correr un bit a la izquierda duplica: ${a} × 2 = ${R.AC}.`, ['AC']); break; }
      case 'RSH': { const a = R.AC; R.AC = Math.trunc(a / 2); foto('ejecución', 'RSH: AC ← AC ÷ 2', `Correr un bit a la derecha divide por 2: ${a} ÷ 2 = ${R.AC}.`, ['AC']); break; }
      case 'JUMP M(X,0:19)': case 'JUMP M(X,20:39)': case 'JUMP+M(X,0:19)': case 'JUMP+M(X,20:39)': {
        const condicional = ins.forma.includes('+');
        if (condicional && R.AC < 0) { foto('ejecución', `${ins.texto}: no salta`, `AC = ${R.AC} es negativo: sigue con la instrucción siguiente.`, []); break; }
        R.PC = x; R.IBR = null; derechaPendiente = false;
        if (ins.forma.includes('20:39')) {
          const celda = mem.get(x);
          if (celda?.der) { R.IBR = celda.der; derechaPendiente = true; }
        }
        foto('ejecución', `${ins.texto}: salta`, `${condicional ? `AC = ${R.AC} ≥ 0, así que salta. ` : ''}PC ← ${x}${ins.forma.includes('20:39') ? ', y la instrucción derecha de esa palabra pasa al IBR' : ''}.`, ['PC', 'IBR']); break;
      }
      default:
        foto('ejecución', ins.texto, 'Esta instrucción no se simula en la guía.', []);
    }
    if (pasos.length >= maxPasos) { foto('fin', 'Se cortó la simulación', 'Demasiados pasos: ¿hay un salto que vuelve siempre al mismo lugar?', []); break; }
  }
  return pasos;
}
