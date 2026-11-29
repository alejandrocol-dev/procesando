// Demos de la vitrina de la portada: versiones chicas y vivas de los gráficos de la guía,
// una o dos por TP. Cada una sabe moverse sola (latir) y se puede tocar como en su lección.
// Devuelven { el, latir, reiniciar }; la vitrina decide cuándo late y cuándo se reinicia.

import { h, s, texto, vaciar, reducido } from '../nucleo/dom.js';
import { sup } from '../widgets/comunes.js';
import { ascii, sumaDePesos } from '../widgets/byte.js';
import { circuito } from '../widgets/compuertas.js';
import { analizar, asignacion, evaluar, minimizar, disposicionKarnaugh, literalesDe } from '../booleano/booleano.js';
import { CICLO_VN, REGS_VN } from '../temario/tp4.js';
import { RAIDS, disposicionRaid } from '../temario/tp10.js';
import { ensamblar, codificar, menos } from '../arch32/isa.js';
import { crearEstado, ejecutar } from '../arch32/ciclo.js';
import { SENALES } from '../arch32/control.js';
import { crearPlano } from '../plano/dibujo.js';
import { recorrido, PRESETS, FASES } from '../plano/recorridos.js';
import { datosDePaso } from '../plano/laboratorio.js';
import { LIENZO, cable, bloque } from '../plano/modelo.js';
import { simular } from '../memoria/cache.js';

// ——— Piezas comunes ———

function pulsable(el, accion) {
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.addEventListener('click', accion);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); accion(); } });
  return el;
}

// Opciones excluyentes; marcar() las sincroniza cuando el guion cambia el valor.
function opciones(lista, alElegir, etiqueta) {
  const botones = lista.map(([valor, rotulo]) => h('button', { type: 'button', class: 'chip-boton', 'aria-pressed': 'false', onclick: () => alElegir(valor) }, rotulo));
  return {
    el: h('div', { class: 'demo-opciones', role: 'group', 'aria-label': etiqueta }, botones),
    marcar: (valor) => botones.forEach((b, i) => b.setAttribute('aria-pressed', String(lista[i][0] === valor))),
  };
}

// Un bit que se prende y se apaga. poner() lo actualiza sin rehacer el botón, así no pierde el foco.
function interruptor(nombre, alCambiar) {
  const valor = h('span', { class: 'bit-valor' }, '0');
  const b = h('button', { type: 'button', class: 'bit-boton', 'aria-pressed': 'false', onclick: alCambiar }, h('span', { class: 'bit-nombre' }, nombre), valor);
  b.poner = (v) => { b.setAttribute('aria-pressed', String(Boolean(v))); valor.textContent = String(v); b.setAttribute('aria-label', `${nombre} = ${v}`); };
  return b;
}

const flecha = (rotulo, etiqueta, accion) => h('button', { type: 'button', class: 'demo-flecha', 'aria-label': etiqueta, onclick: accion }, rotulo);
const marco = (clase, controles, escena, estado) => h('div', { class: `demo demo--${clase}` }, h('div', { class: 'demo-controles' }, controles), h('div', { class: 'demo-escena' }, escena), estado);
const lineaDeEstado = () => h('p', { class: 'demo-estado', 'aria-live': 'off' });
const bin = (v, ancho) => v.toString(2).padStart(ancho, '0');
const PALETA = ['#3ddc9c', '#ff8a4c', '#5b9dff', '#d58cff', '#ffd24a', '#2fd5c4', '#ff6b8b', '#a3e635'];

// ——— TP 1: con m bits de dirección, 2ᵐ celdas ———

