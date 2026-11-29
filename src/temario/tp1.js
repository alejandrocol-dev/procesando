// TP 1: visión general, evolución de las computadoras y unidades de información.

import { h, vaciar } from '../nucleo/dom.js';
import { seccion, r, lista, confusion, clave, tabla, nota, widget, ayuda, definiciones, formula } from './redaccion.js';
import { segmentado, campo, numero, fmt, sup } from '../widgets/comunes.js';

// ——— Lección 1: la estructura, de afuera hacia adentro ———

const NIVELES = {
  computadora: {
    nombre: 'Computadora', marco: 'La computadora',
    piezas: [
      { id: 'cpu', nombre: 'CPU', baja: 'cpu', texto: 'Unidad Central de Procesamiento: controla el funcionamiento del computador y lleva a cabo el procesamiento de datos.' },
      { id: 'mem', nombre: 'Memoria principal', texto: 'Almacena datos e instrucciones. En el modelo de Von Neumann, ambos conviven en la misma memoria.' },
      { id: 'es', nombre: 'Entrada/Salida', texto: 'Transfiere datos entre el computador y el mundo exterior: teclado, pantalla, discos, red.' },
      { id: 'bus', nombre: 'Sistema de interconexión', texto: 'Comunica la CPU, la memoria y la E/S. Lo hace con buses: caminos de comunicación compartidos entre dos o más dispositivos.' },
    ],
  },
  cpu: {
    nombre: 'CPU', marco: 'Adentro de la CPU',
    piezas: [
      { id: 'uc', nombre: 'Unidad de Control', baja: 'uc', texto: 'Controla el funcionamiento de la CPU y, por lo tanto, de la computadora: decide qué hace cada parte en cada momento.' },
      { id: 'alu', nombre: 'ALU', texto: 'Unidad Aritmético-Lógica: lleva a cabo el procesamiento de datos (sumas, restas, AND, OR…).' },
      { id: 'reg', nombre: 'Registros', texto: 'El almacenamiento interno de la CPU: pocos, pequeños y muy rápidos.' },
      { id: 'int', nombre: 'Interconexiones de la CPU', texto: 'Comunican la Unidad de Control, la ALU y los registros entre sí.' },
    ],
  },
  uc: {
    nombre: 'Unidad de Control', marco: 'Adentro de la Unidad de Control',
    piezas: [
      { id: 'seq', nombre: 'Lógica secuencial', texto: 'Circuitos que avanzan paso a paso al ritmo del reloj y generan las señales de control en el orden correcto.' },
      { id: 'rd', nombre: 'Registros y decodificadores', texto: 'Guardan la instrucción que se ejecuta y la decodifican para saber qué señales activar.' },
      { id: 'mc', nombre: 'Memoria de control', texto: 'En las unidades microprogramadas, guarda los microprogramas que dicen qué señales activar para cada instrucción.' },
    ],
  },
};

function zoomEstructura() {
  let nivel = 'computadora';
  let elegida = null;
  const migas = h('p', { class: 'zoom-migas' });
  const marco = h('div', { class: 'zoom-marco' });
  const ficha = h('div', { class: 'zoom-ficha', 'aria-live': 'polite' });

  function pintar() {
    const n = NIVELES[nivel];
    const camino = nivel === 'computadora' ? ['computadora'] : nivel === 'cpu' ? ['computadora', 'cpu'] : ['computadora', 'cpu', 'uc'];
    migas.replaceChildren(...camino.flatMap((c, i) => [i ? ' › ' : '', i < camino.length - 1
      ? h('button', { type: 'button', class: 'boton-texto', onclick: () => { nivel = c; elegida = null; pintar(); } }, NIVELES[c].nombre)
      : h('strong', {}, NIVELES[c].nombre)]));
    marco.dataset.nivel = nivel;
    marco.replaceChildren(h('p', { class: 'zoom-rotulo' }, n.marco), h('div', { class: 'zoom-piezas' }, n.piezas.map((p) => h('button', {
      type: 'button', class: `zoom-pieza pieza-${p.id}${elegida === p.id ? ' elegida' : ''}`,
      onclick: () => { if (elegida === p.id && p.baja) { nivel = p.baja; elegida = null; } else elegida = p.id; pintar(); },
    }, h('span', { class: 'zoom-pieza-nombre' }, p.nombre), p.baja ? h('span', { class: 'zoom-pieza-mas' }, 'tocá de nuevo para entrar') : null))));
    const p = n.piezas.find((x) => x.id === elegida);
    vaciar(ficha, p ? [h('p', { class: 'zoom-ficha-titulo' }, p.nombre), h('p', {}, p.texto),
      p.baja ? h('button', { type: 'button', class: 'boton chico', onclick: () => { nivel = p.baja; elegida = null; pintar(); } }, `Entrar a ${p.nombre}`) : null]
      : h('p', { class: 'zoom-ficha-vacia' }, 'Tocá un componente para ver qué hace. La CPU y la Unidad de Control tienen piezas adentro.'));
  }
  pintar();
  return widget('La estructura, de afuera hacia adentro', migas, h('div', { class: 'zoom' }, marco, ficha));
}

