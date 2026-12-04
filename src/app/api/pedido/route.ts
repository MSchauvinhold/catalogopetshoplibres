import { cotizar } from "@/lib/catalogo-servidor";
import { ipDe, leerJson, permitido } from "@/lib/limite";
import { validarPedido } from "@/lib/pedido";
import { armarMensaje, enlaceWhatsApp } from "@/lib/whatsapp";

/**
 * Último paso del pedido: valida los datos del cliente, vuelve a validar precio, stock y
 * delivery en la base y arma el mensaje de WhatsApp con esos valores (nunca con los que
 * mandó el navegador). No registra la venta ni descuenta stock: el pedido queda pendiente
 * hasta que el comercio lo confirme por WhatsApp.
 */
export async function POST(request: Request) {
  if (!permitido(`pedido:${ipDe(request)}`, 15)) {
    return Response.json({ error: "demasiados_intentos" }, { status: 429 });
  }
  const cuerpo = await leerJson(request);
  const validacion = validarPedido(cuerpo);
  if (!validacion.ok) return Response.json({ error: "datos_invalidos", errores: validacion.errores }, { status: 400 });
  const pedido = validacion.pedido;

  const zona = pedido.entrega.modo === "envio" ? pedido.entrega.zona : null;
  const r = await cotizar(pedido.items, zona);
  if (!r.ok) return Response.json({ error: r.motivo === "sin_conexion" ? "sin_conexion" : "error" }, { status: 503 });

  const { whatsapp, nombreComercial, ...cotizacion } = r.datos;
  if (!cotizacion.ok) {
    return Response.json(
      { error: cotizacion.error ?? "error", cotizacion },
      { status: cotizacion.error === "carrito_con_cambios" ? 409 : 422 },
    );
  }
  if (!whatsapp) return Response.json({ error: "whatsapp_no_configurado" }, { status: 503 });

  const mensaje = armarMensaje(pedido, cotizacion, nombreComercial);
  return Response.json({ url: enlaceWhatsApp(whatsapp, mensaje), mensaje, cotizacion });
}
