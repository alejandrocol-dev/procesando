// Memoria caché del TP 9: campos de la dirección según la correspondencia y una caché simulada.

const log2 = (x) => Math.log2(Number(x));
const esPotencia = (x) => x > 0 && Number.isInteger(log2(x));

// Tamaños en bytes; la palabra en bytes; el bloque en palabras. vias solo para asociativa por conjuntos.
export function campos({ ram, palabra, porBloque, cache, tipo, vias = 2 }) {
  for (const [nombre, v] of [['La RAM', ram], ['La palabra', palabra], ['El bloque', porBloque], ['La caché', cache]]) {
    if (!esPotencia(v)) return { ok: false, error: `${nombre} tiene que ser una potencia de 2.` };
  }
  const n = log2(ram / palabra);
  const w = log2(porBloque);
  const lineas = cache / (palabra * porBloque);
  if (!(lineas >= 1)) return { ok: false, error: 'La caché tiene que alcanzar al menos para una línea.' };
  const bloques = 2 ** (n - w);
  if (lineas > bloques) return { ok: false, error: 'La caché no puede tener más líneas que bloques la RAM.' };
  const base = { ok: true, n, w, palabras: 2 ** n, bloques, lineas, bitsBloque: n - w };
  if (tipo === 'directa') {
    const l = log2(lineas);
    return { ...base, partes: [['Etiqueta', n - l - w], ['Línea', l], ['Palabra', w]], bloquesPorLinea: bloques / lineas };
  }
  if (tipo === 'asociativa') return { ...base, partes: [['Etiqueta', n - w], ['Palabra', w]] };
  if (!esPotencia(vias) || vias > lineas) return { ok: false, error: 'Las vías tienen que ser una potencia de 2 y no más que las líneas.' };
  const conjuntos = lineas / vias;
  const c = log2(conjuntos);
  return { ...base, conjuntos, vias, partes: [['Etiqueta', n - c - w], ['Conjunto', c], ['Palabra', w]] };
}

// Divide una dirección (texto hexadecimal) en los campos calculados.
export function dividir(hexa, info) {
  const limpio = hexa.trim().replace(/^0x/i, '');
  if (!/^[0-9a-f]+$/i.test(limpio)) return { ok: false, error: 'Escribí la dirección en hexadecimal.' };
  const valor = BigInt(`0x${limpio}`);
  if (valor >= 1n << BigInt(info.n)) return { ok: false, error: `Con ${info.n} bits, la dirección máxima es ${((1n << BigInt(info.n)) - 1n).toString(16).toUpperCase()}.` };
  const bits = valor.toString(2).padStart(info.n, '0');
  let i = 0;
  const partes = info.partes.map(([nombre, ancho]) => {
    const b = bits.slice(i, i + ancho);
    i += ancho;
    return { nombre, ancho, bits: b, hex: ancho ? BigInt(`0b${b}`).toString(16).toUpperCase() : '—' };
  });
  return { ok: true, bits, partes };
}

// Una caché chica: cada acceso es un número de bloque. Devuelve el estado después de cada acceso.
export function simular(accesos, { lineas = 4, tipo = 'directa', vias = 2, reemplazo = 'lru' }) {
  const grupos = tipo === 'directa' ? lineas : tipo === 'asociativa' ? 1 : lineas / vias;
  const porGrupo = lineas / grupos;
  const cache = Array.from({ length: lineas }, () => ({ bloque: null, cargado: 0, usado: 0 }));
  const pasos = [];
  let aciertos = 0;
  accesos.forEach((bloque, t) => {
    const g = bloque % grupos;
    const lineasDelGrupo = Array.from({ length: porGrupo }, (_, k) => g * porGrupo + k);
    const hallada = lineasDelGrupo.find((i) => cache[i].bloque === bloque);
    let linea; let acierto; let reemplazado = null;
    if (hallada !== undefined) {
      linea = hallada; acierto = true; aciertos++;
      cache[linea].usado = t;
    } else {
      acierto = false;
      const libre = lineasDelGrupo.find((i) => cache[i].bloque === null);
      if (libre !== undefined) linea = libre;
      else {
        const clave = reemplazo === 'fifo' ? 'cargado' : 'usado';
        linea = lineasDelGrupo.reduce((a, b) => (cache[b][clave] < cache[a][clave] ? b : a));
        reemplazado = cache[linea].bloque;
      }
      cache[linea] = { bloque, cargado: t, usado: t };
    }
    pasos.push({ t, bloque, grupo: g, linea, acierto, reemplazado, lineas: cache.map((c) => c.bloque), aciertos });
  });
  return pasos;
}
