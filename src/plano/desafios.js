// Modo Desafiar: configurar la UC para una instrucción y marcar el camino
// del dato sin ayudas. Corrige contra el mismo modelo que arma los recorridos.

import { h, vaciar, resaltar } from '../nucleo/dom.js';
import { CABLES, cable } from './modelo.js';
import { PRESETS, recorrido } from './recorridos.js';
import { ensamblar } from '../arch32/isa.js';
import { crearEstado, clonarEstado, ejecutar } from '../arch32/ciclo.js';
import { SENALES, DESCRIPCION_SENAL } from '../arch32/control.js';

const POOL_UC = [
  'ADD R3, R1, R2', 'SUB R5, R6, R7', 'AND R1, R2, R3', 'ADDI R2, R1, #8', 'SUBI R5, R9, #1600', 'ORI R4, R4, #255',
  'LDW R9, [R0+#24000]', 'LDW R1, [R14+#8]', 'STW R10, [R1+#32000]', 'STW R3, [R0+#100]', 'BEQ #3', 'BNE #-2', 'CMP R4, R6', 'CMPI R1, #3',
];
const OPCIONES = { ALUOp: ['00', '01', '10'], PCSrc: ['00', '01', '10', '11'] };
const esControl = (c) => c.tipo === 'ctrl' || c.tipo === 'aluctl';
const CABLE_DE_SENAL = Object.fromEntries(CABLES.filter((c) => c.senal).map((c) => [c.senal, c.id]));

const PORQUE = {
  RegWrite: { 1: (i) => `${i.mnem} deja su resultado en R${i.rd}.`, 0: (i) => ({ STW: 'STW escribe en memoria, no en un registro.', B: 'Un salto solo cambia el PC.' }[i.tipo] ?? `${i.mnem} solo actualiza las banderas.`) },
  RegDst: { 1: () => 'El destino está en el campo Rd: el MUX WA lo deja pasar con RegDst = 1.', X: () => 'No se escribe ningún registro: da igual qué campo elija el MUX WA.' },
  ALUSrc: {
    0: (i) => (i.tipo === 'B' ? 'La tabla del TP 8 lo pone en 0 para los saltos.' : 'El segundo operando es un registro.'),
    1: (i) => (i.formato === 'M' ? 'La ALU suma la base y el desplazamiento off18 extendido.' : 'El segundo operando es el inmediato de la instrucción.'),
  },
  ALUOp: {
    '00': () => 'LDW y STW siempre suman base + desplazamiento: no hace falta mirar funct5.',
    '01': (i) => (i.tipo === 'B' ? 'La tabla del TP 8 marca resta para los saltos condicionales.' : 'Comparar es restar sin guardar el resultado.'),
    10: (i) => `La operación concreta (${i.mnem.replace(/I$/, '')}) la define funct5: el Control de ALU la decodifica.`,
  },
  MemRead: { 1: () => 'LDW lee la memoria de datos.', 0: () => 'Solo LDW lee la memoria de datos.' },
  MemWrite: { 1: () => 'STW escribe la memoria de datos.', 0: () => 'Solo STW escribe la memoria de datos.' },
  MemToReg: { 1: () => 'Lo que vuelve al banco es el dato leído de memoria.', 0: () => 'Lo que vuelve al banco es el resultado de la ALU.', X: () => 'No se escribe ningún registro: da igual qué deje pasar el MUX WD.' },
  PCSrc: {
    '00': () => 'No hay salto: el próximo PC es PC + 4.',
    '01': () => 'Salto condicional: PC Siguiente decide con las banderas.',
    10: () => 'Salto incondicional directo (J / JAL): salta siempre al desplazamiento.',
    11: () => 'Salto por registro (JR / JALR / RET): toma la dirección del registro.',
  },
  FlagWr: { 1: () => 'CMP y CMPI son las únicas que actualizan las banderas.', 0: () => 'Solo CMP y CMPI actualizan las banderas.' },
};

const azar = (lista, distinto) => {
  const opciones = lista.filter((x) => x !== distinto);
  return opciones[Math.floor(Math.random() * opciones.length)];
};

function leerMarcador() {
  try { return JSON.parse(localStorage.getItem('procesando-desafios')) ?? {}; } catch { return {}; }
}
function guardarMarcador(m) {
  try { localStorage.setItem('procesando-desafios', JSON.stringify(m)); } catch { /* sin almacenamiento */ }
}