function memoria() {
  const W = 480;
  const H = 230;
  const ARRIBA = 48;
  let m = 1;
  let dir = 1;
  let previas = 0;
  let saltos = 0;
  const svg = s('svg', { class: 'demo-svg', viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': 'Los bits de una dirección y las celdas que alcanzan' });
  const rotuloM = h('span', { class: 'demo-valor' });
  const estado = lineaDeEstado();

  function poner(k, nueva = dir) {
    const nuevo = Math.max(1, Math.min(8, k));
    previas = nuevo > m ? 2 ** m : 2 ** nuevo;
    m = nuevo;
    dir = nueva % 2 ** m;
    pintar();
  }

  function pintar() {
    const n = 2 ** m;
    const cols = 2 ** Math.ceil(m / 2);
    const filas = n / cols;
    const lado = Math.min(44, (W - 20) / cols, (H - ARRIBA - 4) / filas);
    const x0 = (W - cols * lado) / 2;
    const y0 = ARRIBA + (H - ARRIBA - filas * lado) / 2;
    const paso = 31;
    const bx = (W - (m * paso - 5)) / 2;
    const bits = Array.from({ length: m }, (_, i) => {
      const pos = m - 1 - i;
      const v = (dir >> pos) & 1;
      const x = bx + i * paso;
      return pulsable(s('g', { class: `demo-bit v${v}`, 'aria-label': `Bit ${pos} de la dirección: ${v}` },
        s('rect', { x, y: 4, width: 26, height: 30, rx: 6 }), texto(x + 13, 25, v, { 'text-anchor': 'middle' })), () => { dir ^= 1 << pos; pintar(); });
    });
    const celdas = Array.from({ length: n }, (_, i) => {
      const x = x0 + (i % cols) * lado;
      const y = y0 + Math.floor(i / cols) * lado;
      return s('g', { class: `demo-celda${i === dir ? ' activa' : ''}${i >= previas ? ' nueva' : ''}`, style: `--i:${Math.max(0, i - previas)}`, 'data-control': '', onclick: () => { dir = i; pintar(); } },
        s('rect', { x: x + 1.5, y: y + 1.5, width: lado - 3, height: lado - 3, rx: Math.min(6, lado / 4) }),
        lado >= 30 ? texto(x + lado / 2, y + lado / 2 + 4, i, { 'text-anchor': 'middle' }) : null);
    });
    svg.replaceChildren(texto(bx - 12, 24, 'DIRECCIÓN', { class: 'demo-rotulo', 'text-anchor': 'end' }), ...bits,
      texto(bx + m * paso + 6, 24, `= ${dir}`, { class: 'demo-rotulo fuerte' }), s('g', {}, celdas));
    previas = n;
    rotuloM.textContent = `m = ${m} bit${m === 1 ? '' : 's'}`;
    vaciar(estado, h('strong', {}, `2${sup(m)} = ${n} celdas`), `, de la 0 a la ${n - 1}. La dirección ${bin(dir, m)} elige la celda ${dir}; con un bit más, la memoria se duplica.`);
  }

  function latir() {
    if (m < 8) { poner(m + 1, 2 ** (m + 1) - 1); return; }
    if (saltos++ < 3) { dir = Math.floor(Math.random() * 256); pintar(); return; }
    reiniciar();
  }
  // Con movimiento reducido la vitrina no se mueve sola: cada demo arranca en un estado que se entiende quieto.
  function reiniciar() { m = reducido() ? 4 : 1; dir = reducido() ? 9 : 1; previas = 2 ** m; saltos = 0; pintar(); }

  const controles = [flecha('−', 'Un bit de dirección menos', () => poner(m - 1)), rotuloM, flecha('+', 'Un bit de dirección más', () => poner(m + 1))];
  return { el: marco('memoria', controles, svg, estado), latir, reiniciar };
}

// ——— TP 2: los mismos ocho bits, cuatro lecturas ———

function unByte() {
  const METAS = [65, 130, 186, 55, 255, 0];
  let n = 0;
  let meta = 0;
  let espera = 0;
  const estado = lineaDeEstado();
  const botones = [7, 6, 5, 4, 3, 2, 1, 0].map((pos) => h('button', {
    type: 'button', class: 'byte-bit', 'aria-label': `Bit ${pos}, peso ${2 ** pos}`, onclick: () => { n ^= 1 << pos; pintar(); },
  }, h('span', { class: 'byte-bit-valor' }), h('span', { class: 'byte-bit-peso', 'aria-hidden': 'true' }, String(2 ** pos))));
  const lecturas = [0, 1, 2, 3].map(() => h('div', { class: 'demo-lectura' },
    h('span', { class: 'demo-lectura-nombre' }), h('span', { class: 'demo-lectura-valor' }), h('span', { class: 'demo-lectura-detalle' })));
  const ejemplos = opciones([[65, '“A”'], [130, '130'], [186, '−70'], [55, '“7”'], [255, '255']], (v) => { n = v; pintar(); }, 'Ejemplos');
  const leer = (el, nombre, valor, detalle) => {
    const [a, b, c] = el.children;
    a.textContent = nombre;
    b.textContent = valor;
    c.textContent = detalle;
  };

  function pintar() {
    botones.forEach((b, i) => {
      const v = (n >> (7 - i)) & 1;
      b.setAttribute('aria-pressed', String(Boolean(v)));
      b.firstChild.textContent = v;
    });
    const c = ascii(n);
    const alto = n >> 4;
    const bajo = n & 15;
    const hx = (x) => x.toString(16).toUpperCase();
    leer(lecturas[0], 'Sin signo', String(n), sumaDePesos(n));
    leer(lecturas[1], 'Complemento a 2', menos(n >= 128 ? n - 256 : n), n >= 128 ? 'bit de signo en 1: negativo' : 'bit de signo en 0: positivo');
    leer(lecturas[2], 'Hexadecimal', `${hx(alto)}${hx(bajo)}₁₆`, `${bin(alto, 4)} → ${hx(alto)} · ${bin(bajo, 4)} → ${hx(bajo)}`);
    leer(lecturas[3], 'ASCII', c.texto, c.detalle);
    ejemplos.marcar(n);
    vaciar(estado, 'Los mismos ocho bits, ', h('strong', {}, bin(n, 8)), ', leídos de cuatro maneras. Ninguna es “la verdadera”: depende de quién los lea.');
  }

  function latir() {
    const t = METAS[meta];
    if (n !== t) n ^= 1 << (31 - Math.clz32(n ^ t));
    else if (++espera > 2) { espera = 0; meta = (meta + 1) % METAS.length; }
    pintar();
  }
  function reiniciar() { espera = 0; if (reducido()) n = 65; pintar(); }

  return { el: marco('byte', ejemplos.el, h('div', { class: 'demo-byte' }, h('div', { class: 'byte-bits', role: 'group', 'aria-label': 'Ocho bits, del 7 al 0' }, botones), h('div', { class: 'demo-lecturas' }, lecturas)), estado), latir, reiniciar };
}

// ——— TP 2: sumar en complemento a 2 y detectar el overflow ———

function sumaConSigno() {
  const EJEMPLOS = [[70, 80], [70, -80], [-70, -80], [100, -28]];
  let ej = 0;
  let [a, b] = EJEMPLOS[0];
  let k = 0;
  let espera = 0;
  const ocho = (v) => ((v % 256) + 256) % 256;
  const conSigno = (v) => (v >= 128 ? v - 256 : v);
  const estado = lineaDeEstado();
  const grilla = h('div', { class: 'demo-suma', role: 'group', 'aria-label': 'Suma de 8 bits en complemento a 2' });
  const [decA, decB, decR] = ['', '', ' resultado'].map((x) => h('span', { class: `demo-dec${x}` }));
  const lleva = Array.from({ length: 9 }, () => h('span', { class: 'demo-lleva' }));
  const fila = (cual) => Array.from({ length: 8 }, (_, j) => h('button', {
    type: 'button', class: 'demo-b', 'aria-label': `Bit ${7 - j} de ${cual}`,
    onclick: () => {
      const v = conSigno(ocho(cual === 'A' ? a : b) ^ (1 << (7 - j)));
      if (cual === 'A') a = v; else b = v;
      k = 8;
      pintar();
    },
  }));
  const bitsA = fila('A');
  const bitsB = fila('B');
  const final = h('span', { class: 'demo-r final' });
  const res = Array.from({ length: 8 }, () => h('span', { class: 'demo-r' }));
  const ejemplos = opciones(EJEMPLOS.map(([x, y], i) => [i, `${menos(x)}${y < 0 ? '−' : '+'}${Math.abs(y)}`]), (i) => { ej = i; [a, b] = EJEMPLOS[i]; k = 8; pintar(); }, 'Ejemplos');
  grilla.append(
    h('span', { class: 'demo-rot' }, 'me llevo'), h('span'), ...lleva,
    h('span', { class: 'demo-rot' }, 'A'), decA, h('span'), ...bitsA,
    h('span', { class: 'demo-rot' }, '+ B'), decB, h('span'), ...bitsB,
    h('span', { class: 'demo-raya', 'aria-hidden': 'true' }),
    h('span', { class: 'demo-rot' }, '='), decR, final, ...res);

  function pintar() {
    const A = ocho(a);
    const B = ocho(b);
    const c = [0];
    const r = [];
    for (let i = 0; i < 8; i++) {
      const t = ((A >> i) & 1) + ((B >> i) & 1) + c[i];
      r[i] = t & 1;
      c[i + 1] = t >> 1;
    }
    const R = conSigno(r.reduce((acc, x, i) => acc + (x << i), 0));
    const suma = a + b;
    const desborda = suma > 127 || suma < -128;
    const hecho = k === 8;
    for (let j = 0; j < 8; j++) {
      const i = 7 - j;
      const actual = i === k - 1;
      for (const [el, v] of [[bitsA[j], (A >> i) & 1], [bitsB[j], (B >> i) & 1]]) {
        el.textContent = v;
        el.classList.toggle('uno', v === 1);
        el.classList.toggle('actual', actual);
        el.classList.toggle('signo', i === 7);
      }
      res[j].textContent = i < k ? r[i] : '';
      res[j].classList.toggle('actual', actual);
      res[j].classList.toggle('signo', i === 7);
      lleva[j + 1].textContent = i >= 1 && i <= k && c[i] ? '1' : '';
    }
    lleva[0].textContent = hecho && c[8] ? '1' : '';
    final.textContent = hecho && c[8] ? '1' : '';
    decA.textContent = menos(a);
    decB.textContent = menos(b);
    decR.textContent = hecho ? menos(R) : '';
    grilla.classList.toggle('desborda', hecho && desborda);
    grilla.classList.toggle('bien', hecho && !desborda);
    ejemplos.marcar(EJEMPLOS.findIndex(([x, y]) => x === a && y === b));
    if (!k) vaciar(estado, `${menos(a)} + ${b < 0 ? `(${menos(b)})` : b} con 8 bits, el primero de signo: solo entran los números de −128 a 127.`);
    else if (!hecho) {
      const i = k - 1;
      const t = ((A >> i) & 1) + ((B >> i) & 1) + c[i];
      vaciar(estado, `Columna ${k}: ${(A >> i) & 1} + ${(B >> i) & 1}${c[i] ? ' + 1 que me llevaba' : ''} = ${t}, `, t > 1 ? `escribo ${t & 1} y me llevo 1.` : `escribo ${t}.`);
    } else if (desborda) vaciar(estado, h('strong', {}, 'Overflow: '), `${a > 0 ? 'dos positivos dieron negativo' : 'dos negativos dieron positivo'}. ${menos(suma)} no entra en 8 bits; hace falta uno más.`);
    else vaciar(estado, h('strong', {}, `Da ${menos(R)}, sin overflow. `), (a < 0) !== (b < 0) ? 'Con signos distintos nunca se desborda.' : '', c[8] ? ' El acarreo final se descarta.' : '');
  }

  function latir() {
    if (k < 8) k++;
    else if (++espera >= 3) { espera = 0; ej = (ej + 1) % EJEMPLOS.length; [a, b] = EJEMPLOS[ej]; k = 0; }
    pintar();
  }
  function reiniciar() { [a, b] = EJEMPLOS[ej]; k = reducido() ? 8 : 0; espera = 0; pintar(); }

  return { el: marco('suma', ejemplos.el, grilla, estado), latir, reiniciar };
}

// ——— TP 3: una función, su circuito y su tabla ———

function circuitoVivo() {
  const VARS = ['A', 'B', 'C'];
  const FUNCIONES = [
    { expr: "A'B + AC", ver: "F = A'B + AC", texto: (v, f) => `Con A = ${v.A} pasa ${v.A ? 'C' : 'B'}: F = ${f}. Es un multiplexor 2 a 1 hecho con compuertas, como los del TP 6.` },
    { expr: 'AB + AC + BC', ver: 'F = AB + AC + BC', texto: (v, f, unos) => `F = ${f}: vale 1 si al menos dos entradas valen 1 (hay ${unos}). Es el acarreo de un sumador completo.` },
    { expr: 'A ^ B ^ C', ver: 'F = A ⊕ B ⊕ C', texto: (v, f, unos) => `F = ${f}: vale 1 con una cantidad impar de unos (hay ${unos}). Es la suma de un sumador completo.` },
  ].map((x) => ({ ...x, arbol: analizar(x.expr).arbol }));
  let fn = 0;
  let i = 0;
  let filas = [];
  const estado = lineaDeEstado();
  const llaves = VARS.map((v, k) => interruptor(v, () => { i ^= 1 << (2 - k); pintar(); }));
  const cambiar = h('button', { type: 'button', class: 'demo-expr', title: 'Probar otra función', onclick: () => { fn = (fn + 1) % FUNCIONES.length; armarTabla(); pintar(); } });
  const dibujo = h('div', { class: 'demo-circuito' });
  const cuerpo = h('tbody');
  const tabla = h('table', { class: 'demo-verdad' }, h('thead', {}, h('tr', {}, [...VARS, 'F'].map((t) => h('th', { scope: 'col' }, t)))), cuerpo);

  function armarTabla() {
    const { arbol } = FUNCIONES[fn];
    filas = Array.from({ length: 8 }, (_, j) => {
      const f = asignacion(VARS, j);
      return h('tr', { 'data-control': '', onclick: () => { i = j; pintar(); } }, VARS.map((v) => h('td', {}, String(f[v]))), h('td', { class: 'salida' }, String(evaluar(arbol, f))));
    });
    cuerpo.replaceChildren(...filas);
  }

  function pintar() {
    const F = FUNCIONES[fn];
    const v = asignacion(VARS, i);
    llaves.forEach((b, k) => b.poner(v[VARS[k]]));
    cambiar.replaceChildren(h('code', {}, F.ver), h('span', { class: 'demo-expr-otra', 'aria-hidden': 'true' }, '↻'));
    cambiar.setAttribute('aria-label', `${F.ver}. Probar otra función`);
    dibujo.replaceChildren(circuito(F.arbol, v));
    filas.forEach((tr, j) => tr.classList.toggle('actual', j === i));
    vaciar(estado, F.texto(v, evaluar(F.arbol, v), v.A + v.B + v.C));
  }

  function latir() {
    i = (i + 1) % 8;
    if (!i) { fn = (fn + 1) % FUNCIONES.length; armarTabla(); }
    pintar();
  }
  function reiniciar() { i = 0; armarTabla(); pintar(); }

  return { el: marco('circuito', [...llaves, cambiar], h('div', { class: 'demo-circuito-escena' }, dibujo, tabla), estado), latir, reiniciar };
}

// ——— TP 3: el mapa de Karnaugh agrupa solo ———

function karnaugh() {
  const VARS = ['A', 'B', 'C', 'D'];
  const METAS = [
    { nombre: 'Esquinas', unos: [0, 2, 8, 10] },
    { nombre: 'Y el centro', unos: [0, 2, 5, 7, 8, 10, 13, 15] },
    { nombre: 'Media tabla', unos: [4, 5, 6, 7, 12, 13, 14, 15] },
  ];
  let f = Array(16).fill(0);
  let meta = 0;
  let espera = 0;
  const estado = lineaDeEstado();
  const { filas, cols, celda } = disposicionKarnaugh(4);
  const botones = [];
  const mapa = h('table', { class: 'demo-kmapa' },
    h('thead', {}, h('tr', {}, h('th', { class: 'demo-kesquina', scope: 'col' }, 'AB\\CD'), cols.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', {}, filas.map((fb, fi) => h('tr', {}, h('th', { scope: 'row' }, fb), cols.map((cb, ci) => {
      const i = celda(fi, ci);
      botones[i] = h('button', { type: 'button', class: 'demo-kcelda', onclick: () => { f[i] ^= 1; pintar(); } });
      return h('td', {}, botones[i]);
    })))));
  const funcion = h('p', { class: 'demo-kfuncion' });
  const grupos = h('ul', { class: 'demo-kgrupos' });
  const elegir = opciones(METAS.map((x, j) => [j, x.nombre]), (j) => { meta = j; f = Array(16).fill(0); METAS[j].unos.forEach((x) => { f[x] = 1; }); pintar(); }, 'Ejemplos');
  const color = (k) => PALETA[k % PALETA.length];

  function pintar() {
    const unos = f.flatMap((x, i) => (x ? [i] : []));
    const res = minimizar(unos, 4);
    const gs = res.constante === null ? res.implicantes : [];
    botones.forEach((b, i) => {
      const mios = gs.flatMap((g, k) => (g.cubre.includes(i) ? [k] : []));
      b.textContent = String(f[i]);
      b.className = `demo-kcelda v${f[i]}`;
      b.style.boxShadow = mios.map((k, j) => `inset 0 0 0 ${2 + j * 3}px ${color(k)}`).join(', ');
      b.setAttribute('aria-label', `Celda ${i}: ${f[i]}. Cambiar`);
    });
    const termino = (g, k) => h('span', { style: `color:${color(k)}` }, literalesDe(g.bits, VARS, 'sp').map((l) => `${l.v}${l.neg ? "'" : ''}`).join(''));
    vaciar(funcion, 'F = ', res.constante !== null ? String(res.constante) : gs.flatMap((g, k) => (k ? [' + ', termino(g, k)] : [termino(g, k)])));
    grupos.replaceChildren(...gs.map((g, k) => h('li', { style: `--color:${color(k)}` }, `${g.cubre.length} celdas`)));
    elegir.marcar(METAS.findIndex((x) => x.unos.length === unos.length && x.unos.every((u) => f[u])));
    vaciar(estado, res.constante !== null
      ? `Con ${res.constante ? 'todo en 1' : 'ningún 1'} no hay nada que agrupar: F = ${res.constante}.`
      : [h('strong', {}, `${gs.length} grupo${gs.length === 1 ? '' : 's'}. `), 'Cada grupo es un producto con las variables que no cambian adentro; los bordes se tocan porque el mapa se dobla.']);
  }

  function latir() {
    const quiero = (i) => (METAS[meta].unos.includes(i) ? 1 : 0);
    const distinta = f.findIndex((x, i) => x !== quiero(i));
    if (distinta >= 0) f[distinta] = quiero(distinta);
    else if (++espera >= 3) { espera = 0; meta = (meta + 1) % METAS.length; }
    pintar();
  }
  function reiniciar() {
    f = Array(16).fill(0);
    if (reducido()) METAS[meta].unos.forEach((x) => { f[x] = 1; });
    espera = 0;
    pintar();
  }

  return { el: marco('karnaugh', elegir.el, h('div', { class: 'demo-k' }, mapa, h('div', { class: 'demo-kresultado' }, h('p', { class: 'demo-ktitulo' }, 'Función mínima'), funcion, grupos)), estado), latir, reiniciar };
}

