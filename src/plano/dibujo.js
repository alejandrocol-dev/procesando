// Dibuja el plano en SVG a partir del modelo y aplica estados visuales:
// qué está activo, qué se descarta, qué valor lleva cada cable.

import { BLOQUES, CABLES, CAMPOS_IR, LIENZO, cable, bloque } from './modelo.js';

const NS = 'http://www.w3.org/2000/svg';

function s(tag, attrs = {}, hijos = []) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined && v !== false) el.setAttribute(k, v);
  for (const h of [].concat(hijos)) if (h !== null && h !== undefined) el.append(h);
  return el;
}
const texto = (x, y, contenido, attrs = {}) => { const t = s('text', { x, y, ...attrs }); t.textContent = contenido; return t; };

const ORDEN = ['ctrl', 'aluctl', 'flags', 'instr', 'inm', 'store', 'datos', 'res', 'wb'];
const trazo = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');

function recortar(pts, cuanto) {
  const out = pts.map((p) => [...p]);
  const [a, b] = [out.at(-2), out.at(-1)];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (l > cuanto) { b[0] -= ((b[0] - a[0]) / l) * cuanto; b[1] -= ((b[1] - a[1]) / l) * cuanto; }
  return out;
}

function punta(pts) {
  const [a, b] = [pts.at(-2), pts.at(-1)];
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const L = 10;
  const W = 5;
  const c = Math.cos(ang);
  const sn = Math.sin(ang);
  return [[b[0], b[1]], [b[0] - L * c + W * sn, b[1] - L * sn - W * c], [b[0] - L * c - W * sn, b[1] - L * sn + W * c]].map((p) => p.join(',')).join(' ');
}

