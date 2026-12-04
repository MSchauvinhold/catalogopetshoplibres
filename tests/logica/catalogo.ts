// Lógica pura del catálogo: plata, validación, carrito, filtros y mensaje de WhatsApp.
// Uso: npm run test:logica
import { agregar, ajustarAlCatalogo, aplicarProblemas, fijarCantidad, lineasDe, parsearGuardado, subtotalDe } from "../../src/lib/carrito";
import { aCentavos, formatPesos, porcentajeDescuento } from "../../src/lib/dinero";
import { categoriasDe, filtrar, ordenar } from "../../src/lib/filtros";
import { aCotizacion, aDatosCatalogo, textoError } from "../../src/lib/mapeo";
import { validarPedido } from "../../src/lib/pedido";
import { limpiarLinea, limpiarParrafo, normalizarBusqueda, soloDigitos } from "../../src/lib/texto";
import type { Cotizacion, ProductoCatalogo } from "../../src/lib/tipos";
import { armarMensaje, enlaceWhatsApp } from "../../src/lib/whatsapp";

let fallos = 0;
function esperar(nombre: string, cond: boolean, detalle?: unknown) {
  console.log(cond ? "OK   " : "FALLA", nombre);
  if (!cond) {
    fallos++;
    if (detalle !== undefined) console.log("      ", JSON.stringify(detalle));
  }
}

const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const prod = (n: number, extra: Partial<ProductoCatalogo> = {}): ProductoCatalogo => ({
  id: ID(n),
  nombre: `Producto ${n}`,
  categoria: "Alimento",
  descripcion: null,
  precio: 1000 * n,
  precio_anterior: null,
  imagen_url: null,
  mas_vendido: false,
  destacado: false,
  orden: null,
  unidades: 10,
  estado_stock: "disponible",
  ...extra,
});

// ---- Dinero -------------------------------------------------------------------------------
esperar("0,1 + 0,2 en centavos = 30", aCentavos(0.1) + aCentavos(0.2) === 30);
esperar("formatPesos(25000) = $25.000", formatPesos(25000) === "$25.000", formatPesos(25000));
esperar("formatPesos(4500.5) = $4.500,50", formatPesos(4500.5) === "$4.500,50", formatPesos(4500.5));
esperar("formatPesos(0) = $0", formatPesos(0) === "$0");
esperar("Descuento 60.000 -> 52.000 = 13 %", porcentajeDescuento(52000, 60000) === 13);
esperar("Sin descuento si anterior <= precio", porcentajeDescuento(52000, 50000) === null);

// ---- Totales del ejemplo del pedido -----------------------------------------------------------
{
  const a = prod(1, { precio: 5000 });
  const b = prod(2, { precio: 3500 });
  const porId = new Map([a, b].map((p) => [p.id, p]));
  const lineas = lineasDe([{ id: a.id, cantidad: 2 }, { id: b.id, cantidad: 1 }], porId);
  const sub = subtotalDe(lineas);
  esperar("A $5.000 x 2 = $10.000", lineas[0].subtotalCentavos === 1_000_000);
  esperar("Subtotal $13.500", sub === 1_350_000);
  esperar("Total con delivery $1.000 = $14.500", sub + aCentavos(1000) === 1_450_000);
  esperar("Precios con centavos suman exacto", subtotalDe(lineasDe([{ id: ID(9), cantidad: 3 }], new Map([[ID(9), prod(9, { precio: 0.1 })]]))) === 30);
}