// ——— TP 4: el ciclo de instrucción en la máquina de Von Neumann ———

function vonNeumann() {
  const PALABRAS = [[100, 'LOAD M(500)'], [101, 'ADD M(501)'], [500, '3'], [501, '2']];
  const ALIAS = { deco: 'ram', decouc: 'ctrl' };
  let i = 0;
  const piezas = {};
  const estado = lineaDeEstado();
  const contador = h('span', { class: 'demo-contador' });
  const caja = (id, x, y, w, alto, nombre) => {
    const g = s('g', { class: 'vn-b' }, s('rect', { x, y, width: w, height: alto, rx: 7 }), texto(x + 8, y + 15, nombre, { class: 'vn-nombre' }));
    g.valor = texto(x + 8, y + alto - 11, '—', { class: 'vn-valor' });
    g.append(g.valor);
    piezas[id] = g;
    return g;
  };
  const carril = (id, y, nombre, bajadas) => {
    piezas[id] = s('g', { class: `vn-carril ${id}` },
      s('path', { class: 'pista', d: `M8,${y} H472` }),
      bajadas.map((d) => s('path', { class: 'pista bajada', d })),
      s('path', { class: 'flujo', d: `M8,${y} H472` }),
      texto(128, y - 5, nombre, { class: 'vn-carril-nombre' }));
    return piezas[id];
  };
  const palabras = PALABRAS.map(([d, v], k) => s('g', { class: 'vn-palabra' },
    s('rect', { x: 12, y: 30 + k * 28, width: 134, height: 24, rx: 5 }), texto(20, 46 + k * 28, d, { class: 'vn-dir' }), texto(54, 46 + k * 28, v, { class: 'vn-contenido' })));
  piezas.ram = s('g', { class: 'vn-b vn-memoria' }, s('rect', { x: 4, y: 4, width: 150, height: 150, rx: 10 }), texto(14, 21, 'MEMORIA', { class: 'vn-nombre' }), palabras);
  const ctrl = s('g', { class: 'vn-b' }, s('rect', { x: 376, y: 30, width: 92, height: 52, rx: 7 }), texto(384, 45, 'CONTROL', { class: 'vn-nombre' }), texto(384, 71, 'decodifica', { class: 'vn-sub' }));
  piezas.ctrl = ctrl;
  const alu = s('g', { class: 'vn-b' }, s('polygon', { points: '376,92 420,101 420,135 376,144 376,124 385,118 376,112' }), texto(403, 122, 'ALU', { class: 'vn-nombre', 'text-anchor': 'middle' }));
  piezas.alu = alu;
  const svg = s('svg', { class: 'demo-svg demo-vn-svg', viewBox: '0 0 480 230', role: 'img', 'aria-label': 'Máquina de Von Neumann: memoria, CPU y los tres buses' },
    carril('bdir', 176, 'DIRECCIONES', ['M40,154 V176', 'M210,144 V176']),
    carril('bdat', 198, 'DATOS', ['M78,154 V198', 'M309,144 V198']),
    carril('bctrl', 220, 'CONTROL', ['M116,154 V220', 'M468,56 H472 V220']),
    piezas.ram,
    s('rect', { class: 'vn-cpu', x: 166, y: 4, width: 310, height: 150, rx: 10 }), texto(178, 21, 'CPU', { class: 'vn-nombre vn-cobre' }),
    caja('pc', 178, 30, 64, 52, 'PC'), caja('ir', 250, 30, 118, 52, 'IR'), ctrl,
    caja('mar', 178, 92, 64, 52, 'MAR'), caja('mbr', 250, 92, 118, 52, 'MBR'), alu, caja('ac', 428, 92, 40, 52, 'AC'));

  function pintar() {
    const p = CICLO_VN[i];
    const regs = {};
    CICLO_VN.slice(0, i + 1).forEach((q) => Object.assign(regs, q.regs ?? {}));
    const luz = new Set(p.luz.map((x) => ALIAS[x] ?? x));
    Object.entries(piezas).forEach(([id, g]) => g.classList.toggle('activo', luz.has(id)));
    for (const r of REGS_VN) {
      const g = piezas[r.toLowerCase()];
      g.valor.textContent = String(regs[r] ?? '—');
      g.classList.toggle('cambia', (p.cambia ?? []).includes(r));
    }
    palabras.forEach((g, k) => g.classList.toggle('activa', luz.has('ram') && PALABRAS[k][0] === regs.MAR));
    contador.textContent = `${i + 1} / ${CICLO_VN.length}`;
    vaciar(estado, h('strong', {}, `${p.titulo}. `), p.texto);
  }
  const ir = (k) => { i = (k + CICLO_VN.length) % CICLO_VN.length; pintar(); };

  return {
    el: marco('vn', [flecha('‹', 'Paso anterior', () => ir(i - 1)), contador, flecha('›', 'Paso siguiente', () => ir(i + 1)), h('code', { class: 'demo-programa' }, 'LOAD M(500) · ADD M(501)')], svg, estado),
    latir: () => ir(i + 1),
    reiniciar: () => ir(0),
  };
}

