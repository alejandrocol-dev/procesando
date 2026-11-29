// TP 10: el módulo de E/S, E/S programada, por interrupciones y DMA, discos, SSD y RAID.

import { h, s, texto, vaciar } from '../nucleo/dom.js';
import { seccion, r, lista, confusion, clave, tabla, nota, widget, ayuda, definiciones, formula } from './redaccion.js';
import { segmentado, campo, numero, fmt } from '../widgets/comunes.js';

// ——— Lección 1: el módulo de E/S ———

const ESCALA = [
  ['Un ciclo de CPU a 4 GHz', 0.25e-9],
  ['Un acceso a la DRAM', 70e-9],
  ['Leer un SSD (orden de magnitud)', 100e-6],
  ['Leer un disco rígido (orden de magnitud)', 5e-3],
  ['Una tecla, para una persona (orden de magnitud)', 100e-3],
];
const humano = (seg) => {
  if (seg < 60) return `${fmt(seg, 1)} s`;
  if (seg < 3600) return `${fmt(seg / 60, 1)} minutos`;
  if (seg < 86400) return `${fmt(seg / 3600, 1)} horas`;
  if (seg < 86400 * 365) return `${fmt(seg / 86400, 0)} días`;
  return `${fmt(seg / (86400 * 365), 1)} años`;
};

function escalaDeTiempos() {
  return widget('Si un ciclo de CPU durara un segundo',
    ayuda('El TP da los dos primeros valores: 0,25 ns por ciclo a 4 GHz y unos 70 ns para la DRAM. Los otros son órdenes de magnitud típicos.'),
    h('ol', { class: 'escala' }, ESCALA.map(([que, t]) => {
      const ampliado = t / ESCALA[0][1];
      return h('li', {}, h('span', { class: 'escala-que' }, que), h('span', { class: 'escala-real' }, t < 1e-6 ? `${fmt(t * 1e9, 2)} ns` : t < 1e-3 ? `${fmt(t * 1e6, 0)} µs` : `${fmt(t * 1e3, 0)} ms`),
        h('span', { class: 'escala-barra', style: `--w:${Math.max(1, (Math.log10(ampliado) / Math.log10(ESCALA.at(-1)[1] / ESCALA[0][1])) * 100)}%` }),
        h('span', { class: 'escala-humana' }, humano(ampliado)));
    })));
}

function paridad() {
  let tipo = 'par';
  const letra = h('input', { type: 'text', value: 'A', maxlength: '1', 'aria-label': 'Carácter', spellcheck: 'false' });
  let enviados = [];
  let recibidos = [];
  const salida = h('div', { 'aria-live': 'polite' });
  const preparar = () => {
    const c = letra.value.charCodeAt(0);
    if (!(c >= 0 && c <= 127)) { enviados = []; return; }
    const bits = c.toString(2).padStart(7, '0').split('').map(Number);
    const unos = bits.reduce((a, b) => a + b, 0);
    const p = tipo === 'par' ? unos % 2 : 1 - (unos % 2);
    enviados = [p, ...bits];
    recibidos = [...enviados];
  };
  const pintar = () => {
    if (!enviados.length) { vaciar(salida, h('p', { class: 'instr-error' }, 'Elegí un carácter ASCII.')); return; }
    const unos = recibidos.reduce((a, b) => a + b, 0);
    const ok = tipo === 'par' ? unos % 2 === 0 : unos % 2 === 1;
    const cambiados = recibidos.filter((b, i) => b !== enviados[i]).length;
    vaciar(salida,
      h('p', { class: 'paridad-fila' }, h('span', { class: 'fila-rotulo' }, 'Se envía'), enviados.map((b, i) => h('span', { class: `paridad-bit${i === 0 ? ' p' : ''}` }, String(b)))),
      h('p', { class: 'paridad-fila' }, h('span', { class: 'fila-rotulo' }, 'Llega'), recibidos.map((b, i) => h('button', {
        type: 'button', class: `paridad-bit${i === 0 ? ' p' : ''}${b !== enviados[i] ? ' error' : ''}`, 'aria-label': `Bit ${7 - i} recibido: ${b}. Tocá para simular un error`,
        onclick: () => { recibidos[i] ^= 1; pintar(); },
      }, String(b)))),
      h('p', { class: `devolucion ${ok ? (cambiados ? 'mal' : 'ok') : 'ok'}` }, ok
        ? (cambiados ? [h('strong', {}, `Cambiaron ${cambiados} bits y la paridad no lo detecta: `), 'con una cantidad par de errores, la cantidad de unos sigue siendo par (o impar).'] : [h('strong', {}, 'Paridad correcta: '), `hay ${unos} unos, como se esperaba con paridad ${tipo}.`])
        : [h('strong', {}, 'Error detectado: '), `llegaron ${unos} unos y con paridad ${tipo} tendría que ser ${tipo === 'par' ? 'par' : 'impar'}. El módulo de E/S pide que se repita.`]));
  };
  letra.addEventListener('input', () => { preparar(); pintar(); });
  preparar();
  pintar();
  return widget('El bit de paridad',
    ayuda('A los 7 bits de un carácter ASCII se les agrega un octavo bit (el primero, resaltado) para que la cantidad de unos sea par o impar. Tocá bits de la fila “Llega” para simular errores en la transmisión.'),
    h('div', { class: 'fila-campos' }, campo('Carácter', letra)),
    segmentado([['par', 'Paridad par'], ['impar', 'Paridad impar']], tipo, (v) => { tipo = v; preparar(); pintar(); }, 'Tipo de paridad'),
    salida);
}