const AFIRMACIONES = [
  ['¿Existe una instrucción para multiplicar?', 'arq', 'Es visible para el programador: cambia qué programas puede escribir.'],
  ['¿Hay un circuito multiplicador o se multiplica con sumas sucesivas?', 'org', 'Al programador le da igual: la instrucción es la misma, cambia cómo se implementa.'],
  ['Cuántos bits se usan para representar un entero', 'arq', 'Define qué valores puede manejar un programa.'],
  ['Qué tecnología de memoria se usa', 'org', 'Es una decisión de implementación invisible al programador.'],
  ['Las técnicas de direccionamiento de memoria', 'arq', 'El programador las usa al escribir cada acceso a memoria.'],
  ['Las señales de control internas de la CPU', 'org', 'Son parte de cómo se implementa, no de lo que ve el programa.'],
];

function arquitecturaUOrganizacion() {
  const lista = h('ol', { class: 'clasificar' }, AFIRMACIONES.map(([texto, correcta, porque]) => {
    const devolucion = h('p', { class: 'clasificar-devolucion', 'aria-live': 'polite' });
    const botones = [['arq', 'Arquitectura'], ['org', 'Organización']].map(([v, t]) => h('button', {
      type: 'button', class: 'chip-boton',
      onclick: () => {
        botones.forEach((b) => { b.disabled = true; });
        const ok = v === correcta;
        devolucion.className = `clasificar-devolucion ${ok ? 'ok' : 'mal'}`;
        devolucion.replaceChildren(h('strong', {}, ok ? 'Bien: ' : `Es ${correcta === 'arq' ? 'arquitectura' : 'organización'}: `), porque);
      },
    }, t));
    return h('li', {}, h('p', {}, texto), h('div', { class: 'clasificar-botones' }, botones), devolucion);
  }));
  return widget('¿Arquitectura u organización?', ayuda('Para cada característica, decidí si la ve el programador (arquitectura) o si es una decisión de implementación (organización).'), lista);
}

// ——— Lección 2: generaciones y niveles ———