// ——— TP 5: una instrucción de ARCH-32 son 32 bits ———

function codificador() {
  const INSTRUCCIONES = ['LDW R9, [R0+#24000]', 'ADD R4, R12, R5', 'SUBI R5, R9, #1600', 'STW R10, [R1+#32000]', 'BEQ #3'];
  const FORMATO = {
    R: 'Tipo R: tres registros, y funct5 le dice a la ALU qué operación hacer.',
    I: 'Tipo I: dos registros y un inmediato de 13 bits con signo.',
    M: 'Formato M: el registro, la base y un desplazamiento de 18 bits con signo.',
    B: 'Formato B: la condición y un salto de 22 bits, contado en palabras.',
  };
  let k = 0;
  let previa = null;
  const estado = lineaDeEstado();
  const instr = h('code', { class: 'demo-instr' });
  const hexa = h('span', { class: 'demo-hex' });
  const celdas = Array.from({ length: 32 }, (_, j) => h('span', { class: 'demo-b32', style: `--j:${j}` }));
  const palabra = h('div', { class: 'demo-palabra', role: 'img' }, celdas);
  const campos = h('div', { class: 'demo-campos' });
  const elegir = opciones(INSTRUCCIONES.map((t, j) => [j, t.split(' ')[0]]), (j) => { k = j; pintar(); }, 'Instrucciones de ejemplo');
  const valorDe = (ins, c) => {
    if (c.rol === 'opcode') return ins.formato === 'M' ? ins.mnem : ins.formato === 'B' ? 'salto' : `tipo ${ins.formato}`;
    if (['rd', 'rs1', 'rs2'].includes(c.rol)) return `R${c.valor}`;
    if (c.rol === 'funct5') return ins.mnem.replace(/I$/, '');
    if (c.rol === 'imm') return menos(ins.imm);
    if (c.rol === 'cond') return ins.mnem;
    return '0';
  };

  function pintar() {
    const { instr: ins } = ensamblar(INSTRUCCIONES[k]);
    const c = codificar(ins);
    const bits = c.campos.flatMap((x) => [...x.bits].map((b) => ({ b, rol: x.rol })));
    celdas.forEach((el, j) => {
      el.textContent = bits[j].b;
      el.className = `demo-b32 rol-${bits[j].rol}${bits[j].b === '1' ? ' uno' : ''}`;
      if (previa && previa[j] !== bits[j].b && !reducido()) { void el.offsetWidth; el.classList.add('gira'); }
    });
    previa = bits.map((x) => x.b);
    palabra.setAttribute('aria-label', `${ins.texto} en binario: ${c.binario}`);
    campos.replaceChildren(...c.campos.map((x) => h('div', { class: `demo-campo rol-${x.rol}`, style: `grid-column: span ${x.ancho}` },
      h('span', { class: 'demo-campo-nombre' }, x.nombre.split(' ')[0]), h('span', { class: 'demo-campo-valor' }, valorDe(ins, x)))));
    instr.textContent = ins.texto;
    hexa.textContent = c.hex;
    elegir.marcar(k);
    vaciar(estado, h('strong', {}, `${c.campos.length} campos. `), FORMATO[ins.formato]);
  }

  return {
    el: marco('cod', elegir.el, h('div', { class: 'demo-cod' }, h('div', { class: 'demo-cod-cabeza' }, instr, hexa),
      h('div', { class: 'demo-indices', 'aria-hidden': 'true' }, h('span', {}, '31'), h('span', {}, '0')), palabra, campos), estado),
    latir: () => { k = (k + 1) % INSTRUCCIONES.length; pintar(); },
    reiniciar: pintar,
  };
}