// ——— Lección 2: las tres técnicas ———

// Modelo simple, en unidades de tiempo: el periférico tarda T por palabra; mover una palabra cuesta 1;
// atender una interrupción cuesta 1 más; el DMA se programa en 2 y roba un ciclo de bus por palabra.
function lineasDeTiempo(n, T) {
  const programada = []; const interrupciones = []; const dma = [];
  for (let i = 0; i < n; i++) { programada.push(['espera', T], ['es', 1]); }
  for (let i = 0; i < n; i++) { interrupciones.push(['util', T], ['int', 1], ['es', 1]); }
  dma.push(['es', 2]);
  for (let i = 0; i < n; i++) { dma.push(['util', T + 1], ['robo', 0.4]); }
  dma.push(['int', 1]);
  return { programada, interrupciones, dma };
}
const NOMBRES_TRAMO = { espera: 'consulta el estado (espera activa)', es: 'mueve datos o programa la E/S', util: 'ejecuta otro trabajo útil', int: 'atiende la interrupción', robo: 'cede el bus al DMA (robo de ciclo)' };

function tresTecnicas() {
  const palabras = h('input', { type: 'range', min: '1', max: '8', value: '4', 'aria-label': 'Palabras a transferir' });
  const salida = h('div');
  const pintar = () => {
    const n = Number(palabras.value);
    const lineas = lineasDeTiempo(n, 4);
    const total = Math.max(...Object.values(lineas).map((l) => l.reduce((a, [, d]) => a + d, 0)));
    const carril = (nombre, tramos) => {
      const ocupada = tramos.filter(([t]) => t !== 'util').reduce((a, [, d]) => a + d, 0);
      const duracion = tramos.reduce((a, [, d]) => a + d, 0);
      return h('div', { class: 'carril' }, h('p', { class: 'carril-nombre' }, nombre, h('span', {}, `CPU ocupada en E/S: ${Math.round((100 * ocupada) / duracion)} %`)),
        h('div', { class: 'carril-pista' }, tramos.map(([t, d]) => h('span', { class: `franja ${t}`, style: `width:${(100 * d) / total}%`, title: NOMBRES_TRAMO[t] }))));
    };
    vaciar(salida,
      carril('E/S programada', lineas.programada), carril('E/S por interrupciones', lineas.interrupciones), carril('DMA', lineas.dma),
      h('ul', { class: 'leyenda-tramos' }, Object.entries(NOMBRES_TRAMO).map(([t, d]) => h('li', {}, h('span', { class: `franja ${t}` }), d))));
  };
  palabras.addEventListener('input', pintar);
  pintar();
  return widget('Tres maneras de traer las mismas palabras',
    ayuda('Lo que hace la CPU mientras un periférico lento entrega palabras. Es un modelo simplificado: lo que importa es la proporción de cada color.'),
    campo('Palabras a transferir', palabras), salida);
}

// ——— Lección 3: discos, SSD y RAID ———