// ---- Carrito ----------------------------------------------------------------------------------------
{
  const p = prod(1, { unidades: 3 });
  let r = agregar([], p);
  esperar("Agregar suma 1", r.items[0].cantidad === 1 && r.agregadas === 1);
  r = agregar(r.items, p, 5);
  esperar("No pasa el stock (3)", r.items[0].cantidad === 3 && r.agregadas === 2);
  r = agregar(r.items, p);
  esperar("Con el máximo no agrega más", r.agregadas === 0);
  const sinStock = prod(2, { unidades: 0, estado_stock: "sin_stock" });
  esperar("Sin stock no se puede agregar", agregar([], sinStock).agregadas === 0 && agregar([], sinStock).items.length === 0);
  esperar("Fijar 0 quita", fijarCantidad(r.items, p.id, 0).length === 0);
  esperar("Fijar respeta máximo", fijarCantidad(r.items, p.id, 50, 3)[0].cantidad === 3);
  const porId = new Map([p, sinStock].map((x) => [x.id, x]));
  const aj = ajustarAlCatalogo(
    [
      { id: p.id, cantidad: 9 },
      { id: sinStock.id, cantidad: 1 },
      { id: ID(77), cantidad: 1 },
    ],
    porId,
  );
  esperar("Ajuste: baja a stock, quita sin stock y despublicados", aj.items.length === 1 && aj.items[0].cantidad === 3 && aj.ajustes.length === 3, aj);
  const ap = aplicarProblemas(
    [
      { id: p.id, cantidad: 3 },
      { id: ID(5), cantidad: 1 },
    ],
    [
      { producto_id: p.id, nombre: "P", tipo: "stock_insuficiente", disponibles: 2 },
      { producto_id: ID(5), nombre: null, tipo: "no_disponible", disponibles: 0 },
    ],
    porId,
  );
  esperar("Problemas del servidor: ajusta y quita", ap.items.length === 1 && ap.items[0].cantidad === 2 && ap.ajustes.length === 2, ap);
  esperar(
    "Carrito guardado manipulado se descarta",
    parsearGuardado('[{"id":"x","cantidad":1},{"id":"' + ID(1) + '","cantidad":2.5},{"id":"' + ID(2) + '","cantidad":3,"precio":1}]').length === 1,
  );
  esperar("Carrito guardado no guarda precio", !("precio" in parsearGuardado('[{"id":"' + ID(2) + '","cantidad":3,"precio":1}]')[0]));
  esperar("JSON roto => carrito vacío", parsearGuardado("{roto").length === 0);
}

// ---- Texto y validación ------------------------------------------------------------------------------
esperar("limpiarLinea quita controles y colapsa espacios", limpiarLinea("  Juan\u0000  ‮Pérez\n ", 80) === "Juan Pérez");
esperar("limpiarParrafo conserva saltos y compacta vacíos", limpiarParrafo("Tocar timbre\n\n\n\nPor la tarde  ", 400) === "Tocar timbre\n\nPor la tarde");
esperar("soloDigitos", soloDigitos("+54 9 (379) 412-3456") === "5493794123456");
esperar("normalizarBusqueda sin acentos", normalizarBusqueda("  Ñandú   CACHORRO ") === "nandu cachorro");

const base = {
  items: [{ producto_id: ID(1), cantidad: 2 }],
  nombre: "Juan Pérez",
  telefono: "3794 123456",
  pago: "Transferencia",
  entrega: { modo: "envio", calle: "San Martín", numero: "123", entreCalles: "Colón y Belgrano", zona: "Centro" },
  observaciones: "Entregar por la tarde.",
};
const v = validarPedido(base);
esperar("Pedido válido", v.ok, v);
esperar("Teléfono normalizado a dígitos", v.ok && v.pedido.telefono === "3794123456");
const sinNombre = validarPedido({ ...base, nombre: " " });
esperar("Nombre obligatorio", !sinNombre.ok && Boolean(sinNombre.errores.nombre));
const sinTel = validarPedido({ ...base, telefono: "12" });
esperar("Teléfono obligatorio/válido", !sinTel.ok && Boolean(sinTel.errores.telefono));
const sinPago = validarPedido({ ...base, pago: "Bitcoin" });
esperar("Medio de pago solo Efectivo/Transferencia", !sinPago.ok && Boolean(sinPago.errores.pago));
const sinCalle = validarPedido({ ...base, entrega: { ...base.entrega, calle: "" } });
esperar("Envío exige calle", !sinCalle.ok && Boolean(sinCalle.errores.calle));
const sinNumero = validarPedido({ ...base, entrega: { ...base.entrega, numero: "" } });
esperar("Envío exige número", !sinNumero.ok && Boolean(sinNumero.errores.numero));
const sinZona = validarPedido({ ...base, entrega: { ...base.entrega, zona: "Norte" } });
esperar("Envío exige zona válida", !sinZona.ok && Boolean(sinZona.errores.zona));
const retiro = validarPedido({ ...base, entrega: { modo: "retiro", calle: "ignorada" } });
esperar("Retiro no pide dirección", retiro.ok && retiro.pedido.entrega.modo === "retiro");
const sinEntrega = validarPedido({ ...base, entrega: {} });
esperar("Entrega obligatoria", !sinEntrega.ok && Boolean(sinEntrega.errores.entrega));
esperar("Carrito vacío rechazado", !validarPedido({ ...base, items: [] }).ok);
esperar("Cantidad decimal rechazada", !validarPedido({ ...base, items: [{ producto_id: ID(1), cantidad: 1.5 }] }).ok);
esperar("Cantidad > 99 rechazada", !validarPedido({ ...base, items: [{ producto_id: ID(1), cantidad: 100 }] }).ok);
esperar("Ítem duplicado rechazado", !validarPedido({ ...base, items: [{ producto_id: ID(1), cantidad: 1 }, { producto_id: ID(1), cantidad: 1 }] }).ok);
esperar("Basura en lugar de pedido", !validarPedido("hola").ok && !validarPedido(null).ok);
const largo = validarPedido({ ...base, observaciones: "x".repeat(5000) });
esperar("Observaciones recortadas a 400", largo.ok && largo.pedido.observaciones.length === 400);

