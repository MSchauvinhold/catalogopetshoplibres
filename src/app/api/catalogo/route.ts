import { obtenerCatalogo } from "@/lib/catalogo-servidor";
import { ipDe, permitido } from "@/lib/limite";

// Datos frescos del catálogo (precios y stock al instante). Lo usa la página cuando el
// servidor avisa que algo cambió mientras el cliente armaba el carrito.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!permitido(`catalogo:${ipDe(request)}`, 60)) {
    return Response.json({ error: "demasiados_intentos" }, { status: 429 });
  }
  const r = await obtenerCatalogo();
  if (!r.ok) return Response.json({ error: r.motivo }, { status: 503 });
  return Response.json(r.datos, { headers: { "Cache-Control": "no-store" } });
}