function disco() {
  const platos = numero('8', { 'aria-label': 'Platos', inputmode: 'numeric' });
  const pistas = numero('5000', { 'aria-label': 'Pistas por cara', inputmode: 'numeric' });
  const sectores = numero('1000', { 'aria-label': 'Sectores por pista', inputmode: 'numeric' });
  const tamSector = numero('512', { 'aria-label': 'Bytes por sector', inputmode: 'numeric' });
  const dibujo = h('div', { class: 'disco-dibujo' });
  const salida = h('div', { 'aria-live': 'polite' });
  let elegido = { pista: 1, sector: 2 };
  const pintar = () => {
    const P = Number(platos.value) * 2;
    const T = Number(pistas.value);
    const S = Number(sectores.value);
    const N = Number(tamSector.value);
    if (![P, T, S, N].every((x) => x > 0)) { vaciar(salida, h('p', { class: 'instr-error' }, 'Revisá los valores.')); return; }
    const C = N * S * T * P;
    vaciar(salida,
      formula(`C = N × S × T × P = ${fmt(N)} × ${fmt(S)} × ${fmt(T)} × ${fmt(P)} = ${fmt(C)} bytes`),
      h('p', { class: 'cod-resumen' }, `= ${fmt(C / 2 ** 30, 2)} GB (con 1 GB = 2³⁰ bytes) ≈ ${fmt(C / 1e9, 2)} GB de fabricante (10⁹ bytes)`),
      h('p', { class: 'nota-caja' }, `${Number(platos.value)} platos con todas sus caras útiles son ${P} caras.`));
    // Un dibujo esquemático: 4 pistas y 8 sectores, para ver qué es cada cosa.
    const piezas = [];
    const cx = 120; const cy = 120;
    for (let p = 0; p < 4; p++) {
      for (let k = 0; k < 8; k++) {
        const r1 = 30 + p * 22; const r2 = r1 + 20;
        const a1 = (k * Math.PI) / 4; const a2 = a1 + Math.PI / 4 - 0.04;
        const pt = (r, a) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
        const activo = elegido.pista === p && elegido.sector === k;
        piezas.push(s('path', { class: `sector${activo ? ' elegido' : ''}${elegido.pista === p && !activo ? ' pista' : ''}`, d: `M${pt(r1, a1)} L${pt(r2, a1)} A${r2},${r2} 0 0 1 ${pt(r2, a2)} L${pt(r1, a2)} A${r1},${r1} 0 0 0 ${pt(r1, a1)} Z`, onclick: () => { elegido = { pista: p, sector: k }; pintar(); } }));
      }
    }
    piezas.push(s('circle', { class: 'eje', cx, cy, r: 12 }));
    vaciar(dibujo, s('svg', { viewBox: '0 0 240 240', role: 'img', 'aria-label': 'Una cara del disco con pistas y sectores' }, piezas),
      h('p', {}, h('strong', {}, `Pista ${elegido.pista}, sector ${elegido.sector}. `), 'Una pista es un anillo; un sector, un pedazo de pista (típicamente de 512 bytes). Las pistas en la misma posición de todas las caras forman un cilindro.'));
  };
  [platos, pistas, sectores, tamSector].forEach((x) => x.addEventListener('input', pintar));
  pintar();
  return widget('Capacidad de un disco (ejercicio 4)',
    ayuda('El dibujo muestra pocas pistas para que se vean; tocá un sector. Los números de abajo son los del ejercicio 4.'),
    dibujo, h('div', { class: 'fila-campos' }, campo('Platos', platos), campo('Pistas por cara (T)', pistas), campo('Sectores por pista (S)', sectores), campo('Bytes por sector (N)', tamSector)), salida);
}

const CELDAS = { slc: ['SLC', 1], mlc: ['MLC', 2], tlc: ['TLC', 3] };

