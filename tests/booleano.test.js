// Pruebas del TP 3: expresiones, tablas y simplificación, con los ejemplos de la cátedra.

import assert from 'node:assert/strict';
import { analizar, tablaDe, minimizar, textoDe, disposicionKarnaugh, aplanar } from '../src/booleano/booleano.js';

const tabla = (texto) => { const r = analizar(texto); assert.ok(r.ok, r.error); return tablaDe(r.arbol, r.variables).join(''); };

// F = A.(B + C): la tabla de las diapositivas.
assert.equal(tabla('A.(B+C)'), '00000111');
assert.equal(tabla('A(B+C)'), '00000111');
// De Morgan: (A + B)' = A'.B' y (A.B)' = A' + B'.
assert.equal(tabla("(A+B)'"), tabla("A'B'"));
assert.equal(tabla('!(A.B)'), tabla("A'+B'"));
// XOR de tres variables: 1 cuando hay una cantidad impar de unos.
assert.equal(tabla('A^B^C'), '01101001');
assert.equal(tabla("A+A'"), '11');
assert.equal(analizar('A+').ok, false);
assert.equal(analizar('(A+B').ok, false);
assert.equal(analizar('A$B').ok, false);
assert.deepEqual(analizar('C+a').variables, ['A', 'C']);
assert.equal(aplanar(analizar('A.B.C').arbol).hijos.length, 3);
// Variables con índice, como las entradas de un multiplexor.
assert.deepEqual(analizar("A'B'I0 + A'BI1").variables, ['A', 'B', 'I0', 'I1']);

// Diapositiva 44: F = Σ(0, 1, 3, 4, 5, 6, 7) = Π(2) → A + B' + C.
const sp = minimizar([0, 1, 3, 4, 5, 6, 7], 3);
assert.equal(textoDe(sp.implicantes, ['A', 'B', 'C'], 'sp'), "B' + C + A");
const ps = minimizar([2], 3);
assert.equal(textoDe(ps.implicantes, ['A', 'B', 'C'], 'ps'), "(A + B' + C)");

// Ejercicio 4 del TP 3: Y = 1 en 1, 3, 4, 6, 9, 11, 12, 14 → B'D + BD'.
const y4 = minimizar([1, 3, 4, 6, 9, 11, 12, 14], 4);
assert.equal(textoDe(y4.implicantes, ['A', 'B', 'C', 'D'], 'sp'), "B'D + BD'");
// Semisumador: S = A'B + AB', C = AB.
assert.equal(textoDe(minimizar([1, 2], 2).implicantes, ['A', 'B'], 'sp'), "A'B + AB'");
// Casos borde.
assert.equal(minimizar([], 3).constante, 0);
assert.equal(minimizar([0, 1, 2, 3], 2).constante, 1);
// Sumador completo, acarreo: AB + AC + BC.
assert.equal(textoDe(minimizar([3, 5, 6, 7], 3).implicantes, ['A', 'B', 'C'], 'sp'), 'BC + AC + AB');
// Las esquinas de un mapa de 4 variables son adyacentes: B'D'.
assert.equal(textoDe(minimizar([0, 2, 8, 10], 4).implicantes, ['A', 'B', 'C', 'D'], 'sp'), "B'D'");

// Disposición del mapa de 4 variables: filas AB y columnas CD en orden de Gray.
const k4 = disposicionKarnaugh(4);
assert.deepEqual(k4.cols, ['00', '01', '11', '10']);
assert.equal(k4.celda(2, 3), 0b1110);
assert.equal(disposicionKarnaugh(3).celda(1, 2), 0b111);

console.log('Álgebra de Boole: todo en orden');