const GENERACIONES = [
  { id: 'g0', nombre: 'Generación cero', periodo: 'hasta 1945', tecnologia: 'Dispositivos mecánicos', programacion: 'No hay programa: la máquina hace una sola cosa.',
    hitos: [['25 000 a. C.', 'Hueso con 55 cortes en grupos de cinco: una forma rudimentaria de contar.'], ['Antigüedad', 'Ábaco romano y chino.'], ['siglo XVII', 'Pascal construye una calculadora mecánica para operaciones aritméticas básicas.'], ['siglo XIX', 'Babbage diseña la máquina diferencial, que evalúa polinomios por diferencias finitas: la primera calculadora automática.']] },
  { id: 'g1', nombre: 'Primera generación', periodo: '1940-1955', tecnologia: 'Tubos de vacío (y antes, relés electromecánicos)', programacion: 'Lenguaje máquina en binario; sin sistemas operativos. En 1950 aparecen las tarjetas perforadas.',
    hitos: [['1944', 'Colossus (Turing y su equipo, Inglaterra), para descifrar códigos.'], ['1945', 'EDVAC: la primera con programa almacenado.'], ['1946', 'ENIAC (Eckert y Mauchly): primera computadora electrónica de propósito general. Trabajaba en decimal y se programaba recableando.'], ['1949-1952', 'IAS (Von Neumann, Princeton): programa almacenado y propósito general.']] },
  { id: 'g2', nombre: 'Segunda generación', periodo: '1955-1965', tecnologia: 'Transistores: más chicos, baratos y fríos que los tubos', programacion: 'Lenguajes de alto nivel (Fortran 1957, Cobol 1959, Algol 1960), procesamiento por lotes y tarjetas perforadas.',
    hitos: [['1954', 'TRADIC (Laboratorios Bell): el primer computador digital transistorizado.'], ['1959', 'IBM 1401: 4 KB ampliables a 16 KB, para tareas comerciales.'], ['1962', 'IBM 7094: orientada al cálculo científico.'], ['—', 'Se separan los roles: diseñadores, constructores, programadores, operadores y mantenimiento.']] },
  { id: 'g3', nombre: 'Tercera generación', periodo: '1965-1980', tecnologia: 'Circuitos integrados (SSI, luego MSI)', programacion: 'Multiprogramación, tiempo compartido, memoria virtual y compiladores más inteligentes.',
    hitos: [['1964', 'IBM 360: la primera familia de computadoras compatibles en software (hacia arriba, no hacia abajo).'], ['1964', 'DEC PDP-8: la minicomputadora, chica y barata, con estructura de bus.'], ['1971', 'Intel 4004: toda la CPU en un chip, nace el microprocesador.'], ['1974', 'Intel 8080: primer microprocesador de uso general, de 8 bits.']] },
  { id: 'g4', nombre: 'Cuarta generación', periodo: 'desde 1980', tecnologia: 'LSI (más de mil componentes por chip) y VLSI (más de diez mil)', programacion: 'Computadoras personales, multitarea, procesamiento en paralelo y redes. En 1991 nace Linux.',
    hitos: [['1985', 'Intel 80386: 32 bits y multitarea.'], ['—', 'Intel 80486: incorpora la memoria caché.'], ['—', 'Pentium: técnicas superescalares, más de una instrucción por ciclo. Es un diseño CISC.'], ['hoy', 'Varios núcleos por chip, cachés multinivel y procesadores para cada tipo de equipo (TP 11).']] },
];

function lineaDeTiempo() {
  let actual = 'g1';
  const detalle = h('div', { class: 'linea-detalle', 'aria-live': 'polite' });
  const pintar = () => {
    const g = GENERACIONES.find((x) => x.id === actual);
    vaciar(detalle,
      h('p', { class: 'linea-periodo' }, g.periodo),
      h('h3', {}, g.nombre),
      definiciones([['Tecnología', g.tecnologia], ['Programación', g.programacion]]),
      h('ol', { class: 'linea-hitos' }, g.hitos.map(([anio, texto]) => h('li', {}, h('span', { class: 'linea-anio' }, anio), h('span', {}, texto)))));
  };
  pintar();
  return widget('Las generaciones, una por una',
    h('div', { class: 'linea' }, GENERACIONES.map((g, i) => h('button', {
      type: 'button', class: 'linea-hito', 'aria-pressed': String(g.id === actual),
      onclick: (e) => { actual = g.id; e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); pintar(); },
    }, h('span', { class: 'linea-num' }, String(i)), h('span', { class: 'linea-nombre' }, g.nombre.replace(' generación', ''))))),
    detalle);
}

const NIVELES_MAQUINA = [
  ['Usuario', 'Programas de aplicación: procesadores de texto, planillas, juegos. Es el nivel con el que más interactuamos.', 'Lo usás'],
  ['Lenguajes de alto nivel', 'El programador ve tipos de datos e instrucciones del lenguaje, sin saber cómo la máquina los representa.', 'Lo traduce el compilador'],
  ['Assembler y lenguaje máquina', 'El compilador traduce a assembler (simbólico) y el ensamblador a código máquina, lo único que la máquina entiende. Acá se ven los registros y las instrucciones (TP 4 y 5).', 'Lo traduce el ensamblador'],
  ['Control', 'La Unidad de Control interpreta las instrucciones de máquina una a una y ordena las transferencias entre registros. Puede ser microprogramada o cableada (TP 8).', 'Lo interpreta la UC'],
  ['Unidades funcionales', 'Registros, ALU y memoria principal: hacia y desde ellas se mueve la información (TP 7).', 'Lo arman los circuitos'],
  ['Circuitos lógicos', 'Compuertas que implementan operaciones lógicas de bajo nivel y con las que se construyen las unidades funcionales (TP 3 y 6).', 'Los arman los transistores'],
  ['Transistores y cables', 'El nivel físico: con transistores y cables se construyen las compuertas.', 'Electrónica'],
];