function nivelesDeCelda() {
  let tipo = 'mlc';
  const salida = h('div');
  const pintar = () => {
    const [nombre, bits] = CELDAS[tipo];
    const estados = 2 ** bits;
    vaciar(salida,
      h('div', { class: 'niveles' }, Array.from({ length: estados }, (_, i) => h('div', { class: 'nivel', style: `--h:${((i + 1) * 100) / estados}%` }, h('span', {}, i.toString(2).padStart(bits, '0'))))),
      h('p', { class: 'cod-resumen' }, `${nombre}: ${bits} bit${bits > 1 ? 's' : ''} por celda, ${estados} niveles de tensión distintos.`),
      h('p', { class: 'nota-caja' }, bits === 1 ? 'Un solo umbral: es la más confiable y la más cara, típica de servidores.' : 'Más niveles en el mismo rango de tensión: entra más información, pero los niveles quedan más cerca entre sí y la celda dura menos.'));
  };
  pintar();
  return widget('Bits por celda en una memoria Flash', segmentado(Object.entries(CELDAS).map(([k, [n]]) => [k, n]), tipo, (v) => { tipo = v; pintar(); }, 'Tipo de celda'), salida);
}

export const RAIDS = {
  0: { nombre: 'RAID 0', resumen: 'Tiras distribuidas, sin redundancia.', tolera: 0 },
  1: { nombre: 'RAID 1', resumen: 'Espejo: cada dato se escribe en dos discos.', tolera: 1 },
  3: { nombre: 'RAID 3', resumen: 'Tiras de un byte, con un disco dedicado a paridad.', tolera: 1 },
  4: { nombre: 'RAID 4', resumen: 'Bloques independientes, con un disco dedicado a paridad.', tolera: 1 },
  5: { nombre: 'RAID 5', resumen: 'Bloques con la paridad distribuida en todos los discos.', tolera: 1 },
  6: { nombre: 'RAID 6', resumen: 'Doble paridad distribuida: soporta dos discos rotos.', tolera: 2 },
};

export function disposicionRaid(nivel, n) {
  const filas = 4;
  const discos = Array.from({ length: n }, () => []);
  let d = 0;
  for (let f = 0; f < filas; f++) {
    if (nivel === 0) for (let k = 0; k < n; k++) discos[k].push(`D${d++}`);
    else if (nivel === 1) for (let k = 0; k < n; k += 2) { discos[k].push(`D${d}`); if (k + 1 < n) discos[k + 1].push(`D${d}`); d++; }
    else if (nivel === 3 || nivel === 4) { for (let k = 0; k < n - 1; k++) discos[k].push(nivel === 3 ? `b${d++}` : `D${d++}`); discos[n - 1].push(`P${f}`); }
    else if (nivel === 5) { const p = n - 1 - (f % n); for (let k = 0; k < n; k++) discos[k].push(k === p ? `P${f}` : `D${d++}`); }
    else { const p = n - 1 - (f % n); const q = (p + 1) % n; for (let k = 0; k < n; k++) discos[k].push(k === p ? `P${f}` : k === q ? `Q${f}` : `D${d++}`); }
  }
  return discos;
}