export function montarDesafios(ctx) {
  const { st, plano, panel, barra, pie } = ctx;
  const marcador = { racha: 0, mejor: 0, ...leerMarcador() };
  let uc = null;
  let camino = null;

  function nuevoUC(texto) {
    const t = texto ?? azar(POOL_UC, uc?.texto);
    uc = { texto: t, instr: ensamblar(t).instr, eleccion: {}, corregido: false };
  }

  function nuevoCamino(texto, estado) {
    const preset = texto ? PRESETS.find((p) => p.texto === texto) : azar(PRESETS, camino?.preset);
    const txt = texto ?? preset.texto;
    const est = estado ? clonarEstado(estado) : crearEstado(preset?.estado ?? {});
    const t = ejecutar(ensamblar(txt).instr, est);
    const rec = recorrido(t);
    camino = { texto: txt, preset, t, rec, marcados: new Set(), corregido: false, aviso: '' };
  }

  function pintarUC() {
    const { instr } = uc;
    const esperado = ejecutar(instr, crearEstado()).senales;
    const filas = SENALES.map((sg) => {
      const valores = OPCIONES[sg] ?? ['0', '1'];
      const elegido = uc.eleccion[sg];
      const correcto = esperado[sg] === 'X' || elegido === esperado[sg];
      return h('fieldset', { class: `senal-fila${uc.corregido ? (correcto ? ' ok' : ' mal') : ''}` },
        h('legend', {}, h('span', { class: 'mono' }, sg), h('span', { class: 'detalle' }, DESCRIPCION_SENAL[sg].texto)),
        h('div', { class: 'segmentos' }, valores.map((v) => h('label', {},
          h('input', { type: 'radio', name: `uc-${sg}`, value: v, checked: elegido === v, disabled: uc.corregido, onchange: () => { uc.eleccion[sg] = v; actualizarComprobar(); } }),
          h('span', {}, v)))),
        uc.corregido ? h('p', { class: 'por' }, h('strong', {}, correcto ? (esperado[sg] === 'X' ? 'Vale cualquiera. ' : 'Bien. ') : `Era ${esperado[sg]}. `), PORQUE[sg][esperado[sg]]?.(instr) ?? '') : null);
    });
    const completas = SENALES.every((sg) => uc.eleccion[sg] !== undefined);
    const comprobar = h('button', { type: 'submit', class: 'boton', disabled: !completas || uc.corregido }, 'Comprobar');
    function actualizarComprobar() { comprobar.disabled = !SENALES.every((sg) => uc.eleccion[sg] !== undefined); }
    const errores = uc.corregido ? SENALES.filter((sg) => esperado[sg] !== 'X' && uc.eleccion[sg] !== esperado[sg]) : [];
    vaciar(panel,
      h('h2', {}, 'Configurá la Unidad de Control'),
      h('p', {}, 'Elegí el valor de cada señal para esta instrucción. Es la tabla de señales por tipo de instrucción del TP 8, pero de memoria.'),
      h('p', { class: 'desafio-instr' }, h('code', {}, instr.texto)),
      h('form', { class: 'desafio-uc', onsubmit: (e) => { e.preventDefault(); corregirUC(esperado); } },
        filas,
        h('div', { class: 'acciones' }, comprobar, h('button', { type: 'button', class: 'boton secundario', onclick: () => { nuevoUC(); pintar(); } }, 'Otra instrucción'))),
      uc.corregido ? h('p', { class: `devolucion ${errores.length ? 'mal' : 'ok'}`, role: 'status' }, errores.length ? `Te equivocaste en ${errores.length} señal${errores.length > 1 ? 'es' : ''}: ${errores.join(', ')}.` : '¡Todas bien!') : null,
      h('p', { class: 'marcador' }, `Racha: ${marcador.racha} · Mejor racha: ${marcador.mejor}`));
    plano.aplicar({
      bloques: ['uc'], activos: uc.corregido ? [] : Object.values(CABLE_DE_SENAL), datos: { ...ctx.datosReposo(), senales: uc.corregido ? esperado : null, uc: instr.texto },
      correccion: uc.corregido ? { ok: SENALES.filter((sg) => !errores.includes(sg)).map((sg) => CABLE_DE_SENAL[sg]).filter(Boolean), sobra: errores.map((sg) => CABLE_DE_SENAL[sg]).filter(Boolean) } : null,
      valores: uc.corregido ? Object.fromEntries(SENALES.filter((sg) => CABLE_DE_SENAL[sg]).map((sg) => [CABLE_DE_SENAL[sg], esperado[sg]])) : {},
    });
  }

  function corregirUC(esperado) {
    uc.corregido = true;
    const bien = SENALES.every((sg) => esperado[sg] === 'X' || uc.eleccion[sg] === esperado[sg]);
    marcador.racha = bien ? marcador.racha + 1 : 0;
    marcador.mejor = Math.max(marcador.mejor, marcador.racha);
    guardarMarcador({ mejor: marcador.mejor });
    pintar();
  }

  function pintarCamino() {
    const { t, rec } = camino;
    const correcto = new Set(rec.camino);
    const descartados = new Set(rec.pasos.flatMap((p) => p.descartados));
    const valores = [];
    if (t.ra !== null) valores.push(`R${t.ra} = #${t.antes.regs[t.ra] | 0}`);
    if (t.rb !== null && t.rb !== t.ra) valores.push(`R${t.rb} = #${t.antes.regs[t.rb] | 0}`);
    if (t.instr.tipo === 'LDW') valores.push(`M[${t.dir}] = #${(t.antes.mem.get(t.dir) ?? 0) | 0}`);
    if (t.instr.tipo === 'B') valores.push(`Z = ${t.flagsAntes.z}`);
    valores.push(`PC = #${t.pc}`);
    let resultado = null;
    let correccion = null;
    if (camino.corregido) {
      const ok = [...camino.marcados].filter((id) => correcto.has(id));
      const falta = [...correcto].filter((id) => !camino.marcados.has(id));
      const sobra = [...camino.marcados].filter((id) => !correcto.has(id));
      correccion = { ok, falta, sobra };
      resultado = h('div', { class: `devolucion ${falta.length || sobra.length ? 'mal' : 'ok'}`, role: 'status' },
        h('p', {}, h('strong', {}, `Acertaste ${ok.length} de ${correcto.size}.`), sobra.length ? ` Marcaste ${sobra.length} de más.` : ''),
        falta.length ? [h('p', {}, 'Te faltaron:'), h('ul', {}, falta.map((id) => h('li', {}, h('strong', {}, cable(id).nombre), `: ${cable(id).lleva}`)))] : null,
        sobra.length ? [h('p', {}, 'Sobraron:'), h('ul', {}, sobra.map((id) => h('li', {}, h('strong', {}, cable(id).nombre), descartados.has(id) ? ': le llega un valor, pero un MUX lo descarta.' : `: en ${t.instr.mnem} no lleva nada que se use.`)))] : null);
    }
    vaciar(panel,
      h('h2', {}, '¿Por dónde pasa el dato?'),
      h('p', {}, 'Tocá en el plano cada cable que lleva algo que esta instrucción usa: datos, direcciones o campos de la instrucción. Las señales de control no cuentan.'),
      h('p', { class: 'desafio-instr' }, h('code', {}, t.instr.texto)),
      h('p', { class: 'nota-caja' }, resaltar(`Valores de partida: ${valores.join(' · ')}`)),
      h('p', { class: 'marcados', 'aria-live': 'polite' }, camino.aviso || `Marcaste ${camino.marcados.size} cable${camino.marcados.size === 1 ? '' : 's'}.`),
      h('div', { class: 'acciones' },
        h('button', { type: 'button', class: 'boton', disabled: camino.corregido || !camino.marcados.size, onclick: () => { camino.corregido = true; pintar(); } }, 'Comprobar'),
        h('button', { type: 'button', class: 'boton secundario', onclick: () => { camino.marcados.clear(); camino.corregido = false; camino.aviso = ''; pintar(); } }, 'Empezar de nuevo'),
        h('button', { type: 'button', class: 'boton secundario', onclick: () => { nuevoCamino(); pintar(); } }, 'Otra instrucción')),
      resultado,
      camino.corregido ? h('button', { type: 'button', class: 'boton-texto', onclick: () => ctx.irA('recorrer', { texto: t.instr.texto, estado: clonarEstado(t.antes), preset: camino.preset?.texto === t.instr.texto ? camino.preset.id : null }) }, 'Ver el recorrido paso a paso') : null);
    plano.aplicar({ marcar: !camino.corregido, marcados: camino.corregido ? [] : [...camino.marcados], correccion, datos: { ...ctx.datosReposo(), regs: t.antes.regs, pc: t.pc } });
  }

  // Los dos desafíos como tarjetas, armadas una sola vez: elegir uno solo cambia cuál está marcado.
  const opciones = [
    ['uc', 'Configurá la UC', 'Te doy una instrucción y vos ponés cada señal de la Unidad de Control.'],
    ['camino', '¿Por dónde pasa el dato?', 'Marcá en el plano todos los cables que usa la instrucción.'],
  ].map(([id, titulo, texto]) => h('button', { type: 'button', class: 'desafio-opcion', dataset: { id }, onclick: () => { if (st.modo !== 'desafiar') return; st.desafio = id; pintar(); } },
    h('strong', {}, titulo), h('span', {}, texto)));
  vaciar(barra, h('div', { class: 'desafio-opciones', role: 'group', 'aria-label': 'Tipo de desafío' }, opciones));

  function pintar() {
    opciones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === st.desafio)));
    vaciar(pie);
    if (st.desafio === 'uc') { uc ??= (nuevoUC(), uc); pintarUC(); } else { camino ??= (nuevoCamino(), camino); pintarCamino(); }
    if (st.sigue) ctx.encuadrar(st.desafio === 'uc' ? ['uc', ...Object.values(CABLE_DE_SENAL)] : null);
  }

  return {
    entrar(extra = {}) {
      if (extra.desafio) st.desafio = extra.desafio;
      if (extra.texto && st.desafio === 'camino') nuevoCamino(extra.texto, extra.estado);
      pintar();
    },
    pintar,
    tocar(x) {
      if (st.desafio !== 'camino' || !camino || camino.corregido || x?.tipo !== 'cable') return;
      const c = cable(x.id);
      if (esControl(c)) { camino.aviso = `${c.nombre} es una señal de control: en este desafío marcá solo lo que lleva datos.`; pintar(); return; }
      if (camino.marcados.has(x.id)) camino.marcados.delete(x.id); else camino.marcados.add(x.id);
      camino.aviso = '';
      pintar();
    },
  };
}