function escaleraDeNiveles() {
  let elegido = 2;
  const detalle = h('div', { class: 'escalera-detalle', 'aria-live': 'polite' });
  const botones = NIVELES_MAQUINA.map(([nombre], i) => h('button', {
    type: 'button', class: 'escalera-nivel', style: `--i:${i}`, 'aria-pressed': String(i === elegido),
    onclick: () => { elegido = i; pintar(); },
  }, h('span', { class: 'escalera-num' }, String(NIVELES_MAQUINA.length - i)), nombre));
  function pintar() {
    botones.forEach((b, i) => b.setAttribute('aria-pressed', String(i === elegido)));
    const [nombre, texto, quien] = NIVELES_MAQUINA[elegido];
    vaciar(detalle, h('p', { class: 'escalera-quien' }, quien), h('h3', {}, nombre), h('p', {}, texto));
  }
  pintar();
  return widget('Los niveles de máquina', h('div', { class: 'escalera' }, h('div', { class: 'escalera-niveles' }, h('span', { class: 'escalera-eje arriba' }, 'Superior'), botones, h('span', { class: 'escalera-eje abajo' }, 'Inferior')), detalle));
}

// ——— Lección 3: unidades de información ———

const UNIDADES_INFO = [['bit', 'bits', 1 / 8], ['B', 'bytes', 1], ['KB', 'KB', 2 ** 10], ['MB', 'MB', 2 ** 20], ['GB', 'GB', 2 ** 30], ['TB', 'TB', 2 ** 40]];
const leerNumero = (t) => Number(String(t).trim().replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
const lindo = (x) => {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  if (Math.abs(x) >= 1) return fmt(x, 6);
  const d = Math.min(14, Math.max(4, -Math.floor(Math.log10(Math.abs(x))) + 5));
  return fmt(x, d);
};

function conversorDeUnidades() {
  const valor = numero('125', { 'aria-label': 'Cantidad' });
  const unidad = h('select', { 'aria-label': 'Unidad' }, UNIDADES_INFO.map(([id, n]) => h('option', { value: id, selected: id === 'KB' }, n)));
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const x = leerNumero(valor.value);
    const u = UNIDADES_INFO.find(([id]) => id === unidad.value);
    if (!Number.isFinite(x) || x < 0) { vaciar(salida, h('p', { class: 'instr-error' }, 'Escribí una cantidad, por ejemplo 125 o 0,15.')); return; }
    const bytes = x * u[2];
    vaciar(salida,
      h('ol', { class: 'cadena' }, UNIDADES_INFO.map(([id, n, f], i) => h('li', { class: id === u[0] ? 'origen' : '' },
        h('span', { class: 'cadena-valor' }, lindo(bytes / f)), h('span', { class: 'cadena-unidad' }, n),
        i < UNIDADES_INFO.length - 1 ? h('span', { class: 'cadena-paso', 'aria-hidden': 'true' }, i === 0 ? '÷ 8 →' : '÷ 1024 →') : null))),
      h('p', { class: 'nota-caja' }, 'Hacia la derecha se divide (por 8 de bits a bytes, por 1024 entre las demás); hacia la izquierda, se multiplica.'));
  };
  valor.addEventListener('input', pintar);
  unidad.addEventListener('change', pintar);
  pintar();
  return widget('Conversor de unidades', h('div', { class: 'fila-campos' }, campo('Cantidad', valor), campo('Unidad', unidad)), salida);
}

