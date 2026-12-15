// Laboratorio "Seguí el dato": arma el plano, la cámara y los tres modos
// (recorrer, explorar, desafiar) sobre un mismo estado de la máquina.

import { h, vaciar, resaltar, enfocable, icono, ICONOS, reducido } from '../nucleo/dom.js';
import { crearPlano } from './dibujo.js';
import { crearCamara } from './camara.js';
import { recorrido, valorDeCable, PRESETS, FASES, n, u } from './recorridos.js';
import { LIENZO, TIPOS_DE_CABLE, bloque, cable } from './modelo.js';
import { leyenda } from './piezas.js';
import { ensamblar, tieneRecorrido } from '../arch32/isa.js';
import { crearEstado, clonarEstado, ejecutar } from '../arch32/ciclo.js';
import { SENALES, DESCRIPCION_SENAL } from '../arch32/control.js';
import { operacion, bitsSel } from '../arch32/alu.js';
import { montarExplorar } from './explorar.js';
import { montarDesafios } from './desafios.js';

const MODOS = [
  { id: 'explorar', nombre: 'Explorar', bajada: 'Qué es cada bloque y cada cable' },
  { id: 'recorrer', nombre: 'Recorrer', bajada: 'Paso a paso, con los valores a la vista' },
  { id: 'desafiar', nombre: 'Desafiar', bajada: 'Sin ayudas, a ver si sale' },
];

// Qué muestra cada bloque en el paso i: los datos aparecen recién cuando el
// recorrido llega al paso que los produce.
export function datosDePaso(t, pasos, i) {
  const p = pasos[i];
  const desde = (clave) => { const k = pasos.findIndex((q) => q.clave === clave); return k !== -1 && i >= k; };
  const { instr, senales: s } = t;
  const campos = Object.fromEntries(t.cod.campos.map((c) => [c.rol, c]));
  const verIR = i >= 1;
  const memoria = instr.tipo === 'LDW' || instr.tipo === 'STW';
  const op = t.alu ? operacion(t.aluSel) : null;
  let valoresCampos = null;
  if (verIR) {
    valoresCampos = { op: campos.opcode.bits, rs1: '—', rs2: '—', rd: '—', funct: '—', imm: '—' };
    if (instr.formato !== 'B') valoresCampos.rs1 = `R${instr.rs1}`;
    if (instr.formato === 'R') valoresCampos.rs2 = `R${instr.rs2}`;
    if (instr.formato === 'B') valoresCampos.rd = `cond ${campos.cond.bits}`;
    else valoresCampos.rd = `R${instr.rd}`;
    if (campos.funct5) valoresCampos.funct = campos.funct5.bits;
    if (instr.formato !== 'R') valoresCampos.imm = n(instr.imm);
  }
  const estado = p.despues ? t.despues : t.antes;
  let mem = [];
  if (memoria) {
    mem = [t.dir - 4, t.dir, t.dir + 4].filter((d) => d >= 0).map((d) => ({ dir: d, valor: estado.mem.get(d >>> 0) ?? 0, activa: d === t.dir && desde('mem') }));
  }
  let cuenta = null;
  if (desde('alu') && op) cuenta = `= ${memoria ? u(t.alu.f) : n(t.alu.f)}`;
  return {
    pc: p.despues ? t.pcNuevo : t.pc,
    destino: instr.tipo === 'B' && desde('salto') ? t.destino : null,
    cod: verIR ? t.cod : null,
    texto: instr.texto,
    campos: valoresCampos,
    regs: estado.regs,
    leidos: desde('leer') && !p.despues ? [t.ra, t.rb].filter((x) => x !== null) : [],
    escrito: p.despues && t.escribe ? instr.rd : null,
    mem,
    alu: desde('alu') && op ? { op: op.nombre, cuenta } : null,
    ext: desde('ext') && instr.formato !== 'R' ? `${n(instr.imm)} → ${n(t.imm32)}` : null,
    sl2: desde('sl2') ? `${instr.imm} × 4 = ${instr.imm * 4}` : null,
    aluctl: desde('aluctl') && op ? `ALU Sel ${bitsSel(t.aluSel)} · ${op.nombre}` : null,
    mux: { muxb: desde('muxb') ? s.ALUSrc : null, muxwd: desde('muxwd') ? s.MemToReg : null, muxwa: desde('destino') ? '1' : null },
    uc: desde('opcode') ? `opcode ${campos.opcode.bits} → ${{ R: `tipo R (${instr.mnem}, según funct5)`, I: `tipo I (${instr.mnem}, según funct5)`, B: `salto condicional (${instr.mnem})` }[instr.tipo] ?? instr.mnem}` : null,
    senales: desde('opcode') ? { ...s } : null,
  };
}