// ——— TP 6: un flip-flop D y su cronograma ———

function flipFlop() {
  const MUESTRAS = 18;
  const PATRON_D = [0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 1];
  let ck = 0;
  let d = 0;
  let q = 0;
  let t = 0;
  let historia = [];
  const estado = lineaDeEstado();
  const llaveD = interruptor('D', () => { d ^= 1; avanzar(); });
  const llaveCK = interruptor('CK', () => { ck ^= 1; avanzar(); });
  const pulso = h('button', { type: 'button', class: 'chip-boton', onclick: () => { ck = 1; registrar(); ck = 0; avanzar(); } }, 'Pulso de reloj');
  const dinamico = s('g');
  const svg = s('svg', { class: 'demo-svg demo-ff-svg', viewBox: '0 0 480 196', role: 'img', 'aria-label': 'Flip-flop D y el cronograma de CK, D y Q' },
    s('rect', { class: 'ff-cuerpo', x: 30, y: 36, width: 96, height: 124, rx: 10 }),
    texto(78, 104, 'FF D', { class: 'ff-nombre', 'text-anchor': 'middle' }),
    texto(40, 70, 'D', { class: 'ff-pin' }), texto(46, 134, 'CK', { class: 'ff-pin' }), s('path', { class: 'ff-reloj', d: 'M30,122 L40,130 L30,138' }),
    texto(116, 70, 'Q', { class: 'ff-pin', 'text-anchor': 'end' }), texto(116, 134, 'Q̄', { class: 'ff-pin', 'text-anchor': 'end' }),
    dinamico);

  function registrar() {
    if (ck) q = d;
    historia.push({ CK: ck, D: d, Q: q });
    if (historia.length > MUESTRAS) historia.shift();
  }
  function avanzar() { registrar(); pintar(); }

  function pintar() {
    llaveD.poner(d);
    llaveCK.poner(ck);
    const x0 = 214;
    const ancho = (468 - x0) / MUESTRAS;
    const filas = [['CK', 18, 'ck'], ['D', 80, 'd'], ['Q', 142, 'q']];
    const piezas = [
      s('path', { class: `hilo v${d}`, d: 'M4,66 H30' }), s('path', { class: `hilo v${ck}`, d: 'M4,130 H30' }),
      s('path', { class: `hilo v${q}`, d: 'M126,66 H166' }), s('path', { class: `hilo v${1 - q}`, d: 'M126,130 H166' }),
      texto(170, 70, q, { class: `ff-valor v${q}` }), texto(170, 134, 1 - q, { class: `ff-valor v${1 - q}` }),
    ];
    historia.forEach((p, j) => { if (p.CK) piezas.push(s('rect', { class: 'ff-transparente', x: x0 + j * ancho, y: 10, width: ancho, height: 180 })); });
    for (const [nombre, y, clase] of filas) {
      piezas.push(texto(x0 - 10, y + 22, nombre, { class: 'onda-nombre', 'text-anchor': 'end' }), s('path', { class: 'onda-guia', d: `M${x0},${y + 32} H468` }));
      const d0 = historia.map((p, j) => `${j ? 'V' : `M${x0},`}${y + (p[nombre] ? 4 : 32)} H${x0 + (j + 1) * ancho}`).join(' ');
      if (d0) piezas.push(s('path', { class: `onda ${clase}`, d: d0 }));
    }
    dinamico.replaceChildren(...piezas);
    vaciar(estado, ck
      ? [h('strong', {}, 'CK = 1: '), `el flip-flop es transparente y Q copia D. Ahora Q = ${q}.`]
      : [h('strong', {}, 'CK = 0: '), `Q se queda en ${q} aunque D cambie. Así se guarda un bit.`]);
  }

  function latir() {
    t += 1;
    ck ^= 1;
    d = PATRON_D[t % PATRON_D.length];
    avanzar();
  }
  function reiniciar() {
    ck = 0; d = 0; q = 0; t = 0; historia = [];
    for (let j = 0; j < 8; j++) { t += 1; ck ^= 1; d = PATRON_D[t % PATRON_D.length]; registrar(); }
    pintar();
  }

  return { el: marco('ff', [llaveD, llaveCK, pulso], svg, estado), latir, reiniciar };
}