function raid() {
  let nivel = 5;
  let n = 4;
  const tam = numero('2', { 'aria-label': 'TB por disco', inputmode: 'decimal' });
  let rotos = new Set();
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    if (nivel === 1 && n % 2) n = 4;
    if (nivel === 6 && n < 4) n = 4;
    const t = Number(String(tam.value).replace(',', '.'));
    const discos = disposicionRaid(nivel, n);
    const util = nivel === 0 ? n : nivel === 1 ? n / 2 : nivel === 6 ? n - 2 : n - 1;
    const r = RAIDS[nivel];
    let sobrevive;
    if (nivel === 1) sobrevive = [...Array(n / 2).keys()].every((p) => !(rotos.has(2 * p) && rotos.has(2 * p + 1)));
    else sobrevive = rotos.size <= r.tolera;
    vaciar(salida,
      h('div', { class: 'raid' }, discos.map((bloques, k) => h('button', {
        type: 'button', class: `raid-disco${rotos.has(k) ? ' roto' : ''}`, 'aria-pressed': String(rotos.has(k)), 'aria-label': `Disco ${k}${rotos.has(k) ? ', roto' : ''}. Tocá para ${rotos.has(k) ? 'repararlo' : 'romperlo'}`,
        onclick: () => { if (rotos.has(k)) rotos.delete(k); else rotos.add(k); pintar(); },
      }, h('span', { class: 'raid-nombre' }, `Disco ${k}`), bloques.map((b) => h('span', { class: `raid-bloque ${b[0] === 'P' || b[0] === 'Q' ? 'paridad' : nivel === 1 ? 'espejo' : ''}` }, b))))),
      h('p', { class: 'cod-resumen' }, `${r.nombre}: ${r.resumen} Capacidad útil: ${util} de ${n} discos = ${Number.isFinite(t) ? fmt(util * t, 2) : '—'} TB. Soporta ${nivel === 1 ? `al menos 1 disco roto (hasta ${n / 2} si son de pares distintos)` : `${r.tolera} disco${r.tolera === 1 ? '' : 's'} roto${r.tolera === 1 ? '' : 's'}`}.`),
      rotos.size ? h('p', { class: `devolucion ${sobrevive ? 'ok' : 'mal'}` }, sobrevive
        ? [h('strong', {}, 'Los datos se salvan: '), nivel === 1 ? 'cada bloque perdido tiene su copia en el espejo.' : 'lo que falta se reconstruye con la paridad y los demás discos.']
        : [h('strong', {}, 'Se perdieron datos: '), nivel === 0 ? 'RAID 0 no tiene redundancia; un disco roto alcanza.' : 'se rompieron más discos de los que la redundancia cubre.']) : null);
  };
  tam.addEventListener('input', pintar);
  pintar();
  return widget('RAID: repartir y proteger los datos (ejercicios 7 y 8)',
    ayuda('Elegí un nivel y tocá los discos para romperlos. D son datos, P y Q paridades. Con 4 discos de 2 TB tenés el ejercicio 8.'),
    segmentado(Object.entries(RAIDS).map(([k, v]) => [Number(k), v.nombre]), nivel, (v) => { nivel = v; rotos = new Set(); pintar(); }, 'Nivel de RAID'),
    segmentado([[4, '4 discos'], [5, '5 discos'], [6, '6 discos']], n, (v) => { n = v; rotos = new Set(); pintar(); }, 'Cantidad de discos'),
    h('div', { class: 'fila-campos' }, campo('TB por disco', tam)), salida);
}