// ---- Mensaje de WhatsApp ---------------------------------------------------------------------------------
{
  if (!v.ok) throw new Error("pedido base inválido");
  const cot: Cotizacion = {
    ok: true,
    error: null,
    problemas: [],
    lineas: [
      { producto_id: ID(1), nombre: "Alimento Premium 15 kg", precio_unitario: 25000, cantidad: 2, subtotal: 50000, disponibles: 9 },
      { producto_id: ID(2), nombre: "Piedras Sanitarias 5 kg", precio_unitario: 4500, cantidad: 1, subtotal: 4500, disponibles: 9 },
    ],
    subtotal: 54500,
    delivery: 1000,
    total: 55500,
    zona: "Centro",
  };
  const m = armarMensaje(v.pedido, cot, "Libres Pet Shop");
  esperar("Saludo con nombre comercial", m.startsWith("¡Hola! Quiero realizar el siguiente pedido en Libres Pet Shop."));
  esperar("Datos del cliente", m.includes("Nombre: Juan Pérez\nTeléfono: 3794123456"));
  esperar("Productos numerados con cantidad y precios", m.includes("1. Alimento Premium 15 kg\nCantidad: 2\nPrecio unitario: $25.000\nSubtotal: $50.000"));
  esperar("Resumen con delivery y total", m.includes("Subtotal: $54.500\nDelivery (Centro): $1.000\n*TOTAL: $55.500*"));
  esperar("Entrega con dirección y zona", m.includes("Modalidad: Envío a domicilio\nDirección: San Martín 123\nEntre calles: Colón y Belgrano\nZona: Centro"));
  esperar("Medio de pago", m.includes("*MEDIO DE PAGO*\nTransferencia bancaria"));
  esperar("Observaciones", m.includes("*OBSERVACIONES*\nEntregar por la tarde."));
  esperar("Pendiente de confirmación", m.includes("ESTADO DEL PEDIDO: PENDIENTE DE CONFIRMACIÓN") && m.includes("confirmar la disponibilidad"));

  const r = validarPedido({ ...base, entrega: { modo: "retiro" }, observaciones: "" });
  if (!r.ok) throw new Error("retiro inválido");
  const mr = armarMensaje(r.pedido, { ...cot, delivery: 0, total: 54500, zona: null }, "Libres Pet Shop");
  esperar("Retiro: sin dirección ni delivery", !mr.includes("Dirección:") && !mr.includes("Delivery") && mr.includes("Modalidad: Retiro en el local"));
  esperar("Sin observaciones: no muestra la sección", !mr.includes("OBSERVACIONES"));

  const b = validarPedido({ ...base, entrega: { ...base.entrega, zona: "Barrio" } });
  if (!b.ok) throw new Error("barrio inválido");
  const mb = armarMensaje(b.pedido, { ...cot, delivery: 1500, total: 56000, zona: "Barrio" }, "Libres Pet Shop");
  esperar("Barrio indicado claramente", mb.includes("Delivery (Barrio): $1.500") && mb.includes("Zona: Barrio") && mb.includes("*TOTAL: $56.000*"));

  const url = enlaceWhatsApp("+54 9 379 412-3456", "Hola & chau\n#1 50% $ ñ 🐶");
  esperar("wa.me con número limpio", url.startsWith("https://wa.me/5493794123456?text="), url);
  const texto = decodeURIComponent(url.split("?text=")[1]);
  esperar("Codificación ida y vuelta (saltos, &, #, %, $, ñ, emoji)", texto === "Hola & chau\n#1 50% $ ñ 🐶");
  esperar("Sin caracteres crudos que rompan la URL", !/[\n &#]/.test(url.split("?text=")[1]));
}

// ---- Filtros ---------------------------------------------------------------------------------------------------
{
  const lista = [
    prod(1, { nombre: "Balanceado Perro Adulto", categoria: "Alimento", precio: 52000 }),
    prod(2, { nombre: "Arena sanitaria", categoria: "Higiene", precio: 10500, descripcion: "Aglomerante, sin olor" }),
    prod(3, { nombre: "Correa", categoria: "Accesorios", precio: 8900, destacado: true, estado_stock: "sin_stock", unidades: 0 }),
    prod(4, { nombre: "Snack", categoria: "Alimento", precio: 1500, mas_vendido: true }),
  ];
  esperar("Filtra por categoría", filtrar(lista, { busqueda: "", categoria: "Alimento", soloDisponibles: false }).length === 2);
  esperar("Busca por nombre sin acentos/mayúsculas", filtrar(lista, { busqueda: "perro adulto", categoria: null, soloDisponibles: false })[0]?.id === ID(1));
  esperar("Busca por descripción", filtrar(lista, { busqueda: "aglomerante", categoria: null, soloDisponibles: false })[0]?.id === ID(2));
  esperar("Solo con stock", filtrar(lista, { busqueda: "", categoria: null, soloDisponibles: true }).length === 3);
  const asc = ordenar(lista, "precio_asc").map((p) => p.precio);
  esperar("Precio ascendente (sin stock al final)", JSON.stringify(asc) === JSON.stringify([1500, 10500, 52000, 8900]), asc);
  const desc = ordenar(lista, "precio_desc").map((p) => p.precio);
  esperar("Precio descendente", JSON.stringify(desc) === JSON.stringify([52000, 10500, 1500, 8900]), desc);
  const dest = ordenar(lista, "destacados").map((p) => p.id);
  esperar("Destacados/más vendidos primero", dest[0] === ID(4), dest);
  esperar("Categorías con cantidad", JSON.stringify(categoriasDe(lista)) === JSON.stringify([
    { nombre: "Accesorios", cantidad: 1 },
    { nombre: "Alimento", cantidad: 2 },
    { nombre: "Higiene", cantidad: 1 },
  ]));
}

// ---- Mapeo defensivo ------------------------------------------------------------------------------------------
{
  const d = aDatosCatalogo({
    activo: true,
    ajustes: { nombre_comercial: "Libres Pet Shop" },
    delivery: { Centro: "2000.00", Barrio: null },
    productos: [{ id: ID(1), nombre: "X", precio: "52000.00", unidades: 3, estado_stock: "raro" }, { nombre: "sin id" }],
  });
  esperar("Números que llegan como texto", d.delivery.Centro === 2000 && d.productos[0].precio === 52000);
  esperar("Delivery sin configurar queda null", d.delivery.Barrio === null);
  esperar("Estado de stock desconocido => sin_stock (no se vende)", d.productos[0].estado_stock === "sin_stock");
  esperar("Descarta filas sin id", d.productos.length === 1);
  esperar("Respuesta vacía no rompe", aDatosCatalogo(null).productos.length === 0 && aDatosCatalogo(null).activo === false);
  esperar("Cotización vacía no rompe", aCotizacion(undefined).ok === false);
  esperar("Mensaje de error amigable", textoError("delivery_no_configurado").includes("no está configurado"));
}

process.exit(fallos ? 1 : 0);
