// Aritmética del TP 2 con todos sus pasos: cambios de base, sumas y restas en columna,
// complementos a 1 y a 2 con detección de overflow, multiplicación binaria y BCD.
// Funciones puras: las usan las lecciones y las pruebas.

export const DIGITOS = '0123456789ABCDEF';

export function valorDe(texto, base, simbolos = DIGITOS) {
  const limpio = texto.trim().toUpperCase().replace(',', '.');
  const [entera, frac = ''] = limpio.split('.');
  const terminos = [];
  const todos = [...entera, ...frac];
  for (let i = 0; i < todos.length; i++) {
    const d = simbolos.toUpperCase().indexOf(todos[i]);
    if (d < 0 || d >= base) return { ok: false, error: `“${todos[i]}” no es un símbolo de la base ${base}.` };
    terminos.push({ simbolo: todos[i], digito: d, posicion: entera.length - 1 - i });
  }
  if (!terminos.length) return { ok: false, error: 'Escribí un número.' };
  const valor = terminos.reduce((acc, t) => acc + t.digito * base ** t.posicion, 0);
  return { ok: true, valor, terminos };
}

export function divisionesSucesivas(n, base) {
  const pasos = [];
  let x = Math.floor(n);
  do {
    pasos.push({ dividendo: x, cociente: Math.floor(x / base), resto: x % base });
    x = Math.floor(x / base);
  } while (x > 0);
  return { pasos, resultado: pasos.map((p) => DIGITOS[p.resto]).reverse().join('') };
}

export function agrupar(binario, k) {
  const relleno = binario.padStart(Math.ceil(binario.length / k) * k, '0');
  const grupos = [];
  for (let i = 0; i < relleno.length; i += k) grupos.push(relleno.slice(i, i + k));
  return grupos.map((g) => ({ bits: g, digito: DIGITOS[parseInt(g, 2)] }));
}

const igualarLargo = (a, b) => {
  const n = Math.max(a.length, b.length);
  return [a.padStart(n, '0'), b.padStart(n, '0')];
};

// Suma en columna en cualquier base: devuelve los acarreos de cada columna.
export function sumaEnColumna(textoA, textoB, base) {
  const [a, b] = igualarLargo(textoA.toUpperCase(), textoB.toUpperCase());
  const n = a.length;
  const digitos = Array(n);
  const acarreos = Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const s = DIGITOS.indexOf(a[i]) + DIGITOS.indexOf(b[i]) + acarreos[i + 1];
    digitos[i] = DIGITOS[s % base];
    acarreos[i] = Math.floor(s / base);
  }
  const resultado = (acarreos[0] ? DIGITOS[acarreos[0]] : '') + digitos.join('');
  return { a, b, digitos: digitos.join(''), acarreos, acarreoFinal: acarreos[0], resultado };
}

// Resta en columna (a ≥ b): marca en qué columnas se pidió la base prestada.
export function restaEnColumna(textoA, textoB, base) {
  const [a, b] = igualarLargo(textoA.toUpperCase(), textoB.toUpperCase());
  const n = a.length;
  const digitos = Array(n);
  const prestamos = Array(n).fill(false);
  let debe = 0;
  for (let i = n - 1; i >= 0; i--) {
    let x = DIGITOS.indexOf(a[i]) - debe;
    const y = DIGITOS.indexOf(b[i]);
    if (x < y) { x += base; prestamos[i] = true; debe = 1; } else debe = 0;
    digitos[i] = DIGITOS[x - y];
  }
  return { a, b, digitos: digitos.join(''), prestamos, negativo: debe === 1 };
}

export const complemento1 = (bits) => [...bits].map((b) => (b === '0' ? '1' : '0')).join('');
export function complemento2(bits) {
  const i = bits.lastIndexOf('1');
  if (i < 0) return bits;
  return complemento1(bits.slice(0, i)) + bits.slice(i);
}

// Bits necesarios para un valor con su bit de signo.
export const bitsParaSigno = (n) => Math.abs(n).toString(2).length + 1;
export const binarioConSigno = (n, bits) => Math.abs(n).toString(2).padStart(bits, '0');

export function representar(n, bits, metodo) {
  const positivo = binarioConSigno(n, bits);
  if (n >= 0) return positivo;
  return metodo === 'c1' ? complemento1(positivo) : complemento2(positivo);
}

export function interpretar(bits, metodo) {
  if (bits[0] === '0') return { valor: parseInt(bits, 2), positivo: bits };
  const positivo = metodo === 'c1' ? complemento1(bits) : complemento2(bits);
  return { valor: -parseInt(positivo, 2), positivo };
}

// Suma binaria de dos operandos complementados, con la regla de la cátedra para el acarreo final.
export function sumarComplementos(x, y, bits, metodo) {
  const ra = representar(x, bits, metodo);
  const rb = representar(y, bits, metodo);
  const suma = sumaEnColumna(ra, rb, 2);
  let bitsResultado = suma.digitos;
  let vuelta = null;
  if (suma.acarreoFinal && metodo === 'c1') {
    vuelta = sumaEnColumna(bitsResultado, '1'.padStart(bits, '0'), 2);
    bitsResultado = vuelta.digitos;
  }
  const overflow = ra[0] === rb[0] && bitsResultado[0] !== ra[0];
  return { ra, rb, suma, vuelta, bits: bitsResultado, overflow, ...interpretar(bitsResultado, metodo) };
}

export function multiplicarBinario(a, b) {
  const parciales = [...b].reverse().map((d, i) => (d === '1' ? a + '0'.repeat(i) : '0'.repeat(a.length + i)));
  const resultado = (parseInt(a, 2) * parseInt(b, 2)).toString(2);
  return { parciales, resultado };
}

export const bcd = (n) => String(n).split('').map((d) => Number(d).toString(2).padStart(4, '0'));
export function desdeBcd(bits) {
  const limpio = bits.replace(/\s/g, '');
  if (!/^[01]+$/.test(limpio) || limpio.length % 4) return { ok: false, error: 'BCD va en grupos de 4 bits.' };
  const tetradas = limpio.match(/.{4}/g);
  const malas = tetradas.filter((t) => parseInt(t, 2) > 9);
  if (malas.length) return { ok: false, error: `${malas[0]} es una pseudotétrada: no representa un dígito decimal.` };
  return { ok: true, valor: Number(tetradas.map((t) => parseInt(t, 2)).join('')), tetradas };
}
