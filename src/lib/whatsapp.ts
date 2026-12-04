import { aCentavos, formatCentavos, formatPesos } from "./dinero";
import type { PedidoLimpio } from "./pedido";
import { NOMBRE_MEDIO_PAGO, type Cotizacion } from "./tipos";

/**
 * Arma el mensaje del pedido con los datos YA VALIDADOS por el servidor: los precios y el
 * delivery salen de la cotización de la base, no de lo que mandó el navegador.
 * Los títulos van entre asteriscos: WhatsApp los muestra en negrita.
 */
export function armarMensaje(pedido: PedidoLimpio, cotizacion: Cotizacion, nombreComercial: string): string {
  const l: string[] = [];
  l.push(`¡Hola! Quiero realizar el siguiente pedido en ${nombreComercial}.`);
  l.push("");
  l.push("*DATOS DEL CLIENTE*");
  l.push(`Nombre: ${pedido.nombre}`);
  l.push(`Teléfono: ${pedido.telefono}`);
  l.push("");
  l.push("*PRODUCTOS*");
  cotizacion.lineas.forEach((linea, i) => {
    l.push(`${i + 1}. ${linea.nombre}`);
    l.push(`Cantidad: ${linea.cantidad}`);
    l.push(`Precio unitario: ${formatPesos(linea.precio_unitario)}`);
    l.push(`Subtotal: ${formatCentavos(aCentavos(linea.precio_unitario) * linea.cantidad)}`);
    l.push("");
  });
  l.push("*RESUMEN*");
  l.push(`Subtotal: ${formatPesos(cotizacion.subtotal)}`);
  if (pedido.entrega.modo === "envio") {
    l.push(`Delivery (${nombreZona(pedido.entrega.zona)}): ${formatPesos(cotizacion.delivery)}`);
  }
  l.push(`*TOTAL: ${formatPesos(cotizacion.total)}*`);
  l.push("");
  l.push("*ENTREGA*");
  if (pedido.entrega.modo === "envio") {
    l.push("Modalidad: Envío a domicilio");
    l.push(`Dirección: ${pedido.entrega.calle} ${pedido.entrega.numero}`);
    if (pedido.entrega.entreCalles) l.push(`Entre calles: ${pedido.entrega.entreCalles}`);
    l.push(`Zona: ${nombreZona(pedido.entrega.zona)}`);
  } else {
    l.push("Modalidad: Retiro en el local");
  }
  l.push("");
  l.push("*MEDIO DE PAGO*");
  l.push(NOMBRE_MEDIO_PAGO[pedido.pago]);
  if (pedido.observaciones) {
    l.push("");
    l.push("*OBSERVACIONES*");
    l.push(pedido.observaciones);
  }
  l.push("");
  l.push("*ESTADO DEL PEDIDO: PENDIENTE DE CONFIRMACIÓN*");
  l.push("Entiendo que el comercio tiene que confirmar la disponibilidad de los productos y el pedido.");
  l.push("Quedo a la espera de la confirmación. ¡Gracias!");
  return l.join("\n");
}

export function nombreZona(zona: "Centro" | "Barrio"): string {
  return zona === "Centro" ? "Centro" : "Barrio";
}

/** Enlace wa.me con el texto codificado (saltos de línea, acentos, $, &, #, emojis...). */
export function enlaceWhatsApp(numero: string, mensaje: string): string {
  const digitos = numero.replace(/\D+/g, "");
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensaje)}`;
}