export function montarLaboratorio(raiz, opciones = {}) {
  const inicial = PRESETS.find((p) => p.id === opciones.preset) ?? PRESETS[0];
  const st = {
    modo: opciones.modo ?? 'explorar',
    preset: opciones.texto ? null : inicial.id,
    texto: opciones.texto ?? inicial.texto,
    maquina: crearEstado(opciones.texto ? {} : inicial.estado),
    instr: null, t: null, rec: null, paso: 0, respuestas: {},
    elegido: null,
    sigue: true,
    desafio: opciones.desafio ?? 'uc',
  };

  let modoActual = null;
  const plano = crearPlano({ alElegir: (x) => modoActual?.tocar?.(x) });
  const tabs = MODOS.map((m) => h('button', {
    type: 'button', role: 'tab', class: 'modo', id: `tab-${m.id}`, 'aria-controls': 'lab-panel',
    onclick: () => cambiarModo(m.id),
    onkeydown: (e) => {
      const i = MODOS.findIndex((x) => x.id === m.id);
      const j = e.key === 'ArrowRight' ? (i + 1) % MODOS.length : e.key === 'ArrowLeft' ? (i + MODOS.length - 1) % MODOS.length : -1;
      if (j >= 0) { e.preventDefault(); cambiarModo(MODOS[j].id); tabs[j].focus(); }
    },
  }, h('span', { class: 'modo-nombre' }, m.nombre), h('span', { class: 'modo-bajada' }, m.bajada)));

  // Arriba, la introducción y la configuración (modo e instrucción). Abajo, la mesa de trabajo:
  // del alto de la pantalla, con el lienzo y su barra, el panel y los pasos, cada uno en su lugar.
  const caja = h('div', { class: 'leyenda', id: 'lab-leyenda', hidden: true }, leyenda(), h('p', { class: 'leyenda-nota' }, 'Además del color, cada tipo tiene su propio trazo. Las líneas punteadas son de control: no llevan datos, le indican a un circuito qué hacer.'));
  const nivel = h('output', { class: 'zoom-nivel', title: 'Nivel de acercamiento' }, '100 %');
  const herramienta = (props, icon, etiqueta) => h('button', { type: 'button', class: 'herramienta', ...props }, icono(ICONOS[icon]), etiqueta ? h('span', { class: 'etq' }, etiqueta) : null);
  const botonSigue = herramienta({ class: 'herramienta interruptor', 'aria-pressed': String(st.sigue), title: 'La cámara acompaña cada paso del recorrido', onclick: () => { st.sigue = !st.sigue; botonSigue.setAttribute('aria-pressed', String(st.sigue)); if (st.sigue) modoActual?.pintar({ animar: false }); else camara.todo(); } }, 'mira', 'Cámara que sigue');
  const botonLeyenda = herramienta({ 'aria-expanded': 'false', 'aria-controls': 'lab-leyenda', onclick: () => { caja.hidden = !caja.hidden; botonLeyenda.setAttribute('aria-expanded', String(!caja.hidden)); } }, 'lista', 'Referencias');
  const botonCompleta = herramienta({ 'aria-pressed': 'false', title: 'Ver la mesa en pantalla completa', onclick: () => pantallaCompleta(!enCompleta()) }, 'ampliar', 'Pantalla completa');
  const contexto = h('p', { class: 'mesa-contexto', 'aria-live': 'polite' });
  const config = h('div', { class: 'lab-config', id: 'lab-config', tabindex: '-1' });
  const irAConfig = herramienta({ class: 'herramienta mesa-cambiar', title: 'Volver a la configuración', onclick: () => { if (enCompleta()) pantallaCompleta(false); config.scrollIntoView({ behavior: reducido() ? 'auto' : 'smooth', block: 'center' }); config.focus({ preventScroll: true }); } }, 'arriba', 'Cambiar');
  const lienzo = h('div', { class: 'lienzo-marco' },
    h('div', { class: 'lienzo-herramientas', role: 'toolbar', 'aria-label': 'Cámara del plano' },
      h('div', { class: 'mesa-actual' }, contexto, irAConfig),
      h('div', { class: 'grupo-herramientas' },
        h('div', { class: 'grupo-zoom' },
          herramienta({ 'aria-label': 'Alejar', title: 'Alejar', onclick: () => camara.zoom(1 / 1.35) }, 'menos'),
          nivel,
          herramienta({ 'aria-label': 'Acercar', title: 'Acercar', onclick: () => camara.zoom(1.35) }, 'mas')),
        herramienta({ title: 'Encuadrar el plano completo', onclick: () => camara.todo() }, 'encuadre', 'Ver todo'),
        botonSigue, botonLeyenda, botonCompleta)),
    caja,
    h('div', { class: 'lienzo', title: 'Arrastrá para moverte · Ctrl + rueda o pellizcá para acercar' }, plano.svg));
  plano.svg.addEventListener('camara', (e) => { nivel.value = `${Math.round(e.detail * 100)} %`; });

  const barras = Object.fromEntries(MODOS.map((m) => [m.id, h('div', { class: 'lab-barra', dataset: { modo: m.id } })]));
  const rotuloBarra = h('p', { class: 'lab-config-rotulo', id: 'rotulo-barra' });
  const panel = h('aside', { class: 'lab-panel', id: 'lab-panel', role: 'tabpanel', tabindex: '-1' });
  const pie = h('div', { class: 'lab-pie' });
  vaciar(config,
    h('div', { class: 'lab-config-grupo' },
      h('p', { class: 'lab-config-rotulo', id: 'rotulo-modo' }, h('span', {}, '1'), 'Elegí el modo'),
      h('div', { class: 'modos', role: 'tablist', 'aria-labelledby': 'rotulo-modo' }, tabs)),
    h('div', { class: 'lab-config-grupo' }, rotuloBarra, h('div', { class: 'lab-barras' }, Object.values(barras))));
  const mesa = h('section', { class: 'lab-mesa', id: 'lab-mesa', 'aria-label': 'Plano de ARCH-32 y panel del recorrido' }, lienzo, panel, pie);
  const seccion = h('section', { class: 'lab', 'aria-labelledby': 'lab-titulo' },
    h('header', { class: 'lab-intro' },
      h('div', { class: 'lab-intro-texto' },
        h('p', { class: 'antetitulo' }, 'Laboratorio · ARCH-32, nivel 3 del TP 8'),
        h('h1', { id: 'lab-titulo' }, 'Seguí el dato'),
        h('p', { class: 'bajada' }, 'El camino de datos de ARCH-32 en un solo ciclo, sin pipeline: qué viaja por cada cable y qué ordena cada señal, de la búsqueda a la escritura.'),
        h('ol', { class: 'lab-guia' },
          h('li', {}, h('strong', {}, 'Explorá'), ' primero: tocá un bloque o un cable del plano y mirá qué recibe, qué entrega y quién lo controla.'),
          h('li', {}, h('strong', {}, 'Recorré'), ' después una instrucción: cada paso enciende los cables que usa, con su valor.'),
          h('li', {}, h('strong', {}, 'Moverse:'), ' arrastrá el plano, Ctrl + rueda para acercar, ', h('kbd', {}, '←'), ' ', h('kbd', {}, '→'), ' para los pasos y pantalla completa desde la barra del plano.'))),
      config),
    mesa);
  raiz.append(seccion);
  const camara = crearCamara(plano.svg, LIENZO);

  const ctx = {
    st, plano, camara, panel, pie,
    encuadrar: (ids) => { const c = plano.caja((ids ?? []).filter((id) => cable(id)?.tipo !== 'ctrl')); camara.encuadrar(c); },
    irA: (modo, extra = {}) => { Object.assign(st, extra.estadoSt ?? {}); cambiarModo(modo, extra); },
    actualizarRuta,
    // Después de elegir una instrucción, la mesa entra entera en la pantalla.
    mostrarMesa: () => {
      const r = mesa.getBoundingClientRect();
      if (r.top < 40 || r.top > innerHeight * 0.25) mesa.scrollIntoView({ behavior: reducido() ? 'auto' : 'smooth', block: 'start' });
    },
    datosReposo: () => ({ pc: st.maquina.pc, regs: st.maquina.regs, mem: [] }),
    cargar: (texto, op = {}) => recorrer.cargar(texto, op),
  };

  // Cada modo escribe en su propia barra de configuración.
  const recorrer = montarRecorrer({ ...ctx, barra: barras.recorrer });
  const modos = { recorrer, explorar: montarExplorar({ ...ctx, barra: barras.explorar }), desafiar: montarDesafios({ ...ctx, barra: barras.desafiar }) };

  // Pantalla completa: la mesa entera (lienzo, panel y pasos). Si el navegador no la permite
  // (iPhone), la mesa se fija sobre toda la ventana.
  const enCompleta = () => document.fullscreenElement === mesa || mesa.classList.contains('completa');
  function pantallaCompleta(si) {
    if (si && mesa.requestFullscreen) mesa.requestFullscreen().catch(() => { mesa.classList.add('completa'); marcarCompleta(); });
    else if (si) mesa.classList.add('completa');
    else {
      mesa.classList.remove('completa');
      if (document.fullscreenElement) document.exitFullscreen();
    }
    marcarCompleta();
  }
  function marcarCompleta() {
    const si = enCompleta();
    botonCompleta.setAttribute('aria-pressed', String(si));
    botonCompleta.title = si ? 'Salir de la pantalla completa (Esc)' : 'Ver la mesa en pantalla completa';
    vaciar(botonCompleta, icono(ICONOS[si ? 'reducir' : 'ampliar']), h('span', { class: 'etq' }, si ? 'Salir' : 'Pantalla completa'));
  }
  const alCambiarCompleta = () => { if (!document.fullscreenElement) mesa.classList.remove('completa'); marcarCompleta(); };
  document.addEventListener('fullscreenchange', alCambiarCompleta);
  const ROTULOS = { recorrer: 'Elegí una instrucción', explorar: 'Cómo se explora', desafiar: 'Elegí el desafío' };

  function cambiarModo(id, extra = {}) {
    st.modo = id;
    tabs.forEach((t, i) => {
      const activo = MODOS[i].id === id;
      t.setAttribute('aria-selected', String(activo));
      t.tabIndex = activo ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', `tab-${id}`);
    seccion.dataset.modo = id;
    vaciar(rotuloBarra, h('span', {}, '2'), ROTULOS[id]);
    Object.entries(barras).forEach(([m, b]) => { b.classList.toggle('activa', m === id); b.inert = m !== id; });
    modoActual = modos[id];
    modoActual.entrar(extra);
    actualizarRuta();
  }

  function actualizarRuta() {
    let ruta = '#/plano';
    if (st.modo !== 'recorrer') ruta += `/${st.modo}`;
    else if (st.preset) ruta += `/${st.preset}`;
    else if (st.instr) ruta += `?i=${encodeURIComponent(st.instr.texto)}`;
    if (location.hash !== ruta) history.replaceState(null, '', ruta);
    vaciar(contexto, h('span', { class: 'mesa-modo' }, MODOS.find((m) => m.id === st.modo).nombre),
      st.modo === 'recorrer' && st.instr ? h('code', {}, st.instr.texto) : null);
  }

  const teclado = (e) => {
    if (e.key === 'Escape' && mesa.classList.contains('completa')) { pantallaCompleta(false); return; }
    if (enfocable(e) || e.altKey || e.ctrlKey || e.metaKey) return;
    modoActual?.teclado?.(e);
  };
  document.addEventListener('keydown', teclado);

  recorrer.cargar(st.texto, { estado: null, preset: st.preset, silencioso: true });
  camara.todo(false);
  cambiarModo(st.modo, { desafio: st.desafio });

  return {
    destruir: () => {
      document.removeEventListener('keydown', teclado);
      document.removeEventListener('fullscreenchange', alCambiarCompleta);
      if (document.fullscreenElement === mesa) document.exitFullscreen();
      camara.destruir();
    },
  };
}

function montarRecorrer(ctx) {
  const { st, plano, panel, barra, pie } = ctx;

  const input = h('input', { id: 'instr-input', class: 'instr-input', type: 'text', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'characters', placeholder: 'ADD R3, R1, R2', title: 'ADD, SUB, AND, OR, XOR, NOT, MOV, SHL, SHR, SAR, CMP, sus versiones con inmediato, LDW, STW y los saltos condicionales', 'aria-describedby': 'instr-error instr-ayuda' });
  const error = h('p', { class: 'instr-error', id: 'instr-error', 'aria-live': 'assertive' });
  const ayuda = h('p', { class: 'instr-ayuda', id: 'instr-ayuda', 'aria-live': 'polite' });
  const presetsBotones = PRESETS.map((p) => h('li', {}, h('button', {
    type: 'button', class: 'preset', dataset: { id: p.id },
    onclick: () => cargar(p.texto, { estado: p.estado, preset: p.id }),
  }, h('span', { class: 'preset-titulo' }, p.titulo), h('code', {}, p.texto))));
  const formulario = h('form', { class: 'instr', onsubmit: (e) => { e.preventDefault(); cargar(input.value, { preset: null }); } },
    h('label', { for: 'instr-input' }, 'Instrucción'), input, h('button', { type: 'submit', class: 'boton' }, 'Recorrer'));
  vaciar(barra, h('ul', { class: 'presets', 'aria-label': 'Ejemplos del material' }, presetsBotones),
    h('div', { class: 'instr-propia' }, h('p', {}, 'O escribí la tuya'), formulario, h('div', { class: 'instr-mensajes' }, error, ayuda)));

  const narracion = h('section', { class: 'narracion', 'aria-live': 'polite' });
  const rapida = h('section', { class: 'ficha-rapida', hidden: true, 'aria-live': 'polite' });
  const gridSenales = h('ul', { class: 'senales-grid' });
  const focoSenales = h('div', { class: 'senales-foco' });
  const cajaEstado = h('div', { class: 'estado-form' });
  const cuerpoIR = h('tbody');
  const contenidoPanel = [
    narracion, rapida,
    h('details', { class: 'caja', open: true }, h('summary', {}, 'Señales de la Unidad de Control'), gridSenales, focoSenales),
    h('details', { class: 'caja' }, h('summary', {}, 'Valores de partida'), h('p', { class: 'nota-caja' }, 'Cambiá un valor y el recorrido se recalcula.'), cajaEstado),
    h('details', { class: 'caja' }, h('summary', {}, 'La instrucción en bits'),
      h('table', { class: 'tabla bits' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Campo'), h('th', { scope: 'col' }, 'Bits'), h('th', { scope: 'col' }, 'Valor'), h('th', { scope: 'col' }, 'Significa'))), cuerpoIR)),
  ];

  const botonAnterior = h('button', { type: 'button', class: 'boton secundario', 'aria-label': 'Paso anterior', onclick: () => irAPaso(st.paso - 1) }, h('span', { 'aria-hidden': 'true' }, '←'), h('span', { class: 'etq' }, ' Anterior'));
  const botonSiguiente = h('button', { type: 'button', class: 'boton', onclick: siguiente });
  const listaFases = h('ol', { class: 'fases' });
  const contador = h('p', { class: 'contador' });
  const barraPasos = h('nav', { class: 'pasos-barra', 'aria-label': 'Pasos del recorrido' }, botonAnterior, h('div', { class: 'fases-envoltura' }, listaFases, contador), botonSiguiente);

  function cargar(texto, { estado, preset, silencioso } = {}) {
    const r = ensamblar(texto);
    if (!r.ok) {
      error.textContent = r.error;
      input.setAttribute('aria-invalid', 'true');
      if (!st.instr) cargar(PRESETS[0].texto, { estado: PRESETS[0].estado, preset: PRESETS[0].id, silencioso });
      return false;
    }
    if (!tieneRecorrido(r.instr.mnem)) {
      error.textContent = `${r.instr.mnem} se puede ensamblar y codificar en el TP 5, pero todavía no tiene recorrido en el plano.`;
      input.setAttribute('aria-invalid', 'true');
      if (!st.instr) cargar(PRESETS[0].texto, { estado: PRESETS[0].estado, preset: PRESETS[0].id, silencioso });
      return false;
    }
    error.textContent = '';
    ayuda.textContent = '';
    input.removeAttribute('aria-invalid');
    st.instr = r.instr;
    input.value = r.instr.texto;
    if (estado) st.maquina = crearEstado(estado);
    st.preset = preset ?? null;
    st.paso = 0;
    st.respuestas = {};
    recalcular();
    presetsBotones.forEach((li) => li.firstChild.setAttribute('aria-pressed', String(li.firstChild.dataset.id === st.preset)));
    if (!silencioso && st.modo === 'recorrer') { construir(); pintar(); ctx.actualizarRuta(); ctx.mostrarMesa(); }
    return true;
  }

  function recalcular() {
    st.t = ejecutar(st.instr, st.maquina);
    st.rec = recorrido(st.t);
    st.paso = Math.min(st.paso, st.rec.pasos.length - 1);
  }

  function construir() {
    vaciar(panel, contenidoPanel);
    vaciar(pie, barraPasos);
    rapida.hidden = true;
    construirSenales();
    construirEstado();
    construirIR();
    construirFases();
  }

  // Las señales van como fichas compactas; abajo se explican solo las que importan en el paso.
  function construirSenales() {
    vaciar(gridSenales, SENALES.map((sg) => h('li', { class: 'senal', dataset: { senal: sg }, title: DESCRIPCION_SENAL[sg].texto },
      h('span', { class: 'senal-nombre' }, sg), h('span', { class: 'valor' }, '—'))));
  }

  function campoNumero(etiqueta, valor, alCambiar, extra = {}) {
    const inp = h('input', { type: 'number', inputmode: 'numeric', value: String(valor), step: extra.step ?? 1, min: extra.min });
    inp.addEventListener('change', () => {
      const v = Number.parseInt(inp.value, 10);
      if (Number.isNaN(v)) { inp.value = String(valor); return; }
      alCambiar(v);
      recalcular();
      actualizarMemoria();
      construirIR();
      pintar({ animar: false });
    });
    const span = h('span', {}, etiqueta);
    return { el: h('label', { class: 'campo-num' }, span, inp), span, inp };
  }

  let memoriaCampo = null;
  function actualizarMemoria() {
    if (!memoriaCampo || st.t.dir === null) return;
    memoriaCampo.span.textContent = `M[${st.t.dir}]`;
    memoriaCampo.inp.value = String((st.maquina.mem.get(st.t.dir) ?? 0) | 0);
  }

  function construirEstado() {
    const t = st.t;
    const items = [campoNumero('PC', st.maquina.pc, (v) => { st.maquina.pc = v >>> 0; }, { step: 4, min: 0 }).el];
    const regs = [...new Set([t.ra, t.rb].filter((x) => x !== null && x !== 0))];
    for (const r of regs) items.push(campoNumero(`R${r}`, st.maquina.regs[r] | 0, (v) => { st.maquina.regs[r] = v >>> 0; }).el);
    memoriaCampo = null;
    if (t.instr.tipo === 'LDW') {
      memoriaCampo = campoNumero(`M[${t.dir}]`, (st.maquina.mem.get(t.dir) ?? 0) | 0, (v) => { st.maquina.mem.set(st.t.dir, v >>> 0); });
      items.push(memoriaCampo.el);
    }
    if (t.instr.tipo === 'B') {
      items.push(h('fieldset', { class: 'banderas' }, h('legend', {}, 'Banderas que dejó la instrucción anterior'),
        ['n', 'z', 'c', 'v'].map((f) => h('label', {}, h('input', {
          type: 'checkbox', checked: st.maquina.flags[f] === 1,
          onchange: (e) => { st.maquina.flags[f] = e.target.checked ? 1 : 0; recalcular(); pintar({ animar: false }); },
        }), f.toUpperCase()))));
    }
    const notas = [];
    if (t.ra === 0 || t.rb === 0) notas.push('R0 vale siempre 0: no se puede cambiar.');
    const preset = PRESETS.find((p) => p.id === st.preset);
    vaciar(cajaEstado, items, notas.map((x) => h('p', { class: 'nota-caja' }, x)),
      preset ? h('button', { type: 'button', class: 'boton-texto', onclick: () => cargar(preset.texto, { estado: preset.estado, preset: preset.id }) }, 'Volver a los valores del ejemplo') : null,
      preset ? h('p', { class: 'nota-caja' }, `Ejemplo: ${preset.origen}.`) : null);
  }

  function construirIR() {
    const { instr, cod } = st.t;
    const significado = (c) => {
      switch (c.rol) {
        case 'opcode': return instr.formato === 'R' ? 'tipo R' : instr.formato === 'I' ? 'tipo I' : instr.formato === 'B' ? 'salto condicional' : instr.mnem;
        case 'rd': case 'rs1': case 'rs2': return `R${c.valor}`;
        case 'funct5': return instr.mnem.replace(/I$/, '') === 'CMP' ? 'CMP' : operacion(st.t.aluSel ?? 0)?.nombre ?? '';
        case 'cond': return instr.mnem;
        case 'imm': return n(instr.imm);
        default: return 'sin uso';
      }
    };
    vaciar(cuerpoIR, cod.campos.map((c) => h('tr', { class: `fila-${c.rol}` },
      h('th', { scope: 'row' }, c.nombre), h('td', {}, `[${c.desde}:${c.hasta}]`), h('td', { class: 'mono' }, c.bits), h('td', {}, significado(c)))),
    h('tr', { class: 'total' }, h('th', { scope: 'row' }, 'Palabra'), h('td', {}, '[31:0]'), h('td', { class: 'mono', colspan: 2 }, cod.hex)));
  }

  function construirFases() {
    const pasos = st.rec.pasos;
    vaciar(listaFases, FASES.map((f) => h('li', { class: `fase fase-${f.id}`, dataset: { fase: f.id } },
      h('span', { class: 'fase-sigla', title: `${f.nombre} (${f.detalle})` }, f.sigla),
      h('span', { class: 'puntos' }, pasos.filter((q) => q.fase === f.id).map((q) => h('button', {
        type: 'button', class: `punto${q.pregunta ? ' con-pregunta' : ''}`, dataset: { indice: q.indice },
        'aria-label': `Paso ${q.indice + 1}: ${q.titulo}${q.pregunta ? ' (con pregunta)' : ''}`,
        onclick: () => irAPaso(q.indice),
      }))))));
  }

  function actualizarFases(pendiente) {
    const pasos = st.rec.pasos;
    listaFases.querySelectorAll('.fase').forEach((li) => li.classList.toggle('actual', li.dataset.fase === pasos[st.paso].fase));
    listaFases.querySelectorAll('.punto').forEach((b) => {
      const i = Number(b.dataset.indice);
      b.classList.toggle('hecho', i < st.paso);
      b.classList.toggle('respondido', Boolean(st.respuestas[i]));
      if (i === st.paso) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    contador.textContent = `Paso ${st.paso + 1} de ${pasos.length}`;
    botonAnterior.disabled = st.paso === 0;
    const ultimo = st.paso === pasos.length - 1;
    botonSiguiente.disabled = ultimo && !pendiente;
    vaciar(botonSiguiente, h('span', { class: 'etq' }, `${pendiente ? 'Ver respuesta' : ultimo ? 'Fin del ciclo' : 'Siguiente'} `), h('span', { 'aria-hidden': 'true' }, '→'));
    botonSiguiente.setAttribute('aria-label', pendiente ? 'Ver respuesta' : ultimo ? 'Fin del ciclo' : 'Siguiente paso');
  }

  function pintar({ animar = true } = {}) {
    const { pasos } = st.rec;
    const p = pasos[st.paso];
    const resp = st.respuestas[st.paso];
    const pendiente = Boolean(p.pregunta && !resp);
    const datos = datosDePaso(st.t, pasos, pendiente ? Math.max(0, st.paso - 1) : st.paso);
    const candidatos = pendiente ? p.pregunta.opciones.map((o) => o.cable).filter(Boolean) : [];
    const porPredecir = pasos.filter((q) => q.pregunta && q.indice >= st.paso && !st.respuestas[q.indice] && Array.isArray(q.senales)).flatMap((q) => q.senales);
    if (datos.senales) for (const sg of porPredecir) datos.senales[sg] = '?';
    if (pendiente) {
      plano.aplicar({
        bloques: p.bloques, candidatos, datos,
        valores: Object.fromEntries(candidatos.map((id) => [id, valorDeCable(st.t, id)]).filter(([, v]) => v !== undefined)),
      });
      plano.animar([]);
    } else {
      plano.aplicar({
        activos: p.cables, bloques: p.bloques, descartados: p.descartados, apagados: p.apagados,
        valores: p.valores, fantasma: p.fantasma, senalesFoco: p.senales === true ? SENALES : p.senales ?? [], datos,
      });
      if (animar) plano.animar(p.cables.filter((id) => cable(id).tipo !== 'ctrl'));
    }
    if (st.sigue) ctx.encuadrar([...p.bloques, ...p.cables, ...candidatos]);
    pintarNarracion(p, resp, pendiente);
    actualizarSenales(p, datos);
    actualizarFases(pendiente);
  }

  function pintarNarracion(p, resp, pendiente) {
    const fase = FASES.find((f) => f.id === p.fase);
    const ultimo = st.paso === st.rec.pasos.length - 1;
    vaciar(narracion,
      h('p', { class: 'paso-meta' }, h('span', { class: `fase-chip fase-${p.fase}` }, `${fase.sigla} · ${fase.nombre}`), h('code', { class: 'paso-instr' }, st.instr.texto)),
      st.paso === 0 ? st.t.avisos.map((a) => h('p', { class: 'aviso' }, a)) : null,
      h('h2', { class: 'paso-titulo' }, pendiente ? 'Antes de seguir, predecí' : p.titulo),
      pendiente ? pregunta(p) : [resp ? devolucion(p, resp) : null, h('p', { class: 'paso-texto' }, resaltar(p.texto))],
      ultimo && !pendiente ? resumen() : null);
  }

  function pregunta(p) {
    return h('div', { class: 'pregunta' },
      h('p', { class: 'pregunta-texto' }, resaltar(p.pregunta.texto)),
      h('div', { class: 'opciones' }, p.pregunta.opciones.map((o, i) => h('button', { type: 'button', class: 'opcion', onclick: () => responder(i) }, resaltar(o.texto)))),
      h('button', { type: 'button', class: 'boton-texto', onclick: () => responder(-1) }, 'Mostrame la respuesta'));
  }

  function devolucion(p, resp) {
    const correcta = p.pregunta.opciones.find((o) => o.correcta);
    const elegida = p.pregunta.opciones[resp.elegida];
    if (resp.correcta) return h('div', { class: 'devolucion ok' }, h('strong', {}, 'Bien visto. '), resaltar(correcta.por));
    if (!elegida) return h('div', { class: 'devolucion neutra' }, h('strong', {}, 'Respuesta: '), resaltar(`${correcta.texto}. ${correcta.por}`));
    return h('div', { class: 'devolucion mal' }, h('strong', {}, 'No es esa. '), resaltar(elegida.por), ' ', h('strong', {}, 'La correcta: '), resaltar(`${correcta.texto}.`));
  }

  function resumen() {
    const t = st.t;
    const cambios = [];
    if (t.escribe && t.instr.rd !== 0) cambios.push(`R${t.instr.rd} = ${n(t.wd)}`);
    if (t.instr.tipo === 'STW') cambios.push(`M[${t.dir}] = ${n(t.datoStore)}`);
    if (t.senales.FlagWr === '1') cambios.push(`N = ${t.alu.n}, Z = ${t.alu.z}, C = ${t.alu.c}, V = ${t.alu.v}`);
    cambios.push(`PC = ${u(t.pcNuevo)}`);
    const preguntas = st.rec.pasos.filter((q) => q.pregunta);
    const bien = preguntas.filter((q) => st.respuestas[q.indice]?.correcta).length;
    return h('div', { class: 'resumen' },
      h('p', { class: 'resumen-titulo' }, `${t.instr.texto} terminó en un solo ciclo.`),
      h('p', {}, 'Quedó: ', resaltar(cambios.join(' · '))),
      preguntas.length ? h('p', {}, `Predicciones acertadas: ${bien} de ${preguntas.length}.`) : null,
      h('div', { class: 'acciones' },
        h('button', { type: 'button', class: 'boton', onclick: () => ctx.irA('desafiar', { desafio: 'camino', texto: t.instr.texto, estado: clonarEstado(st.maquina) }) }, 'Marcalo sin ayudas'),
        h('button', { type: 'button', class: 'boton secundario', onclick: seguirDesdeAca }, 'Seguir desde este estado'),
        h('button', { type: 'button', class: 'boton-texto', onclick: () => irAPaso(0) }, 'Repetir')));
  }

  function seguirDesdeAca() {
    st.maquina = clonarEstado(st.t.despues);
    st.preset = null;
    presetsBotones.forEach((li) => li.firstChild.setAttribute('aria-pressed', 'false'));
    error.textContent = '';
    ayuda.textContent = `Listo: la máquina quedó con PC = ${u(st.maquina.pc)}${st.t.escribe && st.instr.rd ? ` y R${st.instr.rd} = ${n(st.t.wd)}` : ''}. Escribí la próxima instrucción y tocá Recorrer.`;
    input.focus();
    input.select();
  }

  function responder(i) {
    const p = st.rec.pasos[st.paso];
    st.respuestas[st.paso] = { elegida: i, correcta: i >= 0 && p.pregunta.opciones[i].correcta };
    pintar();
    narracion.querySelector('.devolucion')?.setAttribute('tabindex', '-1');
  }

  function irAPaso(i) {
    if (i < 0 || i >= st.rec.pasos.length) return;
    st.paso = i;
    rapida.hidden = true;
    pintar();
  }

  function siguiente() {
    const p = st.rec.pasos[st.paso];
    if (p.pregunta && !st.respuestas[st.paso]) { responder(-1); return; }
    irAPaso(st.paso + 1);
  }

  function actualizarSenales(p, datos) {
    const foco = new Set(p.senales === true ? [] : p.senales ?? []);
    gridSenales.querySelectorAll('.senal').forEach((li) => {
      const sg = li.dataset.senal;
      const v = datos.senales?.[sg];
      li.querySelector('.valor').textContent = v ?? '—';
      li.classList.toggle('foco', foco.has(sg));
      li.classList.toggle('sin-valor', v === undefined);
    });
    const valor = (sg) => datos.senales?.[sg];
    const explicadas = [...foco].filter((sg) => valor(sg) !== undefined);
    const ahora = p.pregunta && !st.respuestas[st.paso];
    vaciar(focoSenales, explicadas.length
      ? h('ul', {}, explicadas.map((sg) => h('li', {}, h('strong', { class: 'v senal' }, `${sg} = ${valor(sg)}`), ' ',
        valor(sg) === '?' ? (ahora ? 'La predecís en este paso: elegí una respuesta.' : 'La vas a predecir más adelante.') : valor(sg) === 'X' ? 'No importa: su valor no cambia el resultado.' : DESCRIPCION_SENAL[sg].texto)))
      : h('p', { class: 'nota-caja' }, datos.senales ? 'En este paso no cambia ninguna señal. Pasá el puntero sobre una para ver qué hace.' : 'La Unidad de Control todavía no decodificó la instrucción: sus señales aparecen en ID.'));
  }

  function fichaRapida(x) {
    if (!x) { rapida.hidden = true; return; }
    const info = x.tipo === 'bloque' ? bloque(x.id) : cable(x.id);
    vaciar(rapida,
      h('div', { class: 'ficha-rapida-cabeza' }, h('p', { class: 'ficha-tipo' }, x.tipo === 'bloque' ? 'Bloque' : TIPOS_DE_CABLE[info.tipo].nombre),
        h('button', { type: 'button', class: 'boton-icono', 'aria-label': 'Cerrar la ficha', onclick: () => { rapida.hidden = true; } }, '×')),
      h('h3', {}, info.nombre),
      h('p', {}, x.tipo === 'bloque' ? info.que : info.lleva),
      h('button', { type: 'button', class: 'boton-texto', onclick: () => { st.elegido = x; ctx.irA('explorar'); } }, 'Ver la ficha completa en Explorar'));
    rapida.hidden = false;
  }

  function tocar(x) {
    const p = st.rec.pasos[st.paso];
    if (x?.tipo === 'cable' && p.pregunta && !st.respuestas[st.paso]) {
      const i = p.pregunta.opciones.findIndex((o) => o.cable === x.id);
      if (i >= 0) { responder(i); return; }
    }
    fichaRapida(x);
  }

  return {
    cargar,
    entrar(extra = {}) {
      if (extra.texto) cargar(extra.texto, { estado: extra.estado, preset: extra.preset ?? null, silencioso: true });
      construir();
      if (extra.paso !== undefined) st.paso = Math.min(extra.paso, st.rec.pasos.length - 1);
      pintar();
    },
    pintar,
    tocar,
    teclado(e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); siguiente(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); irAPaso(st.paso - 1); }
    },
  };
}