function memoriaDeCeldas() {
  const m = h('input', { type: 'range', min: '1', max: '32', value: '4', 'aria-label': 'Bits de dirección (m)' });
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const k = Number(m.value);
    const n = 2 ** k;
    const dirs = n <= 16 ? [...Array(n).keys()] : [0, 1, 2, 3, 4, 5, null, n - 1];
    const enBits = (d) => (k <= 16 ? d.toString(2).padStart(k, '0') : `0x${d.toString(16).toUpperCase().padStart(Math.ceil(k / 4), '0')}`);
    vaciar(salida,
      h('p', { class: 'celdas-resumen' }, h('strong', {}, `m = ${k} bits`), ` → 2${sup(k)} = ${n.toLocaleString('es-AR')} celdas, direcciones de 0 a ${(n - 1).toLocaleString('es-AR')}.`),
      h('ol', { class: 'celdas' }, dirs.map((d) => (d === null
        ? h('li', { class: 'puntos', 'aria-label': 'y así siguiendo' }, '⋮')
        : h('li', {}, h('span', { class: 'celda-dir' }, enBits(d)), h('span', { class: 'celda-dec' }, d.toLocaleString('es-AR')))))),
      h('p', { class: 'nota-caja' }, k >= 30 ? `Con un byte por celda, son ${lindo(n / 2 ** 30)} GB.` : k >= 20 ? `Con un byte por celda, son ${lindo(n / 2 ** 20)} MB.` : k >= 10 ? `Con un byte por celda, son ${lindo(n / 2 ** 10)} KB.` : `Con un byte por celda, son ${n} bytes.`));
  };
  m.addEventListener('input', pintar);
  pintar();
  return widget('Bits de dirección y tamaño de la memoria', campo('Bits de dirección (m)', m), salida);
}

const CARPETAS = [['Cumpleaños', '2684354560', 'B'], ['Viajes', '5424,8', 'MB'], ['Casa', '524288', 'KB'], ['Amigos', '1,16', 'GB'], ['De internet', '268435456', 'B'], ['Varios', '2048', 'MB']];

function calculadoraDvd() {
  const filas = CARPETAS.map(([nombre, v, u]) => ({ nombre, valor: numero(v, { 'aria-label': `Tamaño de ${nombre}` }), unidad: h('select', { 'aria-label': `Unidad de ${nombre}` }, UNIDADES_INFO.slice(1).map(([id, n]) => h('option', { value: id, selected: id === u }, n))) }));
  const capacidad = numero('4,7', { 'aria-label': 'Capacidad del DVD en GB' });
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const gb = filas.map((f) => leerNumero(f.valor.value) * UNIDADES_INFO.find(([id]) => id === f.unidad.value)[2] / 2 ** 30);
    const total = gb.reduce((a, b) => a + b, 0);
    const cap = leerNumero(capacidad.value);
    vaciar(salida,
      tabla(['Carpeta', 'En GB'], filas.map((f, i) => [f.nombre, lindo(gb[i])]).concat([[h('strong', {}, 'Total'), h('strong', {}, lindo(total))]])),
      Number.isFinite(total) && cap > 0
        ? h('p', { class: 'cod-resumen' }, `${lindo(total)} GB ÷ ${lindo(cap)} GB = ${lindo(total / cap)} → hacen falta ${Math.ceil(total / cap - 1e-12)} DVD (siempre se redondea para arriba: no hay medio DVD).`)
        : h('p', { class: 'instr-error' }, 'Revisá los valores.'));
  };
  filas.forEach((f) => { f.valor.addEventListener('input', pintar); f.unidad.addEventListener('change', pintar); });
  capacidad.addEventListener('input', pintar);
  pintar();
  return widget('¿Cuántos DVD hacen falta? (ejercicio 11)',
    h('div', { class: 'dvd-filas' }, filas.map((f) => h('div', { class: 'dvd-fila' }, h('span', {}, f.nombre), f.valor, f.unidad))),
    h('div', { class: 'fila-campos' }, campo('Capacidad de cada DVD (GB)', capacidad)), salida);
}

