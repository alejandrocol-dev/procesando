// Pruebas de la caché con el ejemplo de las diapositivas del TP 9 y el ejercicio 19.

import assert from 'node:assert/strict';
import { campos, dividir, simular } from '../src/memoria/cache.js';

const GB = 2 ** 30;
const KB = 2 ** 10;
// RAM de 4 GB = 2³² palabras de un byte, bloques de 32 palabras, caché de 16384 líneas (512 KB).
const base = { ram: 4 * GB, palabra: 1, porBloque: 32, cache: 512 * KB };

const directa = campos({ ...base, tipo: 'directa' });
assert.equal(directa.bloques, 2 ** 27);
assert.equal(directa.lineas, 2 ** 14);
assert.deepEqual(directa.partes, [['Etiqueta', 13], ['Línea', 14], ['Palabra', 5]]);
assert.equal(directa.bloquesPorLinea, 2 ** 13);
assert.deepEqual(dividir('A035F014', directa).partes.map((p) => p.hex), ['1406', '2F80', '14']);

const asociativa = campos({ ...base, tipo: 'asociativa' });
assert.deepEqual(dividir('A035F014', asociativa).partes.map((p) => p.hex), ['501AF80', '14']);

const conjuntos = campos({ ...base, tipo: 'conjuntos', vias: 2 });
assert.equal(conjuntos.conjuntos, 2 ** 13);
assert.deepEqual(dividir('A035F014', conjuntos).partes.map((p) => p.hex), ['280D', 'F80', '14']);

// Ejercicio 19: palabras de 32 bits, RAM de 16 GB, bloques de 8 palabras, caché asociativa de 512 KB.
const e19 = campos({ ram: 16 * GB, palabra: 4, porBloque: 8, cache: 512 * KB, tipo: 'asociativa' });
assert.equal(e19.bloques, 2 ** 29);
assert.equal(e19.lineas, 2 ** 14);
assert.deepEqual(e19.partes, [['Etiqueta', 29], ['Palabra', 3]]);

assert.equal(campos({ ...base, ram: 3 * GB, tipo: 'directa' }).ok, false);
assert.equal(dividir('ZZ', directa).ok, false);

// Simulación: en directa, los bloques 0 y 4 se pisan en la línea 0 de una caché de 4 líneas.
const d = simular([0, 4, 0, 4], { lineas: 4, tipo: 'directa' });
assert.deepEqual(d.map((p) => p.acierto), [false, false, false, false]);
const a = simular([0, 4, 0, 4], { lineas: 4, tipo: 'asociativa' });
assert.deepEqual(a.map((p) => p.acierto), [false, false, true, true]);
// LRU frente a FIFO.
const sec = [1, 2, 3, 4, 1, 5, 1];
assert.equal(simular(sec, { lineas: 4, tipo: 'asociativa', reemplazo: 'lru' }).at(-1).aciertos, 2);
assert.equal(simular(sec, { lineas: 4, tipo: 'asociativa', reemplazo: 'fifo' }).at(-1).aciertos, 1);
// Dos vías: el bloque va al conjunto bloque mód 2.
assert.equal(simular([3], { lineas: 4, tipo: 'conjuntos', vias: 2 })[0].grupo, 1);

console.log('Caché: todo en orden');