export function puntoDeValor(c) {
  if (c.valorEn) return { x: c.valorEn[0], y: c.valorEn[1], ancla: c.valorEn[2] ?? 'start' };
  if (c.et) return { x: c.et[0], y: c.et[1] - 4, ancla: c.ancla ?? 'middle' };
  let mejor = null;
  for (let i = 1; i < c.pts.length; i += 1) {
    const [a, b] = [c.pts[i - 1], c.pts[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!mejor || l > mejor.l) mejor = { l, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
  }
  return { x: mejor.x, y: mejor.y, ancla: 'middle' };
}

function poligonoMux(b) {
  const i = Math.round(b.h * 0.13);
  return `${b.x},${b.y} ${b.x + b.w},${b.y + i} ${b.x + b.w},${b.y + b.h - i} ${b.x},${b.y + b.h}`;
}

function poligonoAlu(b) {
  const { x, y, w, h } = b;
  return [[x, y], [x + w, y + h * 0.2], [x + w, y + h * 0.8], [x, y + h], [x, y + h * 0.567], [x + 25, y + h / 2], [x, y + h * 0.433]].map((p) => p.join(',')).join(' ');
}

export function crearPlano({ alElegir } = {}) {
  const refs = { bloques: {}, cables: {}, chips: {}, dinamico: {} };
  const svg = s('svg', {
    class: 'plano', viewBox: `0 0 ${LIENZO.ancho} ${LIENZO.alto}`, preserveAspectRatio: 'xMidYMid meet',
    role: 'group', 'aria-label': 'Plano del camino de datos de ARCH-32, nivel 3',
  });
  svg.append(s('defs', {}, [
    s('pattern', { id: 'grilla', width: 20, height: 20, patternUnits: 'userSpaceOnUse' }, [s('circle', { cx: 1, cy: 1, r: 1, class: 'grilla-punto' })]),
    s('filter', { id: 'brillo', x: '-20%', y: '-20%', width: '140%', height: '140%' }, [
      s('feGaussianBlur', { stdDeviation: 3.5, result: 'b' }),
      s('feMerge', {}, [s('feMergeNode', { in: 'b' }), s('feMergeNode', { in: 'SourceGraphic' })]),
    ]),
  ]));
  svg.append(s('rect', { class: 'fondo', x: -2000, y: -2000, width: LIENZO.ancho + 4000, height: LIENZO.alto + 4000 }));
  svg.append(s('rect', { x: -2000, y: -2000, width: LIENZO.ancho + 4000, height: LIENZO.alto + 4000, fill: 'url(#grilla)' }));

  const capaCables = s('g', { class: 'capa-cables' });
  const capaBloques = s('g', { class: 'capa-bloques' });
  const capaFantasma = s('g', { class: 'capa-fantasma' });
  const capaChips = s('g', { class: 'capa-chips', 'aria-hidden': 'true' });
  const capaFichas = s('g', { class: 'capa-fichas', 'aria-hidden': 'true' });
  svg.append(capaCables, capaBloques, capaFantasma, capaChips, capaFichas);

  const elegir = (tipo, id) => alElegir?.({ tipo, id });

  for (const c of [...CABLES].sort((a, b) => ORDEN.indexOf(a.tipo) - ORDEN.indexOf(b.tipo))) {
    const recorte = c.sinPunta ? c.pts : recortar(c.pts, 8);
    const g = s('g', { class: `cable tipo-${c.tipo}`, 'data-id': c.id });
    g.append(
      s('path', { class: 'halo', d: trazo(c.pts) }),
      s('path', { class: 'trazo', d: trazo(recorte) }),
      s('path', { class: 'flujo', d: trazo(recorte) }),
      c.sinPunta ? null : s('polygon', { class: 'punta', points: punta(c.pts) }),
    );
    if (c.nodo) g.append(s('circle', { class: 'nodo', cx: c.nodo[0], cy: c.nodo[1], r: 4 }));
    if (c.etiqueta) g.append(texto(c.et[0], c.et[1], c.etiqueta, { class: 'etiqueta', 'text-anchor': c.ancla ?? 'middle' }));
    const toque = s('path', { class: 'toque', d: trazo(c.pts) });
    toque.append(s('title', {}, [c.nombre]));
    g.append(toque);
    g.addEventListener('click', (e) => { e.stopPropagation(); elegir('cable', c.id); });
    refs.cables[c.id] = g;
    capaCables.append(g);

    const p = puntoDeValor(c);
    const chip = s('g', { class: `chip tipo-${c.tipo}`, 'data-id': c.id, transform: `translate(${p.x},${p.y})` });
    chip.append(s('rect', { rx: 6, height: 20, y: -14 }), texto(0, 1, '', { 'text-anchor': 'start' }));
    chip.dataset.ancla = p.ancla;
    refs.chips[c.id] = chip;
    capaChips.append(chip);
  }

  for (const b of BLOQUES) {
    const forma = b.forma ?? 'rect';
    const g = s('g', { class: `bloque tono-${b.tono} forma-${forma}`, 'data-id': b.id, tabindex: 0, role: 'button', 'aria-label': `${b.nombre}. ${b.sub}` });
    if (forma === 'mux') {
      g.append(s('polygon', { class: 'cuerpo', points: poligonoMux(b) }));
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      g.append(texto(cx, cy + 4, b.nombre, { class: 'mux-nombre', transform: `rotate(-90 ${cx} ${cy})`, 'text-anchor': 'middle' }));
      refs.dinamico[`${b.id}-entradas`] = {};
      for (const c of CABLES.filter((x) => x.a[0] === b.id && /^[01]$/.test(x.a[1]))) {
        const t = texto(b.x + 5, c.pts.at(-1)[1] + 4, c.a[1], { class: 'mux-entrada' });
        refs.dinamico[`${b.id}-entradas`][c.a[1]] = t;
        g.append(t);
      }
    } else if (forma === 'alu') {
      g.append(s('polygon', { class: 'cuerpo', points: poligonoAlu(b) }));
      g.append(texto(1012, 222, 'ALU', { class: 'alu-nombre', 'text-anchor': 'middle' }));
      refs.dinamico.aluOp = texto(1012, 258, 'A op B', { class: 'dato', 'text-anchor': 'middle' });
      refs.dinamico.aluCuenta = texto(1012, 284, '', { class: 'dato tenue', 'text-anchor': 'middle' });
      g.append(refs.dinamico.aluOp, refs.dinamico.aluCuenta);
      g.append(texto(944, 175, 'A', { class: 'puerto' }), texto(944, 325, 'B', { class: 'puerto' }), texto(1074, 264, 'F', { class: 'puerto', 'text-anchor': 'end' }));
    } else if (b.h < 70) {
      g.classList.add('compacto');
      g.append(s('rect', { class: 'cuerpo', x: b.x, y: b.y, width: b.w, height: b.h, rx: 9 }));
      g.append(s('rect', { class: 'banda', x: b.x, y: b.y, width: 6, height: b.h, rx: 3 }));
      g.append(texto(b.x + 16, b.y + (b.h < 50 ? 17 : 21), b.nombre, { class: 'titulo' }));
      const sub = b.id === 'pc'
        ? texto(b.x + b.w - 10, b.y + 21, b.sub, { class: 'sub', 'text-anchor': 'end' })
        : texto(b.x + 16, b.y + (b.h < 50 ? 32 : 40), b.sub, { class: 'sub' });
      refs.dinamico[`${b.id}-sub`] = sub;
      g.append(sub);
    } else {
      g.append(s('rect', { class: 'cuerpo', x: b.x, y: b.y, width: b.w, height: b.h, rx: 10 }));
      g.append(s('path', { class: 'banda', d: `M${b.x},${b.y + 28} V${b.y + 10} a10,10 0 0 1 10,-10 H${b.x + b.w - 10} a10,10 0 0 1 10,10 V${b.y + 28} Z` }));
      g.append(texto(b.x + 12, b.y + 19, b.nombre, { class: 'titulo' }));
      if (b.id === 'pcnext') g.append(texto(b.x + 12, b.y + 46, b.sub, { class: 'sub' }));
    }
    g.addEventListener('click', (e) => { e.stopPropagation(); elegir('bloque', b.id); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir('bloque', b.id); } });
    refs.bloques[b.id] = g;
    capaBloques.append(g);
  }

  contenidoFijo(refs);
  svg.addEventListener('click', () => alElegir?.(null));

  const fantasma = s('g', { class: 'fantasma' }, [
    s('path', { d: 'M458,372 C 520,372 540,262 590,262' }),
    texto(500, 412, 'Rx → RB: el nivel 3', { 'text-anchor': 'middle' }),
    texto(500, 426, 'no lo dibuja', { 'text-anchor': 'middle' }),
  ]);
  capaFantasma.append(fantasma);
  refs.fantasma = fantasma;

  return {
    svg,
    refs,
    aplicar: (v) => aplicar(svg, refs, v),
    caja: (ids) => cajaDe(refs, ids),
    animar: (ids) => animar(svg, refs, ids),
  };
}

function contenidoFijo(refs) {
  const add = (id, ...els) => refs.bloques[id].append(...els);
  const d = refs.dinamico;

  d.pc = texto(125, 286, '#0', { class: 'valor-grande', 'text-anchor': 'middle' });
  add('pc', d.pc);
  d.pc4 = texto(52, 136, 'PC + 4', { class: 'dato' });
  d.pcDestino = texto(52, 155, '', { class: 'dato tenue' });
  add('pcnext', d.pc4, d.pcDestino);

  add('imem', texto(262, 112, 'IR [31:0]', { class: 'sub' }));
  d.irBits = texto(262, 132, '', { class: 'ir-bits' });
  d.irHex = texto(262, 150, 'Esperando una instrucción', { class: 'dato tenue' });
  add('imem', d.irBits, d.irHex);
  d.campos = {};
  for (const c of CAMPOS_IR) {
    const g = s('g', { class: `campo campo-${c.id}` });
    g.append(s('rect', { x: c.x, y: c.y, width: c.w, height: c.h, rx: 6 }));
    let valor;
    if (c.lado === 'der') {
      g.append(texto(c.x + 8, c.y + 18, c.nombre, { class: 'campo-nombre' }), texto(c.x + 92, c.y + 18, c.bits, { class: 'campo-bits' }));
      valor = texto(c.x + c.w - 8, c.y + 18, '', { class: 'campo-valor', 'text-anchor': 'end' });
    } else {
      g.append(texto(c.x + c.w / 2, c.y + 15, c.nombre, { class: 'campo-nombre', 'text-anchor': 'middle' }));
      valor = texto(c.x + c.w / 2, c.y + 34, c.bits.split('\n')[0], { class: 'campo-valor', 'text-anchor': 'middle' });
      valor.dataset.vacio = c.bits.split('\n')[0];
    }
    d.campos[c.id] = valor;
    g.append(valor);
    refs.bloques.imem.append(g);
  }
  add('imem', texto(262, 300, 'Los números de registro van al banco;', { class: 'nota' }), texto(262, 314, 'opcode, funct5 e inmediato, hacia abajo.', { class: 'nota' }));

  add('bank',
    texto(596, 204, 'RA', { class: 'puerto' }), texto(596, 254, 'RB', { class: 'puerto' }), texto(596, 349, 'WA', { class: 'puerto' }),
    texto(784, 174, 'A', { class: 'puerto', 'text-anchor': 'end' }), texto(784, 304, 'B', { class: 'puerto', 'text-anchor': 'end' }),
    texto(697, 55, 'WD', { class: 'puerto' }), texto(596, 466, 'RegWrite', { class: 'puerto' }));
  d.regs = [];
  for (let i = 0; i < 16; i += 1) {
    const col = i < 8 ? 0 : 1;
    const fila = i % 8;
    const x = 620 + col * 78;
    const y = 104 + fila * 25;
    const g = s('g', { class: 'registro', 'data-reg': i });
    g.append(s('rect', { x, y, width: 74, height: 21, rx: 5 }));
    g.append(texto(x + 6, y + 15, `R${i}`, { class: 'reg-nombre' }));
    const v = texto(x + 68, y + 15, '0', { class: 'reg-valor', 'text-anchor': 'end' });
    g.append(v);
    d.regs.push({ g, v });
    refs.bloques.bank.append(g);
  }
  add('bank', texto(624, 320, 'R0 = 0 fijo · R14 = SP · R15 = LR', { class: 'nota' }), texto(624, 392, 'Dos lecturas (RA, RB) y una', { class: 'nota' }), texto(624, 406, 'escritura (WA, WD) por ciclo.', { class: 'nota' }));

  add('dmem', texto(1142, 364, 'Solo la usan LDW y STW.', { class: 'nota' }), texto(1136, 176, 'Dirección', { class: 'puerto' }), texto(1136, 326, 'Dato a escribir', { class: 'puerto' }), texto(1294, 281, 'Dato leído', { class: 'puerto', 'text-anchor': 'end' }));
  d.mem = [];
  for (let i = 0; i < 3; i += 1) {
    const y = 198 + i * 25;
    const g = s('g', { class: 'palabra' });
    g.append(s('rect', { x: 1142, y, width: 146, height: 21, rx: 5 }));
    const dir = texto(1148, y + 15, '', { class: 'reg-nombre' });
    const val = texto(1282, y + 15, '', { class: 'reg-valor', 'text-anchor': 'end' });
    g.append(dir, val);
    d.mem.push({ g, dir, val });
    refs.bloques.dmem.append(g);
  }

  d.uc = texto(700, 812, 'Mira el opcode y abre o cierra caminos con las señales.', { class: 'dato tenue', 'text-anchor': 'middle' });
  add('uc', d.uc);
  d.senales = {};
  for (const c of CABLES.filter((x) => x.senal)) {
    const x = c.id === 'c-pcsrc' ? 275 : c.pts[0][0];
    const g = s('g', { class: 'uc-senal', 'data-senal': c.senal });
    g.append(s('rect', { x: x - 16, y: 774, width: 32, height: 19, rx: 4 }));
    const t = texto(x, 788, '·', { 'text-anchor': 'middle' });
    g.append(t);
    d.senales[c.senal] = { g, t };
    refs.bloques.uc.append(g);
  }
  const flag = s('g', { class: 'uc-senal', 'data-senal': 'FlagWr' });
  flag.append(s('rect', { x: 1074, y: 774, width: 32, height: 19, rx: 4 }));
  const ft = texto(1090, 788, '·', { 'text-anchor': 'middle' });
  flag.append(ft, texto(1090, 806, 'FlagWr', { class: 'nota', 'text-anchor': 'middle' }));
  d.senales.FlagWr = { g: flag, t: ft };
  refs.bloques.uc.append(flag);
}

const lista = (x) => new Set(x ?? []);

function aplicar(svg, refs, v = {}) {
  const activos = lista(v.activos);
  const bloques = lista(v.bloques);
  const descartados = lista(v.descartados);
  const apagados = lista(v.apagados);
  const vecinos = lista(v.vecinos);
  const marcados = lista(v.marcados);
  const candidatos = lista(v.candidatos);
  const ok = lista(v.correccion?.ok);
  const falta = lista(v.correccion?.falta);
  const sobra = lista(v.correccion?.sobra);
  const foco = activos.size || bloques.size || candidatos.size || v.elegido || v.correccion;
  svg.classList.toggle('con-foco', Boolean(foco));
  svg.classList.toggle('modo-marcar', Boolean(v.marcar));

  for (const [id, g] of Object.entries(refs.cables)) {
    const cl = g.classList;
    cl.toggle('activo', activos.has(id));
    cl.toggle('descartado', descartados.has(id));
    cl.toggle('apagado', apagados.has(id));
    cl.toggle('vecino', vecinos.has(id));
    cl.toggle('elegido', v.elegido === id);
    cl.toggle('marcado', marcados.has(id));
    cl.toggle('candidato', candidatos.has(id));
    cl.toggle('ok', ok.has(id));
    cl.toggle('falta', falta.has(id));
    cl.toggle('sobra', sobra.has(id));
    cl.toggle('con-valor', v.valores?.[id] !== undefined);
  }
  for (const [id, g] of Object.entries(refs.bloques)) {
    g.classList.toggle('activo', bloques.has(id));
    g.classList.toggle('vecino', vecinos.has(id));
    g.classList.toggle('elegido', v.elegido === id);
    g.setAttribute('aria-pressed', v.elegido === id ? 'true' : 'false');
  }
  for (const [id, chip] of Object.entries(refs.chips)) {
    const valor = v.valores?.[id];
    chip.classList.toggle('visible', valor !== undefined);
    chip.classList.toggle('descartado', descartados.has(id));
    chip.classList.toggle('apagado', apagados.has(id));
    if (valor === undefined) continue;
    const t = chip.querySelector('text');
    const senal = cable(id).senal;
    const contenido = descartados.has(id) ? `✕ ${valor}` : senal ? `${senal} = ${valor}` : valor;
    if (t.textContent !== contenido) {
      t.textContent = contenido;
      const ancho = Math.max(24, contenido.length * 8.45 + 12);
      const desde = chip.dataset.ancla === 'start' ? 0 : chip.dataset.ancla === 'end' ? -ancho : -ancho / 2;
      chip.querySelector('rect').setAttribute('x', desde);
      chip.querySelector('rect').setAttribute('width', ancho);
      t.setAttribute('x', desde + 6);
    }
  }
  refs.fantasma.classList.toggle('visible', Boolean(v.fantasma));
  datos(refs, v.datos ?? {}, v.senalesFoco);
}

function datos(refs, x, senalesFoco = []) {
  const d = refs.dinamico;
  d.pc.textContent = x.pc === undefined ? '#0' : `#${x.pc >>> 0}`;
  d.pc4.textContent = x.pc === undefined ? 'PC + 4' : `PC + 4 = #${(x.pc + 4) >>> 0}`;
  d.pcDestino.textContent = x.destino === undefined || x.destino === null ? '' : `destino = #${x.destino >>> 0}`;

  if (x.cod) {
    d.irBits.replaceChildren(...x.cod.campos.map((c, i) => {
      const t = s('tspan', { class: `bits-${c.rol}`, dx: i ? 4 : 0 });
      t.textContent = c.bits;
      return t;
    }));
    d.irHex.textContent = `${x.cod.hex} · ${x.texto}`;
  } else {
    d.irBits.replaceChildren();
    d.irHex.textContent = 'Esperando una instrucción';
  }
  for (const [id, t] of Object.entries(d.campos)) {
    const valor = x.campos?.[id];
    t.textContent = valor ?? (t.dataset.vacio ?? '');
    t.parentNode.classList.toggle('con-valor', valor !== undefined && valor !== null);
  }

  const leidos = new Set(x.leidos ?? []);
  d.regs.forEach(({ g, v }, i) => {
    const val = x.regs?.[i] ?? 0;
    v.textContent = String(val | 0).replace('-', '−');
    g.classList.toggle('leido', leidos.has(i));
    g.classList.toggle('escrito', x.escrito === i);
    g.classList.toggle('editado', (x.editados ?? []).includes(i));
  });

  const filas = x.mem ?? [];
  d.mem.forEach(({ g, dir, val }, i) => {
    const f = filas[i];
    g.classList.toggle('vacia', !f);
    g.classList.toggle('activa', Boolean(f?.activa));
    dir.textContent = f ? `M[${f.dir >>> 0}]` : i === 1 && !filas.length ? 'sin acceso' : '';
    val.textContent = f ? String(f.valor | 0).replace('-', '−') : '';
  });

  d.aluOp.textContent = x.alu?.op ?? 'A op B';
  d.aluCuenta.textContent = x.alu?.cuenta ?? '';

  for (const id of ['ext', 'sl2', 'aluctl']) {
    const sub = d[`${id}-sub`];
    sub.textContent = x[id] ?? bloque(id).sub;
    sub.classList.toggle('dato', Boolean(x[id]));
  }
  for (const id of ['muxb', 'muxwd', 'muxwa']) {
    const sel = x.mux?.[id];
    for (const [k, t] of Object.entries(d[`${id}-entradas`])) t.classList.toggle('elegida', sel === k);
  }

  d.uc.textContent = x.uc ?? 'Mira el opcode y abre o cierra caminos con las señales.';
  const foco = new Set(senalesFoco);
  for (const [nombre, { g, t }] of Object.entries(d.senales)) {
    const valor = x.senales?.[nombre];
    t.textContent = valor ?? '·';
    g.classList.toggle('con-valor', valor !== undefined);
    g.classList.toggle('foco', foco.has(nombre));
  }
}

function cajaDe(refs, ids) {
  let caja = null;
  for (const id of ids) {
    const el = refs.bloques[id] ?? refs.cables[id]?.querySelector('.halo');
    if (!el) continue;
    const b = el.getBBox();
    if (!caja) caja = { x1: b.x, y1: b.y, x2: b.x + b.width, y2: b.y + b.height };
    else caja = { x1: Math.min(caja.x1, b.x), y1: Math.min(caja.y1, b.y), x2: Math.max(caja.x2, b.x + b.width), y2: Math.max(caja.y2, b.y + b.height) };
  }
  return caja && { x: caja.x1, y: caja.y1, w: caja.x2 - caja.x1, h: caja.y2 - caja.y1 };
}

let animacion = 0;
function animar(svg, refs, ids) {
  animacion += 1;
  const turno = animacion;
  svg.querySelectorAll('.token').forEach((t) => t.remove());
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const capa = svg.querySelector('.capa-chips');
  ids.forEach((id, i) => {
    const c = cable(id);
    const path = refs.cables[id]?.querySelector('.trazo');
    if (!c || !path) return;
    const total = path.getTotalLength();
    const token = s('circle', { class: `token tipo-${c.tipo}`, r: 6 });
    capa.prepend(token);
    const inicio = performance.now() + i * 180;
    const dur = Math.min(1100, 350 + total * 1.1);
    const paso = (ahora) => {
      if (turno !== animacion) { token.remove(); return; }
      const k = Math.min(1, Math.max(0, (ahora - inicio) / dur));
      const e = 1 - (1 - k) ** 3;
      const p = path.getPointAtLength(e * total);
      token.setAttribute('cx', p.x);
      token.setAttribute('cy', p.y);
      token.style.opacity = k <= 0 ? 0 : k >= 1 ? 0 : 1;
      if (k < 1) requestAnimationFrame(paso); else token.remove();
    };
    requestAnimationFrame(paso);
  });
}