// ——— TP 8: una instrucción recorriendo el camino de datos de ARCH-32 ———

function planoArch() {
  const ELEGIBLES = ['ldw', 'add', 'stw'];
  const TODO = { x: -10, y: -10, w: LIENZO.ancho + 20, h: LIENZO.alto + 20 };
  let preset = 'ldw';
  let paso = 0;
  let t = null;
  let pasos = [];
  let vista = { ...TODO };
  let viaje = 0;
  const estado = lineaDeEstado();
  const contador = h('span', { class: 'demo-contador' });
  const plano = crearPlano({ alElegir: (x) => ficha(x) });
  const marcoPlano = h('div', { class: 'demo-plano-marco' }, plano.svg);
  const elegir = opciones(ELEGIBLES.map((id) => [id, id.toUpperCase()]), (id) => { preset = id; armar(); }, 'Instrucción');

  function poner(v) {
    vista = v;
    plano.svg.setAttribute('viewBox', `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}`);
  }

  // La cámara sigue al dato: encuadra lo que se usa en el paso, sin acercarse demasiado.
  function encuadrar(ids) {
    const r = plano.svg.getBoundingClientRect();
    const caja = r.width && ids.length ? plano.caja(ids) : null;
    let destino = TODO;
    if (caja) {
      const aspecto = r.width / r.height;
      let w = Math.max(caja.w + 160, 560);
      let alto = Math.max(caja.h + 140, w / aspecto);
      w = Math.max(w, alto * aspecto);
      alto = w / aspecto;
      if (w > TODO.w || alto > TODO.h) { const k = Math.min(TODO.w / w, TODO.h / alto); w *= k; alto *= k; }
      const cx = caja.x + caja.w / 2;
      const cy = caja.y + caja.h / 2;
      destino = { x: Math.min(Math.max(cx - w / 2, TODO.x), TODO.x + TODO.w - w), y: Math.min(Math.max(cy - alto / 2, TODO.y), TODO.y + TODO.h - alto), w, h: alto };
    }
    cancelAnimationFrame(viaje);
    if (!r.width || reducido()) { poner(destino); return; }
    const desde = { ...vista };
    const inicio = performance.now();
    const mover = (ahora) => {
      const k = Math.min(1, (ahora - inicio) / 900);
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      poner(Object.fromEntries(Object.keys(desde).map((c) => [c, desde[c] + (destino[c] - desde[c]) * e])));
      if (k < 1) viaje = requestAnimationFrame(mover);
    };
    viaje = requestAnimationFrame(mover);
  }

  function ficha(x) {
    if (!x) { narrar(); return; }
    const el = x.tipo === 'bloque' ? bloque(x.id) : cable(x.id);
    vaciar(estado, h('strong', {}, `${el.nombre}: `), x.tipo === 'bloque' ? el.que : el.lleva);
  }

  function narrar() {
    const q = pasos[paso];
    const fase = FASES.find((f) => f.id === q.fase);
    vaciar(estado, h('span', { class: `fase-chip fase-${q.fase}` }, fase.sigla), ' ', h('strong', {}, q.titulo), h('span', { class: 'demo-tenue' }, ` · ${t.instr.texto}`));
  }

  function pintar() {
    const q = pasos[paso];
    plano.aplicar({
      activos: q.cables, bloques: q.bloques, descartados: q.descartados, apagados: q.apagados, valores: q.valores, fantasma: q.fantasma,
      senalesFoco: q.senales === true ? SENALES : q.senales ?? [], datos: datosDePaso(t, pasos, paso),
    });
    plano.animar(q.cables.filter((id) => cable(id).tipo !== 'ctrl'));
    // Las señales de control bajan hasta la UC: si entran en el encuadre, la cámara se aleja de todo.
    const datos = q.cables.filter((id) => !['ctrl', 'aluctl'].includes(cable(id).tipo));
    const foco = [...q.bloques.filter((id) => id !== 'uc'), ...datos];
    encuadrar(foco.length ? foco : [...q.bloques, ...q.cables]);
    contador.textContent = `${paso + 1} / ${pasos.length}`;
    narrar();
  }

  function armar() {
    const p = PRESETS.find((x) => x.id === preset);
    t = ejecutar(ensamblar(p.texto).instr, crearEstado(p.estado));
    pasos = recorrido(t).pasos;
    paso = 0;
    elegir.marcar(preset);
    pintar();
  }
  const ir = (k) => { paso = (k + pasos.length) % pasos.length; pintar(); };

  function latir() {
    if (paso < pasos.length - 1) { ir(paso + 1); return; }
    preset = ELEGIBLES[(ELEGIBLES.indexOf(preset) + 1) % ELEGIBLES.length];
    armar();
  }

  return {
    el: marco('plano', [elegir.el, h('span', { class: 'demo-separa' }), flecha('‹', 'Paso anterior', () => ir(paso - 1)), contador, flecha('›', 'Paso siguiente', () => ir(paso + 1))], marcoPlano, estado),
    latir,
    reiniciar: () => { poner(TODO); armar(); },
  };
}

