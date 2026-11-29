// Avance del estudiante: qué lecciones vio y cómo le fue al comprobar.
// Se guarda solo en este navegador.

const CLAVE = 'procesando-avance';
const vacio = () => ({ vistas: {}, aciertos: {}, ultima: null });
let estado = leer();
const oyentes = new Set();

function leer() {
  try { return { ...vacio(), ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') }; } catch { return vacio(); }
}

function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch { /* sin almacenamiento */ }
  oyentes.forEach((f) => f());
}

export const vista = (clave) => Boolean(estado.vistas[clave]);
export const ultima = () => estado.ultima;
export const aciertos = (clave) => estado.aciertos[clave] ?? null;
export const alCambiar = (f) => { oyentes.add(f); return () => oyentes.delete(f); };

export function marcarVista(clave) {
  if (estado.vistas[clave]) return;
  estado.vistas[clave] = Date.now();
  guardar();
}

export function registrarVisita(clave) {
  if (estado.ultima === clave) return;
  estado.ultima = clave;
  guardar();
}

export function registrarAciertos(clave, bien, total) {
  estado.aciertos[clave] = [bien, total];
  guardar();
}

export function reiniciar() {
  estado = vacio();
  guardar();
}
