import { limpiarLinea, limpiarParrafo, soloDigitos } from "./texto";
import { MAXIMO_POR_PRODUCTO, MEDIOS_PAGO, ZONAS, type ItemCarrito, type MedioPago, type Zona } from "./tipos";

/**
 * Datos del pedido que arma el cliente. La misma validación corre en el navegador (para
 * marcar errores) y en el servidor (que no confía en el navegador).
 */

export const LIMITES = {
  nombre: 80,
  calle: 80,
  numero: 12,
  entreCalles: 100,
  observaciones: 400,
  productos: 60,
} as const;

export type Entrega =
  | { modo: "retiro" }
  | { modo: "envio"; calle: string; numero: string; entreCalles: string; zona: Zona };

export interface PedidoLimpio {
  items: ItemCarrito[];
  nombre: string;
  /** Solo dígitos. */
  telefono: string;
  pago: MedioPago;
  entrega: Entrega;
  observaciones: string;
}

export type CampoPedido =
  | "items"
  | "nombre"
  | "telefono"
  | "pago"
  | "entrega"
  | "calle"
  | "numero"
  | "entreCalles"
  | "zona"
  | "observaciones";

export type ErroresPedido = Partial<Record<CampoPedido, string>>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function esObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Valida y normaliza los ítems del carrito. Devuelve null si alguno es inválido. */
export function limpiarItems(valor: unknown): ItemCarrito[] | null {
  if (!Array.isArray(valor) || valor.length === 0 || valor.length > LIMITES.productos) return null;
  const vistos = new Set<string>();
  const items: ItemCarrito[] = [];
  for (const it of valor) {
    if (!esObjeto(it)) return null;
    const id = typeof it.producto_id === "string" ? it.producto_id : typeof it.id === "string" ? it.id : "";
    const cantidad = it.cantidad;
    if (!UUID.test(id)) return null;
    if (typeof cantidad !== "number" || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAXIMO_POR_PRODUCTO) {
      return null;
    }
    const clave = id.toLowerCase();
    if (vistos.has(clave)) return null;
    vistos.add(clave);
    items.push({ id: clave, cantidad });
  }
  return items;
}

export function validarZona(valor: unknown): Zona | null {
  return typeof valor === "string" && (ZONAS as readonly string[]).includes(valor) ? (valor as Zona) : null;
}

/** Valida los datos personales, de entrega y pago. `entrada` viene sin tipar (JSON). */
export function validarPedido(
  entrada: unknown,
): { ok: true; pedido: PedidoLimpio } | { ok: false; errores: ErroresPedido } {
  const e = esObjeto(entrada) ? entrada : {};
  const errores: ErroresPedido = {};

  const items = limpiarItems(e.items);
  if (!items) errores.items = "El carrito está vacío o tiene productos inválidos.";

  const nombre = limpiarLinea(e.nombre, LIMITES.nombre);
  if (nombre.length < 3 || !/\p{L}/u.test(nombre)) errores.nombre = "Escribí tu nombre y apellido.";

  const telefono = soloDigitos(e.telefono);
  if (telefono.length < 8 || telefono.length > 15) {
    errores.telefono = "Escribí un teléfono válido (con característica, solo números).";
  }

  const pago = (MEDIOS_PAGO as readonly string[]).includes(e.pago as string) ? (e.pago as MedioPago) : null;
  if (!pago) errores.pago = "Elegí cómo vas a pagar.";

  let entrega: Entrega | null = null;
  const en = esObjeto(e.entrega) ? e.entrega : {};
  if (en.modo === "retiro") {
    entrega = { modo: "retiro" };
  } else if (en.modo === "envio") {
    const calle = limpiarLinea(en.calle, LIMITES.calle);
    const numero = limpiarLinea(en.numero, LIMITES.numero);
    const entreCalles = limpiarLinea(en.entreCalles, LIMITES.entreCalles);
    const zona = validarZona(en.zona);
    if (calle.length < 2) errores.calle = "Indicá la calle.";
    if (numero.length < 1 || !/[0-9]/.test(numero)) errores.numero = "Indicá la altura (número).";
    if (!zona) errores.zona = "Elegí la zona de entrega.";
    if (calle.length >= 2 && numero && /[0-9]/.test(numero) && zona) {
      entrega = { modo: "envio", calle, numero, entreCalles, zona };
    }
  } else {
    errores.entrega = "Elegí retiro en el local o envío a domicilio.";
  }
  if (!entrega && !errores.entrega && !errores.calle && !errores.numero && !errores.zona) {
    errores.entrega = "Completá la dirección de entrega.";
  }

  const observaciones = limpiarParrafo(e.observaciones, LIMITES.observaciones);

  if (Object.keys(errores).length > 0 || !items || !pago || !entrega) return { ok: false, errores };
  return { ok: true, pedido: { items, nombre, telefono, pago, entrega, observaciones } };
}

/** Datos de la dirección para el modal (sin depender del resto del formulario). */
export function validarDireccion(d: { calle: string; numero: string; entreCalles: string; zona: Zona | null }) {
  const r = validarPedido({
    items: [{ producto_id: "00000000-0000-0000-0000-000000000000", cantidad: 1 }],
    nombre: "xxx",
    telefono: "12345678",
    pago: "Efectivo",
    entrega: { modo: "envio", ...d },
  });
  if (r.ok) return { ok: true as const, entrega: r.pedido.entrega as Extract<Entrega, { modo: "envio" }> };
  const { calle, numero, zona } = r.errores;
  return { ok: false as const, errores: { calle, numero, zona } };
}