// ——— TP 9: una caché de 4 líneas ———

function cache() {
  const SECUENCIA = [0, 1, 2, 4, 0, 1, 2, 4, 8, 0];
  const TIPOS = [['directa', 'Directa'], ['asociativa', 'Asociativa'], ['conjuntos', '2 vías']];
  const REGLA = {
    directa: 'cada bloque tiene una sola línea posible, bloque mód 4',
    asociativa: 'un bloque puede ir a cualquier línea; si no hay lugar, sale el menos usado',
    conjuntos: 'bloque mód 2 elige el conjunto y adentro va en cualquiera de sus dos líneas',
  };
  let tipo = 'directa';
  let historia = [...SECUENCIA];
  let i = -1;
  let espera = 0;
  const estado = lineaDeEstado();
  const pedidos = h('ol', { class: 'demo-pedidos', 'aria-label': 'Bloques que pide la CPU, en orden' });
  const lineas = Array.from({ length: 4 }, (_, k) => h('div', { class: 'demo-linea' }, h('span', { class: 'demo-linea-n' }, `L${k}`), h('span', { class: 'demo-linea-b' })));
  const listaLineas = h('div', { class: 'demo-lineas' }, lineas);
  const ram = Array.from({ length: 12 }, (_, b) => h('button', {
    type: 'button', class: 'demo-ram-b', 'aria-label': `Pedir el bloque ${b}`,
    onclick: () => { historia = [...historia.slice(0, i + 1), b]; i = historia.length - 1; pintar(); },
  }, String(b)));
  const elegir = opciones(TIPOS, (v) => { tipo = v; pintar(); }, 'Correspondencia');

  function pintar() {
    elegir.marcar(tipo);
    listaLineas.classList.toggle('conjuntos', tipo === 'conjuntos');
    const pasos = i >= 0 ? simular(historia.slice(0, i + 1), { lineas: 4, tipo, vias: 2, reemplazo: 'lru' }) : [];
    const p = pasos.at(-1);
    const desde = Math.max(0, Math.min(historia.length - 10, i - 9));
    pedidos.replaceChildren(...historia.slice(desde, desde + 10).map((b, j0) => {
      const q = pasos[desde + j0];
      return h('li', { class: `${desde + j0 === i ? 'actual' : ''}${q ? (q.acierto ? ' hit' : ' miss') : ''}` }, String(b));
    }));
    lineas.forEach((el, k) => {
      const b = p ? p.lineas[k] : null;
      el.lastChild.textContent = b === null ? 'vacía' : `bloque ${b}`;
      el.classList.toggle('vacia', b === null);
      el.classList.toggle('hit', Boolean(p && p.linea === k && p.acierto));
      el.classList.toggle('miss', Boolean(p && p.linea === k && !p.acierto));
    });
    ram.forEach((el, b) => el.classList.toggle('pedido', p?.bloque === b));
    if (!p) { vaciar(estado, h('strong', {}, `${TIPOS.find(([v]) => v === tipo)[1]}: `), `${REGLA[tipo]}.`); return; }
    const tasa = `Aciertos: ${p.aciertos} de ${i + 1} (${Math.round((100 * p.aciertos) / (i + 1))} %).`;
    vaciar(estado, h('strong', {}, `Bloque ${p.bloque}: ${p.acierto ? 'acierto' : 'falla'}. `), p.acierto
      ? `Ya estaba en la línea ${p.linea}. ${tasa}`
      : `Va a la línea ${p.linea}${p.reemplazado !== null ? ` y saca al bloque ${p.reemplazado}` : ''}. ${tasa}`);
  }

  function latir() {
    if (i < historia.length - 1) i++;
    else if (++espera >= 3) {
      espera = 0;
      tipo = TIPOS[(TIPOS.findIndex(([v]) => v === tipo) + 1) % TIPOS.length][0];
      historia = [...SECUENCIA];
      i = -1;
    }
    pintar();
  }
  function reiniciar() { historia = [...SECUENCIA]; i = reducido() ? historia.length - 1 : -1; espera = 0; pintar(); }

  return {
    el: marco('cache', elegir.el, h('div', { class: 'demo-cache' }, pedidos,
      h('div', { class: 'demo-cache-cuerpo' },
        h('div', {}, h('p', { class: 'demo-caja-titulo' }, 'Caché'), listaLineas),
        h('div', {}, h('p', { class: 'demo-caja-titulo' }, 'RAM: tocá un bloque'), h('div', { class: 'demo-ram' }, ram)))), estado),
    latir,
    reiniciar,
  };
}

// ——— TP 10: RAID, romper un disco sin perder los datos ———