export const lecciones = [
  {
    id: 'modulo', titulo: 'El módulo de entrada/salida',
    resumen: 'La CPU y la memoria no se conectan directo con los periféricos: son demasiado distintos y demasiado lentos. En el medio está el módulo de E/S, que traduce, coordina, guarda datos de paso y detecta errores.',
    objetivos: ['Explicar por qué hace falta un módulo de E/S.', 'Enumerar y describir sus funciones.', 'Usar el bit de paridad para detectar errores.'],
    previas: ['tp9/jerarquia', 'tp2/codigos'],
    contenido: () => [
      seccion('brecha', 'La brecha de velocidades',
        r('Una CPU moderna opera en sub-nanosegundos: a 4 GHz, un ciclo dura 0,25 ns. Un acceso a la DRAM tarda unos 70 ns. Los periféricos tardan muchísimo más, y además cada uno tiene su velocidad, su formato de datos y su modo de operar.'),
        escalaDeTiempos()),
      seccion('modulo', 'Qué es el módulo de E/S',
        r('Junto con la CPU y la memoria, es el tercer elemento clave de una computadora. Contiene la lógica para comunicar al periférico con el bus: por un lado se conecta con la CPU y la memoria a través del bus del sistema, y por el otro con los periféricos mediante enlaces de datos específicos, por donde intercambia señales de control, de estado y datos.'),
        definiciones([
          ['Control y temporización', 'Coordina el tráfico entre los recursos internos (CPU, memoria, bus) y los dispositivos externos.'],
          ['Comunicación con el procesador', 'Decodifica órdenes que llegan por el bus de control (por ejemplo, “leer sector”), intercambia datos por el bus de datos, informa su estado (“ocupado”, “preparado”) y reconoce la dirección de cada dispositivo.'],
          ['Comunicación con el dispositivo', 'Intercambia órdenes, datos e información de estado con el periférico.'],
          ['Almacenamiento temporal', 'Guarda los datos de paso: los recibe rápido de la memoria y los entrega a la velocidad que acepta el periférico, sin tener ocupada a la memoria.'],
          ['Detección de errores', 'Defectos mecánicos o eléctricos (papel atascado, pista dañada) y bits que cambian en la transmisión, que se detectan con el bit de paridad.'],
        ]),
        paridad()),
    ],
    comprobar: [
      { p: '¿Por qué la CPU no se conecta directo con los periféricos?', o: ['Porque son de otra marca', 'Porque tienen velocidades, formatos y modos de operación muy distintos', 'Porque no tienen dirección'], c: 1, e: 'El módulo de E/S hace de interfaz.' },
      { p: 'Con paridad par, el carácter 1000001 lleva el bit de paridad…', o: ['0', '1', 'No lleva'], c: 0, e: 'Ya tiene dos unos: la cantidad es par.' },
      { p: '¿Detecta la paridad dos bits cambiados?', o: ['Sí', 'No: la cantidad de unos sigue siendo par o impar', 'Solo con paridad impar'], c: 1, e: 'Detecta una cantidad impar de errores.' },
    ],
  },
  {
    id: 'tecnicas', titulo: 'E/S programada, por interrupciones y DMA',
    resumen: 'Tres formas de mover datos entre un periférico y la memoria, de la que más tiene ocupada a la CPU a la que menos: preguntar todo el tiempo, esperar que avisen o delegar en otro procesador.',
    objetivos: ['Explicar cómo funciona cada técnica.', 'Comparar cuánto ocupa a la CPU cada una.', 'Explicar el robo de ciclo del DMA.'],
    previas: ['tp10/modulo'],
    contenido: () => [
      seccion('programada', 'E/S programada',
        r('La E/S se hace bajo el control directo y continuo del programa. Cuando la CPU encuentra una instrucción de E/S, manda una orden al módulo, que la ejecuta y activa sus bits de estado. El módulo no interrumpe: es la CPU la que tiene que comprobar su estado periódicamente hasta que termine.'),
        confusion('Espera activa',
          r('Durante ese ciclo de comprobación de estado (polling) la CPU queda ocupada sin hacer nada útil, hasta que la palabra está disponible en el registro de datos del módulo.'))),
      seccion('interrupciones', 'E/S por interrupciones',
        r('El programa da la orden de E/S y la CPU sigue haciendo trabajo útil. Cuando el módulo termina, el hardware interrumpe a la CPU para avisarle. Así se eliminan las esperas innecesarias, aunque cada palabra sigue pasando por la CPU.')),
      seccion('dma', 'Acceso directo a memoria (DMA)',
        r('Es la técnica eficiente para grandes volúmenes de datos. Requiere un módulo DMA en el bus del sistema, un procesador de E/S específico que toma el control de la transferencia y mueve el bloque completo directamente entre el periférico y la memoria, sin pasar por la CPU.'),
        r('Para usar el bus, fuerza a la CPU a suspenderse por un momento: es el robo de ciclo de bus. Al terminar, el módulo DMA interrumpe a la CPU. La CPU interviene solo al principio y al final.'),
        tresTecnicas(),
        tabla(['', 'Programada', 'Interrupciones', 'DMA'], [
          ['¿Quién mueve los datos?', 'La CPU', 'La CPU', 'El módulo DMA'],
          ['¿Cómo sabe la CPU que terminó?', 'Pregunta una y otra vez', 'La interrumpen por cada dato', 'La interrumpen al final del bloque'],
          ['La CPU queda libre', 'No', 'Entre dato y dato', 'Casi todo el tiempo'],
          ['Conviene para', 'Dispositivos simples', 'Dispositivos lentos', 'Bloques grandes (discos)'],
        ])),
    ],
    comprobar: [
      { p: '¿En qué técnica la CPU espera activamente?', o: ['Programada', 'Interrupciones', 'DMA'], c: 0, e: 'Consulta el estado del módulo hasta que termina.' },
      { p: 'En DMA, ¿cuándo interviene la CPU?', o: ['En cada palabra', 'Solo al principio y al final', 'Nunca'], c: 1, e: 'Programa la transferencia y recibe la interrupción final.' },
      { p: '¿Qué es el robo de ciclo?', o: ['Un error de la CPU', 'El DMA usa el bus y la CPU se suspende un momento', 'Una interrupción por software'], c: 1, e: 'Mientras el DMA usa el bus, la CPU no puede.' },
    ],
  },
  {
    id: 'almacenamiento', titulo: 'Discos, SSD y RAID',
    resumen: 'El disco magnético guarda datos en pistas y sectores de platos que giran; el SSD, en celdas de memoria Flash sin partes móviles. Y con RAID, varios discos trabajan como uno solo, más rápido o más seguro.',
    objetivos: ['Describir un disco magnético y calcular su capacidad.', 'Explicar cómo funciona un SSD y sus tipos.', 'Comparar los niveles de RAID por capacidad y tolerancia a fallos.'],
    previas: ['tp10/tecnicas', 'tp9/rom-ram'],
    contenido: () => [
      seccion('hdd', 'El disco magnético',
        r('Tiene una pila de platos de material no magnético (aluminio o vidrio) cubiertos por un material magnetizable, montados sobre un eje que gira entre 3600 y 15000 RPM, y una cabeza de lectura y escritura por cara, en un brazo móvil.'),
        definiciones([
          ['Pista', 'Cada uno de los anillos concéntricos de una cara.'],
          ['Sector', 'Una parte de una pista; típicamente de 512 bytes.'],
          ['Cilindro', 'El conjunto de pistas en la misma posición en todas las caras.'],
          ['Zona', 'Las pistas con la misma cantidad de sectores. Las de afuera tienen más sectores que las del centro.'],
        ]),
        r('Si el disco tiene una única zona, su capacidad es:'),
        formula('C = N × S × T × P   (bytes por sector × sectores por pista × pistas por cara × caras)'),
        disco()),
      seccion('ssd', 'El disco de estado sólido',
        r('Un SSD no tiene partes móviles: guarda la información en memoria Flash NAND, la evolución de la EEPROM que usan los pendrives y las tarjetas. Tiene dos zonas: una que guarda todo aunque se corte la corriente y otra, más chica, que hace de caché. Un controlador coordina todo y reparte los datos en varios bloques que trabajan como un RAID en miniatura.'),
        definiciones([
          ['Por conexión', 'SATA: el mismo conector que un disco rígido. PCIe: se conecta a un puerto PCI Express como una tarjeta interna.'],
          ['Por tecnología', 'SLC (1 bit por celda), MLC (2 bits, 4 estados) y TLC (3 bits, 8 estados).'],
        ]),
        nivelesDeCelda(),
        tabla(['', 'Disco magnético', 'SSD'], [
          ['Velocidad', 'Tiene que mover el cabezal y esperar el giro', 'Mucho más rápido en búsquedas y lecturas'],
          ['Golpes y vibraciones', 'Sensible: tiene partes móviles', 'Resistente'],
          ['Consumo y ruido', 'Mayores', 'Menores; se calienta menos y dura más'],
          ['Precio por GB', 'Más barato', 'Más caro'],
          ['Con el uso', 'Conviene desfragmentar', 'No hace falta desfragmentar; puede perder algo de velocidad con el tiempo'],
        ], { titulo: 'Ventajas y desventajas (ejercicio 6)' })),
      seccion('raid', 'RAID',
        r('RAID (redundant array of independent disks) usa varios discos en paralelo que el sistema operativo ve como un solo disco lógico. Busca más velocidad de transferencia, más capacidad y, salvo el nivel 0, tolerancia a fallos con información redundante. Los niveles no son una jerarquía: son métodos distintos.'),
        raid(),
        nota('RAID 1 no aparece en las diapositivas, pero sí en el TP. Con 4 discos de 2 TB en espejo quedan 4 TB útiles; en RAID 5, 6 TB, tolerando un disco roto en los dos casos. Si importa aprovechar la capacidad, RAID 5 es más eficiente. RAID 2 y 3 casi no se usan, porque calcular el control de errores en cada transmisión los vuelve lentos.')),
    ],
    comprobar: [
      { p: '¿Qué es un cilindro?', o: ['Un plato', 'Las pistas en la misma posición de todas las caras', 'Un sector de 512 bytes'], c: 1, e: 'Se lee sin mover el brazo, con todas las cabezas.' },
      { p: 'Un disco tiene 8 platos con todas sus caras útiles. ¿Cuántas caras son?', o: ['8', '16', '4'], c: 1, e: 'Cada plato tiene dos caras.' },
      { p: '¿Qué RAID no tiene redundancia?', o: ['RAID 0', 'RAID 1', 'RAID 5'], c: 0, e: 'Reparte los datos para ganar velocidad, pero un disco roto alcanza para perderlos.' },
    ],
  },
];