export const lecciones = [
  {
    id: 'computadora', titulo: 'Qué es una computadora',
    resumen: 'Una máquina que recibe información, opera sobre ella y entrega resultados. Para estudiarla separamos lo que ve el programador (arquitectura) de cómo está construida (organización), y la miramos por partes.',
    objetivos: ['Definir computadora con las palabras de la cátedra.', 'Distinguir arquitectura de organización con un ejemplo.', 'Enumerar las cuatro funciones básicas y los componentes de la computadora, de la CPU y de la Unidad de Control.'],
    contenido: () => [
      seccion('definicion', 'Una máquina para tratar información',
        r('Para la cátedra, una computadora es una máquina digital electrónica programable para el tratamiento automático de la información. Es capaz de:'),
        lista(['recibirla: la entrada;', 'operar sobre ella: la ejecución;', 'y suministrar los resultados: la salida.']),
        r('Digital quiere decir que todo se representa con un número limitado de valores discretos; en la práctica, solo dos: 0 y 1. Programable, que lo que hace depende de un programa y no del cableado. Esta segunda idea, el programa guardado en memoria junto con los datos, es la que vas a ver nacer en la próxima lección.')),
      seccion('arquitectura', 'Arquitectura y organización',
        definiciones([
          ['Arquitectura', 'Los atributos visibles para el programador, que tienen un impacto directo en la ejecución lógica de un programa: el conjunto de instrucciones, la cantidad de bits de los datos, los mecanismos de E/S y las técnicas de direccionamiento de memoria.'],
          ['Organización', 'Las unidades funcionales y sus interconexiones, que dan lugar a las especificaciones de la arquitectura: las señales de control, las interfaces con los periféricos y la tecnología de memoria.'],
        ]),
        r('El ejemplo clásico: que exista una instrucción de multiplicar es arquitectura. Que esa instrucción la resuelva un circuito multiplicador o una serie de sumas sucesivas es organización. Dos computadoras con la misma arquitectura pueden correr los mismos programas aunque estén construidas distinto.'),
        arquitecturaUOrganizacion()),
      seccion('funciones', 'Las cuatro funciones básicas',
        r('Cualquier computadora, desde la IAS hasta un celular, hace solo cuatro cosas:'),
        h('ol', { class: 'funciones' },
          h('li', {}, h('strong', {}, 'Procesamiento'), ' de datos: operar sobre ellos.'),
          h('li', {}, h('strong', {}, 'Almacenamiento'), ' de datos: a corto plazo mientras se procesan, y a largo plazo en archivos.'),
          h('li', {}, h('strong', {}, 'Transferencia'), ' de datos, entre sí misma y el mundo exterior.'),
          h('li', {}, h('strong', {}, 'Control'), ' de las tres anteriores.')),
        nota('La vista funcional de Stallings dibuja estas cuatro funciones como bloques: el control coordina a los otros tres.')),
      seccion('estructura', 'La estructura, de afuera hacia adentro',
        r('La estructura es la forma en que los componentes se relacionan entre sí. Es jerárquica: la computadora tiene cuatro componentes; uno de ellos, la CPU, tiene a su vez los suyos; y dentro de la CPU, la Unidad de Control tiene los propios.'),
        zoomEstructura(),
        confusion('Un bus no es un cable cualquiera',
          r('Un bus es un camino de comunicación compartido entre dos o más dispositivos. Está formado por varias líneas, y cada línea lleva un bit. Las líneas se agrupan en tres funciones: datos, direcciones y control. Lo vas a volver a ver en la unidad de información y en el TP 4.'))),
    ],
    comprobar: [
      { p: '¿Cuál de estas características es de arquitectura?', o: ['La tecnología de la memoria RAM', 'El conjunto de instrucciones', 'Las señales de control internas'], c: 1, e: 'El conjunto de instrucciones lo ve el programador; las otras dos son decisiones de implementación.' },
      { p: '¿Cuáles son los componentes principales de la CPU?', o: ['Memoria, E/S, buses y CPU', 'Unidad de Control, ALU, registros e interconexiones', 'Lógica secuencial, decodificadores y memoria de control'], c: 1, e: 'La primera opción describe la computadora y la tercera, la Unidad de Control.' },
      { p: '¿Qué componente estructural comunica a la CPU con la memoria y la E/S?', o: ['La ALU', 'El sistema de interconexión', 'La Unidad de Control'], c: 1, e: 'El sistema de interconexión lo hace mediante buses.' },
    ],
  },
  {
    id: 'historia', titulo: 'Evolución y niveles de máquina',
    resumen: 'De los ábacos a los microprocesadores, cada generación se define por su tecnología. En el medio aparece la idea más importante de la materia: guardar el programa en la memoria. Y cualquier computadora se puede mirar en niveles, de los transistores a las aplicaciones.',
    objetivos: ['Ubicar cada generación con su tecnología, su forma de programar y sus máquinas.', 'Explicar por qué el programa almacenado fue un salto.', 'Describir los niveles de máquina y quién traduce entre ellos.'],
    previas: ['tp1/computadora'],
    contenido: () => [
      seccion('generaciones', 'Las generaciones',
        r('Las generaciones se delimitan por la tecnología que dominaba el mercado en cada época. Por eso se superponen y las fechas cambian un poco según la fuente.'),
        lineaDeTiempo(),
        nota('Las diapositivas fechan la primera generación en 1940-1955 y el texto del TP en 1938-1953; lo mismo pasa con las demás. Para el informe del ejercicio 5, aclará qué fuente usás.')),
      seccion('programa-almacenado', 'La idea de Von Neumann',
        r('Programar la ENIAC era tedioso: había que conectar y desconectar cables a mano. Sus diseñadores, junto con John von Neumann, pensaron que sería más fácil guardar el programa en la memoria junto con los datos.'),
        clave('El programa almacenado',
          r('Las unidades de la computadora quedan conectadas para siempre, coordinadas por un control central. Para cambiar de programa no se recablea: se cargan otras instrucciones en la memoria. De esta idea nacen los compiladores y los sistemas operativos.')),
        r('La EDVAC (1945) fue la primera con programa almacenado, y la IAS (1949-1952) la que vas a estudiar en detalle en el TP 4. El modelo de interconexión por buses es el modelo de Von Neumann modernizado: la CPU genera direcciones por el bus de direcciones y la memoria las recibe; la memoria nunca genera direcciones.')),
      seccion('niveles', 'Los niveles de máquina',
        r('Una computadora se puede describir como una jerarquía de niveles. Cada uno usa al de abajo sin necesidad de conocer sus detalles.'),
        escaleraDeNiveles(),
        r('Esta separación entre niveles es una de las razones del éxito de la computadora digital: permitió construir máquinas compatibles hacia arriba, como la familia IBM 360, donde un programa escrito para un modelo corría en los modelos más grandes.'),
        nota('La materia recorre esta escalera casi completa: el TP 3 y el 6 son los circuitos lógicos, el TP 7 las unidades funcionales, el TP 8 el control y los TP 4 y 5 el lenguaje máquina y el assembler.')),
    ],
    comprobar: [
      { p: '¿Qué tecnología define a la segunda generación?', o: ['Tubos de vacío', 'Transistores', 'Circuitos integrados'], c: 1, e: 'Los transistores eran más chicos, baratos y disipaban menos calor que los tubos.' },
      { p: '¿Cuál fue la primera computadora con programa almacenado?', o: ['ENIAC', 'EDVAC', 'IBM 360'], c: 1, e: 'La ENIAC se programaba recableando; la EDVAC guardaba el programa en memoria.' },
      { p: '¿Quién traduce un programa en assembler a código máquina?', o: ['El compilador', 'El ensamblador', 'La Unidad de Control'], c: 1, e: 'El compilador va de alto nivel a assembler; el ensamblador, de assembler a código máquina.' },
    ],
  },
  {
    id: 'unidades', titulo: 'Unidades de información',
    resumen: 'Del bit al terabyte, cada unidad es 1024 veces la anterior. Con eso alcanza para convertir tamaños, comparar archivos y saber cuántas direcciones necesita una memoria.',
    objetivos: ['Convertir entre bits, bytes, KB, MB, GB y TB.', 'Relacionar la cantidad de celdas de una memoria con los bits de dirección.', 'Resolver los ejercicios 8 a 11 del TP.'],
    previas: ['tp1/computadora'],
    contenido: () => [
      seccion('bit-byte', 'Bit, byte y palabra',
        definiciones([
          ['Bit', 'Dígito binario: el elemento más pequeño de información, un 0 o un 1.'],
          ['Cuarteto', 'Cuatro bits, por ejemplo 1001. Es lo que representa un dígito hexadecimal (TP 2).'],
          ['Byte u octeto', 'Ocho bits, por ejemplo 10010110. Es la unidad básica de almacenamiento.'],
          ['Palabra', 'La unidad natural de organización de la memoria. Su tamaño suele coincidir con el de los números y las instrucciones: 40 bits en la IAS, 32 en ARCH-32.'],
        ])),
      seccion('potencias', 'Cada unidad es 1024 veces la anterior',
        r('En la computadora todo se cuenta en potencias de 2, y 2¹⁰ = 1024 es lo más cerca de mil que se puede llegar. Por eso 1 KB son 1024 bytes y no 1000.'),
        tabla(['Unidad', 'En bytes', 'Potencia', 'Aproximado'], [
          ['1 byte', '1', '2⁰', '8 bits'],
          ['1 KB', '1.024', '2¹⁰', 'mil bytes'],
          ['1 MB', '1.048.576', '2²⁰', 'un millón de bytes'],
          ['1 GB', '1.073.741.824', '2³⁰', 'mil millones de bytes'],
          ['1 TB', '1.099.511.627.776', '2⁴⁰', 'un billón de bytes (10¹²)'],
        ], { clase: 'mono' }),
        r('La tabla que conviene saber de memoria es la de 2⁰ a 2¹⁰: 1, 2, 4, 8, 16, 32, 64, 128, 256, 512 y 1024. Se repite en cada unidad: 2¹³ bytes son 8 KB, 2²⁵ son 32 MB y 2³² son 4 GB.'),
        confusion('Ojo con el terabyte del material',
          r('El TP y las diapositivas dicen que un terabyte es “un uno seguido de dieciocho ceros”. Eso es 10¹⁸, un trillón. En realidad 2⁴⁰ ≈ 1,1 × 10¹², un billón: un uno seguido de doce ceros.')),
        nota('Los fabricantes de discos usan 1 KB = 1000 bytes, y por eso un disco de 500 GB aparece con menos en la PC. Para no confundirlas, la norma IEC llama KiB, MiB y GiB a las de 1024. En la materia, KB es 1024.')),
      seccion('convertir', 'Convertir sin perderse',
        r('Para ir a una unidad más grande se divide; para ir a una más chica, se multiplica. Entre bits y bytes el factor es 8; entre las demás, 1024.'),
        formula('125 KB × 1024 = 128.000 bytes × 8 = 1.024.000 bits'),
        conversorDeUnidades(),
        h('details', { class: 'caja' }, h('summary', {}, 'Ejercicios 8, 9 y 10 resueltos'),
          lista([
            '8. 125 KB = 1.024.000 bits = 128.000 bytes = 0,1220703125 MB ≈ 0,000119 GB.',
            '9. 0,15 GB × 1024 = 153,6 MB: el segundo archivo es mayor que el de 25 MB.',
            '10. 4,7 GB × 1024 = 4812,8 MB; 4812,8 ÷ 650 ≈ 7,4: hacen falta 8 CD.',
          ]))),
      seccion('memoria', 'La memoria como un arreglo de celdas',
        r('Una memoria es un arreglo de celdas del mismo ancho; cada celda tiene un número asociado, su dirección. Lo común es que cada celda guarde un byte, así que una memoria de N celdas tiene N bytes. N es siempre una potencia de 2:'),
        formula('N = 2ᵐ celdas → m bits de dirección → direcciones de 0 a 2ᵐ − 1'),
        memoriaDeCeldas(),
        definiciones([
          ['Unidad de transferencia', 'Cuántos bits se leen o escriben en memoria a la vez.'],
          ['Ancho del bus', 'La cantidad de líneas del bus: cuántos bits viajan al mismo tiempo. Si el bus de datos tiene 8 líneas y las instrucciones son de 16 bits, hacen falta 2 accesos para traer una instrucción.'],
        ])),
      seccion('dvd', 'El problema de los DVD',
        r('El ejercicio 11 mezcla bytes, KB, MB y GB. La estrategia es pasar todo a la misma unidad, sumar y dividir por la capacidad del DVD. Cambiá los valores para practicar con otros datos.'),
        calculadoraDvd()),
    ],
    comprobar: [
      { p: '¿Cuántos bytes son 2 KB?', o: ['2000', '2048', '16.384'], c: 1, e: '2 × 1024 = 2048. 16.384 serían los bits.' },
      { p: 'Una memoria tiene 2¹⁶ celdas. ¿Cuál es la última dirección?', o: ['65.536', '65.535', '16'], c: 1, e: 'Las direcciones van de 0 a 2¹⁶ − 1 = 65.535.' },
      { p: '¿Cuál es mayor: 25 MB o 0,15 GB?', o: ['25 MB', '0,15 GB', 'Son iguales'], c: 1, e: '0,15 GB = 153,6 MB.' },
    ],
  },
];