function raid() {
  const ORDEN = [5, 1, 0];
  // Cada paso del guion: qué discos están rotos y si ya se rearmaron.
  const GUION = {
    5: [[[], 0], [[2], 0], [[2], 1], [[2, 0], 0], [[2, 0], 0]],
    1: [[[], 0], [[2], 0], [[2], 1], [[2, 3], 0], [[2, 3], 0]],
    0: [[[], 0], [[1], 0], [[1], 0]],
  };
  let nivel = 5;
  let fase = 0;
  let rotos = new Set();
  let rearmado = false;
  const estado = lineaDeEstado();
  const discos = [0, 1, 2, 3].map((k) => h('button', {
    type: 'button', class: 'demo-disco',
    onclick: () => { if (rotos.has(k)) rotos.delete(k); else rotos.add(k); rearmado = true; pintar(); },
  }));
  const elegir = opciones(ORDEN.map((n) => [n, RAIDS[n].nombre]), (n) => { nivel = n; rotos = new Set(); pintar(); }, 'Nivel de RAID');

  function pintar() {
    elegir.marcar(nivel);
    const r = RAIDS[nivel];
    const lista = disposicionRaid(nivel, 4);
    const sobrevive = nivel === 1 ? ![0, 1].some((p) => rotos.has(2 * p) && rotos.has(2 * p + 1)) : rotos.size <= r.tolera;
    discos.forEach((b, k) => {
      const roto = rotos.has(k);
      b.className = `demo-disco${roto ? ' roto' : ''}`;
      b.setAttribute('aria-pressed', String(roto));
      b.setAttribute('aria-label', `Disco ${k}${roto ? ', roto. Tocá para repararlo' : '. Tocá para romperlo'}`);
      vaciar(b, h('span', { class: 'demo-disco-nombre' }, roto ? `Disco ${k} ✕` : `Disco ${k}`),
        lista[k].map((x) => h('span', { class: `demo-bloque${/^[PQ]/.test(x) ? ' paridad' : nivel === 1 ? ' espejo' : ''}${roto ? (!sobrevive ? ' perdido' : rearmado ? ' rearmado' : '') : ''}` }, x)));
    });
    const util = nivel === 0 ? 4 : nivel === 1 ? 2 : 3;
    if (!rotos.size) vaciar(estado, h('strong', {}, `${r.nombre}: `), `${r.resumen} Capacidad útil: ${util} de 4 discos.`);
    else if (!sobrevive) vaciar(estado, h('strong', {}, 'Se perdieron datos. '), nivel === 0 ? 'RAID 0 no guarda nada de más: un disco roto alcanza.' : `${r.nombre} aguanta un disco roto${nivel === 1 ? ' por par' : ''} y se rompieron ${rotos.size}.`);
    else if (!rearmado) vaciar(estado, h('strong', {}, `Se rompió el disco ${[...rotos][0]}. `), 'Lo que tenía, ¿se puede recuperar?');
    else if (nivel === 1) vaciar(estado, h('strong', {}, 'No se pierde nada: '), 'cada bloque del disco roto tiene su copia en el espejo.');
    else {
      const k = [...rotos][0];
      const otros = lista.filter((_, j) => j !== k).map((d) => d[0]);
      vaciar(estado, h('strong', {}, 'No se pierde nada: '), `cada bloque se recalcula con el XOR de su fila. ${lista[k][0]} = ${otros.join(' ⊕ ')}.`);
    }
  }

  function latir() {
    fase += 1;
    if (fase >= GUION[nivel].length) { nivel = ORDEN[(ORDEN.indexOf(nivel) + 1) % ORDEN.length]; fase = 0; }
    const [r, listo] = GUION[nivel][fase];
    rotos = new Set(r);
    rearmado = Boolean(listo);
    pintar();
  }
  function reiniciar() { fase = 0; rotos = new Set(); rearmado = false; pintar(); }

  return { el: marco('raid', elegir.el, h('div', { class: 'demo-raid' }, discos), estado), latir, reiniciar };
}

// El orden es el de la materia: del bit (TP 1) a la CPU (TP 8) y lo que la rodea (TP 9 y 10).
export const DEMOS = [
  { id: 'memoria', tp: 1, titulo: 'Con m bits, 2ᵐ celdas', pista: 'Tocá un bit de la dirección o sumá uno: la memoria se duplica.', href: '#/tp/1/unidades', latido: 900, duracion: 9500, crear: memoria },
  { id: 'byte', tp: 2, titulo: 'Un byte, cuatro lecturas', pista: 'Tocá los bits: son un número, uno con signo, hexa o una letra.', href: '#/tp/2/codigos', latido: 650, duracion: 9500, crear: unByte },
  { id: 'overflow', tp: 2, titulo: 'Cuando la suma no entra', pista: 'Se suma columna por columna. Tocá un bit de A o de B.', href: '#/tp/2/complementos', latido: 700, duracion: 11000, crear: sumaConSigno },
  { id: 'circuito', tp: 3, titulo: 'Una función hecha circuito', pista: 'Cambiá A, B y C: los cables en 1 se encienden.', href: '#/tp/3/postulados', latido: 1100, duracion: 10000, crear: circuitoVivo },
  { id: 'karnaugh', tp: 3, titulo: 'El mapa de Karnaugh agrupa solo', pista: 'Tocá las celdas: cada color es un grupo de la función mínima.', href: '#/tp/3/karnaugh', latido: 480, duracion: 11000, crear: karnaugh },
  { id: 'von-neumann', tp: 4, titulo: 'El ciclo de instrucción', pista: 'Buscar, decodificar y ejecutar. Avanzá vos con las flechas.', href: '#/tp/4/von-neumann', latido: 1500, duracion: 18000, crear: vonNeumann },
  { id: 'codificador', tp: 5, titulo: 'Una instrucción son 32 bits', pista: 'Elegí una instrucción y mirá cómo se reparten sus 32 bits.', href: '#/tp/5/formatos', latido: 2400, duracion: 10000, crear: codificador },
  { id: 'flip-flop', tp: 6, titulo: 'Un flip-flop guarda un bit', pista: 'Con CK = 1, Q copia a D; con CK = 0, lo recuerda.', href: '#/tp/6/secuenciales', latido: 650, duracion: 9500, crear: flipFlop },
  { id: 'plano', tp: 8, titulo: 'Seguí el dato por ARCH-32', pista: 'LDW, ADD y STW por el camino de datos. Tocá un bloque.', href: '#/plano/ldw', cta: 'Abrir el plano', latido: 1700, duracion: 18000, crear: planoArch },
  { id: 'cache', tp: 9, titulo: 'Una caché de 4 líneas', pista: 'Verde si el bloque ya estaba; rojo si hay que ir a la RAM.', href: '#/tp/9/cache', latido: 900, duracion: 12500, crear: cache },
  { id: 'raid', tp: 10, titulo: 'Romper un disco sin perder nada', pista: 'Tocá un disco para romperlo: la paridad lo rearma.', href: '#/tp/10/almacenamiento', latido: 1300, duracion: 12000, crear: raid },
];
